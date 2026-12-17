import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { generateProposal, extractMissingItems, filterRequiredDocuments } from '@/lib/groq';
import { loadCatalogueWithMargins, loadCompanyDocuments } from '@/lib/pricing-context';

// Helper: build a per-request Supabase client that forwards the user's auth token
function supabaseWithToken(token: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  );
}

// Extract the bearer token from either the Authorization header or Supabase cookie variants
function extractToken(request: NextRequest): string | null {
  // 1. Standard Authorization header (most reliable)
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) return authHeader.slice(7);

  // 2. Supabase v2 cookie: sb-<project>-auth-token or sb-access-token
  const allCookies = request.cookies.getAll();
  for (const cookie of allCookies) {
    if (cookie.name === 'sb-access-token' || cookie.name.endsWith('-auth-token')) {
      try {
        // v2 stores JSON: { access_token, refresh_token, ... }
        const parsed = JSON.parse(decodeURIComponent(cookie.value));
        if (parsed?.access_token) return parsed.access_token;
      } catch {
        // plain token string (v1 style)
        if (cookie.value && cookie.value.length > 20) return cookie.value;
      }
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  try {
    const token = extractToken(request);
    if (!token) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const client = supabaseWithToken(token);
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { analysis, tenderName } = await request.json();
    if (!analysis) {
      return NextResponse.json({ success: false, error: 'Missing analysis' }, { status: 400 });
    }

    let profile: any;
    try {
      const { data, error: profileErr } = await client
        .from('profiles')
        .select('company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,company_bio,required_documents,former_clients,logo_url,signature_url,stamp_url,proposal_length,proposal_header_text,proposal_footer_text,proposal_header_image_url,proposal_header_template,proposal_header_accent_color,proposal_detail_level,include_cover_page,include_presentation_page,include_bid_submission_form,include_bidder_info_form,include_company_profile,smart_document_filtering,year_established,rdb_number,tin_number,organization_type,owner_name,owner_title')
        .eq('id', user.id)
        .single();
      profile = data;
      // Fallback: if the new proposal design columns don't exist yet, retry without them
      if (!profile && profileErr && /column|42703|schema/i.test(profileErr.message || '')) {
        const { data: basic } = await client
          .from('profiles')
          .select('company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,company_bio,required_documents,former_clients,logo_url,signature_url')
          .eq('id', user.id)
          .single();
        profile = basic || null;
      }
    } catch (e: any) {
      // Column(s) missing — fall back to the base profile columns
      try {
        const { data: basic } = await client
          .from('profiles')
          .select('company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,company_bio,required_documents,former_clients,logo_url,signature_url')
          .eq('id', user.id)
          .single();
        profile = basic || null;
      } catch { profile = null; }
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

    // Fetch pricing items (with category default margins applied) and company documents
    const [priceItems, companyDocs] = await Promise.all([
      loadCatalogueWithMargins(client, user.id),
      loadCompanyDocuments(client, user.id),
    ]);

    const refNumber = profile?.company_ref_prefix
      ? `${profile.company_ref_prefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`
      : undefined;

    const tenderDetails = `Tender: ${tenderName || 'Tender'}\n\nAnalysis Summary:\n${analysis}`;
    const requirements = notif?.categories?.length
      ? `Expertise areas: ${notif.categories.join(', ')}`
      : 'General requirements as per tender analysis above';

    // Apply smart document filtering if enabled
    const smartFiltering = profile?.smart_document_filtering ?? true;
    const filteredDocs = await filterRequiredDocuments(
      tenderDetails,
      requirements,
      companyDocs,
      smartFiltering
    );

    const companyInfo = {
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
      documents: filteredDocs, // Use filtered documents
      signatureUrl: profile?.signature_url,
      stampUrl: profile?.stamp_url,
      proposalDetailLevel: profile?.proposal_detail_level,
      includeCoverPage: profile?.include_cover_page,
      includePresentationPage: profile?.include_presentation_page,
      includeBidSubmissionForm: profile?.include_bid_submission_form,
      includeBidderInfoForm: profile?.include_bidder_info_form,
      includeCompanyProfile: profile?.include_company_profile,
      smartDocumentFiltering: smartFiltering,
      yearEstablished: profile?.year_established,
      rdbNumber: profile?.rdb_number,
      tinNumber: profile?.tin_number,
      organizationType: profile?.organization_type,
      ownerName: profile?.owner_name,
      ownerTitle: profile?.owner_title,
    };

    const proposalContent = await generateProposal(tenderDetails, requirements, companyInfo, proposalLength);

    // Detect items in the tender that aren't in the user's pricing catalogue
    const missingItems = await extractMissingItems(
      tenderDetails,
      priceItems.map((i: any) => ({ name: i.name, category: i.category }))
    );

    const { data: saved, error: saveErr } = await client
      .from('proposals')
      .insert({
        user_id: user.id,
        tender_name: tenderName || 'Untitled Tender',
        analysis,
        content: proposalContent,
        created_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (saveErr) console.error('Save proposal error:', saveErr);

    return NextResponse.json({
      success: true,
      proposal: proposalContent,
      proposalId: saved?.id,
      missingItems,
      profile: {
        logoUrl: profile?.logo_url,
        signatureUrl: profile?.signature_url,
        companyName: profile?.company_name,
        companyAddress: profile?.company_address,
        companyPhone: profile?.company_phone,
        companyEmail: profile?.company_email,
        companyWebsite: profile?.company_website,
        refNumber,
        headerImageUrl: profile?.proposal_header_image_url,
        headerText: profile?.proposal_header_text,
        footerText: profile?.proposal_footer_text,
        headerTemplate: profile?.proposal_header_template,
        headerAccentColor: profile?.proposal_header_accent_color,
      },
    });
  } catch (error) {
    console.error('Generate proposal from analysis error:', error);
    return NextResponse.json({ success: false, error: 'Failed to generate proposal' }, { status: 500 });
  }
}
