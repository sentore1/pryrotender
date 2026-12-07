import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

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
 * GET /api/company-documents
 * Lists the user's product attachments, certificates, and client documents.
 * Optional ?doc_type=product|certificate|client filter.
 */
export async function GET(request: NextRequest) {
  try {
    const authToken = extractToken(request);
    if (!authToken) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const client = supabaseWithToken(authToken);
    const { data: { user } } = await client.auth.getUser();
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const docType = request.nextUrl.searchParams.get('doc_type');
    let query = client
      .from('company_documents')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (docType) query = query.eq('doc_type', docType);

    const { data, error } = await query;
    if (error) {
      console.error('company_documents GET error:', error.message);
      // Table may not exist yet — return empty list gracefully
      return NextResponse.json({ success: true, documents: [] });
    }
    return NextResponse.json({ success: true, documents: data || [] });
  } catch (err) {
    console.error('company-documents GET crash:', err);
    return NextResponse.json({ success: true, documents: [] });
  }
}

/**
 * POST /api/company-documents
 * Body: { name, doc_type: 'product'|'certificate'|'client', description?, file_url, file_name, content_type, storage_path }
 * The file itself is uploaded to the company-assets bucket client-side; this
 * route only registers the row.
 */
export async function POST(request: NextRequest) {
  const authToken = extractToken(request);
  if (!authToken) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const client = supabaseWithToken(authToken);
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  try {
    const { name, doc_type, description, file_url, file_name, content_type, storage_path } = await request.json();

    if (!name?.trim() || !file_url?.trim()) {
      return NextResponse.json({ success: false, error: 'Name and file URL are required' }, { status: 400 });
    }
    const validTypes = ['product', 'certificate', 'client'];
    const type = validTypes.includes(doc_type) ? doc_type : 'product';

    const { data, error } = await client
      .from('company_documents')
      .insert({
        user_id: user.id,
        name: name.trim(),
        doc_type: type,
        description: description?.trim() || null,
        file_url: file_url.trim(),
        file_name: file_name || null,
        content_type: content_type || null,
        storage_path: storage_path || null,
      })
      .select()
      .single();

    if (error) {
      console.error('company_documents insert error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true, document: data });
  } catch (err) {
    console.error('company-documents POST error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

/** PATCH /api/company-documents — rename a document */
export async function PATCH(request: NextRequest) {
  const authToken = extractToken(request);
  if (!authToken) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  const client = supabaseWithToken(authToken);
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  try {
    const { id, name } = await request.json();
    if (!id || !name?.trim()) return NextResponse.json({ success: false, error: 'Missing id or name' }, { status: 400 });
    const { error } = await client.from('company_documents').update({ name: name.trim() }).eq('id', id).eq('user_id', user.id);
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

/** DELETE /api/company-documents?id=XXX — also removes the storage file */
export async function DELETE(request: NextRequest) {
  const authToken = extractToken(request);
  if (!authToken) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const client = supabaseWithToken(authToken);
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });

  const { data: doc } = await client
    .from('company_documents')
    .select('id, storage_path')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!doc) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

  if (doc.storage_path) {
    await client.storage.from('company-assets').remove([doc.storage_path]);
  }

  const { error } = await client
    .from('company_documents')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
