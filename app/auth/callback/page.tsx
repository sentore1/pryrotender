'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

/**
 * Client-side OAuth callback handler.
 * The PKCE code verifier is stored in the browser (localStorage/sessionStorage)
 * by the Supabase client. We need to run exchangeCodeForSession here in the
 * browser so the verifier is available, then redirect to the dashboard.
 */
export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const handle = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const next = params.get('next') || '/dashboard';

        // getSession() will automatically exchange the code in the URL
        // using the stored PKCE code verifier
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error || !session) {
          // Try exchanging manually from the URL code param
          const code = params.get('code');
          if (code) {
            const { data, error: exErr } = await supabase.auth.exchangeCodeForSession(code);
            if (exErr || !data.session) {
              console.error('Exchange error:', exErr?.message);
              router.replace('/login?error=auth_failed');
              return;
            }
            document.cookie = `sb-access-token=${data.session.access_token}; path=/; max-age=604800`;
            await ensureProfile(data.session);
            router.replace(next);
            return;
          }
          router.replace('/login?error=auth_failed');
          return;
        }

        document.cookie = `sb-access-token=${session.access_token}; path=/; max-age=604800`;
        await ensureProfile(session);
        router.replace(next);
      } catch (err) {
        console.error('Auth callback error:', err);
        router.replace('/login?error=auth_failed');
      }
    };

    handle();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-600 border-t-transparent mx-auto mb-3" />
        <p className="text-sm text-gray-500">Signing you in…</p>
      </div>
    </div>
  );
}

async function ensureProfile(session: any) {
  const { data: existing } = await supabase
    .from('profiles')
    .select('id, subscription_status')
    .eq('id', session.user.id)
    .single();

  if (!existing) {
    // Brand-new user — create profile with a 30-day free trial
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + 30);

    await supabase.from('profiles').insert({
      id: session.user.id,
      email: session.user.email,
      company_name:
        session.user.user_metadata?.full_name ||
        session.user.email?.split('@')[0] ||
        'My Company',
      subscription_status: 'active',
      subscription_plan: 'trial',
      subscription_end: trialEnd.toISOString().split('T')[0],
      role: 'user',
    });
  }
  // Existing user — leave their subscription as-is
}
