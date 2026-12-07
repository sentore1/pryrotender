'use client';
import { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';

interface TenderData {
  id: string;
  title: string;
  organization?: string;
  category?: string;
  deadline?: string;
  source?: string;
  description?: string;
  requirements?: string;
  url?: string;
  location?: string;
}

function TenderPublicPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [tender, setTender] = useState<TenderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/tenders/by-id?id=${encodeURIComponent(id)}`)
      .then(r => r.json())
      .then(data => {
        if (data.success && data.tender) setTender(data.tender);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${tender?.title}\n${window.location.href}`)}`, '_blank');
  };

  const shareEmail = () => {
    window.open(`mailto:?subject=${encodeURIComponent(tender?.title || 'Tender')}&body=${encodeURIComponent(`Check out this tender:\n\n${tender?.title}\n\n${window.location.href}`)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA]" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="pryro" width={64} height={22} className="object-contain" />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={`/login`}
            className="text-[13px] font-medium text-[#475569] hover:text-[#0F172A] px-3 py-1.5 rounded-xl transition"
          >
            Sign in
          </Link>
          <Link
            href={`/register?ref=${id}`}
            className="text-[13px] font-medium text-white bg-[#0066FF] hover:bg-[#0052CC] px-4 py-1.5 rounded-xl transition"
          >
            Get Started Free
          </Link>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">

        {loading ? (
          <div className="flex items-center justify-center h-60">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#0066FF] border-t-transparent" />
          </div>
        ) : !tender ? (
          <div className="bg-white rounded-2xl p-10 text-center" style={{ boxShadow: '0 2px 12px rgba(15,23,42,0.08)' }}>
            <p className="font-semibold text-[#0F172A] mb-2">Tender not found</p>
            <p className="text-[13px] text-[#475569] mb-4">This tender may have expired or been removed.</p>
            <Link href="/register" className="inline-flex items-center gap-2 bg-[#0066FF] text-white text-[13px] font-medium px-5 py-2.5 rounded-xl hover:bg-[#0052CC] transition">
              Browse all tenders
            </Link>
          </div>
        ) : (
          <>
            {/* Tender card */}
            <div className="bg-white rounded-2xl p-6 space-y-4" style={{ boxShadow: '0 2px 12px rgba(15,23,42,0.08)' }}>
              {/* Top badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] font-semibold bg-[#F1F5F9] text-[#475569] px-2 py-0.5 rounded-md">
                  {tender.category || 'TND'}
                </span>
                {tender.source && (
                  <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${tender.source === 'Umucyo (Gov)' ? 'bg-emerald-50 text-emerald-700' : 'bg-[#F1F5F9] text-[#475569]'}`}>
                    {tender.source}
                  </span>
                )}
                {tender.deadline && tender.deadline !== 'Not specified' && (
                  <span className="font-mono text-[11px] text-[#94A3B8]">Deadline: {tender.deadline}</span>
                )}
              </div>

              {/* Title */}
              <h1 className="font-bold text-[20px] tracking-[-0.02em] text-[#0F172A] leading-snug">
                {tender.title}
              </h1>

              {/* Org */}
              {tender.organization && tender.organization !== 'Not specified' && (
                <p className="text-[13px] font-medium text-[#0066FF]">{tender.organization}</p>
              )}

              {/* Meta grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {tender.source && (
                  <div className="p-3 rounded-xl bg-[#F5F7FA]">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">Source</p>
                    <p className="text-[12.5px] font-semibold text-[#0F172A] mt-1">{tender.source}</p>
                  </div>
                )}
                <div className="p-3 rounded-xl bg-[#F5F7FA]">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">Deadline</p>
                  <p className="font-mono text-[12px] font-semibold text-[#0F172A] mt-1">{tender.deadline || 'N/A'}</p>
                </div>
                {tender.location && (
                  <div className="p-3 rounded-xl bg-[#F5F7FA]">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">Location</p>
                    <p className="text-[12.5px] font-semibold text-[#0F172A] mt-1">{tender.location}</p>
                  </div>
                )}
              </div>

              {/* Description */}
              {tender.description && (
                <div className="p-4 rounded-2xl bg-[#F5F7FA] text-[13px] text-[#0F172A] leading-relaxed">
                  {tender.description}
                </div>
              )}

              {/* Requirements */}
              {tender.requirements && tender.requirements !== 'Visit ImvahoNshya for full tender details and requirements' && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Requirements</p>
                  <div className="p-4 rounded-2xl bg-[#F5F7FA] text-[13px] text-[#0F172A] leading-relaxed">
                    {tender.requirements}
                  </div>
                </div>
              )}

              {/* Original link */}
              {tender.url && (
                <a href={tender.url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0066FF] hover:text-[#0052CC] transition">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
                  </svg>
                  View original notice
                </a>
              )}

              {/* Share row */}
              <div className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                <span className="text-[11px] font-semibold text-[#94A3B8] uppercase tracking-wider mr-1">Share</span>
                <button onClick={copyLink}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#475569] bg-[#F5F7FA] px-3 py-1.5 rounded-xl hover:bg-[#E2E8F0] transition">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                  {copied ? 'Copied!' : 'Copy link'}
                </button>
                <button onClick={shareWhatsApp}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#475569] bg-[#F5F7FA] px-3 py-1.5 rounded-xl hover:bg-[#E2E8F0] transition">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#25D366]" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.117 1.526 5.845L0 24l6.335-1.502A11.954 11.954 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.001-1.368l-.36-.214-3.728.883.916-3.618-.235-.372A9.818 9.818 0 1112 21.818z"/></svg>
                  WhatsApp
                </button>
                <button onClick={shareEmail}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#475569] bg-[#F5F7FA] px-3 py-1.5 rounded-xl hover:bg-[#E2E8F0] transition">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                  Email
                </button>
              </div>
            </div>

            {/* CTA card */}
            <div className="bg-white rounded-2xl p-6 text-center space-y-3" style={{ boxShadow: '0 2px 12px rgba(15,23,42,0.08)' }}>
              <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] flex items-center justify-center mx-auto">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-[#0066FF]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
              </div>
              <div>
                <h2 className="font-bold text-[16px] text-[#0F172A]">Generate a winning proposal with AI</h2>
                <p className="text-[13px] text-[#475569] mt-1">Create a free account to generate a tailored proposal for this tender in seconds.</p>
              </div>
              <Link
                href={`/register?ref=${id}`}
                className="inline-flex items-center gap-2 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold text-[14px] px-6 py-3 rounded-xl transition"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                Start Free — Generate Proposal
              </Link>
              <p className="text-[11.5px] text-[#94A3B8]">No credit card required · 30-day free trial</p>
              <div className="pt-1 border-t border-[#E2E8F0]">
                <p className="text-[12.5px] text-[#475569]">
                  Already have an account?{' '}
                  <Link href={`/login?ref=${id}`} className="font-medium text-[#0066FF] hover:text-[#0052CC]">Sign in</Link>
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function TenderPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA]">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#0066FF] border-t-transparent" />
      </div>
    }>
      <TenderPublicPage />
    </Suspense>
  );
}
