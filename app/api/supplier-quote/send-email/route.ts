import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sendUserEmail, friendlyEmailError, urlToAttachment, type EmailConfig, type EmailAttachment } from '@/lib/mail';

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
 * POST /api/supplier-quote/send-email
 * Body: { requestId | token, to?, message?, attachProductDocs?: boolean, attachDocumentIds?: string[] }
 * Emails the supplier a link to the public quote form, optionally with
 * product attachments / certificates from the user's company documents.
 */
export async function POST(request: NextRequest) {
  const authToken = extractToken(request);
  if (!authToken) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const client = supabaseWithToken(authToken);
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  try {
    const { requestId, token, to, message, attachProductDocs, attachDocumentIds } = await request.json();

    // Load the quote request (owner-scoped)
    let query = client
      .from('supplier_quote_requests')
      .select('id, token, title, items, status, suppliers ( name, contact_email )');
    query = requestId ? query.eq('id', requestId) : query.eq('token', token);
    const { data: qr, error: qrErr } = await query.maybeSingle();

    if (qrErr || !qr) return NextResponse.json({ success: false, error: 'Quote request not found' }, { status: 404 });

    // Recipient: explicit → supplier's saved email
    const supplierEmail = (qr.suppliers as any)?.contact_email;
    const recipient = (typeof to === 'string' && to.includes('@')) ? to.trim() : supplierEmail;
    if (!recipient) {
      return NextResponse.json({ success: false, error: 'No supplier email found. Add an email for this supplier or provide one.' }, { status: 400 });
    }

    // The user's own email settings
    const { data: settings } = await client
      .from('email_settings')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!settings?.smtp_user || !settings?.smtp_password) {
      return NextResponse.json({ success: false, error: 'Email not configured. Add your SMTP or Gmail details in Settings → Email first.' }, { status: 400 });
    }

    const { data: profile } = await client
      .from('profiles')
      .select('company_name, logo_url')
      .eq('id', user.id)
      .single();

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://tender.pryro.com';
    const quoteUrl = `${appUrl}/supplier-quote/${qr.token}`;
    const companyName = profile?.company_name || 'Our company';
    const supplierName = (qr.suppliers as any)?.name || 'there';
    const itemCount = Array.isArray(qr.items) ? qr.items.length : 0;

    const subject = `Price Quotation Request — ${qr.title || 'Items'} (${companyName})`;
    const intro = message?.trim() ||
      `Hello ${supplierName},\n\nWe would like to request your prices for ${itemCount} item${itemCount === 1 ? '' : 's'} (see the list on the form). Please open the link below and fill in the unit price for each item, then submit.\n\nThank you,\n${companyName}`;
    const text = `${intro}\n\n${quoteUrl}`;

    const html =
      '<div style="font-family:Arial,sans-serif;color:#333;max-width:640px;margin:auto;">' +
      (profile?.logo_url ? `<img src="${profile.logo_url}" alt="${companyName}" style="max-height:60px;object-fit:contain;margin-bottom:12px;" /><br/>` : '') +
      '<h2 style="color:#1d4ed8;margin:0 0 10px 0;">Price Quotation Request</h2>' +
      intro.split('\n').map((l: string) => l ? `<p>${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>` : '<br/>').join('') +
      '<p style="margin:24px 0;"><a href="' + quoteUrl + '" style="background:#1d4ed8;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">Open Quote Form</a></p>' +
      '<p style="color:#888;font-size:12px;">If the button does not work, copy this link:<br/>' + quoteUrl + '</p>' +
      '</div>';

    // Collect attachments: product documents (or explicit document ids)
    const attachments: EmailAttachment[] = [];
    const wantProduct = attachProductDocs !== false; // default: attach product docs
    if (wantProduct || Array.isArray(attachDocumentIds)) {
      let docQuery = client
        .from('company_documents')
        .select('id, name, doc_type, file_url, file_name')
        .eq('user_id', user.id);
      if (Array.isArray(attachDocumentIds) && attachDocumentIds.length) {
        docQuery = docQuery.in('id', attachDocumentIds);
      } else if (wantProduct) {
        docQuery = docQuery.eq('doc_type', 'product');
      }
      const { data: docs } = await docQuery.order('created_at');
      for (const doc of docs || []) {
        const att = await urlToAttachment(doc.file_url, doc.file_name || doc.name);
        if (att) {
          const ext = (doc.file_name || '').match(/\.[a-z0-9]+$/i)?.[0] || '';
          attachments.push({ ...att, filename: doc.file_name || `${doc.name}${ext || '.pdf'}` });
        }
      }
    }

    try {
      await sendUserEmail(settings as EmailConfig, {
        to: recipient,
        subject,
        html,
        text,
        attachments,
      });
    } catch (sendErr: unknown) {
      return NextResponse.json({ success: false, error: friendlyEmailError(sendErr) }, { status: 502 });
    }

    return NextResponse.json({ success: true, to: recipient, attachments: attachments.length });
  } catch (err) {
    console.error('supplier-quote send-email error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
