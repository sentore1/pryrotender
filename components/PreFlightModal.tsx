'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

interface CompanyDocument { id: string; name: string; doc_type: string; file_url: string; file_name?: string; }
interface PreFlightData { bidPrice: string; currency: 'RWF' | 'USD'; certChecks: Record<string, boolean>; renamedDocs: Record<string, string>; nameConfirmed: boolean; }
interface Props { tenderTitle: string; tenderOrg?: string; onProceed: (data: PreFlightData) => void; onCancel: () => void; }

export default function PreFlightModal({ tenderTitle, tenderOrg, onProceed, onCancel }: Props) {
  const [step, setStep] = useState<'price' | 'certs' | 'name'>('price');
  const [bidPrice, setBidPrice] = useState('');
  const [currency, setCurrency] = useState<'RWF' | 'USD'>('RWF');
  const [companyName, setCompanyName] = useState('');
  const [requiredDocs, setRequiredDocs] = useState<string[]>([]);
  const [companyDocs, setCompanyDocs] = useState<CompanyDocument[]>([]);
  const [certChecks, setCertChecks] = useState<Record<string, boolean>>({});
  const [renamedDocs, setRenamedDocs] = useState<Record<string, string>>({});
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [nameConfirmed, setNameConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data: p } = await supabase.from('profiles').select('company_name, required_documents').eq('id', user.id).single();
      if (p) {
        setCompanyName(p.company_name || '');
        setRequiredDocs(p.required_documents || []);
        const checks: Record<string, boolean> = {};
        (p.required_documents || []).forEach((d: string) => { checks[d] = true; });
        setCertChecks(checks);
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        try {
          const res = await fetch('/api/company-documents', { headers: { Authorization: `Bearer ${session.access_token}` } });
          const data = await res.json();
          if (data.success) {
            const docs = (data.documents || []) as CompanyDocument[];
            setCompanyDocs(docs);
            const docChecks: Record<string, boolean> = {};
            docs.forEach(d => { docChecks[`doc_${d.id}`] = true; });
            setCertChecks(prev => ({ ...prev, ...docChecks }));
            const names: Record<string, string> = {};
            docs.forEach(d => { names[d.id] = d.name; });
            setRenamedDocs(names);
          }
        } catch { /* silent */ }
      }
      setLoading(false);
    };
    load();
  }, []);

  const stepNum = step === 'price' ? 1 : step === 'certs' ? 2 : 3;

  const handleProceed = () => onProceed({ bidPrice, currency, certChecks, renamedDocs, nameConfirmed });

  const saveRename = async (docId: string) => {
    const newName = renamedDocs[docId]?.trim();
    if (!newName) return;
    setRenamingId(docId);
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      await fetch('/api/company-documents', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ id: docId, name: newName }),
      });
    }
    setCompanyDocs(prev => prev.map(d => d.id === docId ? { ...d, name: newName } : d));
    setRenamingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(2px)' }}>
      <div className="bg-white rounded-2xl w-full max-w-md" style={{ boxShadow: '0 20px 60px -10px rgba(15,23,42,0.2)' }}>

        {/* Header */}
        <div className="px-4 py-2.5 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 className="font-bold text-[13px] text-[#0F172A]">Pre-flight Checklist</h2>
            <p className="text-[11px] text-[#475569] line-clamp-1">{tenderTitle}</p>
          </div>
          <button onClick={onCancel} className="p-1 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F5F7FA] transition">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        {/* Steps */}
        <div className="px-4 pt-2.5 flex items-center gap-1">
          {(['price', 'certs', 'name'] as const).map((s, i) => (
            <div key={s} className="flex items-center gap-1 flex-1">
              <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 transition-all ${stepNum > i + 1 ? 'bg-emerald-500 text-white' : stepNum === i + 1 ? 'bg-[#0066FF] text-white' : 'bg-[#F1F5F9] text-[#94A3B8]'}`}>
                {stepNum > i + 1 ? '✓' : i + 1}
              </div>
              <span className={`text-[10.5px] font-medium truncate ${stepNum === i + 1 ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                {s === 'price' ? 'Bid Price' : s === 'certs' ? 'Certificates' : 'Name'}
              </span>
              {i < 2 && <div className={`flex-1 h-px ${stepNum > i + 1 ? 'bg-emerald-300' : 'bg-[#E2E8F0]'}`} />}
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="px-4 py-3 min-h-[180px] max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-28">
              <div className="animate-spin rounded-full h-7 w-7 border-4 border-[#0066FF] border-t-transparent" />
            </div>
          ) : step === 'price' ? (
            <div className="space-y-2.5">
              <div>
                <p className="text-[12px] font-semibold text-[#0F172A] mb-0.5">Total bid price</p>
                <p className="text-[11px] text-[#475569] mb-2">Will appear in the financial section. Leave blank to let AI suggest.</p>
                <div className="flex gap-2">
                  <div className="flex bg-[#F5F7FA] border border-[#E2E8F0] rounded-xl p-0.5 shrink-0">
                    {(['RWF', 'USD'] as const).map(c => (
                      <button key={c} onClick={() => setCurrency(c)} className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${currency === c ? 'bg-white text-[#0F172A]' : 'text-[#94A3B8]'}`}>{c}</button>
                    ))}
                  </div>
                  <input type="text" value={bidPrice} onChange={e => setBidPrice(e.target.value)}
                    placeholder={currency === 'RWF' ? 'e.g. 15,000,000' : 'e.g. 12,500'}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] text-[12px] text-[#0F172A] focus:outline-none focus:border-[#0066FF] transition" />
                </div>
                {bidPrice && <p className="text-[10.5px] text-emerald-600 mt-1">{currency} {bidPrice} included in proposal</p>}
              </div>
              <div className="p-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
                <p className="text-[10.5px] font-semibold text-[#0F172A]"> Tip</p>
                <p className="text-[10.5px] text-[#475569] leading-relaxed mt-0.5">Government tenders often award on lowest price. Include VAT (18%) in your bid.</p>
              </div>
            </div>
          ) : step === 'certs' ? (
            <div className="space-y-2">
              <p className="text-[11px] text-[#475569]">Check documents are valid. Click name to rename.</p>
              {requiredDocs.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">From settings</p>
                  {requiredDocs.map(doc => (
                    <div key={doc} className="flex items-center gap-2 p-2 rounded-xl bg-[#F5F7FA]">
                      <button onClick={() => setCertChecks(p => ({ ...p, [doc]: !p[doc] }))}
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition ${certChecks[doc] ? 'bg-[#0066FF] border-[#0066FF]' : 'border-[#CBD5E1]'}`}>
                        {certChecks[doc] && <svg xmlns="http://www.w3.org/2000/svg" className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                      </button>
                      <span className="text-[11.5px] text-[#0F172A] flex-1">{doc}</span>
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${certChecks[doc] ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                        {certChecks[doc] ? 'Valid' : 'Missing'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {companyDocs.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">Uploaded documents</p>
                  {companyDocs.map(doc => (
                    <div key={doc.id} className="flex items-center gap-2 p-2 rounded-xl bg-[#F5F7FA]">
                      <button onClick={() => setCertChecks(p => ({ ...p, [`doc_${doc.id}`]: !p[`doc_${doc.id}`] }))}
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition ${certChecks[`doc_${doc.id}`] ? 'bg-[#0066FF] border-[#0066FF]' : 'border-[#CBD5E1]'}`}>
                        {certChecks[`doc_${doc.id}`] && <svg xmlns="http://www.w3.org/2000/svg" className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                      </button>
                      <div className="flex-1 min-w-0">
                        <input value={renamedDocs[doc.id] ?? doc.name}
                          onChange={e => setRenamedDocs(p => ({ ...p, [doc.id]: e.target.value }))}
                          onBlur={() => saveRename(doc.id)}
                          className="w-full text-[11.5px] font-medium text-[#0F172A] bg-transparent focus:outline-none focus:bg-white focus:px-1.5 focus:rounded focus:border focus:border-[#0066FF] transition" />
                      </div>
                      {renamingId === doc.id && <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-[#0066FF] animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>}
                    </div>
                  ))}
                </div>
              )}
              {requiredDocs.length === 0 && companyDocs.length === 0 && (
                <div className="text-center py-6">
                  <p className="text-[12px] text-[#475569]">No certificates yet.</p>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">Add in Settings → Required Documents</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-[11px] text-[#475569]">Your name must exactly match your RDB registration. Mismatches cause disqualification.</p>
              <div className="p-3 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0] flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-[#0066FF] text-white font-bold text-[12px] flex items-center justify-center shrink-0">
                  {companyName?.[0]?.toUpperCase() || 'C'}
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">Registered name</p>
                  <p className="font-bold text-[13px] text-[#0F172A]">{companyName || 'Not set'}</p>
                </div>
              </div>
              {tenderOrg && (
                <div className="p-2.5 rounded-xl bg-[#F5F7FA] border border-[#E2E8F0]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">Tender issuer</p>
                  <p className="text-[11.5px] text-[#0F172A] mt-0.5">{tenderOrg}</p>
                </div>
              )}
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                <p className="text-[11px] text-amber-800">Name must match RDB certificate and all submitted documents.</p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <button onClick={() => setNameConfirmed(v => !v)}
                  className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition ${nameConfirmed ? 'bg-[#0066FF] border-[#0066FF]' : 'border-[#CBD5E1]'}`}>
                  {nameConfirmed && <svg xmlns="http://www.w3.org/2000/svg" className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                </button>
                <span className="text-[12px] font-medium text-[#0F172A]">Yes, <strong>{companyName || 'my name'}</strong> is my exact RDB name</span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
          <button onClick={step === 'price' ? onCancel : () => setStep(step === 'certs' ? 'price' : 'certs')}
            className="px-3 py-1.5 rounded-xl text-[12px] font-medium text-[#475569] hover:bg-[#F5F7FA] transition">
            {step === 'price' ? 'Cancel' : '← Back'}
          </button>
          <div className="flex items-center gap-1.5">
            <button onClick={handleProceed} className="px-3 py-1.5 rounded-xl text-[12px] font-medium text-[#475569] border border-[#E2E8F0] hover:bg-[#F5F7FA] transition">
              Skip
            </button>
            <button
              onClick={() => { if (step === 'price') setStep('certs'); else if (step === 'certs') setStep('name'); else handleProceed(); }}
              className="px-4 py-1.5 rounded-xl text-[12px] font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] transition inline-flex items-center gap-1.5">
              {step === 'name'
                ? <><svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>Generate</>
                : <>Next <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg></>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
