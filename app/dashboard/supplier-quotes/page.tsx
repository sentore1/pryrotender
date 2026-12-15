'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

type QuoteRequest = {
  id: string;
  token: string;
  title: string;
  items: any[];
  status: 'pending' | 'submitted' | 'accepted' | 'rejected';
  response: any[] | null;
  response_notes: string | null;
  supplier_name: string | null;
  category: string | null;
  created_at: string;
  responded_at: string | null;
  suppliers: { id: string; name: string; contact_email: string | null; whatsapp: string | null } | null;
  user_id?: string;
  profiles?: { id: string; company_name: string; company_email: string | null } | null;
};

type PricingCategory = { name: string; default_margin_pct: number };

const STATUS_STYLES: Record<string, string> = {
  submitted: 'bg-green-600 text-white',
  accepted:  'bg-blue-600 text-white',
  pending:   'bg-amber-500 text-white',
  rejected:  'bg-gray-400 text-white',
};

export default function SupplierQuotesPage() {
  const [quotes, setQuotes]             = useState<QuoteRequest[]>([]);
  const [receivedQuotes, setReceivedQuotes] = useState<QuoteRequest[]>([]);
  const [categories, setCategories]     = useState<PricingCategory[]>([]);
  const [loading, setLoading]           = useState(true);
  const [expanded, setExpanded]         = useState<string | null>(null);
  const [acceptingId, setAcceptingId]   = useState<string | null>(null);
  const [acceptMargin, setAcceptMargin] = useState('0');
  const [actionMsg, setActionMsg]       = useState('');
  const [sendingEmail, setSendingEmail] = useState<string | null>(null);
  const [emailMsg, setEmailMsg]         = useState('');
  const [filter, setFilter]             = useState<'all' | 'submitted' | 'pending' | 'accepted'>('all');
  const [view, setView]                 = useState<'sent' | 'received'>('sent');

  const load = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLoading(false); return; }
    const [qRes, cRes] = await Promise.all([
      fetch('/api/supplier-quote/list', { headers: { Authorization: `Bearer ${session.access_token}` } }),
      fetch('/api/pricing-categories',   { headers: { Authorization: `Bearer ${session.access_token}` } }),
    ]);
    const qData = await qRes.json();
    const cData = await cRes.json();
    if (qData.success) {
      setQuotes(qData.requests || []);
      setReceivedQuotes(qData.received || []);
    }
    if (cData.success) setCategories(cData.categories || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const accept = async (qr: QuoteRequest) => {
    setAcceptingId(qr.id); setActionMsg('');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setAcceptingId(null); return; }
    const cat = qr.category || 'goods';
    const catDefault = categories.find(c => c.name === cat)?.default_margin_pct ?? 0;
    const margin = Number(acceptMargin) > 0 ? Number(acceptMargin) : catDefault;
    const res = await fetch('/api/supplier-quote/list', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ id: qr.id, action: 'accept', margin_pct: margin, category: cat }),
    });
    const data = await res.json();
    if (data.success) {
      setQuotes(prev => prev.map(q => q.id === qr.id ? { ...q, status: 'accepted' } : q));
      setActionMsg(`✓ Accepted — ${data.savedCount || 0} items saved to your pricing catalogue.`);
      setExpanded(null);
    } else {
      setActionMsg(data.error || 'Failed to accept.');
    }
    setAcceptingId(null);
    setTimeout(() => setActionMsg(''), 6000);
  };

  const sendEmail = async (qr: QuoteRequest) => {
    setSendingEmail(qr.id); setEmailMsg('');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setSendingEmail(null); return; }
    const res = await fetch('/api/supplier-quote/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ requestId: qr.id, attachProductDocs: true }),
    });
    const data = await res.json();
    setEmailMsg(data.success ? `✓ Email sent to ${data.to}` : (data.error || 'Failed to send.'));
    setSendingEmail(null);
    setTimeout(() => setEmailMsg(''), 5000);
  };

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const currentQuotes = view === 'sent' ? quotes : receivedQuotes;
  const filtered = filter === 'all' ? currentQuotes : currentQuotes.filter(q => q.status === filter);
  const submittedCount = currentQuotes.filter(q => q.status === 'submitted').length;
  const receivedNewCount = receivedQuotes.filter(q => q.status === 'pending').length;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-6 py-4 shrink-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-sm font-bold text-gray-900">Supplier Quotes</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              {view === 'sent' ? (
                <>
                  {quotes.length} request{quotes.length !== 1 ? 's' : ''} sent
                  {submittedCount > 0 && <span className="ml-2 px-2 py-0.5 bg-green-600 text-white text-[10px] font-bold rounded-full">{submittedCount} new</span>}
                </>
              ) : (
                <>
                  {receivedQuotes.length} request{receivedQuotes.length !== 1 ? 's' : ''} received
                  {receivedNewCount > 0 && <span className="ml-2 px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold rounded-full">{receivedNewCount} pending</span>}
                </>
              )}
            </p>
          </div>
        </div>

        {/* View tabs: Sent / Received */}
        <div className="flex gap-2 mt-3 flex-wrap items-center">
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            <button onClick={() => setView('sent')}
              className={`px-4 py-1.5 text-xs font-semibold rounded transition ${view === 'sent' ? 'bg-white text-gray-900 shadow' : 'text-gray-600 hover:text-gray-900'}`}>
              Sent {quotes.length > 0 && `(${quotes.length})`}
            </button>
            <button onClick={() => setView('received')}
              className={`px-4 py-1.5 text-xs font-semibold rounded transition relative ${view === 'received' ? 'bg-white text-gray-900 shadow' : 'text-gray-600 hover:text-gray-900'}`}>
              Received {receivedQuotes.length > 0 && `(${receivedQuotes.length})`}
              {receivedNewCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-600 rounded-full" />
              )}
            </button>
          </div>

          {/* Status filters */}
          <div className="flex gap-1.5">
            {(['all', 'submitted', 'pending', 'accepted'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition ${filter === f ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {f === 'all' ? 'All' : f}
                {f === 'submitted' && view === 'sent' && submittedCount > 0 && <span className="ml-1.5 px-1.5 py-0.5 bg-red-500 text-white text-[9px] font-bold rounded-full">{submittedCount}</span>}
                {f === 'pending' && view === 'received' && receivedNewCount > 0 && <span className="ml-1.5 px-1.5 py-0.5 bg-blue-500 text-white text-[9px] font-bold rounded-full">{receivedNewCount}</span>}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Body */}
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
            <p className="text-sm font-medium">No {filter === 'all' ? '' : filter} quote requests</p>
            <p className="text-xs mt-1">
              {view === 'sent' ? (
                filter === 'all' 
                  ? 'Create a quote request from Settings → Suppliers or Supplier Directory.' 
                  : `No ${filter} requests yet.`
              ) : (
                filter === 'all'
                  ? 'No quote requests received yet. Other users can send you quote requests from the Supplier Directory.'
                  : `No ${filter} received requests yet.`
              )}
            </p>
          </div>
        )}

        {actionMsg && (
          <div className={`mb-4 px-4 py-3 rounded-xl text-sm font-medium ${actionMsg.startsWith('✓') ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {actionMsg}
            {actionMsg.startsWith('✓') && (
              <Link href="/dashboard/proposals" className="ml-2 underline font-semibold">Go to My Proposals → Regenerate</Link>
            )}
          </div>
        )}
        {emailMsg && (
          <div className={`mb-4 px-4 py-3 rounded-xl text-sm font-medium ${emailMsg.startsWith('✓') ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {emailMsg}
          </div>
        )}

        <div className="space-y-3">
          {filtered.map(qr => {
            const isExpanded = expanded === qr.id;
            const grandTotal = (qr.response || []).reduce((s: number, i: any) => s + (Number(i.total) || 0), 0);
            const cat = qr.category || 'goods';
            const catDefault = categories.find(c => c.name === cat)?.default_margin_pct ?? 0;

            return (
              <div key={qr.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                {/* Card header */}
                <div className="px-4 py-4 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">{qr.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {view === 'sent' && qr.suppliers?.name && <span className="font-medium">{qr.suppliers.name} · </span>}
                      {view === 'received' && qr.profiles?.company_name && <span className="font-medium text-blue-600">From: {qr.profiles.company_name} · </span>}
                      {qr.items?.length || 0} item{(qr.items?.length || 0) !== 1 ? 's' : ''} · {new Date(qr.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      {qr.category && qr.category !== 'goods' && <span className="ml-1">· {qr.category}</span>}
                    </p>
                    {qr.supplier_name && view === 'sent' && (
                      <p className="text-xs font-semibold text-green-700 mt-1">Submitted by: {qr.supplier_name}</p>
                    )}
                    {qr.responded_at && (
                      <p className="text-xs text-gray-400 mt-0.5">Responded {new Date(qr.responded_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                    )}
                    <span className={`inline-block mt-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full capitalize ${STATUS_STYLES[qr.status] || 'bg-gray-200 text-gray-700'}`}>
                      {qr.status}
                    </span>
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    {/* View button: show for submitted (has response) and accepted (also has response) and pending (show items sent) */}
                    {(qr.response || qr.status === 'pending') && (
                      <button onClick={() => { setExpanded(isExpanded ? null : qr.id); setAcceptMargin(String(catDefault)); }}
                        className="text-xs font-semibold px-3 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition">
                        {isExpanded ? 'Close' : 'View'}
                      </button>
                    )}
                    
                    {/* For sent quotes */}
                    {view === 'sent' && qr.status === 'pending' && qr.suppliers?.contact_email && (
                      <button onClick={() => sendEmail(qr)} disabled={sendingEmail === qr.id}
                        className="text-xs font-semibold px-3 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 transition">
                        {sendingEmail === qr.id ? '…' : '✉ Email'}
                      </button>
                    )}
                    {view === 'sent' && qr.suppliers?.whatsapp && (
                      <a href={`https://wa.me/${qr.suppliers.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello, please fill in prices here: ${appUrl}/supplier-quote/${qr.token}`)}`}
                        target="_blank" rel="noopener noreferrer"
                        className="text-xs font-semibold px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition">
                        WhatsApp
                      </a>
                    )}
                    
                    {/* For received quotes - respond button */}
                    {view === 'received' && qr.status === 'pending' && (
                      <a href={`/supplier-quote/${qr.token}`} target="_blank"
                        className="text-xs font-semibold px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                        Respond
                      </a>
                    )}
                    
                    <button onClick={() => navigator.clipboard.writeText(`${appUrl}/supplier-quote/${qr.token}`)}
                      className="text-xs font-semibold px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition">
                      Copy Link
                    </button>
                  </div>
                </div>

                {/* Expanded panel */}
                {isExpanded && (
                  <div className="mt-3 mx-4 mb-4 pt-3 border-t border-gray-100 space-y-2">

                    {/* Pending: show what items were requested */}
                    {qr.status === 'pending' && (
                      <>
                        <p className="text-xs font-semibold text-gray-600 mb-1">Items you requested prices for:</p>
                        <table className="w-full text-xs">
                          <thead className="text-gray-500 uppercase tracking-wide">
                            <tr>
                              <th className="text-left py-1">Item</th>
                              <th className="text-left py-1 px-2">Unit</th>
                              <th className="text-center py-1 px-2">Qty</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {(qr.items as any[]).map((item, i) => (
                              <tr key={i}>
                                <td className="py-1.5 font-medium text-gray-800">
                                  {item.name}
                                  {item.description && <p className="text-gray-400 font-normal text-[11px]">{item.description}</p>}
                                </td>
                                <td className="py-1.5 px-2 text-gray-500">{item.unit || '—'}</td>
                                <td className="py-1.5 px-2 text-center text-gray-500">{item.qty || 1}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <p className="text-xs text-gray-400 pt-1">Waiting for the supplier to submit prices. Share the link or email/WhatsApp above.</p>
                      </>
                    )}

                    {/* Submitted / Accepted: price table + accept */}
                    {(qr.status === 'submitted' || qr.status === 'accepted') && qr.response && (
                      <>
                        <table className="w-full text-xs">
                          <thead className="text-gray-500 uppercase tracking-wide">
                            <tr>
                              <th className="text-left py-1">Item</th>
                              <th className="text-right py-1 px-2">Unit Price</th>
                              <th className="text-center py-1 px-2">Qty</th>
                              <th className="text-right py-1 px-2">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {(qr.response as any[]).map((item, i) => (
                              <tr key={i}>
                                <td className="py-1.5 font-medium text-gray-800">{item.name}</td>
                                <td className="py-1.5 text-right px-2 text-gray-600">{Number(item.unit_price).toLocaleString()} RWF</td>
                                <td className="py-1.5 text-center px-2 text-gray-500">{item.qty}</td>
                                <td className="py-1.5 text-right px-2 font-semibold text-gray-700">{Number(item.total).toLocaleString()} RWF</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {/* Grand total row */}
                        <div className="flex justify-between pt-1 border-t border-gray-200">
                          <span className="text-xs font-bold text-gray-700">Grand Total</span>
                          <span className="text-xs font-bold text-gray-900">{grandTotal.toLocaleString()} RWF</span>
                        </div>

                        {qr.response_notes && <p className="text-xs text-gray-500 mt-1">Notes: {qr.response_notes}</p>}

                        {/* Accept with margin — submitted only */}
                        {qr.status === 'submitted' && (
                          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100 flex-wrap">
                            <label className="text-xs font-semibold text-gray-600">Margin %:</label>
                            <input type="number" value={acceptMargin} onChange={e => setAcceptMargin(e.target.value)} min="0" step="0.1"
                              className="w-20 px-2 py-1 border border-gray-300 rounded text-sm text-center focus:outline-none focus:border-gray-500" />
                            <span className="text-xs text-gray-400">
                              → category &quot;{cat}&quot;{catDefault > 0 ? ` (default ${catDefault}%)` : ''}
                            </span>
                            <button onClick={() => accept(qr)} disabled={acceptingId === qr.id}
                              className="flex-1 min-w-[200px] py-1.5 bg-green-600 text-white text-xs font-bold rounded-lg hover:bg-green-700 disabled:opacity-50">
                              {acceptingId === qr.id ? 'Accepting…' : '✓ Accept & Save to Catalogue'}
                            </button>
                          </div>
                        )}

                        {/* Accepted state */}
                        {qr.status === 'accepted' && (
                          <p className="text-xs text-blue-600 font-medium mt-1">
                            ✓ Accepted — prices saved to your catalogue.{' '}
                            <Link href="/dashboard/proposals" className="underline">Go to My Proposals → Regenerate</Link>
                          </p>
                        )}

                        {actionMsg && expanded === qr.id && (
                          <p className={`text-xs font-medium mt-1 ${actionMsg.startsWith('✓') ? 'text-green-600' : 'text-red-500'}`}>{actionMsg}</p>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
