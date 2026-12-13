'use client';

/**
 * LandingTendersBrowser
 * Bento grid tender browser for the landing page.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  Search, Settings2, Sparkles, MapPin, Flame, Clock, Calendar,
  X, RotateCcw, Radio, ChevronLeft, ChevronRight, Layers,
  Code2, HardHat, Briefcase, Package, Stethoscope, Heart,
  ArrowRight, Cpu, Bell, Trophy, Zap,
} from 'lucide-react';
import { getTenderStatus, formatDeadline } from '@/lib/seo';
import SidebarPricing from '@/components/SidebarPricing';

// ─── Types ────────────────────────────────────────────────────────────────────

interface TenderRow {
  id: string;
  slug: string | null;
  title: string;
  organization: string | null;
  category: string | null;
  location: string | null;
  deadline: string | null;
  source: string | null;
  status: string | null;
  first_seen_at: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const SOURCES: { key: string; label: string }[] = [
  { key: 'Job in Rwanda',  label: 'JobInRW'      },
  { key: 'Umucyo (Gov)',   label: 'Umucyo'       },
  { key: 'New Times Jobs', label: 'New Times'    },
  { key: 'ImvahoNshya',   label: 'ImvahoNshya'  },
];

const PORTAL_SOURCES: { val: string; label: string }[] = [
  { val: '',               label: 'All Portals'    },
  { val: 'Umucyo (Gov)',   label: 'Umucyo'         },
  { val: 'Job in Rwanda',  label: 'Job in Rwanda'  },
  { val: 'ImvahoNshya',   label: 'ImvahoNshya'    },
  { val: 'New Times Jobs', label: 'New Times Jobs' },
];

const CATEGORIES: { slug: string; label: string; Icon: React.ElementType; count: number }[] = [
  { slug: '',                label: 'All Tenders',    Icon: Layers,      count: 476 },
  { slug: 'ict-software',    label: 'Software & ICT', Icon: Code2,       count: 64  },
  { slug: 'construction',    label: 'Construction',   Icon: HardHat,     count: 118 },
  { slug: 'consultancy',     label: 'Consultancy',    Icon: Briefcase,   count: 92  },
  { slug: 'goods-supply',    label: 'Goods & Supply', Icon: Package,     count: 134 },
  { slug: 'medical-health',  label: 'Medical',        Icon: Stethoscope, count: 41  },
  { slug: 'ngo-development', label: 'NGO',            Icon: Heart,       count: 27  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string | null): string {
  if (!name) return '??';
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function getAvatarTone(index: number): string {
  const tones = [
    'bg-sky-100 text-sky-700',
    'bg-indigo-100 text-indigo-700',
    'bg-amber-100 text-amber-700',
    'bg-emerald-100 text-emerald-700',
    'bg-rose-100 text-rose-700',
    'bg-violet-100 text-violet-700',
    'bg-teal-100 text-teal-700',
    'bg-cyan-100 text-cyan-700',
    'bg-blue-100 text-blue-700',
  ];
  return tones[index % tones.length];
}

function getSourceBadgeStyle(source: string | null): string {
  if (!source) return 'bg-gray-100 text-gray-600';
  if (source.includes('Umucyo')) return 'bg-gray-100 text-gray-700';
  if (source.includes('Job in Rwanda')) return 'bg-gray-100 text-gray-700';
  return 'bg-gray-100 text-gray-600';
}

function getUrgency(deadline: string | null, status?: string): 'urgent' | 'soon' | 'normal' | 'expired' {
  if (!deadline) return 'normal';
  if (status && status.toLowerCase() !== 'open') return 'expired';
  const now = new Date();
  const due = new Date(deadline);
  const daysLeft = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return 'normal';
  if (daysLeft <= 5) return 'urgent';
  if (daysLeft <= 14) return 'soon';
  return 'normal';
}

function getDaysLeftLabel(deadline: string | null, status?: string): string {
  if (!deadline) return 'No deadline';
  if (status && status.toLowerCase() !== 'open') return 'Closed';
  const now = new Date();
  const due = new Date(deadline);
  const daysLeft = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return 'Open';
  if (daysLeft === 0) return 'Due today';
  if (daysLeft === 1) return '1 day left';
  return `${daysLeft} days left`;
}

function getDeadlineStyle(urgency: string): { pill: string; Icon: React.ElementType } {
  if (urgency === 'urgent')  return { pill: 'bg-amber-500 text-white',   Icon: Flame    };
  if (urgency === 'soon')    return { pill: 'bg-blue-500 text-white',      Icon: Clock    };
  if (urgency === 'expired') return { pill: 'bg-red-500 text-white',        Icon: X        };
  return                            { pill: 'bg-gray-100 text-gray-600',   Icon: Calendar };
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className={`bg-white rounded-[7px] p-5 animate-pulse${i === 0 ? ' md:col-span-2' : ''}`}
        >
          <div className="h-3 w-20 bg-slate-100 rounded-[4px] mb-4" />
          <div className="h-5 w-full bg-slate-100 rounded-[4px] mb-2" />
          <div className="h-5 w-3/4 bg-slate-100 rounded-[4px] mb-5" />
          <div className="grid grid-cols-3 gap-3">
            <div className="h-14 bg-slate-100 rounded-[7px]" />
            <div className="h-14 bg-slate-100 rounded-[7px]" />
            <div className="h-14 bg-slate-100 rounded-[7px]" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Featured (spotlight) card — full 2-col width ─────────────────────────────

function FeaturedTenderCard({ row, index }: { row: TenderRow; index: number }) {
  const urgency = getUrgency(row.deadline, row.status ?? undefined);
  const { pill, Icon: DeadlineIcon } = getDeadlineStyle(urgency);
  const sourceBadge = getSourceBadgeStyle(row.source);
  const initials = getInitials(row.organization);
  const avatarTone = getAvatarTone(index);
  const daysLabel = getDaysLeftLabel(row.deadline, row.status ?? undefined);
  const formatted = formatDeadline(row.deadline ?? 'Not specified');

  return (
    <Link href="/dashboard" className="block md:col-span-2">
      <article className="group md:col-span-2 relative bg-white rounded-[7px] p-5 sm:p-6 shadow-[0_2px_8px_rgba(15,23,42,0.08),0_8px_24px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_4px_20px_rgba(15,23,42,0.12),0_12px_32px_-4px_rgba(15,23,42,0.08)] transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer">
        <div>
          {/* Top meta row */}
          <div className="relative flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase bg-emerald-500 text-white px-2.5 py-0.5 rounded-[5px]">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                OPEN
              </span>
              {row.category && (
                <span className="inline-flex items-center text-xs font-medium bg-gray-100 text-gray-700 px-2.5 py-0.5 rounded-[5px]">
                  {row.category}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-blue-600 text-white px-2.5 py-0.5 rounded-[5px]">
                <Sparkles className="w-3 h-3" /> Spotlight Opportunity
              </span>
            </div>
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-[5px] ${sourceBadge}`}>
              {row.source}
            </span>
          </div>

          {/* Title */}
          <h2 className="relative font-bold text-lg sm:text-[19px] leading-snug tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors mb-4">
            {row.title}
          </h2>

          {/* Micro-bento tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-5">
            <div className="bg-slate-50 rounded-[7px] px-3.5 py-2.5 flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-[4px] bg-gray-100 flex items-center justify-center shrink-0">
                <span className="text-[10px] font-bold text-gray-900">{getInitials(row.organization)}</span>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Procuring Entity</div>
                <div className="text-xs font-semibold text-slate-800 truncate">{row.organization ?? 'Not specified'}</div>
              </div>
            </div>
            <div className="bg-slate-50 rounded-[7px] px-3.5 py-2.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[7px] bg-white flex items-center justify-center text-slate-500 shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Location</div>
                <div className="text-xs font-semibold text-slate-800 truncate">{row.location ?? 'Rwanda'}</div>
              </div>
            </div>
            <div className="bg-slate-50 rounded-[7px] px-3.5 py-2.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[7px] bg-white flex items-center justify-center text-slate-500 shrink-0">
                <Cpu className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">AI Readiness</div>
                <div className="text-xs font-bold text-slate-700 truncate">Instant Proposal Ready</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer dock */}
        <div className="bg-slate-50 border border-slate-200 rounded-[7px] p-3 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-[5px] ${pill}`}>
              <DeadlineIcon className="w-3.5 h-3.5" /> {daysLabel}
            </span>
            <div className="text-xs">
              <span className="text-slate-400">Deadline:</span>
              <span className="font-semibold text-slate-800 ml-1">{formatted}</span>
            </div>
          </div>
          <div className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 hover:-translate-y-0.5 text-white text-xs font-semibold px-4 py-2.5 rounded-[7px] transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Generate Proposal
          </div>
        </div>
      </article>
    </Link>
  );
}

// ─── Compact card ─────────────────────────────────────────────────────────────

function CompactTenderCard({ row, index }: { row: TenderRow; index: number }) {
  const urgency = getUrgency(row.deadline, row.status ?? undefined);
  const { pill, Icon: DeadlineIcon } = getDeadlineStyle(urgency);
  const sourceBadge = getSourceBadgeStyle(row.source);
  const initials = getInitials(row.organization);
  const avatarTone = getAvatarTone(index);
  const daysLabel = getDaysLeftLabel(row.deadline, row.status ?? undefined);
  const formatted = formatDeadline(row.deadline ?? 'Not specified');

  return (
    <Link href="/dashboard" className="block">
      <article className="group bg-white rounded-[7px] p-5 shadow-[0_2px_8px_rgba(15,23,42,0.08),0_8px_24px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_4px_20px_rgba(15,23,42,0.12),0_12px_32px_-4px_rgba(15,23,42,0.08)] transition-all duration-300 flex flex-col justify-between cursor-pointer">
        <div>
          {/* Header strip */}
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wide uppercase bg-emerald-500 text-white px-2 py-0.5 rounded-[5px] shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> OPEN
              </span>
              {row.category && (
                <span className="text-[11px] font-medium bg-gray-100 text-gray-700 px-2.5 py-0.5 rounded-[5px] truncate">
                  {row.category}
                </span>
              )}
            </div>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-[5px] shrink-0 ${sourceBadge}`}>
              {row.source}
            </span>
          </div>

          {/* Title */}
          <h3 className="font-bold text-[15px] leading-snug tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 mb-3.5">
            {row.title}
          </h3>

          {/* Inset metadata box */}
          <div className="bg-slate-50 rounded-[7px] p-3 mb-4 space-y-2" style={{ boxShadow: '0 -1px 3px rgba(15,23,42,0.08), 0 1px 2px rgba(15,23,42,0.08)' }}>
            {/* Org + location */}
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-[4px] bg-gray-100 flex items-center justify-center shrink-0">
                <span className="text-[10px] font-bold text-gray-900">{getInitials(row.organization)}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-800 truncate">{row.organization ?? 'Not specified'}</div>
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  {row.location ?? 'Rwanda'}
                </div>
              </div>
            </div>
            {/* Category + deadline row */}
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">Category</div>
                <div className="text-slate-700 font-medium truncate">{row.category ?? 'General'}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">Deadline</div>
                <div className="text-slate-700 font-medium truncate">{formatted}</div>
              </div>
            </div>
            {/* AI Ready badge */}
            <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Source: {row.source ?? '—'}</span>
              <span className="inline-flex items-center gap-1 font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-[5px] shrink-0">
                AI Ready
              </span>
            </div>
          </div>
        </div>

        {/* Footer dock */}
        <div className="bg-slate-50 rounded-[7px] p-2.5 sm:px-3 flex items-center justify-between gap-2" style={{ boxShadow: '0 -1px 3px rgba(15,23,42,0.08), 0 1px 2px rgba(15,23,42,0.08)' }}>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-slate-800 truncate">{formatted}</div>
            <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-[5px] mt-0.5 ${pill}`}>
              <DeadlineIcon className="w-2.5 h-2.5" /> {daysLabel}
            </span>
          </div>
          <div className="shrink-0 inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2 px-3 rounded-[7px] transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Generate
          </div>
        </div>
      </article>
    </Link>
  );
}

// ─── Mid-feed market pulse banner ─────────────────────────────────────────────

function MarketPulseBanner() {
  return (
    <div className="md:col-span-2 relative overflow-hidden rounded-[7px] bg-blue-600 border border-blue-700 p-5 sm:px-6 sm:py-5 text-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="relative flex items-start sm:items-center gap-3.5">
        <Bell className="w-7 h-7 text-white shrink-0" />
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/90">Rwanda Procurement Pulse</span>
            <span className="text-[10px] font-semibold bg-white/20 text-white px-2 py-0.5 rounded-[5px]">+38 New Today</span>
          </div>
          <p className="font-bold text-sm sm:text-base text-white">
            Have a tender PDF from Umucyo or a private RFP? Let Pryro AI draft your compliance matrix &amp; bid.
          </p>
        </div>
      </div>
      <Link
        href="/dashboard"
        className="relative shrink-0 inline-flex items-center justify-center gap-2 bg-white hover:bg-blue-50 text-blue-600 text-xs font-bold px-4 py-2.5 rounded-[7px] shadow-sm transition"
      >
        <Sparkles className="w-3.5 h-3.5" />
        Analyze Tender PDF
      </Link>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function LandingTendersBrowser() {
  const [source, setSource] = useState('');
  const [portalOpen, setPortalOpen] = useState(false);
  const portalRef = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [rows, setRows] = useState<TenderRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!portalOpen) return;
    const handler = (e: MouseEvent) => {
      if (!portalRef.current?.contains(e.target as Node)) setPortalOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [portalOpen]);

  const PAGE_SIZE = 25;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchTenders = useCallback(async (cat: string, q: string, pg: number, src: string) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (cat) params.set('category', cat);
      if (src) params.set('source', src);
      if (pg > 1) params.set('page', String(pg));

      const res = await fetch(`/api/tenders/browse?${params.toString()}`, { signal: ctrl.signal });
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
        if (!ctrl.signal.aborted) { setRows([]); setTotal(0); setLoading(false); }
        return;
      }
      const data = await res.json();
      if (!ctrl.signal.aborted && data.success) {
        setRows(data.rows);
        setTotal(data.total);
        setLoading(false);
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error(err);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTenders(category, query, page, source);
  }, [source, category, query, page, fetchTenders]);

  function handleCategoryClick(slug: string) {
    setCategory(prev => prev === slug ? '' : slug);
    setPage(1);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setQuery(inputValue);
    setPage(1);
  }

  function handleReset() {
    setSource(''); setCategory(''); setQuery(''); setInputValue(''); setPage(1);
  }

  const activeCatMeta = CATEGORIES.find(c => c.slug === category) ?? CATEGORIES[0];
  const displayTotal = !query && !source ? activeCatMeta.count : total;
  const isUnfiltered = !query && !source && !category && page === 1;

  return (
    <div className="w-full">

      {/* ── Bento Control Header ── */}
      <section className="bg-white rounded-[7px] p-4 sm:p-6 shadow-[0_2px_8px_rgba(15,23,42,0.08),0_8px_24px_-4px_rgba(15,23,42,0.06)] mb-7 mx-5 md:mx-8 lg:mx-12">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="font-bold text-xl sm:text-2xl tracking-tight text-slate-900">
                Active Opportunities
              </h2>
              <span className="text-[11px] font-semibold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-[5px]">
                {displayTotal} Tenders
              </span>
            </div>
            <p className="text-sm text-slate-500">
              Curated government &amp; private tenders across Rwanda with instant AI proposal readiness.
            </p>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex items-center gap-2 sm:w-[480px]">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder="Search title, entity, or district..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-100 hover:bg-slate-200 focus:bg-white rounded-[7px] text-slate-800 placeholder-slate-400 focus:outline-none transition"
              />
            </div>
            <button type="submit" className="shrink-0 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-[7px] transition">
              Search
            </button>
          </form>
        </div>

        {/* Category pills + source filter */}
        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
            {CATEGORIES.map(cat => (
              <button
                key={cat.slug}
                onClick={() => handleCategoryClick(cat.slug)}
                className={`whitespace-nowrap px-2.5 py-0.5 rounded-[7px] text-[10px] font-semibold transition ${
                  category === cat.slug
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-medium text-slate-400">Source:</span>
            <select
              value={source}
              onChange={e => { setSource(e.target.value); setPage(1); }}
              className="text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-[7px] px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition"
            >
              <option value="">All Sources</option>
              {SOURCES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
        </div>
      </section>

      {/* ── Layout: sidebar + main feed ── */}
      <div className="px-5 md:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-[288px_1fr] gap-6 items-start">

        {/* ── Sticky Sidebar ── */}
        <aside className="space-y-5 lg:sticky lg:top-24">

          {/* Smart Discovery */}
          <div className="bg-white rounded-[7px] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_-2px_rgba(15,23,42,0.06)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-sm text-slate-900">Smart Discovery</h2>
              </div>
              <button onClick={handleReset} className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 transition">
                Reset
              </button>
            </div>

            {/* Sidebar search */}
            <form onSubmit={handleSearch} className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder="Filter keywords, RDB, UR..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 hover:bg-slate-100 focus:bg-white rounded-[7px] text-slate-800 placeholder-slate-400 focus:outline-none transition"
              />
            </form>

            {/* Source pills */}
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">Procurement Portal</span>
              <div className="relative" ref={portalRef}>
                <button
                  onClick={() => setPortalOpen(o => !o)}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-[7px] cursor-pointer transition"
                >
                  <span>{source ? PORTAL_SOURCES.find(s => s.val === source)?.label ?? source : 'All Portals'}</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${portalOpen ? 'rotate-180' : ''}`}><polyline points="6 9 12 15 18 9"/></svg>
                </button>
                {portalOpen && (
                  <div className="absolute top-full left-0 mt-1 w-full bg-white border border-slate-200 rounded-[7px] shadow-xl z-50 overflow-hidden">
                    {PORTAL_SOURCES.map(({ val, label }) => {
                      const checked = source === val;
                      return (
                        <button key={val} onClick={() => { setSource(val); setPage(1); setPortalOpen(false); }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium hover:bg-slate-50 transition-colors ${checked ? 'text-blue-600' : 'text-slate-600'}`}>
                          <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${checked ? 'bg-blue-600 border-blue-600' : 'border-slate-300'}`}>
                            {checked && <svg width="9" height="9" viewBox="0 0 10 8" fill="none"><path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                          </span>
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Category list */}
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">Sectors &amp; Categories</span>
              <div className="space-y-1">
                {CATEGORIES.map(cat => {
                  const isActive = category === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      onClick={() => handleCategoryClick(cat.slug)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-[7px] text-xs transition ${
                        isActive
                          ? 'bg-blue-600 text-white font-semibold'
                          : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900 font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <cat.Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                        <span className="truncate">{cat.label}</span>
                      </span>
                      <span className={`text-[11px] px-2 py-0.5 rounded-[5px] tabular-nums shrink-0 ${
                        isActive ? 'bg-white text-blue-600 font-bold' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* AI Copilot card */}
          <div className="relative overflow-hidden rounded-[7px] bg-blue-600 text-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_-2px_rgba(15,23,42,0.06)]">
            <div className="relative space-y-3.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-yellow-400 text-gray-900 px-2.5 py-1 rounded-[5px]">
                <Trophy className="w-3 h-3 text-gray-900" />
                Win 3× More Tenders with AI
              </div>
              <div>
                <h3 className="font-bold text-base leading-snug tracking-tight text-white mb-1">
                  Pryro AI Bid Copilot
                </h3>
                <p className="text-xs text-white/90 leading-relaxed">
                  Upload any RPPA tender PDF or BOQ to auto-generate compliant technical &amp; financial proposals in 30 seconds.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <div className="bg-white/15 rounded-[7px] p-2.5">
                  <div className="text-[10px] text-white/80">Avg. Time Saved</div>
                  <div className="font-bold text-xs text-white mt-0.5">6.5 hrs / bid</div>
                </div>
                <div className="bg-white/15 rounded-[7px] p-2.5">
                  <div className="text-[10px] text-white/80">RPPA Format</div>
                  <div className="font-bold text-xs text-white mt-0.5">100% Ready</div>
                </div>
              </div>
              <Link
                href="/dashboard"
                className="w-full inline-flex items-center justify-center gap-1.5 bg-white hover:bg-blue-50 text-blue-600 text-xs font-bold py-2.5 px-3.5 rounded-[7px] shadow-sm transition"
              >
                Start Free Generation
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Pricing widget */}
          <SidebarPricing />
        </aside>

        {/* ── Main bento feed ── */}
        <div className="min-w-0 space-y-6">

          {/* Active filters */}
          {(query || category || source) && (
            <p className="text-sm text-slate-500">
              {total} result{total !== 1 ? 's' : ''}
              {query ? ` for "${query}"` : ''}
              {category ? ` · ${CATEGORIES.find(c => c.slug === category)?.label ?? category}` : ''}
              {source ? ` · ${source}` : ''}
              {' · '}
              <button onClick={handleReset} className="text-blue-600 hover:underline font-medium">Clear</button>
            </p>
          )}

          {loading ? (
            <SkeletonGrid />
          ) : rows.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-[7px] p-12 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="w-12 h-12 rounded-[7px] bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center mx-auto mb-3">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-1">No matching tenders found</h3>
              <p className="text-sm text-slate-500 mb-4">Try adjusting your search keywords or clearing active filters.</p>
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2.5 rounded-[7px] transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {/* Bento grid */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-5" style={{ gridAutoFlow: 'dense' }}>
                {rows.map((row, idx) => {
                  const isFeatured = isUnfiltered && idx === 0;
                  const elements: React.ReactNode[] = [];

                  if (isFeatured) {
                    elements.push(<FeaturedTenderCard key={row.id} row={row} index={idx} />);
                  } else {
                    elements.push(<CompactTenderCard key={row.id} row={row} index={idx} />);
                  }

                  if (idx === 3) {
                    elements.push(<MarketPulseBanner key="pulse" />);
                  }

                  return elements;
                })}
              </section>

              {/* Pagination bar */}
              {totalPages > 1 && (
                <div className="bg-white border border-slate-200 rounded-[7px] p-3.5 sm:px-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-xs text-slate-500">
                    Page <span className="font-semibold text-slate-900">{page}</span> of{' '}
                    <span className="font-semibold text-slate-900">{totalPages}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-2 rounded-[7px] border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 disabled:opacity-40 disabled:pointer-events-none transition"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {[...Array(Math.min(totalPages, 5))].map((_, i) => {
                      const p = i + 1;
                      return (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={`w-8 h-8 rounded-[7px] text-xs font-semibold transition ${
                            p === page
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                    {totalPages > 5 && <span className="px-2 text-xs text-slate-400">...</span>}
                    <button
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[7px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition disabled:opacity-40 disabled:pointer-events-none"
                    >
                      Next <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
