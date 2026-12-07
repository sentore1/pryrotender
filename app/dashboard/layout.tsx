'use client';
import { useEffect, useState, Suspense } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import OnboardingTour from '@/components/OnboardingTour';
import AnalyticsTracker from '@/components/AnalyticsTracker';

const DEFAULT_NAV_ITEMS = [
  { label: 'All Tenders',    cat: '',                                   count: 264, icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
  ) },
  { label: 'IT & Technology', cat: 'IT Technology Software',            count: 84,  icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>
  ) },
  { label: 'Construction',   cat: 'Construction Infrastructure Building', count: 52, icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M2 20h20M4 20V10l8-7 8 7v10M9 20v-5h6v5"/></svg>
  ) },
  { label: 'Medical',        cat: 'Medical Healthcare Hospital',         count: 31, icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2a4 4 0 014 4v1h1a4 4 0 010 8h-1v1a4 4 0 01-8 0v-1H7a4 4 0 010-8h1V6a4 4 0 014-4z"/><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v8M8 12h8"/></svg>
  ) },
  { label: 'Consultancy',    cat: 'Consultancy Consulting Services',     count: 44, icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path strokeLinecap="round" strokeLinejoin="round" d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/></svg>
  ) },
  { label: 'Goods & Supply', cat: 'Goods Supply Equipment',             count: 35, icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>
  ) },
  { label: 'Software',       cat: 'software',                           count: 18, icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
  ) },
];

const TOOL_ITEMS = [
  { label: 'Tender Feed',      href: '/dashboard',              icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10l6 6v8a2 2 0 01-2 2z"/><polyline points="17 2 17 8 23 8"/></svg>
  ) },
  { label: 'Analyse Tender',   href: '/dashboard/analyse',      icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
  ) },
  { label: 'My Proposals',     href: '/dashboard/proposals',    icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
  ) },
  { label: 'Form Filler',      href: '/dashboard/form-filler',  icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
  ) },
  { label: 'Supplier Quotes',  href: '/dashboard/supplier-quotes', icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0"/></svg>
  ) },
  { label: 'Supplier Directory', href: '/dashboard/supplier-directory', icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="7" r="4"/><path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-2a4 4 0 014-4h4a4 4 0 014 4v2"/><path strokeLinecap="round" strokeLinejoin="round" d="M16 3.13a4 4 0 010 7.75M21 21v-2a4 4 0 00-3-3.87"/></svg>
  ) },
  { label: 'Custom Proposal',  href: '/dashboard?custom=1',     icon: (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
  ) },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </Suspense>
  );
}

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [profile, setProfile] = useState<any>(null);
  const [activeNav, setActiveNav] = useState('');
  const [navItems, setNavItems] = useState<typeof DEFAULT_NAV_ITEMS>(DEFAULT_NAV_ITEMS);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [unreadQuotes, setUnreadQuotes] = useState(0);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      if (!session) { router.push('/login'); return; }
      document.cookie = `sb-access-token=${session.access_token}; path=/; max-age=604800`;
      setAuthChecked(true);
      supabase.from('profiles').select('*').eq('id', session.user.id).single().then(({ data: p }) => {
        setProfile(p);
        if (p?.sidebar_categories?.length) {
          const custom = p.sidebar_categories as string[];
          const items = custom.map((cat: string) => {
            const found = DEFAULT_NAV_ITEMS.find(n => n.cat === cat);
            return found || { label: cat, cat, count: 0, icon: null };
          });
          setNavItems([DEFAULT_NAV_ITEMS[0], ...items] as typeof DEFAULT_NAV_ITEMS);
        }
      });
      // Load unread (submitted) quote count for bell badge on avatar
      supabase
        .from('supplier_quote_requests')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
        .eq('status', 'submitted')
        .then(({ count }) => setUnreadQuotes(count || 0));
    });
    return () => subscription.unsubscribe();
  }, []);

  // ⌘K / Ctrl+K global shortcut → focus search input
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const el = document.getElementById('globalSearchInput') as HTMLInputElement | null;
        if (el) { el.focus(); el.select(); }
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    document.cookie.split(';').forEach(c => {
      const name = c.trim().split('=')[0];
      if (name.startsWith('sb-')) document.cookie = `${name}=; path=/; max-age=0`;
    });
    router.refresh();
    router.replace('/login');
  };

  const handleNavClick = (cat: string) => {
    setActiveNav(cat);
    setSidebarOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set('category', cat);
    router.push('/dashboard?' + url.searchParams.toString());
  };

  const isToolActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname === href || pathname.startsWith(href + '/');
  };

  const NavRailContent = () => (
    <div className="flex flex-col h-full gap-3">
      {/* Brand Header Tile */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] px-3.5 py-3 flex items-center justify-between shrink-0" style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <img src="/logo.png" alt="pryro" className="h-6 w-auto object-contain transition-opacity group-hover:opacity-80" />
          <span className="font-bold text-[17px] tracking-[-0.03em] text-[#94A3B8]">pryro tender</span>
        </Link>
        <button
          onClick={() => {
            const el = document.getElementById('globalSearchInput') as HTMLInputElement | null;
            if (el) { el.focus(); el.select(); }
          }}
          className="flex items-center gap-1.5 text-[11px] font-mono text-[#475569] bg-[#F5F7FA] hover:bg-[#F1F5F9] border border-[#E2E8F0] px-2 py-1 rounded-lg transition cursor-pointer"
        >
          <span>⌘K</span>
        </button>
      </div>

      {/* Nav Module Tile */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-3 flex-1 flex flex-col justify-between overflow-y-auto" style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
        <div>
          {/* Categories */}
          <div className="mb-4">
            <div className="px-2.5 mb-2 flex items-center justify-between">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">Categories</span>
              <span className="font-mono text-[10.5px] text-[#94A3B8]">264</span>
            </div>
            <nav className="space-y-0.5">
              {navItems.map((item, idx) => {
                const active = activeNav === item.cat && pathname === '/dashboard';
                return (
                  <button
                    key={item.cat}
                    data-tour={idx === 0 ? 'nav-tenders' : undefined}
                    onClick={() => handleNavClick(item.cat)}
                    className={`relative w-full flex items-center justify-between px-2.5 py-2 rounded-2xl text-[13px] transition-all ${
                      active
                        ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F5F7FA] font-medium'
                    }`}
                  >
                    {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#0066FF]" />}
                    <span className={`flex items-center gap-2.5 truncate pl-1 ${active ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                      {'icon' in item ? (item as any).icon : null}
                      <span className={active ? 'text-[#0F172A]' : 'text-[#475569]'}>{item.label}</span>
                    </span>
                    <span className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md tabular-nums shrink-0 ${
                      active ? 'bg-white text-[#0F172A] border border-[#E2E8F0] font-semibold' : 'text-[#94A3B8]'
                    }`}>
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="h-px bg-[#E2E8F0] my-3" />

          {/* Tools */}
          <div>
            <div className="px-2.5 mb-2">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#94A3B8]">Tools</span>
            </div>
            <nav className="space-y-0.5">
              {TOOL_ITEMS.map(tool => {
                const active = isToolActive(tool.href);
                return (
                  <Link
                    key={tool.label}
                    data-tour={tool.label === 'Analyse Tender' ? 'nav-analyse' : tool.label === 'My Proposals' ? 'nav-proposals' : tool.label === 'Form Filler' ? 'nav-form-filler' : tool.label === 'Custom Proposal' ? 'nav-custom' : undefined}
                    href={tool.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-2xl text-[13px] transition-all ${
                      active
                        ? 'bg-[#F1F5F9] text-[#0F172A] font-semibold'
                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F5F7FA] font-medium'
                    }`}
                  >
                    {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#0066FF]" />}
                    <span className={`pl-1 shrink-0 ${active ? 'text-[#475569]' : 'text-[#94A3B8]'}`}>
                      {tool.icon}
                    </span>
                    <span className="truncate">{tool.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* RPPA Sync Footer */}
        <div className="mt-4 pt-3 border-t border-[#E2E8F0] px-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#475569] flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#0066FF]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 010 8.49m-8.48-.01a6 6 0 010-8.49m11.31-2.82a10 10 0 010 14.14m-14.14 0a10 10 0 010-14.14"/>
              </svg>
              RPPA &amp; Media Sync
            </span>
            <span className="font-mono text-[#94A3B8] tabular-nums">16:30</span>
          </div>
        </div>
      </div>

      {/* Profile / Workspace Tile */}
      {profile && (
        <div className="relative shrink-0">
          {profileOpen && (
            <div
              className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-2xl border border-[#E2E8F0] p-1.5 z-40"
              style={{ boxShadow: '0 8px 24px -4px rgba(15,23,42,0.08), 0 2px 6px -1px rgba(15,23,42,0.04)' }}
            >
              <div className="px-2.5 py-1.5 border-b border-[#E2E8F0] mb-1">
                <p className="text-[11px] font-semibold text-[#0F172A]">{profile.company_name || 'My Company'}</p>
                <p className="font-mono text-[10.5px] text-[#475569]">{profile.email}</p>
              </div>
              <Link href="/settings" onClick={() => setProfileOpen(false)}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-2xl text-[12px] font-medium text-[#0F172A] hover:bg-[#EBF4FF] hover:text-[#0083FF] transition">
                Settings
              </Link>
              <button onClick={handleLogout}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-2xl text-[12px] font-medium text-[#0F172A] hover:bg-red-50 hover:text-red-600 transition">
                Logout
              </button>
            </div>
          )}
          <button
            data-tour="profile-widget"
            onClick={() => setProfileOpen(o => !o)}
            className="w-full bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-[#F5F7FA] px-3.5 py-3 flex items-center justify-between text-left transition"
            style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative">
                <div className="w-8 h-8 rounded-full bg-[#0083FF] text-white font-bold text-xs flex items-center justify-center">
                  {(profile.company_name || profile.email || '?')[0].toUpperCase()}
                </div>
                {unreadQuotes > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                    {unreadQuotes > 9 ? '9+' : unreadQuotes}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-[13px] text-[#0F172A] truncate leading-tight">
                  {profile.company_name || 'My Company'}
                </p>
                <p className="text-[11px] text-[#475569] truncate mt-0.5">
                  {profile.subscription_status === 'active'
                    ? (profile.subscription_plan === 'trial' ? 'Trial' : 'Pro')
                    : 'Free'} · Kigali, RW
                </p>
              </div>
            </div>
            <span className="text-[#94A3B8] text-sm shrink-0 tracking-widest">···</span>
          </button>
        </div>
      )}
    </div>
  );

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA]">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#0066FF] border-t-transparent" />
      </div>
    );
  }

  return (
    <>
      <AnalyticsTracker userId={profile?.id ?? null} isAdmin={profile?.role === 'admin'} />
      <div
        className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col"
        style={{ background: '#F5F7FA', color: '#0F172A', fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}
      >
        {/* Mobile Header */}
        <div className="lg:hidden bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="pryro" className="h-5 w-auto object-contain" />
            <span className="font-bold text-[16px] tracking-[-0.03em] text-[#94A3B8]">pryro tender</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard/supplier-quotes" className="relative p-2 rounded-2xl border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:bg-[#F5F7FA] transition">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
              {unreadQuotes > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{unreadQuotes > 9 ? '9+' : unreadQuotes}</span>
              )}
            </Link>
            <button onClick={() => setSidebarOpen(o => !o)} className="p-2 rounded-2xl border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A] hover:bg-[#F5F7FA] transition">
              ☰
            </button>
          </div>
        </div>

        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-[#0F172A]/25 backdrop-blur-[1px]" onClick={() => setSidebarOpen(false)} />
            <aside className="absolute left-0 top-0 h-full w-72 bg-[#F5F7FA] p-3 flex flex-col gap-3 shadow-2xl z-50 overflow-y-auto">
              <NavRailContent />
            </aside>
          </div>
        )}

        {/* Main Bento Grid */}
        <div className="flex-1 max-w-[1800px] w-full mx-auto p-3 grid grid-cols-1 lg:grid-cols-[256px_1fr] gap-3 lg:h-full overflow-y-auto lg:overflow-hidden">
          {/* Left Nav Rail — desktop only */}
          <aside className="hidden lg:flex flex-col gap-3 h-full overflow-y-auto shrink-0">
            <NavRailContent />
          </aside>

          {/* Right content column */}
          <div className="flex flex-col gap-3 lg:h-full lg:overflow-hidden min-w-0">
            {/* Subscription Banner */}
            {profile && profile.role !== 'admin' && (() => {
              const isActive = profile.subscription_status === 'active';
              const isTrial  = isActive && profile.subscription_plan === 'trial';
              const daysLeft = isTrial && profile.subscription_end
                ? Math.max(0, Math.ceil((new Date(profile.subscription_end).getTime() - Date.now()) / 86400000))
                : null;
              const trialExpired = !isActive && profile.subscription_plan === 'trial';

              if (isTrial) return (
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-2xl shrink-0">
                  <p className="text-xs text-blue-800 font-medium">
                    🎉 Free Trial — <strong>{daysLeft} day{daysLeft === 1 ? '' : 's'}</strong> remaining. Upgrade anytime to keep access.
                  </p>
                  <Link href="/register?plan=monthly"
                    className="text-xs font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] px-3 py-1.5 rounded-2xl shrink-0 transition-colors">
                    Upgrade
                  </Link>
                </div>
              );

              if (trialExpired) return (
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-red-50 border border-red-200 rounded-2xl shrink-0">
                  <p className="text-xs text-red-800 font-medium">
                    Your free trial has ended. Subscribe to continue accessing all tenders and AI proposals.
                  </p>
                  <Link href="/register?plan=monthly"
                    className="text-xs font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] px-3 py-1.5 rounded-2xl shrink-0 transition-colors">
                    Subscribe Now
                  </Link>
                </div>
              );

              if (!isActive) return (
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-2xl shrink-0">
                  <p className="text-xs text-amber-800 font-medium">Your subscription is inactive. Upgrade to access all tenders.</p>
                  <Link href="/register?plan=monthly"
                    className="text-xs font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] px-3 py-1.5 rounded-2xl shrink-0 transition-colors">
                    Subscribe Now
                  </Link>
                </div>
              );

              return null;
            })()}
            {children}
          </div>
        </div>
      </div>
      <OnboardingTour />
    </>
  );
}
