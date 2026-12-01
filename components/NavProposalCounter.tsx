'use client';

import { useState, useEffect } from 'react';
import { TrendingUp } from 'lucide-react';

export default function NavProposalCounter({ hero = false }: { hero?: boolean }) {
  const [count, setCount] = useState(1_948);

  useEffect(() => {
    const interval = setInterval(() => {
      setCount(c => c + Math.floor(Math.random() * 3) + 1);
    }, Math.floor(Math.random() * 5_000) + 4_000);
    return () => clearInterval(interval);
  }, []);

  if (hero) {
    return (
      <div className="inline-flex items-center gap-2 text-xs text-slate-500 px-3 py-1.5 rounded-full mb-5">
        <TrendingUp className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span>
          <span className="font-semibold text-slate-800 tabular-nums">{count.toLocaleString('en-US')}</span>
          {' '}proposals generated
        </span>
      </div>
    );
  }

  return (
    <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 px-3 py-1.5 rounded-[4px]">
      <TrendingUp className="w-3.5 h-3.5 text-blue-600 shrink-0" />
      <span>
        <span className="font-semibold text-slate-800 tabular-nums">{count.toLocaleString('en-US')}</span>
        {' '}proposals generated
      </span>
    </div>
  );
}
