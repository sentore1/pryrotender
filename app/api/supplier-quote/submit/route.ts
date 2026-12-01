import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

/**
 * GET /api/supplier-quote/submit?token=XXX
 * Returns the quote request details (public, no auth) so the supplier form page can hydrate.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Missing token' }, { status: 400 });
  }

  const supabase = adminClient();

  const { data, error } = await supabase
    .from('supplier_quote_requests')
    .select(`
      id, token, title, items, status,
      user_id,
      suppliers ( name, contact_email, whatsapp )
    `)
    .eq('token', token)
    .single();

  if (error || !data) {
    return NextResponse.json({ success: false, error: 'Quote request not found' }, { status: 404 });
  }

  // Fetch the requesting company's profile (name, logo) to show on the form
  const { data: profile } = await supabase
    .from('profiles')
    .select('company_name, logo_url, signature_url, company_address, company_phone, company_email')
    .eq('id', data.user_id)
    .single();

  return NextResponse.json({
    success: true,
    quoteRequest: {
      id: data.id,
      token: data.token,
      title: data.title,
      items: data.items,
      status: data.status,
    },
    company: profile || null,
  });
}

/**
 * POST /api/supplier-quote/submit
 * Body: { token, supplierName, items: [{name, unit, unit_price, qty, total}], notes }
 * Called by the supplier when they submit their prices. No auth required.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, supplierName, items, notes } = body;

    if (!token || !items?.length) {
      return NextResponse.json({ success: false, error: 'Missing token or items' }, { status: 400 });
    }

    const supabase = adminClient();

    // Verify the request exists and is still pending
    const { data: existing, error: fetchErr } = await supabase
      .from('supplier_quote_requests')
      .select('id, status')
      .eq('token', token)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ success: false, error: 'Quote request not found' }, { status: 404 });
    }

    if (existing.status === 'submitted') {
      return NextResponse.json({ success: false, error: 'This quote has already been submitted' }, { status: 409 });
    }

    const { error: updateErr } = await supabase
      .from('supplier_quote_requests')
      .update({
        status: 'submitted',
        response: items,
        response_notes: notes || null,
        supplier_name: supplierName?.trim() || null,
        responded_at: new Date().toISOString(),
      })
      .eq('token', token);

    if (updateErr) {
      console.error('supplier_quote_requests update error:', updateErr);
      return NextResponse.json({ success: false, error: 'Failed to save response' }, { status: 500 });
    }

    // Notify the requesting company by email (non-blocking — never fail the submission)
    try {
      await notifyOwnerSubmitted(supabase, token, supplierName?.trim() || 'A supplier', items.length);
    } catch (notifyErr) {
      console.error('Failed to notify owner of quote submission:', notifyErr);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('supplier-quote submit error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

/** Email the quote request owner that their supplier submitted prices. */
async function notifyOwnerSubmitted(supabase: any, token: string, supplierName: string, itemCount: number) {
  // Re-read the row with owner context
  const { data: qr } = await supabase
    .from('supplier_quote_requests')
    .select('id, user_id, title')
    .eq('token', token)
    .single();
  if (!qr) return;

  const { data: profile } = await supabase
    .from('profiles')
    .select('company_name, company_email, email')
    .eq('id', qr.user_id)
    .single();

  // Recipient: preferred notification email → company email → auth email
  const { data: notif } = await supabase
    .from('notification_preferences')
    .select('notification_email')
    .eq('user_id', qr.user_id)
    .maybeSingle();

  const to = notif?.notification_email || profile?.company_email || profile?.email;
  if (!to) return;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://tender.pryro.com';
  const settingsUrl = `${appUrl}/settings`;
  const subject = `✅ ${supplierName} submitted prices — ${qr.title || 'Quote request'}`;
  const html =
    '<div style="font-family:Arial,sans-serif;color:#333;max-width:560px;margin:auto;">' +
    `<h2 style="color:#16a34a;margin-bottom:8px;">Supplier quote received</h2>` +
    `<p><strong>${supplierName}</strong> submitted prices for <strong>${qr.title || 'your quote request'}</strong> (${itemCount} item${itemCount === 1 ? '' : 's'}).</p>` +
    `<p>Open <a href="${settingsUrl}">Settings → Suppliers</a> to review the prices, add your margin, and save the items to your pricing catalogue.</p>` +
    '<p style="color:#888;font-size:12px;margin-top:24px;">PryroTender</p>' +
    '</div>';
  const text = `${supplierName} submitted prices for ${qr.title || 'your quote request'} (${itemCount} items). Open ${settingsUrl} to review, add your margin, and save to your catalogue.`;

  // Prefer the owner's own email settings (sends from their address)
  const { data: settings } = await supabase
    .from('email_settings')
    .select('*')
    .eq('user_id', qr.user_id)
    .maybeSingle();

  if (settings?.smtp_user && settings?.smtp_password) {
    const { sendUserEmail } = await import('@/lib/mail');
    await sendUserEmail(settings, { to, subject, html, text });
    return;
  }

  // Fallback: system Gmail transport (only if configured)
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const { sendEmail } = await import('@/lib/mail');
    await sendEmail({ to, subject, html });
  }
}
