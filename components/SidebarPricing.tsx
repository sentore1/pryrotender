'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle2, Zap } from 'lucide-react';
import { PRICES } from '@/lib/pricing';

const FEATURES = [
  'All Rwanda Gov & Private tenders',
  'Unlimited AI DOCX proposal exports',
  'Analyse tender PDF / DOC / BOQ',
  'Form Filler AI',
  'RPPA & Umucyo compliance checker',
  'Proposal refinement via chat',
  'Company branding on exports',
  'Saved proposals history',
  'Instant SMS & email deadline alerts',
];

type Tab = 'monthly' | 'annual';
type Currency = 'RWF' | 'USDT';

export default function SidebarPricing() {
  const [tab, setTab] = useState<Tab>('monthly');
  const [currency, setCurrency] = useState<Currency>('RWF');

  const prices = PRICES[currency];
  const price = tab === 'monthly' ? prices.monthly : prices.annual;
  const period = tab === 'monthly' ? prices.monthlySub : prices.annualSub;
  const save = tab === 'annual' ? prices.save : null;

  return (
    <div className="bg-white rounded-[7px] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_-2px_rgba(15,23,42,0.06)] space-y-4">

      {/* Header row */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">Pryro Pro</span>
          <h3 className="font-bold text-sm text-slate-900">Unlimited Bid Engine</h3>
        </div>

        {/* Monthly / Annual toggle */}
        <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-[7px] border border-slate-200 shrink-0">
          <button
            onClick={() => setTab('monthly')}
            className={`px-2.5 py-1 rounded-[5px] text-[11px] font-semibold transition ${
              tab === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setTab('annual')}
            className={`px-2.5 py-1 rounded-[5px] text-[11px] transition inline-flex items-center gap-1 ${
              tab === 'annual' ? 'bg-white text-slate-900 shadow-sm font-semibold' : 'text-slate-600 hover:text-slate-900 font-medium'
            }`}
          >
            Annual
            <span className="text-[9px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-px rounded-[4px]">
              -8%
            </span>
          </button>
        </div>
      </div>

      {/* Price display */}
      <div className="bg-slate-50 rounded-[7px] p-3.5">
        {/* Currency toggle */}
        <div className="flex bg-white border border-slate-200 p-0.5 gap-0.5 mb-3 rounded-[7px] w-fit">
          {(['RWF', 'USDT'] as Currency[]).map(c => (
            <button
              key={c}
              onClick={() => setCurrency(c)}
              className={`px-3 py-1 text-[11px] font-semibold transition rounded-[5px] ${
                currency === c ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-baseline gap-1.5">
          <span className="font-extrabold text-2xl tracking-tight text-slate-900 tabular-nums leading-none">
            {price}
          </span>
          <span className="text-xs font-medium text-slate-500">{period}</span>
        </div>
        {save ? (
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">{save}</p>
        ) : (
          <p className="text-[11px] text-slate-500 mt-0.5">Billed monthly · Cancel anytime</p>
        )}
      </div>

      {/* Feature checklist */}
      <ul className="space-y-2">
        {FEATURES.map(f => (
          <li key={f} className="flex items-start gap-2 text-xs text-slate-600">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-px" />
            {f}
          </li>
        ))}
        {tab === 'annual' && (
          <li className="flex items-start gap-2 text-xs font-semibold text-slate-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-px" />
            Priority support
          </li>
        )}
      </ul>

      {/* CTA */}
      <Link
        href={`/register?plan=${tab}&currency=${currency}`}
        className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-3 px-4 rounded-[7px] shadow-[0_2px_6px_rgba(37,99,235,0.28),inset_0_1px_0_rgba(255,255,255,0.25)] transition"
      >
        Get Started with Pro
        <Zap className="w-3.5 h-3.5" />
      </Link>

      <p className="text-center text-xs text-slate-400">No hidden fees · Cancel anytime</p>
    </div>
  );
}
