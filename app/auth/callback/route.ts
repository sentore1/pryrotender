import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || 'https://tender.pryro.com';
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=no_code`);
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.session) {
    console.error('Auth callback error:', error?.message, error?.status, 'code:', code?.slice(0, 20));
    return NextResponse.redirect(`${origin}/login?error=auth_failed&reason=${encodeURIComponent(error?.message || 'no_session')}`);
  }

  // Set the session cookie
  const response = NextResponse.redirect(`${origin}${next}`);
  response.cookies.set('sb-access-token', data.session.access_token, {
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });

  // Auto-create profile if first Google login
  if (data.user) {
    const adminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: existing } = await adminClient
      .from('profiles')
      .select('id')
      .eq('id', data.user.id)
      .single();

    if (!existing) {
      await adminClient.from('profiles').insert({
        id: data.user.id,
        email: data.user.email,
        company_name: data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'My Company',
        subscription_status: 'inactive',
        role: 'user',
      });
    }
  }

  return response;
}
