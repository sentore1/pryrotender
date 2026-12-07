'use client';
import { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';

function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const plan = params.get('plan');

  const [mode, setMode] = useState<'login' | 'register'>(
    params.get('mode') === 'register' ? 'register' : 'login'
  );

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [company, setCompany]   = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [toast, setToast]       = useState<{ msg: string; type: 'info' | 'error' | 'success' } | null>(null);

  useEffect(() => { document.cookie = 'sb-access-token=; path=/; max-age=0'; }, []);

  // Handle OAuth hash fragment redirect (implicit flow fallback)
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.includes('access_token=')) return;
    // Let Supabase parse the hash and establish the session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.access_token) {
        document.cookie = `sb-access-token=${session.access_token}; path=/; max-age=604800`;
        // Ensure profile exists (first Google sign-in)
        const { data: existing } = await supabase.from('profiles').select('id,role').eq('id', session.user.id).single();
        if (!existing) {
          // Brand-new user — create profile with a 30-day free trial
          const trialEnd = new Date();
          trialEnd.setDate(trialEnd.getDate() + 30);
          await supabase.from('profiles').insert({
            id: session.user.id,
            email: session.user.email,
            company_name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'My Company',
            subscription_status: 'active',
            subscription_plan: 'trial',
            subscription_end: trialEnd.toISOString().split('T')[0],
            role: 'user',
          });
          router.replace('/dashboard');
        } else {
          router.replace(existing.role === 'admin' ? '/admin' : '/dashboard');
        }
      }
    });
  }, []);

  const showToast = (msg: string, type: 'info' | 'error' | 'success' = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const switchMode = (m: 'login' | 'register') => {
    setMode(m);
    setError('');
    setEmail('');
    setPassword('');
    setCompany('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) { setError('email'); return; }
    if (password.length < 6) { setError('password'); return; }
    setError(''); setLoading(true);
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) { showToast(err.message, 'error'); setLoading(false); return; }
    document.cookie = `sb-access-token=${data.session?.access_token}; path=/; max-age=604800`;
    // Fetch profile to check role AND current subscription status
    const { data: profile } = await supabase.from('profiles').select('role,subscription_status').eq('id', data.user!.id).single();
    if (profile?.role === 'admin') { router.push('/admin'); return; }
    // Only send to subscription flow if they don't already have an active plan
    if (plan && profile?.subscription_status !== 'active') {
      router.push(`/register?reason=subscription&plan=${plan}`); return;
    }
    const refTender = params.get('ref') || localStorage.getItem('pryro_ref_tender') || '';
    if (refTender) localStorage.removeItem('pryro_ref_tender');
    router.push(refTender ? `/dashboard?openTender=${refTender}` : '/dashboard');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) { setError('company'); return; }
    if (!email) { setError('email'); return; }
    if (password.length < 6) { setError('password'); return; }
    setError(''); setLoading(true);

    const confirmRedirect = `${window.location.origin}/register?step=payment&plan=${plan || 'monthly'}`;
    const { data, error: err } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: confirmRedirect },
    });
    if (err) { showToast(err.message, 'error'); setLoading(false); return; }
    if (data.user) {
      await supabase.from('profiles').upsert({ id: data.user.id, email, company_name: company });
      if (data.session?.access_token) {
        // Auto-confirmed — activate 30-day free trial
        const trialEnd = new Date();
        trialEnd.setDate(trialEnd.getDate() + 30);
        await supabase.from('profiles').update({
          subscription_status: 'active',
          subscription_plan: 'trial',
          subscription_end: trialEnd.toISOString().split('T')[0],
        }).eq('id', data.user.id);
        document.cookie = `sb-access-token=${data.session.access_token}; path=/; max-age=3600`;
        router.push(`/register?step=payment&plan=${plan || 'monthly'}`);
      } else {
        showToast('Check your email to confirm your account', 'success');
      }
    }
    setLoading(false);
  };

  const handleForgotPassword = async () => {
    if (!email) { showToast('Enter your email first', 'error'); return; }
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (resetErr) { showToast(resetErr.message, 'error'); return; }
    showToast('Password reset link sent — check your inbox', 'success');
  };

  const handleGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
    });
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-between px-4 py-8 sm:py-12"
      style={{ backgroundColor: '#FAFAFB', color: '#0F172A', fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif', WebkitFontSmoothing: 'antialiased' }}
    >
      {/* Header */}
      <header className="w-full max-w-[400px] mx-auto flex items-center justify-between mb-6">
        <Link href="/" className="inline-flex items-center gap-2 focus:outline-none group" aria-label="pryro home">
          <Image src="/logo.png" alt="pryro" width={72} height={24} className="object-contain" />
        </Link>
        <div className="inline-flex items-center bg-slate-200/60 p-0.5 rounded border border-slate-200/80 text-xs font-medium">
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`px-2.5 py-1 rounded transition-all ${mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`px-2.5 py-1 rounded transition-all ${mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
          >
            Sign in
          </button>
        </div>
      </header>

      {/* Card */}
      <main className="w-full max-w-[400px] mx-auto my-auto">
        <div
          className="bg-white border border-slate-200/80 rounded p-6 sm:p-8"
          style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.03), 0 8px 24px -4px rgba(0,0,0,0.04)' }}
        >
          {/* Heading */}
          <div className="mb-6">
            <h1 className="text-[21px] font-semibold tracking-[-0.02em] text-slate-900 leading-tight">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="mt-1.5 text-[13.5px] text-slate-500 leading-relaxed">
              {mode === 'login' ? 'Sign in to your pryro account' : 'Start finding and winning tenders today'}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="space-y-4" noValidate>

            {/* Company Name — register only */}
            {mode === 'register' && (
              <div>
                <label htmlFor="company" className="block text-[12.5px] font-medium text-slate-700 mb-1.5">
                  Company Name
                </label>
                <input
                  id="company"
                  type="text"
                  value={company}
                  onChange={e => setCompany(e.target.value)}
                  placeholder="Your Company Ltd"
                  autoComplete="organization"
                  className="w-full h-10 px-3.5 rounded bg-white border text-[14px] text-slate-900 placeholder:text-slate-400 transition-all"
                  style={{ borderColor: error === 'company' ? '#F43F5E' : '#E2E8F0', outline: 'none' }}
                  onFocus={e => { e.target.style.borderColor = '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
                  onBlur={e => { e.target.style.borderColor = error === 'company' ? '#F43F5E' : '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
                />
                {error === 'company' && <p className="mt-1 text-[11.5px] text-rose-500">Please enter your company name.</p>}
              </div>
            )}

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-[12.5px] font-medium text-slate-700 mb-1.5">
                Work Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="name@company.rw"
                autoComplete="email"
                required
                className="w-full h-10 px-3.5 rounded bg-white border text-[14px] text-slate-900 placeholder:text-slate-400 transition-all"
                style={{ borderColor: error === 'email' ? '#F43F5E' : '#E2E8F0', outline: 'none' }}
                onFocus={e => { e.target.style.borderColor = '#E2E8F0'; e.target.style.boxShadow = 'none'; e.target.style.backgroundColor = '#fff'; }}
                onBlur={e => { e.target.style.borderColor = error === 'email' ? '#F43F5E' : '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
              />
              {error === 'email' && <p className="mt-1 text-[11.5px] text-rose-500">Please enter a valid email address.</p>}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-[12.5px] font-medium text-slate-700">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[12px] font-medium text-slate-500 hover:text-[#0080FF] transition-colors"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  className="w-full h-10 pl-3.5 pr-10 rounded bg-white border text-[14px] text-slate-900 placeholder:text-slate-400 transition-all"
                  style={{ borderColor: error === 'password' ? '#F43F5E' : '#E2E8F0', outline: 'none' }}
                  onFocus={e => { e.target.style.borderColor = '#E2E8F0'; e.target.style.boxShadow = 'none'; e.target.style.backgroundColor = '#fff'; }}
                  onBlur={e => { e.target.style.borderColor = error === 'password' ? '#F43F5E' : '#E2E8F0'; e.target.style.boxShadow = 'none'; }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPw ? (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </button>
              </div>
              {error === 'password' && (
                <p className="mt-1 text-[11.5px] text-rose-500">Password must be at least 6 characters.</p>
              )}
            </div>

            {/* Submit */}
            <div className="pt-1.5">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded text-white text-[14px] font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-60 active:scale-[0.995]"
                style={{ backgroundColor: loading ? '#0066CC' : '#0080FF' }}
                onMouseEnter={e => { if (!loading) (e.target as HTMLButtonElement).style.backgroundColor = '#006EE0'; }}
                onMouseLeave={e => { if (!loading) (e.target as HTMLButtonElement).style.backgroundColor = '#0080FF'; }}
              >
                <span>{loading ? (mode === 'login' ? 'Signing in…' : 'Creating account…') : (mode === 'login' ? 'Sign In' : 'Create Account')}</span>
                {loading && (
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
              </button>
            </div>
          </form>

          {/* Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-100" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-white px-2.5 text-slate-400">or</span>
            </div>
          </div>

          {/* Google SSO */}
          <button
            type="button"
            onClick={handleGoogle}
            className="w-full h-10 rounded bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[13.5px] font-medium transition-colors flex items-center justify-center gap-2.5"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"/>
              <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.24 24 12 24Z"/>
              <path fill="#FBBC05" d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.02C.37 7.47 0 8.91 0 10.44s.37 2.97 1.02 4.26l4.01-3.14Z"/>
              <path fill="#EA4335" d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.02 6.82l4.01 3.14c.98-2.94 3.73-5.21 6.97-5.21Z"/>
            </svg>
            <span>Continue with Google</span>
          </button>
        </div>

        {/* Footer toggle */}
        <p className="mt-6 text-center text-[13.5px] text-slate-500">
          {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            className="ml-0.5 font-medium transition-colors"
            style={{ color: '#0080FF' }}
          >
            {mode === 'login' ? 'Create one' : 'Sign in'}
          </button>
        </p>
      </main>

      {/* Legal footer */}
      <footer className="w-full max-w-[400px] mx-auto mt-8 text-center">
        <p className="text-[11.5px] text-slate-400">
          By continuing, you agree to pryro&apos;s{' '}
          <Link href="/terms" className="underline decoration-slate-300 hover:text-slate-600">Terms</Link>{' '}
          &amp;{' '}
          <Link href="/privacy" className="underline decoration-slate-300 hover:text-slate-600">Privacy Policy</Link>.
        </p>
      </footer>

      {/* Toast */}
      <div
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-200"
        style={{ opacity: toast ? 1 : 0, transform: `translateX(-50%) translateY(${toast ? 0 : 8}px)` }}
      >
        {toast && (
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded bg-slate-900 text-white text-[13px] font-medium shadow-lg">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: toast.type === 'error' ? '#F87171' : toast.type === 'success' ? '#34D399' : '#60A5FA' }}
            />
            <span>{toast.msg}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
