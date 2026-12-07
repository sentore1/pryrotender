'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type PublicSupplier = {
  id: string;
  company_name: string;
  company_email: string | null;
  logo_url: string | null;
  supplier_categories: string[];
  company_bio: string | null;
};

type QuoteItem = { name: string; unit: string; qty: number };

export default function SupplierDirectoryPage() {
  const [suppliers, setSuppliers] = useState<PublicSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [requesting, setRequesting] = useState<string | null>(null);
  const [quoteTitle, setQuoteTitle] = useState('');
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>([{ name: '', unit: '', qty: 1 }]);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState('');
  const [sentLink, setSentLink] = useState('');

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, company_name, company_email, logo_url, supplier_categories, company_bio')
        .eq('show_as_supplier', true)
        .order('company_name');
      setSuppliers((data || []) as PublicSupplier[]);
      setLoading(false);
    };
    load();
  }, []);

  const allCats = Array.from(new Set(suppliers.flatMap(s => s.supplier_categories || []))).sort();

  const filtered = suppliers.filter(s => {
    const matchSearch = !search || s.company_name.toLowerCase().includes(search.toLowerCase());
    const matchCat = !selectedCat || (s.supplier_categories || []).includes(selectedCat);
    return matchSearch && matchCat;
  });

  const openRequest = (supplierId: string, companyName: string) => {
    setRequesting(supplierId);
    setQuoteTitle(`Price Request from our company`);
    setQuoteItems([{ name: '', unit: '', qty: 1 }]);
    setMsg('');
    setSentLink('');
  };

  const sendRequest = async () => {
    const validItems = quoteItems.filter(i => i.name.trim());
    if (!validItems.length || !requesting) return;
    setSending(true); setMsg('');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setSending(false); return; }
    const res = await fetch('/api/supplier-quote/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({
        supplierId: null,
        targetUserId: requesting,
        title: quoteTitle || 'Price Quote Request',
        category: 'goods',
        items: validItems,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setSentLink(data.url);
      setMsg('✓ Quote request created! Share the link with the supplier.');
    } else {
      setMsg(data.error || 'Failed to create request.');
    }
    setSending(false);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <header className="bg-white border-b border-gray-100 px-6 py-4 shrink-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-sm font-bold text-gray-900">Supplier Directory</h1>
            <p className="text-xs text-gray-400 mt-0.5">Browse suppliers on the platform and send them quote requests</p>
          </div>
        </div>
        <div className="flex gap-2 mt-3 flex-wrap">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by company name..."
            className="flex-1 min-w-[180px] px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {allCats.length > 0 && (
            <select
              value={selectedCat}
              onChange={e => setSelectedCat(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All categories</option>
              {allCats.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5">
        {loading && (
          <div className="flex justify-center py-16">
            <span className="animate-spin rounded-full h-6 w-6 border-2 border-gray-900 border-t-transparent" />
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 mx-auto mb-3 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0"/>
            </svg>
            <p className="text-sm font-medium">No suppliers found</p>
            <p className="text-xs mt-1">Suppliers who enable "Show my profile" in Settings will appear here.</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(s => (
            <div key={s.id} className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                {s.logo_url ? (
                  <img src={s.logo_url} alt={s.company_name} className="w-12 h-12 object-contain rounded-lg border border-gray-100 bg-gray-50 p-1 shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                    <span className="text-lg font-bold text-blue-400">{s.company_name[0]?.toUpperCase()}</span>
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">{s.company_name}</p>
                  {s.company_email && <p className="text-xs text-gray-400 truncate">{s.company_email}</p>}
                </div>
              </div>

              {(s.supplier_categories || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(s.supplier_categories || []).map(cat => (
                    <span key={cat} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">{cat}</span>
                  ))}
                </div>
              )}

              {s.company_bio && (
                <p className="text-xs text-gray-500 line-clamp-2">{s.company_bio}</p>
              )}

              <button
                onClick={() => openRequest(s.id, s.company_name)}
                className="mt-auto w-full py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition"
              >
                Send Quote Request
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Quote request modal */}
      {requesting && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800">Send Quote Request</h3>
              <button onClick={() => setRequesting(null)} className="text-gray-400 hover:text-gray-700 text-lg leading-none">✕</button>
            </div>

            <input
              type="text"
              value={quoteTitle}
              onChange={e => setQuoteTitle(e.target.value)}
              placeholder="Quote title (e.g. Price Request for Office Supplies)"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <div className="space-y-2">
              <p className="text-xs font-semibold text-gray-600">Items</p>
              {quoteItems.map((qi, i) => (
                <div key={i} className="grid grid-cols-12 gap-1.5">
                  <input
                    type="text"
                    value={qi.name}
                    onChange={e => setQuoteItems(prev => prev.map((p, j) => j === i ? { ...p, name: e.target.value } : p))}
                    placeholder="Item name"
                    className="col-span-6 px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    value={qi.unit}
                    onChange={e => setQuoteItems(prev => prev.map((p, j) => j === i ? { ...p, unit: e.target.value } : p))}
                    placeholder="Unit"
                    className="col-span-3 px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <input
                    type="number"
                    value={qi.qty}
                    onChange={e => setQuoteItems(prev => prev.map((p, j) => j === i ? { ...p, qty: Number(e.target.value) } : p))}
                    placeholder="Qty"
                    min="1"
                    className="col-span-2 px-2 py-1.5 border border-gray-200 rounded text-sm text-center focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => setQuoteItems(prev => prev.filter((_, j) => j !== i))}
                    disabled={quoteItems.length === 1}
                    className="col-span-1 text-xs text-red-400 hover:text-red-600 disabled:opacity-30"
                  >✕</button>
                </div>
              ))}
              <button
                onClick={() => setQuoteItems(prev => [...prev, { name: '', unit: '', qty: 1 }])}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >+ Add row</button>
            </div>

            {sentLink ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-2">
                <p className="text-sm font-semibold text-green-700">{msg}</p>
                <div className="flex gap-2">
                  <input readOnly value={sentLink} className="flex-1 px-2 py-1.5 bg-white border border-green-200 rounded text-xs text-gray-600" />
                  <button onClick={() => navigator.clipboard.writeText(sentLink)} className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700">Copy</button>
                </div>
              </div>
            ) : (
              <>
                <button
                  onClick={sendRequest}
                  disabled={sending || !quoteItems.some(i => i.name.trim())}
                  className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {sending ? 'Creating...' : 'Generate Quote Link'}
                </button>
                {msg && <p className={`text-xs text-center font-medium ${msg.startsWith('✓') ? 'text-green-600' : 'text-red-500'}`}>{msg}</p>}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
