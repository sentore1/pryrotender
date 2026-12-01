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

/** GET /api/pricing-categories — list the user's custom pricing categories */
export async function GET(request: NextRequest) {
  const authToken = extractToken(request);
  if (!authToken) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const client = supabaseWithToken(authToken);
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await client
    .from('pricing_categories')
    .select('*')
    .eq('user_id', user.id)
    .order('name');

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, categories: data || [] });
}

/** POST /api/pricing-categories — create or update { id?, name, default_margin_pct } */
export async function POST(request: NextRequest) {
  const authToken = extractToken(request);
  if (!authToken) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const client = supabaseWithToken(authToken);
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  try {
    const { id, name, default_margin_pct } = await request.json();
    if (!name?.trim()) return NextResponse.json({ success: false, error: 'Category name is required' }, { status: 400 });

    const row: Record<string, any> = {
      user_id: user.id,
      name: name.trim(),
      default_margin_pct: Number(default_margin_pct) || 0,
    };
    if (id) row.id = id;

    const { data, error } = await client
      .from('pricing_categories')
      .upsert(row, { onConflict: 'user_id,name' })
      .select()
      .single();

    if (error) {
      console.error('pricing_categories upsert error:', error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: true, category: data });
  } catch (err) {
    console.error('pricing-categories POST error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

/** DELETE /api/pricing-categories?id=XXX */
export async function DELETE(request: NextRequest) {
  const authToken = extractToken(request);
  if (!authToken) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const client = supabaseWithToken(authToken);
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });

  const { error } = await client
    .from('pricing_categories')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
