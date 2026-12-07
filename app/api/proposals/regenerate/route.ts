import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { generateProposal, extractMissingItems } from '@/lib/groq';
import { loadCatalogueWithMargins, loadCompanyDocuments } from '@/lib/pricing-context';

function supabaseWithToken(token: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  );
}

function extractToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) return authHeader.slice(7);
  const allCookies = request.cookies.getAll();
  for (const cookie of allCookies) {
    if (cookie.name === 'sb-access-token' || cookie.name.endsWith('-auth-token')) {
      try {
        const parsed = JSON.parse(decodeURIComponent(cookie.value));
        if (parsed?.access_token) return parsed.access_token;
      } catch {
        if (cookie.value && cookie.value.length > 20) return cookie.value;
      }
    }
  }
  return null;
}

/**
 * POST /api/proposals/regenerate
 * Body: { proposalId, instruction? }
 * Re-runs the proposal generation for an existing proposal using the
 * LATEST pricing catalogue (including newly accepted supplier quotes and
 * category margins) and the stored tender analysis.
 */
export async function POST(request: NextRequest) {
  try {
    const token = extractToken(request);
    if (!token) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const client = supabaseWithToken(token);
    const { data: { user } } = await client.auth.getUser();
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { proposalId, instruction } = await request.json();
    if (!proposalId) return NextResponse.json({ success: false, error: 'Missing proposalId' }, { status: 400 });

    const { data: proposal } = await client
      .from('proposals')
      .select('id, tender_name, analysis, content')
      .eq('id', proposalId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!proposal) return NextResponse.json({ success: false, error: 'Proposal not found' }, { status: 404 });
    if (!proposal.analysis) {
      return NextResponse.json({ success: false, error: 'This proposal has no stored analysis to regenerate from.' }, { status: 400 });
    }

    let profile: any;
    {
      const { data, error } = await client
        .from('profiles')
        .select('company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,company_bio,required_documents,former_clients,proposal_length')
        .eq('id', user.id)
        .single();
      if (data) {
        profile = data;
      } else {
        // proposal_length column may not exist yet — retry without it
        const { data: basic } = await client
          .from('profiles')
          .select('company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,company_bio,required_documents,former_clients')
          .eq('id', user.id)
          .single();
        profile = basic || null;
      }
    }

    const proposalLength: '1' | '10' | '20' | undefined =
      profile?.proposal_length === '1' || profile?.proposal_length === '10' || profile?.proposal_length === '20'
        ? profile.proposal_length
        : undefined;

    const { data: notif } = await client
      .from('notification_preferences')
      .select('categories')
      .eq('user_id', user.id)
      .single();

    const [priceItems, companyDocs] = await Promise.all([
      loadCatalogueWithMargins(client, user.id),
      loadCompanyDocuments(client, user.id),
    ]);

    const refNumber = profile?.company_ref_prefix
      ? `${profile.company_ref_prefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`
      : undefined;

    const tenderDetails = `Tender: ${proposal.tender_name || 'Tender'}\n\nAnalysis Summary:\n${proposal.analysis}`;
    const requirements = notif?.categories?.length
      ? `Expertise areas: ${notif.categories.join(', ')}`
      : 'General requirements as per tender analysis above';

    const extraNote = instruction?.trim()
      ? `\n\nADDITIONAL REVISION INSTRUCTIONS (apply these specifically):\n${instruction.trim()}`
      : `\n\nNOTE: This is a REGENERATION of an existing proposal. The pricing catalogue below has been updated with new supplier quotes and category margins — use the new prices in the budget section.`;

    const content = await generateProposal(tenderDetails + extraNote, requirements, {
      name: profile?.company_name,
      address: profile?.company_address,
      phone: profile?.company_phone,
      email: profile?.company_email,
      website: profile?.company_website,
      refNumber,
      bio: profile?.company_bio,
      requiredDocuments: profile?.required_documents,
      formerClients: profile?.former_clients,
      pricingItems: priceItems,
      documents: companyDocs,
    }, proposalLength);

    const { data: saved, error: saveErr } = await client
      .from('proposals')
      .update({ content, created_at: new Date().toISOString() })
      .eq('id', proposalId)
      .eq('user_id', user.id)
      .select('id')
      .single();

    if (saveErr) {
      console.error('Regenerate proposal save error:', saveErr);
      return NextResponse.json({ success: false, error: 'Generated but failed to save: ' + saveErr.message }, { status: 500 });
    }

    const missingItems = await extractMissingItems(
      tenderDetails,
      priceItems.map((i) => ({ name: i.name, category: i.category || undefined }))
    );

    return NextResponse.json({ success: true, proposal: content, missingItems });
  } catch (error) {
    console.error('Regenerate proposal error:', error);
    return NextResponse.json({ success: false, error: 'Failed to regenerate proposal' }, { status: 500 });
  }
}
