'use client';
import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Tender } from '@/lib/scraper';
import { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ShadingType } from 'docx';
import { saveAs } from 'file-saver';
import PreFlightModal from '@/components/PreFlightModal';
import OnboardingModal from '@/components/OnboardingModal';
import OnboardingReminderModal from '@/components/OnboardingReminderModal';
import SendEmailModal from '@/components/SendEmailModal';

// ─── DOCX image helpers ───────────────────────────────────────────────────────
const TNR = 'Times New Roman';
const BODY_SIZE = 22;
const H2_SIZE = 26;
const H3_SIZE = 24;
const BLACK = '000000';

function detectImgType(buf: ArrayBuffer): 'png' | 'jpg' | 'gif' {
  const b = new Uint8Array(buf.slice(0, 4));
  if (b[0] === 0x89 && b[1] === 0x50) return 'png';
  if (b[0] === 0xFF && b[1] === 0xD8) return 'jpg';
  return 'png';
}
async function getImgDims(buf: ArrayBuffer) {
  return new Promise<{ width: number; height: number } | null>(resolve => {
    try {
      const url = URL.createObjectURL(new Blob([buf]));
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve({ width: img.naturalWidth, height: img.naturalHeight }); };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    } catch { resolve(null); }
  });
}
function scaleFit(w: number, h: number, mW: number, mH: number) {
  const r = Math.min(mW / w, mH / h);
  return { width: Math.round(w * r), height: Math.round(h * r) };
}
async function fetchBuf(url: string) {
  try { const r = await fetch(url); return r.ok ? r.arrayBuffer() : null; } catch { return null; }
}
function hexDocx(hex: string) { return hex.replace('#', '').toUpperCase().padEnd(6, '0').slice(0, 6); }

async function buildHeader(hp: {
  logoUrl: string; companyName: string; companyAddress: string; companyPhone: string;
  companyEmail: string; companyWebsite: string; refNumber: string;
  headerTemplate: string; headerAccentColor: string; headerImageUrl: string; headerText: string;
}): Promise<(Paragraph | Table)[]> {
  const out: (Paragraph | Table)[] = [];
  const tpl = hp.headerTemplate || 'none';
  const accent = hexDocx(hp.headerAccentColor || '#1e40af');
  const isBanner = ['blue-banner', 'green-banner', 'red-banner', 'dark-banner'].includes(tpl);

  if (isBanner) {
    const cells: TableCell[] = [];
    if (hp.logoUrl) {
      const buf = await fetchBuf(hp.logoUrl);
      if (buf) {
        const imgType = detectImgType(buf);
        const nat = await getImgDims(buf);
        const { width, height } = nat ? scaleFit(nat.width, nat.height, 100, 55) : { width: 80, height: 45 };
        cells.push(new TableCell({
          width: { size: 20, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, color: 'auto', fill: accent },
          borders: { top: { style: BorderStyle.NONE, size: 0, color: 'auto' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' }, left: { style: BorderStyle.NONE, size: 0, color: 'auto' }, right: { style: BorderStyle.NONE, size: 0, color: 'auto' } },
          children: [new Paragraph({ alignment: AlignmentType.LEFT, children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })], spacing: { before: 60, after: 60 } })],
        }));
      }
    }
    const infoLines = [hp.companyName, hp.companyAddress, [hp.companyPhone, hp.companyEmail].filter(Boolean).join('  |  '), hp.companyWebsite].filter(Boolean);
    cells.push(new TableCell({
      width: { size: cells.length ? 80 : 100, type: WidthType.PERCENTAGE },
      shading: { type: ShadingType.CLEAR, color: 'auto', fill: accent },
      borders: { top: { style: BorderStyle.NONE, size: 0, color: 'auto' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' }, left: { style: BorderStyle.NONE, size: 0, color: 'auto' }, right: { style: BorderStyle.NONE, size: 0, color: 'auto' } },
      children: infoLines.map((line, idx) => new Paragraph({ children: [new TextRun({ text: line, size: idx === 0 ? 24 : 18, bold: idx === 0, color: 'FFFFFF', font: TNR })], spacing: { before: idx === 0 ? 80 : 0, after: idx === infoLines.length - 1 ? 80 : 20 } })),
    }));
    out.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: cells })] }));
    out.push(new Paragraph({ text: '', spacing: { after: 60 } }));
    if (hp.headerText) out.push(new Paragraph({ alignment: AlignmentType.CENTER, shading: { type: ShadingType.CLEAR, color: 'auto', fill: accent }, children: [new TextRun({ text: hp.headerText, size: 20, bold: true, color: 'FFFFFF', font: TNR })], spacing: { after: 160 } }));
    return out;
  }

  if (tpl === 'minimal-line') {
    if (hp.logoUrl) {
      const buf = await fetchBuf(hp.logoUrl);
      if (buf) {
        const imgType = detectImgType(buf);
        const nat = await getImgDims(buf);
        const { width, height } = nat ? scaleFit(nat.width, nat.height, 180, 70) : { width: 160, height: 55 };
        out.push(new Paragraph({ alignment: AlignmentType.LEFT, children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })], spacing: { after: 80 } }));
      }
    }
    [hp.companyName, hp.companyAddress, [hp.companyPhone, hp.companyEmail].filter(Boolean).join('  |  '), hp.companyWebsite].filter(Boolean).forEach((line, idx) => out.push(new Paragraph({ children: [new TextRun({ text: line, size: 20, bold: idx === 0, color: BLACK, font: TNR })], spacing: { after: 30 } })));
    out.push(new Paragraph({ border: { bottom: { style: 'single', size: 12, color: accent, space: 4 } }, text: '', spacing: { before: 80, after: 80 } }));
    if (hp.headerText) out.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: hp.headerText, size: 20, bold: true, color: accent, font: TNR })], spacing: { after: 160 } }));
    return out;
  }

  if (tpl === 'custom' && hp.headerImageUrl) {
    const buf = await fetchBuf(hp.headerImageUrl);
    if (buf) {
      const imgType = detectImgType(buf);
      const nat = await getImgDims(buf);
      const { width, height } = nat ? scaleFit(nat.width, nat.height, 600, 130) : { width: 600, height: 100 };
      out.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })], spacing: { after: 120 } }));
    }
  }

  // none / fallback — logo + plain company info
  if (hp.logoUrl && tpl !== 'custom') {
    const buf = await fetchBuf(hp.logoUrl);
    if (buf) {
      const imgType = detectImgType(buf);
      const nat = await getImgDims(buf);
      const { width, height } = nat ? scaleFit(nat.width, nat.height, 200, 80) : { width: 160, height: 60 };
      out.push(new Paragraph({ alignment: AlignmentType.LEFT, children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })], spacing: { after: 120 } }));
    }
  }
  [hp.companyName, hp.companyAddress, hp.companyPhone, hp.companyEmail, hp.companyWebsite].filter(Boolean).forEach((line, idx) => out.push(new Paragraph({ children: [new TextRun({ text: line, size: 20, bold: idx === 0, color: BLACK, font: TNR })], spacing: { after: 40 } })));
  if (hp.headerText) out.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: hp.headerText, size: 22, bold: true, color: BLACK, font: TNR })], spacing: { before: 120, after: 120 }, border: { bottom: { style: 'single', size: 6, color: '999999', space: 4 } } }));
  return out;
}

function boldParas(line: string): TextRun[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.filter(p => p).flatMap(p =>
    p.startsWith('**') && p.endsWith('**') && p.length > 4
      ? [new TextRun({ text: p.slice(2, -2), bold: true, size: BODY_SIZE, color: BLACK, font: TNR })]
      : [new TextRun({ text: p.replace(/\*/g, ''), size: BODY_SIZE, color: BLACK, font: TNR })]
  );
}

// -- Markdown → DOCX ----------------------------------------------------------
async function downloadDocx(markdown: string, title: string) {
  console.log('🚀 downloadDocx called');
  console.log('📄 Markdown length:', markdown.length);
  console.log('📄 First 500 chars:', markdown.substring(0, 500));
  console.log('📄 Checking for PAGE_BREAK markers...');
  const breakCount = (markdown.match(/---PAGE_BREAK---/g) || []).length;
  console.log(`📄 Found ${breakCount} PAGE_BREAK markers`);
  
  // Log the first line of each section
  const sections = markdown.split('---PAGE_BREAK---');
  console.log(`📄 Total sections after split: ${sections.length}`);
  sections.forEach((section, idx) => {
    const firstLine = section.trim().split('\n')[0] || '(empty)';
    console.log(`   Section ${idx}: ${firstLine.substring(0, 70)}`);
  });
  
  // Fetch full profile including logo + template settings + stamp
  const { supabase: sb } = await import('@/lib/supabase');
  const { data: { user } } = await sb.auth.getUser();
  let p: any = null;
  if (user) {
    const { data, error } = await sb.from('profiles')
      .select('logo_url,signature_url,stamp_url,company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,proposal_header_template,proposal_header_accent_color,proposal_header_image_url,proposal_header_text,proposal_footer_text')
      .eq('id', user.id).single();
    if (data) p = data;
    else if (error && /column/i.test(error.message || '')) {
      const { data: basic } = await sb.from('profiles')
        .select('logo_url,signature_url,company_name,company_address,company_phone,company_email,company_website,company_ref_prefix')
        .eq('id', user.id).single();
      p = basic || null;
    }
  }

  const logoUrl            = p?.logo_url || '';
  const sigUrl             = p?.signature_url || '';
  const stampUrl           = p?.stamp_url || '';
  const companyName        = p?.company_name || '';
  const companyAddress     = p?.company_address || '';
  const companyPhone       = p?.company_phone || '';
  const companyEmail       = p?.company_email || '';
  const companyWebsite     = p?.company_website || '';
  const headerTemplate     = p?.proposal_header_template || 'none';
  const headerAccentColor  = p?.proposal_header_accent_color || '#1e40af';
  const headerImageUrl     = p?.proposal_header_image_url || '';
  const headerText         = p?.proposal_header_text || '';
  const footerText         = p?.proposal_footer_text || '';
  const refNumber          = p?.company_ref_prefix
    ? `${p.company_ref_prefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`
    : '';

  const children: (Paragraph | Table)[] = [];

  // ── Header (uses template) ───────────────────────────────────
  const hdr = await buildHeader({ logoUrl, companyName, companyAddress, companyPhone, companyEmail, companyWebsite, refNumber, headerTemplate, headerAccentColor, headerImageUrl, headerText });
  children.push(...hdr);
  children.push(new Paragraph({ text: '', spacing: { after: 240 } }));

  // ── Body (split by PAGE_BREAK) ───────────────────────────────
  const pages = markdown.split('---PAGE_BREAK---');
  
  console.log('🔍 DOCX Generation - Sections detected:');
  pages.forEach((page, idx) => {
    const firstLine = page.trim().split('\n')[0];
    console.log(`   ${idx + 1}. ${firstLine.substring(0, 60)}`);
  });
  
  for (let pageIdx = 0; pageIdx < pages.length; pageIdx++) {
    const pageContent = pages[pageIdx].trim();
    const lines = pageContent.split('\n');
    let i = 0;
    
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      // Skip HTML comments
      if (trimmed.startsWith('<!--') && trimmed.endsWith('-->')) {
        i++;
        continue;
      }

      // Skip empty lines at start
      if (!trimmed && i === 0) { i++; continue; }

      // Handle image markdown ![alt](url) - simple side by side layout
      if (trimmed.match(/^!\[.*\]\(.+\)$/)) {
        // Check if this line contains multiple images
        const imagesOnLine = trimmed.match(/!\[([^\]]*)\]\(([^)]+)\)/g);
        
        if (imagesOnLine && imagesOnLine.length > 1) {
          // Multiple images on same line - simple clean side by side
          const images: Array<{alt: string, url: string}> = [];
          
          for (const imgMatch of imagesOnLine) {
            const urlMatch = imgMatch.match(/!\[([^\]]*)\]\(([^)]+)\)/);
            if (urlMatch) {
              images.push({ alt: urlMatch[1], url: urlMatch[2] });
            }
          }
          
          // Find signature and stamp
          const signature = images.find(img => !img.alt.toLowerCase().includes('stamp'));
          const stamp = images.find(img => img.alt.toLowerCase().includes('stamp'));
          
          if (signature && stamp) {
            try {
              const [sigBuf, stampBuf] = await Promise.all([
                fetchBuf(signature.url),
                fetchBuf(stamp.url)
              ]);
              
              if (sigBuf && stampBuf) {
                const sigType = detectImgType(sigBuf);
                const stampType = detectImgType(stampBuf);
                
                // Simple table: signature on left, stamp on right
                const imagesTable = new Table({
                  width: { size: 100, type: WidthType.PERCENTAGE },
                  rows: [
                    new TableRow({
                      children: [
                        new TableCell({
                          borders: { top: { style: BorderStyle.NONE, size: 0 }, bottom: { style: BorderStyle.NONE, size: 0 }, left: { style: BorderStyle.NONE, size: 0 }, right: { style: BorderStyle.NONE, size: 0 } },
                          width: { size: 60, type: WidthType.PERCENTAGE },
                          verticalAlign: "center",
                          children: [new Paragraph({
                            alignment: AlignmentType.LEFT,
                            children: [new ImageRun({ data: sigBuf, transformation: { width: 150, height: 50 }, type: sigType })],
                          })],
                        }),
                        new TableCell({
                          borders: { top: { style: BorderStyle.NONE, size: 0 }, bottom: { style: BorderStyle.NONE, size: 0 }, left: { style: BorderStyle.NONE, size: 0 }, right: { style: BorderStyle.NONE, size: 0 } },
                          width: { size: 40, type: WidthType.PERCENTAGE },
                          verticalAlign: "center",
                          children: [new Paragraph({
                            alignment: AlignmentType.LEFT,
                            children: [new ImageRun({ data: stampBuf, transformation: { width: 70, height: 70 }, type: stampType })],
                          })],
                        }),
                      ],
                    }),
                  ],
                });
                
                children.push(imagesTable);
                children.push(new Paragraph({ text: '', spacing: { after: 60 } }));
              }
            } catch (err) {
              console.error('Failed to load images:', err);
            }
          }
          
          i++;
          continue;
        }
        
        // Collect consecutive images (single image per line - stack vertically)
        const imageLines: string[] = [line];
        let j = i + 1;
        while (j < lines.length && lines[j].trim().match(/^!\[.*\]\(.+\)$/)) {
          imageLines.push(lines[j]);
          j++;
        }
        
        // Process all images and stack them vertically
        let successfulImages = 0;
        for (const imgLine of imageLines) {
          const match = imgLine.trim().match(/!\[([^\]]*)\]\(([^)]+)\)/);
          if (match) {
            const [, , imgUrl] = match;
            try {
              const buf = await fetchBuf(imgUrl);
              if (buf) {
                const imgType = detectImgType(buf);
                const nat = await getImgDims(buf);
                const { width, height } = nat ? scaleFit(nat.width, nat.height, 200, 100) : { width: 180, height: 80 };
                children.push(new Paragraph({
                  alignment: AlignmentType.LEFT,
                  children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })],
                  spacing: { after: successfulImages < imageLines.length - 1 ? 20 : 60 },
                }));
                successfulImages++;
              }
            } catch (err) {
              console.error('Failed to load image:', imgUrl, err);
            }
          }
        }
        
        i = j;
        continue;
      }

      // Table
      if (trimmed.startsWith('|') && lines[i + 1]?.trim().startsWith('|---')) {
        const hdrs = trimmed.split('|').filter(Boolean).map(s => s.trim());
        const rows: string[][] = [];
        i += 2;
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(lines[i].trim().split('|').filter(Boolean).map(s => s.trim()));
          i++;
        }
        children.push(new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ tableHeader: true, children: hdrs.map(h => new TableCell({ shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' }, children: [new Paragraph({ children: [new TextRun({ text: h.replace(/\*\*/g, '').replace(/\*/g, ''), bold: true, color: BLACK, size: 20, font: TNR })] })] })) }),
            ...rows.map(row => new TableRow({ children: row.map(cell => new TableCell({ shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' }, children: [new Paragraph({ children: [new TextRun({ text: cell.replace(/\*\*/g, '').replace(/\*/g, ''), size: 20, color: BLACK, font: TNR })] })] })) })),
          ],
        }));
        children.push(new Paragraph({ text: '' }));
        continue;
      }

      if (line.startsWith('#### '))      { children.push(new Paragraph({ children: [new TextRun({ text: line.slice(5).replace(/\*\*/g, '').replace(/\*/g, '').replace(/#/g, '').trim(), bold: true, size: H3_SIZE, color: BLACK, font: TNR })], spacing: { before: 200, after: 80 } })); }
      else if (line.startsWith('### ')) { children.push(new Paragraph({ children: [new TextRun({ text: line.slice(4).replace(/\*\*/g, '').replace(/\*/g, '').replace(/#/g, '').trim(), bold: true, size: H3_SIZE, color: BLACK, font: TNR })], spacing: { before: 200, after: 80 } })); }
      else if (line.startsWith('## '))  { children.push(new Paragraph({ children: [new TextRun({ text: line.slice(3).replace(/\*\*/g, '').replace(/\*/g, '').replace(/#/g, '').trim(), bold: true, size: H2_SIZE, color: BLACK, font: TNR })], spacing: { before: 320, after: 120 } })); }
      else if (line.startsWith('# '))   { children.push(new Paragraph({ children: [new TextRun({ text: line.slice(2).replace(/\*\*/g, '').replace(/\*/g, '').replace(/#/g, '').trim(), bold: true, size: 28, color: BLACK, font: TNR })], spacing: { before: 400, after: 160 } })); }
      else if (/^[-*]{3,}$/.test(trimmed)) { children.push(new Paragraph({ text: '___________________________________________', spacing: { after: 80 } })); }
      else if (trimmed === '')     { children.push(new Paragraph({ text: '', spacing: { after: 60 } })); }
      else {
        const bm = line.match(/^[*-]\s+(.+)/);
        // Strip any remaining image markdown or PAGE_BREAK markers before adding as text
        const cleanLine = line.replace(/!\[([^\]]*)\]\([^)]+\)/g, '').replace(/---PAGE_BREAK---/g, '');
        if (bm) children.push(new Paragraph({ bullet: { level: 0 }, children: boldParas(bm[1]), spacing: { after: 60 } }));
        else if (cleanLine.trim()) children.push(new Paragraph({ children: boldParas(cleanLine), spacing: { after: 80 } }));
      }
      i++;
    }
    
    // Add page break after each page except the last one
    if (pageIdx < pages.length - 1) {
      children.push(new Paragraph({ 
        text: '', 
        spacing: { before: 480, after: 0 },
        pageBreakBefore: true 
      }));
    }
  }

  // ── Footer ───────────────────────────────────────────────────
  children.push(new Paragraph({ text: '', spacing: { before: 480 } }));
  if (companyName) children.push(new Paragraph({ children: [new TextRun({ text: companyName, bold: true, size: BODY_SIZE, color: BLACK, font: TNR })], spacing: { after: 40 } }));
  children.push(new Paragraph({ children: [new TextRun({ text: 'Authorized Signatory', size: 20, color: BLACK, font: TNR })], spacing: { after: 120 } }));
  
  // Add signature and stamp from database in footer
  if (sigUrl) {
    const buf = await fetchBuf(sigUrl);
    if (buf) {
      const imgType = detectImgType(buf);
      const nat = await getImgDims(buf);
      const { width, height } = nat ? scaleFit(nat.width, nat.height, 200, 100) : { width: 180, height: 80 };
      children.push(new Paragraph({ alignment: AlignmentType.LEFT, children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })], spacing: { before: 60, after: 60 } }));
    }
  }
  
  if (footerText) {
    for (const ftLine of footerText.split('\n').filter((l: string) => l.trim())) {
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: ftLine.trim(), size: 18, color: '555555', font: TNR, italics: true })], spacing: { before: 240, after: 40 }, border: { top: { style: 'single', size: 6, color: '999999', space: 4 } } }));
    }
  }

  const doc = new Document({
    styles: { default: { document: { run: { font: TNR, size: BODY_SIZE, color: BLACK } } } },
    sections: [{ children }],
  });
  saveAs(await Packer.toBlob(doc), `${title.slice(0, 60).replace(/[^a-z0-9]/gi, '_')}_proposal.docx`);
}

// -- Clean markdown line -------------------------------------------------------
function cleanLine(text: string): string {
  return text
    .replace(/^#{1,6}\s+/, '')  // Remove # headers
    .replace(/\*\*([^*]+)\*\*/g, '$1')  // Remove ** bold
    .replace(/\*([^*]+)\*/g, '$1')  // Remove * italic
    .replace(/__([^_]+)__/g, '$1')  // Remove __ bold
    .replace(/_([^_]+)_/g, '$1')  // Remove _ italic
    .replace(/^-{3,}$/, '___________________________________________')  // Replace --- with underscores
    .replace(/^[*]{3,}$/, '___________________________________________')  // Replace *** with underscores
    .replace(/\*\*/g, '')  // Remove any remaining **
    .replace(/##/g, '')  // Remove any remaining ##
    .replace(/#/g, '')  // Remove any remaining #
    .replace(/\*/g, '')  // Remove any remaining *
    // eslint-disable-next-line no-misleading-character-class
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{1F300}-\u{1F9FF}]/gu, '')  // Remove emojis
    .trim();
}

// -- Proposal renderer ---------------------------------------------------------
function ProposalRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0, k = 0;
  while (i < lines.length) {
    const raw = lines[i];
    if (raw.trim().startsWith('|') && lines[i + 1]?.trim().startsWith('|---')) {
      const headers = raw.trim().split('|').filter(Boolean).map(s => cleanLine(s));
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(lines[i].trim().split('|').filter(Boolean).map(s => cleanLine(s)));
        i++;
      }
      elements.push(
        <div key={k++} className="overflow-x-auto my-3">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>{headers.map((h, j) => <th key={j} className="bg-[#F5F7FA] text-[#0F172A] px-3 py-2 text-left font-semibold border border-[#E2E8F0]">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} className={ri % 2 === 0 ? 'bg-white' : 'bg-[#F5F7FA]'}>
                  {row.map((cell, ci) => <td key={ci} className="px-3 py-1.5 border border-[#E2E8F0] text-[#475569] font-mono text-[11px]">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }
    const line = cleanLine(raw);
    if (raw.trim() === '---' || line === '') {
      elements.push(<div key={k++} className="h-1" />);
    } else if (raw.trim().startsWith('- ') || raw.trim().startsWith('* ')) {
      elements.push(<li key={k++} className="ml-4 list-disc text-[#475569] text-[12.5px]">{cleanLine(raw.trim().slice(2))}</li>);
    } else {
      elements.push(<p key={k++} className="leading-relaxed text-[#0F172A] text-[12.5px]">{line}</p>);
    }
    i++;
  }
  return <div className="space-y-1">{elements}</div>;
}

// -- Toast ---------------------------------------------------------------------
function Toast({ message, visible }: { message: string; visible: boolean }) {
  return (
    <div className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] transition-all duration-300 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}`}>
      <div className="bg-[#0F172A] text-white text-[12px] font-medium px-4 py-2 rounded-full flex items-center gap-2" style={{ boxShadow: '0 8px 24px -4px rgba(15,23,42,0.25)' }}>
        <span className="w-1.5 h-1.5 rounded-full bg-[#0083FF] shrink-0" />
        {message}
      </div>
    </div>
  );
}

// -- Stable match % (deterministic hash of tender id) -------------------------
function stableMatchPct(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (Math.imul(31, h) + id.charCodeAt(i)) | 0;
  }
  return 82 + (Math.abs(h) % 16); // always 8297
}

// -- Check if proposal has contact email ---------------------------------------
function hasContactEmail(proposalText: string): boolean {
  // Check if the proposal contains an email address
  const emailRegex = /[\w.-]+@[\w.-]+\.\w+/;
  return emailRegex.test(proposalText);
}

// -- Smart tender tag from title/description -----------------------------------
function tenderTag(tender: { title?: string; description?: string; source?: string }): string {
  const text = ((tender.title || '') + ' ' + (tender.description || '')).toLowerCase();
  if (/software|app|system|portal|ict|digital|data|cyber|network|server|web/.test(text)) return 'SFT';
  if (/construct|build|infrastructure|road|bridge|rehab|civil|works/.test(text)) return 'CON';
  if (/medical|hospital|health|clinic|pharmacy|diagnostic|lab/.test(text)) return 'MED';
  if (/consult|advisory|study|feasib|research|technical assist|training/.test(text)) return 'CNS';
  if (/supply|goods|equipment|material|furniture|vehicle|fleet/.test(text)) return 'SUP';
  if (/it|technology|telecom|satellit|radio|broadcast/.test(text)) return 'IT';
  if (tender.source === 'Umucyo (Gov)') return 'GOV';
  return 'TND';
}

// -- Sources -------------------------------------------------------------------
const ALL_SOURCES = [
  { key: 'all',           label: 'All sources',       icon: <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path strokeLinecap="round" d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg> },
  { key: 'ImvahoNshya',   label: 'ImvahoNshya',       icon: <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10l6 6v8a2 2 0 01-2 2z"/><polyline points="17 2 17 8 23 8"/></svg> },
  { key: 'Umucyo (Gov)',  label: 'Umucyo',            icon: <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M2 20h20M4 20V10l8-7 8 7v10"/></svg> },
  { key: 'Job in Rwanda', label: 'Job in Rwanda',     icon: <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path strokeLinecap="round" strokeLinejoin="round" d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/></svg> },
  { key: 'New Times Jobs',label: 'New Times Jobs',    icon: <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8L4 6v14a2 2 0 002 2z"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="16" y2="14"/></svg> },
];

// -- Tender card ---------------------------------------------------------------
const SOURCE_COLORS: Record<string, string> = {
  'Umucyo (Gov)': 'bg-emerald-50 text-emerald-700',
};

function TenderCard({
  tender, selected, generating, hasProposal, onGenerate, onView,
}: {
  tender: Tender; selected: boolean; generating: boolean; hasProposal: boolean;
  onGenerate: () => void; onView: () => void;
}) {
  const matchPct = stableMatchPct(tender.id || tender.title || '');
  const tag = tenderTag(tender);
  const [showShare, setShowShare] = useState(false);

  return (
    <article
      className={`rounded-2xl p-4 transition-all duration-150 ${selected || generating ? 'bg-[#F5F7FA]' : 'bg-white hover:bg-[#F5F7FA]'}`}
      style={{ 
        boxShadow: (selected || generating) 
          ? '0 0 0 3px rgba(59, 130, 246, 0.3), 0 8px 24px rgba(59, 130, 246, 0.25), 0 4px 12px rgba(168, 85, 247, 0.15)' 
          : '0 2px 12px rgba(15,23,42,0.10), 0 1px 4px rgba(15,23,42,0.06), 0 0 0 1px rgba(15,23,42,0.04)' 
      }}
    >
      {/* Top row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[11px] font-semibold bg-[#F1F5F9] text-[#475569] px-2 py-0.5 rounded-md shrink-0">
            {tag}
          </span>
          {tender.organization && tender.organization !== 'Not specified' && (
            <span className="text-[12.5px] font-medium text-[#475569] truncate">{tender.organization}</span>
          )}
          <span className="hidden sm:inline-flex items-center font-mono text-[10px] font-medium text-[#64748B] bg-[#F1F5F9] px-1.5 py-0.5 rounded-md tabular-nums shrink-0">
            {matchPct}% Match
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onView}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#475569] hover:text-[#0F172A] bg-white hover:bg-[#F5F7FA] border border-[#E2E8F0] px-2.5 py-1.5 rounded-2xl transition"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
            </svg>
            View
          </button>
          {generating ? (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white bg-[#0083FF] px-3 py-1.5 rounded-2xl">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
              </svg>
              Generating
            </span>
          ) : selected && hasProposal ? (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white bg-emerald-500 px-3 py-1.5 rounded-2xl">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
              </svg>
              Generated
            </span>
          ) : (
            <button
              onClick={onGenerate}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white bg-[#0083FF] hover:bg-[#006ACC] px-3 py-1.5 rounded-2xl transition"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
              Generate
            </button>
          )}
        </div>
      </div>

      {/* Title */}
      <h2
        onClick={onView}
        className="font-display font-bold text-[15px] tracking-[-0.015em] text-[#0F172A] hover:text-[#0083FF] leading-snug mb-1.5 cursor-pointer transition-colors line-clamp-2"
      >
        {tender.title}
      </h2>
      {!(selected && hasProposal) && (
        <p className="text-[12px] text-[#475569] mb-3.5 line-clamp-2">{tender.description}</p>
      )}

      {/* Bottom row */}
      <div className="flex items-center justify-between pt-2.5 border-t border-[#E2E8F0]/70 relative">
        <span className="font-mono text-[11.5px] text-[#94A3B8] tabular-nums">{tender.deadline || 'Not specified'}</span>
        <div className="flex items-center gap-2">
          {tender.source && (
            <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-md ${SOURCE_COLORS[tender.source] ?? 'bg-[#F5F7FA] text-[#475569]'}`}>
              {tender.source}
            </span>
          )}
          <button
            onClick={e => { e.stopPropagation(); setShowShare(v => !v); }}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F5F7FA] transition"
            title="Share tender"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
          </button>
        </div>
        {showShare && <SharePopover tender={tender} onClose={() => setShowShare(false)} />}
      </div>
    </article>
  );
}

// -- Share Popover -------------------------------------------------------------
function SharePopover({ tender, onClose }: { tender: Tender; onClose: () => void }) {
  const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://tender.pryro.com'}/tender/${tender.id}`;
  const shareText = `Check out this tender: ${tender.title}`;

  const copyLink = () => { navigator.clipboard.writeText(shareUrl); onClose(); };
  const shareWhatsApp = () => { window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`, '_blank'); onClose(); };
  const shareEmail = () => { window.open(`mailto:?subject=${encodeURIComponent(tender.title)}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`, '_blank'); onClose(); };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      // Don't close if click is inside the popover itself
      if ((e.target as HTMLElement).closest('[data-share-popover]')) return;
      onClose();
    };
    // Delay one frame so the opening click doesn't immediately close
    const id = requestAnimationFrame(() => document.addEventListener('click', handler));
    return () => { cancelAnimationFrame(id); document.removeEventListener('click', handler); };
  }, [onClose]);

  return (
    <div
      className="absolute bottom-10 right-0 z-50 bg-white rounded-2xl border border-[#E2E8F0] p-1 w-44"
      style={{ boxShadow: '0 8px 24px -4px rgba(15,23,42,0.12)' }}
      data-share-popover
      onClick={e => e.stopPropagation()}
    >
      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">Share</div>
      <button onClick={copyLink} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-[12px] font-medium text-[#0F172A] hover:bg-[#F5F7FA] transition">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#475569]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
        Copy link
      </button>
      <button onClick={shareWhatsApp} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-[12px] font-medium text-[#0F172A] hover:bg-[#F5F7FA] transition">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#25D366]" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.117 1.526 5.845L0 24l6.335-1.502A11.954 11.954 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.001-1.368l-.36-.214-3.728.883.916-3.618-.235-.372A9.818 9.818 0 1112 21.818z"/></svg>
        WhatsApp
      </button>
      <button onClick={shareEmail} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-xl text-[12px] font-medium text-[#0F172A] hover:bg-[#F5F7FA] transition">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#475569]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
        Email
      </button>
    </div>
  );
}

// -- Slide-Over Drawer ---------------------------------------------------------
function TenderDrawer({ tender, onClose, onGenerate }: { tender: Tender; onClose: () => void; onGenerate: () => void }) {
  const matchPct = stableMatchPct(tender.id || tender.title || '');
  const tag = tenderTag(tender);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      style={{ background: 'rgba(15,23,42,0.25)', backdropFilter: 'blur(1px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white w-full max-w-xl h-full border-l border-[#E2E8F0] flex flex-col animate-bento-in" style={{ boxShadow: '0 8px 24px -4px rgba(15,23,42,0.08)' }}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-[11px] font-semibold bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0] px-2 py-0.5 rounded-md">
              {tag}
            </span>
            <span className="font-mono text-[11px] font-semibold bg-emerald-500 text-white border border-emerald-600 px-2 py-0.5 rounded-md tabular-nums">
              {matchPct}% Match
            </span>
            <span className="font-mono text-[11px] text-[#94A3B8]">{tender.source}</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-2xl text-[#475569] hover:text-[#0F172A] hover:bg-[#F5F7FA] transition">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div>
            {tender.organization && tender.organization !== 'Not specified' && (
              <p className="text-[12.5px] font-semibold text-[#0083FF] mb-1">{tender.organization}</p>
            )}
            <h3 className="font-bold text-[18px] tracking-[-0.02em] text-[#0F172A] leading-snug mb-2">{tender.title}</h3>
            <p className="font-mono text-[11.5px] text-[#475569] tabular-nums">{tender.deadline || 'Deadline not specified'}</p>
          </div>

          {/* 3-cell metadata */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-[#F5F7FA] border border-[#E2E8F0]">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">Source</p>
              <p className="text-[12.5px] font-semibold text-[#0F172A] mt-1">{tender.source || ''}</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#F5F7FA] border border-[#E2E8F0]">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">Deadline</p>
              <p className="font-mono text-[12px] font-semibold text-[#0F172A] mt-1 tabular-nums">{tender.deadline || 'N/A'}</p>
            </div>
            <div className="p-3 rounded-2xl bg-[#EBF4FF]/60 border border-[#C3DCFF]">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#0083FF]">Status</p>
              <p className="text-[12.5px] font-semibold text-[#0F172A] mt-1">
                {tender.deadline?.toLowerCase().includes('closed') ? 'Closed' : 'Open'}
              </p>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#94A3B8]">Official Tender Notice & Scope</h4>
            <div className="text-[13px] text-[#0F172A] leading-relaxed bg-[#F5F7FA] p-4 rounded-2xl border border-[#E2E8F0]">
              {tender.description || 'No description available.'}
            </div>
          </div>

          {/* requirements… */}
          {tender.requirements && (
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#94A3B8]">Mandatory Eligibility & Submission Checklist</h4>
              <ul className="space-y-2">
                {tender.requirements.split('\n').filter(r => r.trim()).map((req, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[12.5px] text-[#0F172A] bg-[#F5F7FA] border border-[#E2E8F0] px-3.5 py-2.5 rounded-2xl">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#0083FF] shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                    <span>{cleanLine(req)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* External link */}
          {tender.url && (
            <a href={tender.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0083FF] hover:text-[#006ACC] transition">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
              </svg>
              View original notice
            </a>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F5F7FA] flex items-center justify-between gap-3 shrink-0">
          <button onClick={onClose} className="px-4 py-2 rounded-2xl text-[13px] font-medium text-[#475569] hover:text-[#0F172A] hover:bg-slate-200/70 transition">
            Close
          </button>
          <button
            onClick={() => { onGenerate(); onClose(); }}
            className="bg-[#0083FF] hover:bg-[#006ACC] text-white font-medium text-[13px] px-5 py-2 rounded-2xl inline-flex items-center gap-2 transition"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Generate AI Proposal
          </button>
        </div>
      </div>
    </div>
  );
}

// -- Parse AI markdown into 4 named sections ----------------------------------
type ProposalSections = {
  execSummary: string;
  methodology: string;
  personnel: string;
  financial: string;
  raw: string;
};

function parseProposalSections(markdown: string): ProposalSections {
  const lines = markdown.split('\n');
  const sections: ProposalSections = { execSummary: '', methodology: '', personnel: '', financial: '', raw: markdown };

  // Keywords that map to each section
  const execKw   = /executive\s*summary|introduction|cover\s*letter|overview/i;
  const methKw   = /methodology|technical\s*approach|workplan|work\s*plan|scope\s*of\s*work|approach/i;
  const persKw   = /personnel|team|qualif|staff|key\s*person|proposed\s*team/i;
  const finKw    = /financial|budget|pricing|cost|schedule|deliverable|payment/i;

  let current: keyof Omit<ProposalSections, 'raw'> | null = null;
  const buckets: Record<string, string[]> = { execSummary: [], methodology: [], personnel: [], financial: [] };

  for (const line of lines) {
    const isHeading = /^#{1,3}\s/.test(line);
    if (isHeading) {
      const text = line.replace(/^#{1,3}\s+/, '').toLowerCase();
      if (execKw.test(text))   { current = 'execSummary'; continue; }
      if (methKw.test(text))   { current = 'methodology'; continue; }
      if (persKw.test(text))   { current = 'personnel';   continue; }
      if (finKw.test(text))    { current = 'financial';   continue; }
      // heading not matched  push to current bucket or fall through
    }
    if (current) buckets[current].push(line);
  }

  sections.execSummary = buckets.execSummary.join('\n').trim();
  sections.methodology = buckets.methodology.join('\n').trim();
  sections.personnel   = buckets.personnel.join('\n').trim();
  sections.financial   = buckets.financial.join('\n').trim();

  // If parsing found nothing (the AI used different headings), fall back to
  // splitting the document into 4 roughly equal quarters
  const totalLines = lines.filter(l => l.trim()).length;
  const allEmpty = !sections.execSummary && !sections.methodology && !sections.personnel && !sections.financial;
  if (allEmpty && totalLines > 4) {
    const bodyLines = lines.filter(l => l.trim());
    const q = Math.ceil(bodyLines.length / 4);
    sections.execSummary = bodyLines.slice(0, q).join('\n');
    sections.methodology = bodyLines.slice(q, q * 2).join('\n');
    sections.personnel   = bodyLines.slice(q * 2, q * 3).join('\n');
    sections.financial   = bodyLines.slice(q * 3).join('\n');
  }

  return sections;
}

// -- Proposal Studio -----------------------------------------------------------
const TONES = ['Formal RPPA', 'Executive Concise', 'Technical Detail'] as const;
type Tone = typeof TONES[number];

function ProposalStudio({
  proposal, generating, selectedTender, chatInput, setChatInput, chatLoading, onSendChat, onRegenerate,
}: {
  proposal: string; generating: boolean; selectedTender: Tender | null;
  chatInput: string; setChatInput: (v: string) => void; chatLoading: boolean;
  onSendChat: () => void;
  onRegenerate: (sectionKey: string, instruction: string) => void;
}) {
  const [streamPct, setStreamPct]   = useState(0);
  const [streamStage, setStreamStage] = useState('Analysing tender requirements…');
  const streamRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [tone, setTone] = useState<Tone>('Formal RPPA');
  const [sections, setSections] = useState<ProposalSections | null>(null);
  const [regenLoading, setRegenLoading] = useState<string | null>(null);

  // Parse proposal into sections whenever it changes
  useEffect(() => {
    if (proposal && !generating) {
      setSections(parseProposalSections(proposal));
    } else if (!proposal) {
      setSections(null);
    }
  }, [proposal, generating]);

  // Streaming animation
  useEffect(() => {
    if (generating) {
      setStreamPct(0);
      let pct = 0;
      const stages = ['Analysing tender requirements…', 'Injecting compliance credentials…', 'Finalizing financial schedule…'];
      streamRef.current = setInterval(() => {
        pct = Math.min(99, pct + Math.random() * 4 + 1);
        setStreamPct(Math.round(pct));
        setStreamStage(stages[pct < 40 ? 0 : pct < 80 ? 1 : 2]);
      }, 160);
    } else {
      if (streamRef.current) clearInterval(streamRef.current);
      setStreamPct(100);
    }
    return () => { if (streamRef.current) clearInterval(streamRef.current); };
  }, [generating]);

  const handleSectionRegen = async (key: string, label: string) => {
    setRegenLoading(key);
    const instruction = `Rewrite only the "${label}" section of the proposal${tone !== 'Formal RPPA' ? ` using a ${tone} tone` : ''}.`;
    await onRegenerate(key, instruction);
    setRegenLoading(null);
  };

  // -- Empty state --------------------------------------------------------
  if (!generating && !proposal) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center studio-dot-grid" style={{ minHeight: 440 }}>
        <div className="w-12 h-12 rounded-2xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#94A3B8] mb-3.5" style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
          <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
          </svg>
        </div>
        <p className="font-semibold text-[14px] text-[#475569] mb-1">Click a tender to generate a proposal</p>
      </div>
    );
  }

  // -- Streaming state ----------------------------------------------------
  if (generating) {
    return (
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        <div className="p-3.5 rounded-2xl bg-blue-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#0F172A] animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            <span className="text-[12.5px] font-semibold text-[#0F172A]">{streamStage}</span>
          </div>
          <span className="font-mono text-[11px] font-bold text-[#0F172A] tabular-nums">{streamPct}%</span>
        </div>
        <div className="p-4 rounded-2xl bg-gradient-to-r from-green-100 via-purple-100 to-blue-100 space-y-2.5 animate-gradient-x">
          <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#475569] font-bold">Drafting executive response</p>
          <p className="text-[12.5px] text-[#0F172A] leading-relaxed min-h-[96px]">
            {selectedTender ? `Preparing bid for: ${selectedTender.title?.slice(0, 80)}` : 'Generating proposal'}
            <span className="inline-flex gap-1 ml-2 align-middle">
              <span className="w-1.5 h-1.5 bg-[#0083FF] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-1.5 h-1.5 bg-[#0083FF] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="w-1.5 h-1.5 bg-[#0083FF] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </span>
          </p>
        </div>
      </div>
    );
  }

  // -- Active structured proposal -----------------------------------------
  const sectionDefs: { key: keyof Omit<ProposalSections,'raw'>; label: string; num: string }[] = [
    { key: 'execSummary', label: 'Executive Summary',                  num: '1.' },
    { key: 'methodology', label: 'Technical Methodology & Workplan',   num: '2.' },
    { key: 'personnel',   label: 'Key Personnel & Qualifications',     num: '3.' },
    { key: 'financial',   label: 'Financial & Compliance Schedule',    num: '4.' },
  ];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4 space-y-4 pb-24">

        {/* Context + compliance banner */}
        {selectedTender && (
          <div className="p-3.5 rounded-2xl bg-[#F5F7FA] border border-[#E2E8F0] space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold bg-emerald-600 text-white px-1.5 py-0.5 rounded-lg">RDB ✓</span>
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold bg-emerald-600 text-white px-1.5 py-0.5 rounded-lg">Tax Clearance ✓</span>
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold bg-emerald-600 text-white px-1.5 py-0.5 rounded-lg">RSSB ✓</span>
            </div>
            <h3 className="font-bold text-[13px] text-[#0F172A] leading-snug line-clamp-2">{selectedTender.title}</h3>
          </div>
        )}

        {/* Tone selector */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Proposal Tone</span>
          <div className="flex items-center gap-1 bg-[#F5F7FA] p-0.5 rounded-2xl border border-[#E2E8F0]">
            {TONES.map(t => (
              <button
                key={t}
                onClick={() => setTone(t)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium transition ${
                  tone === t ? 'bg-white text-[#0083FF] border border-[#C3DCFF] font-semibold' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Structured Sections */}
        {sectionDefs.map(({ key, label, num }) => (
          <div key={key} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#475569]">
                {num} {label}
              </h4>
              <button
                onClick={() => handleSectionRegen(key, label)}
                disabled={regenLoading === key}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0083FF] hover:text-[#006ACC] disabled:opacity-50 transition"
              >
                {regenLoading === key ? (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4"/>
                  </svg>
                )}
                <span>Regenerate</span>
              </button>
            </div>
            <div
              contentEditable
              suppressContentEditableWarning
              className="text-[12.5px] text-[#0F172A] leading-relaxed p-3.5 rounded-2xl bg-white border border-[#E2E8F0] focus:outline-none focus:border-[#0083FF] transition min-h-[64px]"
            >
              {sections?.[key] ? (
                <ProposalRenderer content={sections[key] as string} />
              ) : (
                <span className="text-[#94A3B8] italic text-[12px]">No content parsed for this section.</span>
              )}
            </div>
          </div>
        ))}

        {/* Chat refinement */}
        <div className="p-3 rounded-2xl bg-[#F5F7FA] border border-[#E2E8F0] space-y-2">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">Refine with AI</p>
          <div className="flex gap-2">
            <input
              type="text" value={chatInput} onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !chatLoading) onSendChat(); }}
              placeholder={`e.g. Make it more ${tone === 'Executive Concise' ? 'concise' : 'formal'}, add local references`}
              disabled={chatLoading}
              className="flex-1 text-[12px] px-3 py-2 bg-white border border-[#E2E8F0] rounded-2xl focus:outline-none focus:border-[#0083FF] transition"
            />
            <button
              onClick={onSendChat} disabled={chatLoading || !chatInput.trim()}
              className="px-3 py-2 bg-[#0083FF] text-white text-[12px] font-semibold rounded-2xl hover:bg-[#006ACC] disabled:opacity-50 transition shrink-0"
            >
              {chatLoading ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
                </svg>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

// -- Main content --------------------------------------------------------------
function DashboardContent() {
  const params = useSearchParams();
  const router = useRouter();

  const [tenders, setTenders] = useState<Tender[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTender, setSelectedTender] = useState<Tender | null>(null);
  const [proposal, setProposal] = useState('');
  const [generating, setGenerating] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [profile, setProfile] = useState<{
    company_name?: string; company_address?: string; company_email?: string; company_bio?: string;
    required_documents?: string[]; former_clients?: { name: string; project: string }[];
    company_phone?: string; company_website?: string; company_ref_prefix?: string;
    logo_url?: string; signature_url?: string; proposal_length?: string;
    proposal_header_template?: string; proposal_header_accent_color?: string;
    proposal_header_image_url?: string; proposal_header_text?: string; proposal_footer_text?: string;
  } | null>(null);
  const [customMode, setCustomMode] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customGenerating, setCustomGenerating] = useState(false);
  const [customProposal, setCustomProposal] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [emailTarget, setEmailTarget] = useState<{ id: string; tender_name: string; content: string; created_at: string } | null>(null);
  const [customChatInput, setCustomChatInput] = useState('');
  const [customChatLoading, setCustomChatLoading] = useState(false);

  // Header bar state
  const [sourceOpen, setSourceOpen] = useState(false);
  const [selectedSource, setSelectedSource] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'closing'>('newest');
  const [paymentStatus, setPaymentStatus] = useState<'success' | 'failed' | 'pending' | null>(null);

  // Center tabs
  const [centerTab, setCenterTab] = useState<'feed' | 'saved'>('feed');

  // Slide-over drawer
  const [drawerTender, setDrawerTender] = useState<Tender | null>(null);

  // Pre-flight modal
  const [preFlightTender, setPreFlightTender] = useState<Tender | null>(null);

  // Toast
  const [toast, setToast] = useState({ message: '', visible: false });
  const toastRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    if (toastRef.current) clearTimeout(toastRef.current);
    setToast({ message: msg, visible: true });
    toastRef.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2400);
  };

  // Quick actions popover
  const [qaOpen, setQaOpen] = useState(false);

  // Missing items modal (shown after Generate when items aren't in catalogue)
  type MissingItemUI = { name: string; description?: string; unit?: string; estimated_qty?: number; unit_price?: string; margin_pct?: string; saved?: boolean };
  const [missingItems, setMissingItems]             = useState<MissingItemUI[]>([]);
  const [showMissingModal, setShowMissingModal]     = useState(false);
  const [missingItemSaving, setMissingItemSaving]   = useState<string | null>(null);
  const [missingItemMsg, setMissingItemMsg]         = useState('');
  const [missingQuoteSupplier, setMissingQuoteSupplier] = useState('');
  const [missingQuoteCategory, setMissingQuoteCategory] = useState('goods');
  const [missingQuoteLink, setMissingQuoteLink]     = useState('');
  const [missingQuoteId, setMissingQuoteId]         = useState('');
  const [missingQuoteLoading, setMissingQuoteLoading] = useState(false);
  const [missingQuoteSending, setMissingQuoteSending] = useState(false);
  const [missingQuoteEmailMsg, setMissingQuoteEmailMsg] = useState('');
  const [suppliersList, setSuppliersList]           = useState<{ id: string; name: string; whatsapp?: string }[]>([]);
  const [categoryOptions, setCategoryOptions]       = useState<string[]>(['goods', 'service']);
  // Notification bell
  const [bellOpen, setBellOpen]                     = useState(false);
  const [unreadQuotes, setUnreadQuotes]             = useState(0);
  const [submittedQuotes, setSubmittedQuotes]       = useState<{ id: string; title: string; supplier_name: string | null; responded_at: string | null }[]>([]);

  // Onboarding
  const [userId, setUserId]                         = useState('');
  const [showOnboarding, setShowOnboarding]         = useState(false);
  const [onboardingStep, setOnboardingStep]         = useState<string | undefined>(undefined);
  const [showOnboardingReminder, setShowOnboardingReminder] = useState(false);
  const [onboardingIncompleteItems, setOnboardingIncompleteItems] = useState<{ type: string; label: string }[]>([]);

  const sourceMenuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const qaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sourceMenuRef.current && !sourceMenuRef.current.contains(e.target as Node)) setSourceOpen(false);
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
      if (qaRef.current && !qaRef.current.contains(e.target as Node)) setQaOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const p = params.get('payment');
    if (p === 'success' || p === 'failed' || p === 'pending') {
      setPaymentStatus(p as 'success' | 'failed' | 'pending');
      setTimeout(() => setPaymentStatus(null), 8000);
      window.history.replaceState({}, '', '/dashboard');
    }
    if (params.get('custom') === '1') {
      setCustomMode(true);
    } else {
      fetchTenders(params.get('category') || '');
    }
    // Auto-open drawer for shared tender link
    const openTenderId = params.get('openTender');
    if (openTenderId) {
      window.history.replaceState({}, '', '/dashboard');
      // Wait for tenders to load then find and open the drawer
      const tryOpen = (attempts = 0) => {
        setTimeout(() => {
          setTenders(prev => {
            const found = prev.find(t => t.id === openTenderId);
            if (found) {
              setDrawerTender(found);
            } else if (attempts < 8) {
              tryOpen(attempts + 1);
            }
            return prev;
          });
        }, 600);
      };
      tryOpen();
    }
    import('@/lib/supabase').then(({ supabase }) => {
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          setUserId(user.id);
          
          supabase.from('profiles')
            .select('company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,company_bio,required_documents,former_clients,logo_url,signature_url,proposal_length,proposal_header_template,proposal_header_accent_color,proposal_header_image_url,proposal_header_text,proposal_footer_text,onboarding_completed,onboarding_dismissed')
            .eq('id', user.id).single()
            .then(({ data }) => { 
              if (data) {
                setProfile(data);
                
                // Check if should show onboarding
                const isOnboardingComplete = data.onboarding_completed;
                const isOnboardingDismissed = data.onboarding_dismissed;
                const hasCompanyInfo = !!(data.company_name && data.company_email);
                const hasProposalSettings = !!data.proposal_length;

                // Check notification preferences separately
                supabase.from('notification_preferences')
                  .select('id')
                  .eq('user_id', user.id)
                  .single()
                  .then(({ data: notifPrefs }) => {
                    const hasNotificationSettings = !!notifPrefs;

                    // Show onboarding modal if not completed and not dismissed
                    if (!isOnboardingComplete && !isOnboardingDismissed) {
                      // Show after a short delay
                      setTimeout(() => setShowOnboarding(true), 1000);
                    }

                    // Build incomplete items list for reminder and badge
                    const incomplete: { type: string; label: string }[] = [];
                    if (!hasCompanyInfo) incomplete.push({ type: 'company', label: 'Company Information' });
                    if (!hasProposalSettings) incomplete.push({ type: 'proposal', label: 'Proposal Settings' });
                    if (!hasNotificationSettings) incomplete.push({ type: 'notifications', label: 'Tender Notifications' });
                    
                    // Check other optional items
                    supabase.from('pricing_items').select('id').eq('user_id', user.id).limit(1).then(({ data: pricing }) => {
                      if (!pricing || pricing.length === 0) incomplete.push({ type: 'pricing', label: 'Pricing Catalogue' });
                      
                      supabase.from('company_documents').select('id').eq('user_id', user.id).limit(1).then(({ data: docs }) => {
                        if (!docs || docs.length === 0) incomplete.push({ type: 'documents', label: 'Company Documents' });
                        
                        setOnboardingIncompleteItems(incomplete);
                        
                        // Show reminder if there are incomplete items and onboarding was dismissed
                        if (incomplete.length > 0 && isOnboardingDismissed && !isOnboardingComplete) {
                          setShowOnboardingReminder(true);
                        }
                      });
                    });
                  });
              }
            });

          // Load unread submitted quotes for bell
          supabase.from('supplier_quote_requests')
            .select('id, title, supplier_name, responded_at', { count: 'exact' })
            .eq('user_id', user.id)
            .eq('status', 'submitted')
            .order('responded_at', { ascending: false })
            .then(({ data, count }) => {
              setUnreadQuotes(count || 0);
              setSubmittedQuotes((data || []).map((q: any) => ({ id: q.id, title: q.title, supplier_name: q.supplier_name, responded_at: q.responded_at })));
            });
        }
      });
    });
  }, [params]);

  const handleOnboardingClose = async () => {
    setShowOnboarding(false);
    // Update dismissed flag
    if (userId) {
      import('@/lib/supabase').then(({ supabase }) => {
        supabase.from('profiles')
          .update({ onboarding_dismissed: true, onboarding_dismissed_at: new Date().toISOString() })
          .eq('id', userId)
          .then(() => {
            // Show reminder if there are incomplete items
            if (onboardingIncompleteItems.length > 0) {
              setShowOnboardingReminder(true);
            }
          });
      });
    }
  };

  const handleReminderDismiss = () => {
    setShowOnboardingReminder(false);
    // Update last reminder shown timestamp
    if (userId) {
      import('@/lib/supabase').then(({ supabase }) => {
        supabase.from('profiles')
          .update({ last_reminder_shown_at: new Date().toISOString() })
          .eq('id', userId);
      });
    }
  };

  const handleOpenOnboarding = (step?: string) => {
    setOnboardingStep(step);
    setShowOnboarding(true);
    setShowOnboardingReminder(false);
  };

  const handleGoToSettings = (tab: string) => {
    router.push(`/settings?tab=${tab}`);
  };


  const fetchTenders = async (cat: string) => {
    setLoading(true); setError(''); setSelectedTender(null); setProposal('');
    try {
      const keywords = cat.trim() ? cat.trim().split(/\s+/) : [];
      const primaryKeyword = keywords[0] ?? '';
      const res = await fetch('/api/tenders?category=' + encodeURIComponent(primaryKeyword));
      const data = await res.json();
      if (data.success) {
        let results = data.tenders;
        if (keywords.length > 1) {
          const extras = await Promise.all(
            keywords.slice(1).map(kw =>
              fetch('/api/tenders?category=' + encodeURIComponent(kw))
                .then(r => r.json()).then(d => d.success ? d.tenders : []).catch(() => [])
            )
          );
          const seen = new Set(results.map((t: Tender) => t.id));
          for (const batch of extras) {
            for (const t of batch) {
              if (!seen.has(t.id)) { seen.add(t.id); results = [...results, t]; }
            }
          }
        }
        setTenders(results);
        if (!results.length) setError('No tenders found.');
      } else { setError(data.error || 'Failed.'); setTenders([]); }
    } catch { setError('Network error.'); setTenders([]); }
    finally { setLoading(false); }
  };

  const generateProposal = async (tender: Tender, bidPrice?: string, bidCurrency?: string) => {
    setSelectedTender(tender); setGenerating(true); setProposal(''); setError('');
    setMissingItems([]); setShowMissingModal(false); setMissingQuoteLink(''); setMissingQuoteId('');
    try {
      const { data: { session } } = await (await import('@/lib/supabase')).supabase.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`;
      const res = await fetch('/api/generate-proposal', {
        method: 'POST', headers,
        body: JSON.stringify({
          tenderDetails: tender.title + '\n\n' + tender.description,
          requirements: tender.requirements,
          tenderName: tender.title,
          bidPrice: bidPrice ? `${bidCurrency || 'RWF'} ${bidPrice}` : undefined,
          // No companyInfo — the API route loads it fresh from the DB
          // (including proposal_length, header template, bio, pricing items)
        }),
      });
      const data = await res.json();
      if (data.success) {
        setProposal(data.proposal);
        showToast('Proposal ready');
        // Always show the pricing modal after generation so you can
        // review/add prices. missingItems may be empty (all items already in
        // catalogue) … the modal still shows so you can send a supplier quote
        // for anything you want to price-check.
        const items = (data.missingItems || []).map((item: any) => ({
          ...item, unit_price: '', margin_pct: '0', saved: false,
        }));
        setMissingItems(items);
        // Lazy-load suppliers + pricing categories
        if (session?.access_token) {
          try {
            const [supRes, catRes] = await Promise.all([
              fetch('/api/suppliers', { headers: { Authorization: `Bearer ${session.access_token}` } }),
              fetch('/api/pricing-categories', { headers: { Authorization: `Bearer ${session.access_token}` } }),
            ]);
            const supData = await supRes.json();
            const catData = await catRes.json();
            if (supData.success) setSuppliersList(supData.suppliers.map((s: any) => ({ id: s.id, name: s.name, whatsapp: s.whatsapp })));
            if (catData.success) setCategoryOptions(['goods', 'service', ...(catData.categories || []).map((c: any) => c.name)]);
          } catch { /* non-critical */ }
        }
        setShowMissingModal(true);
      } else { setError(data.error || 'Failed.'); }
    } catch { setError('Error.'); } finally { setGenerating(false); }
  };

  const sendChatUpdate = async () => {
    if (!chatInput.trim() || !proposal) return;
    setChatLoading(true);
    try {
      const res = await fetch('/api/adjust-proposal', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposal, instruction: chatInput }),
      });
      const data = await res.json();
      if (data.success) { setProposal(data.proposal); setChatInput(''); showToast('Proposal updated'); }
      else setError(data.error || 'Failed to update.');
    } catch { setError('Network error.'); } finally { setChatLoading(false); }
  };

  const generateCustomProposal = async () => {
    if (!customText.trim()) return;
    setCustomGenerating(true); setCustomProposal(''); setError('');
    try {
      const { data: { session } } = await (await import('@/lib/supabase')).supabase.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`;
      const res = await fetch('/api/generate-proposal', {
        method: 'POST', headers,
        body: JSON.stringify({ tenderDetails: customText, requirements: customText, tenderName: 'Custom Proposal' }),
      });
      const data = await res.json();
      if (data.success) { setCustomProposal(data.proposal); showToast('Custom proposal ready'); }
      else { setError(data.error || 'Failed.'); }
    } catch { setError('Error generating proposal.'); } finally { setCustomGenerating(false); }
  };

  const sendCustomChat = async () => {
    if (!customChatInput.trim() || !customProposal) return;
    setCustomChatLoading(true);
    try {
      const res = await fetch('/api/adjust-proposal', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposal: customProposal, instruction: customChatInput }),
      });
      const data = await res.json();
      if (data.success) { setCustomProposal(data.proposal); setCustomChatInput(''); }
    } catch { /* ignore */ } finally { setCustomChatLoading(false); }
  };

  // Filtering
  const filteredTenders = tenders.filter(t => {
    const srcOk = selectedSource === 'all' || t.source === selectedSource;
    const q = searchInput.toLowerCase().trim();
    const qOk = !q || t.title?.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q) || t.organization?.toLowerCase().includes(q);
    return srcOk && qOk;
  });

  const sortedTenders = [...filteredTenders].sort((a, b) => {
    if (sortOrder === 'closing') {
      const aClosed = a.deadline?.toLowerCase().includes('closed');
      const bClosed = b.deadline?.toLowerCase().includes('closed');
      if (aClosed && !bClosed) return 1;
      if (!aClosed && bClosed) return -1;
    }
    return 0;
  });

  const openTenders = sortedTenders.filter(t => !t.deadline?.toLowerCase().includes('closed'));
  const closedTenders = sortedTenders.filter(t => t.deadline?.toLowerCase().includes('closed'));

  const selectedSourceLabel = ALL_SOURCES.find(s => s.key === selectedSource)?.label ?? 'All sources';

  // -- Custom proposal mode ----------------------------------------------
  if (customMode) return (
    <div className="flex flex-col gap-3 lg:h-full lg:overflow-hidden">
      {/* Header */}
      <header className="bg-white rounded-2xl border border-[#E2E8F0] px-4 py-3 flex items-center gap-3 shrink-0" style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
        <button
          onClick={() => { setCustomMode(false); setCustomProposal(''); setCustomText(''); window.history.replaceState({}, '', '/dashboard'); fetchTenders(''); }}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#475569] hover:text-[#0083FF] transition"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
          Back
        </button>
        <div className="w-px h-4 bg-[#E2E8F0]" />
        <h1 className="text-[13px] font-semibold text-[#0F172A]">Custom Brief-to-Proposal Generator</h1>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-1 gap-3">
          {/* Input */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col gap-3" style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
            <div>
              <h3 className="font-semibold text-[14px] text-[#0F172A]">Blank Brief-to-Proposal</h3>
              <p className="text-[12px] text-[#475569] mt-0.5">Paste any offline tender notice, ToR, or RFP summary.</p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">Procuring Entity</label>
                <input type="text" placeholder="e.g. Ministry of ICT & Innovation" className="w-full px-3.5 py-2 rounded-2xl bg-[#F5F7FA] border border-[#E2E8F0] text-[13px] focus:outline-none focus:border-[#0083FF] transition" />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[#475569] mb-1">Tender Title or Scope Brief</label>
                <textarea
                  value={customText} onChange={e => setCustomText(e.target.value)}
                  rows={8}
                  placeholder="Paste terms of reference, scope of works, or deliverables..."
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F5F7FA] border border-[#E2E8F0] text-[13px] focus:outline-none focus:border-[#0083FF] resize-none transition"
                />
              </div>
              <button
                onClick={generateCustomProposal} disabled={customGenerating || !customText.trim()}
                className="inline-flex items-center gap-2 bg-[#0083FF] hover:bg-[#006ACC] disabled:opacity-50 text-white font-medium text-[13px] px-5 py-2.5 rounded-2xl transition"
              >
                {customGenerating ? (
                  <><svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>Generating</>
                ) : (
                  <><svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>Generate Custom Proposal</>
                )}
              </button>
              {error && <p className="text-[12px] text-red-600 bg-red-50 px-3 py-2 rounded-2xl">{error}</p>}
            </div>
          </div>

          {/* Output */}
          {(customGenerating || customProposal) && (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col gap-3" style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Generated Proposal</p>
                {customProposal && (
                  <div className="flex gap-1.5">
                    <button onClick={() => { navigator.clipboard.writeText(customProposal); showToast('Copied'); }} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#475569] hover:text-[#0F172A] bg-[#F5F7FA] border border-[#E2E8F0] px-2 py-1 rounded-lg transition">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                      Copy
                    </button>
                    <button onClick={() => downloadDocx(customProposal, 'Custom_Proposal')} className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0083FF] bg-[#EBF4FF] border border-[#C3DCFF] px-2 py-1 rounded-lg transition hover:bg-[#C3DCFF]/70">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                      Export .DOCX
                    </button>
                  </div>
                )}
              </div>
              {customGenerating ? (
                <div className="flex items-center justify-center h-40">
                  <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#0083FF] border-t-transparent" />
                </div>
              ) : (
                <>
                  <div className="bg-[#F5F7FA] border border-[#E2E8F0] rounded-2xl p-4 overflow-y-auto max-h-[50vh]">
                    <ProposalRenderer content={customProposal} />
                  </div>
                  {/* Chat refine */}
                  <div className="flex gap-2 p-2.5 bg-[#F5F7FA] border border-[#E2E8F0] rounded-2xl">
                    <input
                      type="text" value={customChatInput} onChange={e => setCustomChatInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !customChatLoading) sendCustomChat(); }}
                      placeholder="Refine your proposal" disabled={customChatLoading}
                      className="flex-1 text-[12px] px-3 py-2 bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0083FF] transition"
                    />
                    <button onClick={sendCustomChat} disabled={customChatLoading || !customChatInput.trim()}
                      className="px-3 py-2 bg-[#0083FF] text-white text-[12px] font-semibold rounded-lg hover:bg-[#006ACC] disabled:opacity-50 transition">
                      {customChatLoading ? '' : 'Send'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <Toast message={toast.message} visible={toast.visible} />
    </div>
  );

  // -- Main feed ---------------------------------------------------------
  return (
    <div className="flex flex-col gap-3 lg:h-full lg:overflow-hidden">

      {/* Payment banner */}
      {paymentStatus && (
        <div className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl border shrink-0 ${paymentStatus === 'success' ? 'bg-emerald-50 border-emerald-200' : paymentStatus === 'failed' ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
          <p className={`text-[12px] font-medium ${paymentStatus === 'success' ? 'text-emerald-800' : paymentStatus === 'failed' ? 'text-red-800' : 'text-amber-800'}`}>
            {paymentStatus === 'success' ? '? Payment successful. Your subscription is now active.' : paymentStatus === 'failed' ? '? Payment failed. Please try again.' : '? Payment pending. We will notify you once confirmed.'}
          </p>
        </div>
      )}

      {/* TOP HEADER BAR */}
      <header className="bg-white rounded-2xl border border-[#E2E8F0] px-3 py-2 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-2.5 shrink-0" style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
        {/* Left: Source + Search + Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 min-w-0">
          {/* Source dropdown */}
          <div className="relative shrink-0" ref={sourceMenuRef}>
            <button
              type="button"
              onClick={() => setSourceOpen(o => !o)}
              className="w-full sm:w-auto flex items-center justify-between gap-2.5 bg-[#F5F7FA] hover:bg-[#EBF4FF] text-[#0F172A] text-[13px] font-medium rounded-2xl px-3 py-1.5 transition"
              style={{ boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}
            >
              <span className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#0F172A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                <span>{selectedSourceLabel}</span>
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#475569]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            {sourceOpen && (
              <div className="absolute left-0 mt-1.5 w-56 bg-white rounded-2xl border border-[#E2E8F0] p-1.5 z-40" style={{ boxShadow: '0 8px 24px -4px rgba(15,23,42,0.08)' }}>
                {ALL_SOURCES.map(src => (
                  <button
                    key={src.key}
                    onClick={() => { setSelectedSource(src.key); setSourceOpen(false); }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-2xl text-[12.5px] font-medium transition ${selectedSource === src.key ? 'bg-[#0083FF] text-white font-semibold' : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F5F7FA]'}`}
                  >
                    <span className="flex items-center gap-2">{src.icon}<span>{src.label}</span></span>
                    {selectedSource === src.key && (
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-white shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="hidden sm:block w-px h-5 bg-[#E2E8F0] shrink-0" />

          {/* Search */}
          <div className="relative flex-1 flex items-center min-w-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#94A3B8] absolute left-2.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35"/></svg>
            <input
              id="globalSearchInput"
              data-tour="tender-search"
              type="text"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') fetchTenders(searchInput); }}
              placeholder="Search tenders..."
              className="w-full bg-transparent text-[#0F172A] placeholder:text-[#94A3B8] text-[13px] pl-8 pr-4 py-1.5 rounded-2xl focus:outline-none focus:bg-[#F5F7FA] transition"
            />
            {searchInput && (
              <button onClick={() => setSearchInput('')} className="absolute right-2 text-[#94A3B8] hover:text-[#0F172A] p-1 rounded-md transition">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            )}
          </div>

          <button
            onClick={() => fetchTenders(searchInput)}
            className="bg-[#0083FF] hover:bg-[#006ACC] text-white font-medium text-[13px] px-4 py-1.5 rounded-2xl transition shrink-0"
          >
            Search
          </button>
        </div>

        <div className="hidden xl:block w-px h-5 bg-[#E2E8F0] mx-1 shrink-0" />

        {/* Right: telemetry pills */}
        <div className="flex flex-wrap items-center justify-between xl:justify-end gap-2 shrink-0">
          {/* Unified Notification bell - combines supplier quotes and onboarding progress */}
          <div className="relative" ref={bellRef}>
            <button
              onClick={() => setBellOpen(o => !o)}
              className="relative inline-flex items-center gap-1.5 text-[12px] font-medium text-[#475569] bg-[#F5F7FA] px-2.5 py-1 rounded-2xl transition hover:bg-[#E2E8F0]"
              style={{ boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
              </svg>
              {/* Show combined badge count */}
              {(unreadQuotes > 0 || onboardingIncompleteItems.length > 0) && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                  {unreadQuotes + onboardingIncompleteItems.length > 9 ? '9+' : unreadQuotes + onboardingIncompleteItems.length}
                </span>
              )}
            </button>

            {/* Unified Notification dropdown */}
            {bellOpen && (
              <div
                className="absolute top-full right-0 mt-2 w-80 bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden z-50"
                style={{ boxShadow: '0 8px 24px -4px rgba(15,23,42,0.12)' }}
              >
                <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                  <p className="text-[13px] font-bold text-[#0F172A]">Notifications</p>
                  {(unreadQuotes > 0 || onboardingIncompleteItems.length > 0) && (
                    <span className="text-[10px] font-bold bg-red-500 text-white px-2 py-0.5 rounded-full">
                      {unreadQuotes + onboardingIncompleteItems.length} new
                    </span>
                  )}
                </div>

                <div className="max-h-96 overflow-y-auto">
                  {/* Onboarding Progress Section */}
                  {onboardingIncompleteItems.length > 0 && (
                    <div className="border-b border-[#E2E8F0]">
                      <div className="px-4 py-2 bg-gradient-to-r from-blue-50 to-purple-50">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold text-blue-900 uppercase tracking-wide">Setup Progress</p>
                          <span className="text-[10px] font-semibold text-blue-700">
                            {onboardingIncompleteItems.length} remaining
                          </span>
                        </div>
                      </div>
                      <div className="divide-y divide-[#F1F5F9]">
                        {onboardingIncompleteItems.slice(0, 3).map((item: any, idx: number) => (
                          <button
                            key={idx}
                            onClick={() => {
                              setBellOpen(false);
                              if (['company', 'proposal', 'notifications'].includes(item.type)) {
                                handleOpenOnboarding(item.type);
                              } else {
                                handleGoToSettings(item.type);
                              }
                            }}
                            className="w-full flex items-start gap-3 px-4 py-3 hover:bg-blue-50 transition text-left"
                          >
                            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[12.5px] font-semibold text-[#0F172A]">{item.label}</p>
                              <p className="text-[11px] text-[#475569] mt-0.5">Complete your profile setup</p>
                            </div>
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-[#94A3B8] shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                          </button>
                        ))}
                        {onboardingIncompleteItems.length > 3 && (
                          <button
                            onClick={() => {
                              setBellOpen(false);
                              handleGoToSettings('company');
                            }}
                            className="w-full px-4 py-2 text-[11px] font-semibold text-blue-600 hover:bg-blue-50 transition"
                          >
                            View all {onboardingIncompleteItems.length} items →
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Supplier Quotes Section */}
                  {submittedQuotes.length === 0 && onboardingIncompleteItems.length === 0 ? (
                    <p className="text-[12px] text-[#94A3B8] text-center py-8 px-4">
                      🎉 All caught up! No notifications.
                    </p>
                  ) : submittedQuotes.length > 0 ? (
                    <div>
                      <div className="px-4 py-2 bg-green-50">
                        <p className="text-[11px] font-bold text-green-900 uppercase tracking-wide">Supplier Quotes</p>
                      </div>
                      <div className="divide-y divide-[#F1F5F9]">
                        {submittedQuotes.map((q: any) => (
                          <a
                            key={q.id}
                            href="/dashboard/supplier-quotes"
                            onClick={() => setBellOpen(false)}
                            className="flex items-start gap-3 px-4 py-3 hover:bg-[#F5F7FA] transition cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center shrink-0 mt-0.5">
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0"/>
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[12.5px] font-semibold text-[#0F172A] truncate">{q.title}</p>
                              <p className="text-[11px] text-[#475569] mt-0.5">
                                {q.supplier_name ? <strong>{q.supplier_name}</strong> : 'A supplier'} submitted prices
                              </p>
                              {q.responded_at && (
                                <p className="text-[10.5px] text-[#94A3B8] mt-0.5">
                                  {new Date(q.responded_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </p>
                              )}
                            </div>
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-[#94A3B8] shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : onboardingIncompleteItems.length > 0 ? (
                    <p className="text-[12px] text-[#94A3B8] text-center py-6 px-4">No supplier quotes yet</p>
                  ) : null}
                </div>

                {/* Footer with actions */}
                {submittedQuotes.length > 0 && (
                  <div className="border-t border-[#E2E8F0]">
                    <a href="/dashboard/supplier-quotes" onClick={() => setBellOpen(false)}
                      className="flex items-center justify-center gap-1.5 w-full py-2.5 text-[12px] font-semibold text-[#0083FF] hover:bg-[#EBF4FF] transition">
                      View all quotes →
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="inline-flex items-center gap-1.5 bg-[#F5F7FA] rounded-2xl px-2.5 py-1" style={{ boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-[#94A3B8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/></svg>
            <select
              value={sortOrder}
              onChange={e => setSortOrder(e.target.value as 'newest' | 'closing')}
              className="bg-transparent text-[12px] font-medium text-[#0F172A] focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="closing">Closing Soon</option>
            </select>
          </div>
          <span className="font-mono bg-[#EBF4FF] text-[#0083FF] text-[12px] font-semibold px-3 py-1 rounded-2xl tabular-nums" style={{ boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
            {loading ? '' : `${filteredTenders.length} tenders`}
          </span>
        </div>
      </header>

      {/* SPLIT WORKSPACE */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_460px] xl:grid-cols-[1fr_480px] gap-3 lg:overflow-hidden relative">

        {/* CENTER MODULE */}
        <main className="bg-white rounded-2xl border border-[#E2E8F0] flex flex-col lg:h-full lg:overflow-hidden" style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
          {/* Center module header */}
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="font-bold text-[15px] tracking-[-0.02em] text-[#0F172A] truncate">
                {params.get('category') ? params.get('category') : 'All Tenders'}
              </h1>
              <span className="font-mono text-[11px] font-medium text-[#475569] bg-[#F5F7FA] border border-[#E2E8F0] px-2 py-0.5 rounded-md tabular-nums">
                {loading ? '' : `${filteredTenders.length} available`}
              </span>
              {(searchInput || selectedSource !== 'all') && (
                <button
                  onClick={() => { setSearchInput(''); setSelectedSource('all'); }}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0083FF] bg-[#EBF4FF] border border-[#C3DCFF] px-2 py-0.5 rounded-md hover:bg-[#C3DCFF]/70 transition"
                >
                  {[searchInput && `"${searchInput}"`, selectedSource !== 'all' && selectedSourceLabel].filter(Boolean).join('  ')}
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
            </div>
            {/* Quick mode pill tabs */}
            <div className="flex items-center gap-1 bg-[#F5F7FA] p-0.5 rounded-lg border border-[#E2E8F0]">
              <button
                onClick={() => { setCenterTab('feed'); }}
                className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition ${centerTab === 'feed' ? 'bg-[#0083FF] text-white' : 'text-[#475569] hover:text-[#0F172A]'}`}
              >
                Feed
              </button>
              <button
                onClick={() => router.push('/dashboard/analyse')}
                className="px-2.5 py-1 rounded-md text-[11.5px] font-medium text-[#475569] hover:bg-[#7C3AED] hover:text-white transition"
              >
                Analyser
              </button>
              <button
                onClick={() => { setCenterTab('saved'); }}
                className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition ${centerTab === 'saved' ? 'bg-emerald-600 text-white' : 'text-[#475569] hover:text-[#0F172A]'}`}
              >
                Saved Bids
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5" data-tour="tender-list">
            {centerTab === 'saved' ? (
              <div className="space-y-2.5">
                {selectedTender && proposal ? (
                  <div className="p-4 rounded-2xl border border-[#E2E8F0] bg-white hover:border-blue-300 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-600 text-white">Generated</span>
                        <span className="font-mono text-[11px] text-[#94A3B8]">Just now</span>
                      </div>
                      <h3 className="font-bold text-[14px] text-[#0F172A] truncate">{selectedTender.title}</h3>
                      <p className="text-[12px] text-[#475569] mt-0.5">{selectedTender.organization || selectedTender.source}</p>
                    </div>
                    <button onClick={() => setCenterTab('feed')} className="bg-[#EBF4FF] hover:bg-[#C3DCFF] text-[#0083FF] border border-[#C3DCFF] text-[12px] font-semibold px-3.5 py-1.5 rounded-2xl shrink-0 transition">
                      Open in Studio
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] p-10 text-center">
                    <p className="font-semibold text-[14px] text-[#0F172A] mb-1">No saved bids yet</p>
                    <p className="text-[12.5px] text-[#475569]">Generate a proposal from any tender to save it here.</p>
                  </div>
                )}
              </div>
            ) : loading ? (
              <div className="flex items-center justify-center h-40">
                <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#0083FF] border-t-transparent" />
              </div>
            ) : error && !tenders.length ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] p-10 text-center">
                <p className="font-semibold text-[14px] text-[#0F172A] mb-1">No tenders found</p>
                <p className="text-[12.5px] text-[#475569] mb-4">{error}</p>
                <button onClick={() => fetchTenders('')} className="bg-[#0083FF] hover:bg-[#006ACC] text-white text-[12.5px] font-medium px-4 py-1.5 rounded-2xl transition">Reload</button>
              </div>
            ) : (
              <>
                {openTenders.map(tender => (
                  <TenderCard
                    key={tender.id}
                    tender={tender}
                    selected={selectedTender?.id === tender.id}
                    generating={generating && selectedTender?.id === tender.id}
                    hasProposal={!!(selectedTender?.id === tender.id && proposal)}
                    onGenerate={() => setPreFlightTender(tender)}
                    onView={() => setDrawerTender(tender)}
                  />
                ))}
                {closedTenders.length > 0 && (
                  <>
                    <div className="flex items-center gap-3 py-1">
                      <div className="flex-1 h-px bg-[#E2E8F0]" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">Closed</span>
                      <div className="flex-1 h-px bg-[#E2E8F0]" />
                    </div>
                    {closedTenders.map(tender => (
                      <TenderCard
                        key={tender.id}
                        tender={tender}
                        selected={selectedTender?.id === tender.id}
                        generating={generating && selectedTender?.id === tender.id}
                        hasProposal={!!(selectedTender?.id === tender.id && proposal)}
                        onGenerate={() => setPreFlightTender(tender)}
                        onView={() => setDrawerTender(tender)}
                      />
                    ))}
                  </>
                )}
                {!openTenders.length && !closedTenders.length && (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] p-10 text-center">
                    <p className="font-semibold text-[14px] text-[#0F172A] mb-1">No matching tenders</p>
                    <p className="text-[12.5px] text-[#475569] mb-4">Try clearing your filters or searching a different term.</p>
                    <button onClick={() => { setSearchInput(''); setSelectedSource('all'); }} className="bg-[#0083FF] hover:bg-[#006ACC] text-white text-[12.5px] font-medium px-4 py-1.5 rounded-2xl transition">
                      Reset Filters
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </main>

        {/* RIGHT PROPOSAL STUDIO */}
        <section className={`bg-white rounded-2xl border border-[#E2E8F0] flex flex-col lg:h-full lg:overflow-hidden relative transition-all duration-300 ${isFullscreen ? 'fixed inset-0 z-50 rounded-none' : ''}`} data-tour="proposal-panel" style={{ boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}>
          {/* Studio header */}
          <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#0F172A] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
              <h2 className="font-bold text-[14px] tracking-[-0.02em] text-[#0F172A] truncate">Generated Proposal</h2>
              {proposal && !generating && (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-600 text-white shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-2 h-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                  Ready
                </span>
              )}
              {generating && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#0F172A] text-white shrink-0">Drafting</span>
              )}
            </div>
            {proposal && !generating && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#475569] hover:text-[#0F172A] bg-[#F5F7FA] hover:bg-slate-200/60 border border-[#E2E8F0] px-2 py-1 rounded-lg transition"
                  title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                >
                  {isFullscreen ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                    </svg>
                  )}
                </button>
                <button
                  onClick={() => { navigator.clipboard.writeText(proposal); showToast('Copied to clipboard'); }}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#475569] hover:text-[#0F172A] bg-[#F5F7FA] hover:bg-slate-200/60 border border-[#E2E8F0] px-2 py-1 rounded-lg transition"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                  Copy
                </button>
                <button
                  onClick={() => { downloadDocx(proposal, selectedTender?.title || 'proposal'); showToast('Exporting'); }}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0083FF] bg-[#EBF4FF] hover:bg-[#C3DCFF]/70 border border-[#C3DCFF] px-2 py-1 rounded-lg transition animate-pulse-blue-glow"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                  Export .DOCX
                </button>
                <button
                  onClick={() => { setProposal(''); setSelectedTender(null); showToast('Studio reset'); }}
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F5F7FA] transition"
                  title="Reset Studio"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4"/></svg>
                </button>
              </div>
            )}
          </div>

          {/* Studio body */}
          <ProposalStudio
            proposal={proposal}
            generating={generating}
            selectedTender={selectedTender}
            chatInput={chatInput}
            setChatInput={setChatInput}
            chatLoading={chatLoading}
            onSendChat={sendChatUpdate}
            onRegenerate={async (sectionKey, instruction) => {
              if (!proposal) return;
              try {
                const res = await fetch('/api/adjust-proposal', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ proposal, instruction }),
                });
                const data = await res.json();
                if (data.success) { setProposal(data.proposal); showToast('Section regenerated'); }
              } catch { /* silent */ }
            }}
          />

          {/* Quick Actions FAB */}
          <div className="absolute bottom-4 right-4 z-30" ref={qaRef}>
            {qaOpen && (
              <div className="mb-2 bg-white rounded-2xl border border-[#E2E8F0] p-1.5 w-60 space-y-0.5" style={{ boxShadow: '0 8px 24px -4px rgba(15,23,42,0.08)' }}>
                <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">AI Copilot Actions</div>
                {[
                  { label: 'Auto-Fill Company Profile', action: () => router.push('/dashboard/form-filler') },
                  { label: 'Check Bid Eligibility', action: () => router.push('/dashboard/analyse') },
                  { label: 'My Proposals', action: () => router.push('/dashboard/proposals') },
                  { label: 'Custom Proposal', action: () => { setCustomMode(true); setQaOpen(false); router.push('/dashboard?custom=1'); } },
                ].map(item => (
                  <button key={item.label} onClick={() => { item.action(); setQaOpen(false); }}
                    className="w-full text-left px-2.5 py-2 rounded-2xl text-[12.5px] font-medium text-[#0F172A] hover:text-[#0083FF] hover:bg-[#EBF4FF] transition">
                    {item.label}
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => setQaOpen(o => !o)}
              className="bg-[#0083FF] hover:bg-[#006ACC] text-white rounded-full px-4 py-2.5 text-[13px] font-medium inline-flex items-center gap-1.5 transition ml-auto"
              style={{ boxShadow: '0 8px 24px -4px rgba(0,102,255,0.35)' }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Quick Actions
            </button>
          </div>
        </section>
      </div>

      {/* Slide-over drawer */}
      {drawerTender && (
        <TenderDrawer
          tender={drawerTender}
          onClose={() => setDrawerTender(null)}
          onGenerate={() => { setPreFlightTender(drawerTender); setDrawerTender(null); }}
        />
      )}

      {/* -- Missing Items Modal --------------------------------------------- */}
      {showMissingModal && missingItems.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 border-b border-gray-100 flex items-start justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-sm font-bold text-gray-800">
                  {missingItems.length > 0 ? `${missingItems.length} item${missingItems.length !== 1 ? 's' : ''} not in your catalogue` : 'Pricing & Supplier'}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {missingItems.length > 0
                    ? 'Add real prices now, or send a quote request to a supplier … then regenerate the proposal with the actual prices.'
                    : 'Your catalogue covers this tender. You can still send a supplier quote to verify or update prices before regenerating.'}
                </p>
              </div>
              <button onClick={() => setShowMissingModal(false)} className="text-gray-500 hover:text-gray-800 p-1 rounded-lg hover:bg-gray-100 shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {missingItems.length === 0 && (
                <div className="border border-gray-300 rounded-xl p-4 text-center space-y-1">
                  <p className="text-sm font-semibold text-gray-800">Your catalogue covers this tender</p>
                  <p className="text-xs text-gray-500">All items in this tender matched your pricing catalogue. You can still send a supplier quote to verify prices or get better rates.</p>
                </div>
              )}
              {missingItems.map((item, idx) => (
                <div key={idx} className={`border rounded-xl p-3 space-y-2 transition ${item.saved ? 'border-green-500 bg-green-50' : 'border-gray-400'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800">{item.name}</p>
                      {item.description && <p className="text-xs text-gray-500 mt-0.5">{item.description}</p>}
                      {item.unit && <p className="text-xs text-gray-400">Unit: {item.unit}</p>}
                    </div>
                    {item.saved && <span className="text-xs text-green-700 font-bold shrink-0">? Saved</span>}
                  </div>
                  {!item.saved && (
                    <div className="flex gap-2">
                      <input
                        type="number" min="0" step="1"
                        value={item.unit_price ?? ''}
                        onChange={e => setMissingItems(prev => prev.map((p, j) => j === idx ? { ...p, unit_price: e.target.value } : p))}
                        placeholder="Unit price (RWF)"
                        className="flex-1 px-2 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-gray-500"
                      />
                      <input
                        type="number" min="0" step="0.1"
                        value={item.margin_pct ?? '0'}
                        onChange={e => setMissingItems(prev => prev.map((p, j) => j === idx ? { ...p, margin_pct: e.target.value } : p))}
                        placeholder="Margin %"
                        className="w-20 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-center focus:outline-none focus:border-gray-500"
                      />
                      <button
                        onClick={async () => {
                          if (!item.unit_price) return;
                          setMissingItemSaving(item.name);
                          const { data: { session } } = await (await import('@/lib/supabase')).supabase.auth.getSession();
                          if (!session) { setMissingItemSaving(null); return; }
                          const res = await fetch('/api/pricing-items', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
                            body: JSON.stringify({
                              name: item.name, description: item.description || null, unit: item.unit || null,
                              unit_price: Number(item.unit_price) || 0, currency: 'RWF', category: 'goods',
                              margin_pct: Number(item.margin_pct) || 0,
                            }),
                          });
                          const saveData = await res.json();
                          if (saveData.success) {
                            setMissingItems(prev => prev.map((p, j) => j === idx ? { ...p, saved: true } : p));
                            setMissingItemMsg(`? "${item.name}" added to your catalogue!`);
                          } else {
                            setMissingItemMsg(saveData.error || 'Failed to save item.');
                          }
                          setMissingItemSaving(null);
                          setTimeout(() => setMissingItemMsg(''), 4000);
                        }}
                        disabled={!item.unit_price || missingItemSaving === item.name}
                        className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50"
                      >
                        {missingItemSaving === item.name ? '…' : 'Add'}
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {missingItemMsg && (
                <p className={`text-xs font-medium ${missingItemMsg.startsWith('?') ? 'text-green-600' : 'text-red-500'}`}>{missingItemMsg}</p>
              )}

              {/* Ask a supplier section */}
              <div className="border-t border-gray-100 pt-4 space-y-2">
                <p className="text-xs font-bold text-gray-800">Don&apos;t know the prices? Ask a supplier:</p>
                <div className="flex flex-wrap gap-2">
                  <select value={missingQuoteSupplier} onChange={e => setMissingQuoteSupplier(e.target.value)}
                    className="flex-1 min-w-[140px] px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:border-gray-500">
                    <option value="">Select supplier...</option>
                    {suppliersList.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                  <select value={missingQuoteCategory} onChange={e => setMissingQuoteCategory(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:border-gray-500">
                    {categoryOptions.map(c => <option key={c} value={c}>{c === 'goods' ? 'Products / Goods' : c === 'service' ? 'Services' : c}</option>)}
                  </select>
                  <button
                    onClick={async () => {
                      setMissingQuoteLoading(true); setMissingQuoteLink(''); setMissingQuoteId('');
                      const { data: { session } } = await (await import('@/lib/supabase')).supabase.auth.getSession();
                      if (!session?.access_token) { setMissingQuoteLoading(false); return; }
                      const items = missingItems.filter(i => !i.saved).map(i => ({
                        name: i.name, description: i.description || '', unit: i.unit || '', qty: i.estimated_qty || 1,
                      }));
                      const suppId = suppliersList.find(s => s.name === missingQuoteSupplier)?.id;
                      const res = await fetch('/api/supplier-quote/create', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
                        body: JSON.stringify({ supplierId: suppId || null, title: `Price Request … ${selectedTender?.title || 'Missing Items'}`, category: missingQuoteCategory, items }),
                      });
                      const data = await res.json();
                      if (data.success) { setMissingQuoteLink(data.url); setMissingQuoteId(data.id); }
                      setMissingQuoteLoading(false);
                    }}
                    disabled={missingQuoteLoading || missingItems.every(i => i.saved)}
                    className="px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    {missingQuoteLoading ? 'Generating…' : 'Ask Supplier'}
                  </button>
                </div>

                {missingQuoteLink && (
                  <div className="bg-gray-50 border border-gray-300 rounded-xl p-3 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input type="text" readOnly value={missingQuoteLink}
                        className="flex-1 min-w-0 px-2 py-1.5 bg-white border border-gray-300 rounded-lg text-xs text-gray-700" />
                      <button onClick={() => navigator.clipboard.writeText(missingQuoteLink)}
                        className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700">Copy</button>
                      {missingQuoteId && (
                        <button
                          onClick={async () => {
                            setMissingQuoteSending(true);
                            const { data: { session } } = await (await import('@/lib/supabase')).supabase.auth.getSession();
                            try {
                              const res = await fetch('/api/supplier-quote/send-email', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
                                body: JSON.stringify({ requestId: missingQuoteId, attachProductDocs: true }),
                              });
                              const data = await res.json();
                              setMissingQuoteEmailMsg(data.success ? `? Email sent to ${data.to}` : (data.error || 'Failed to send.'));
                            } catch { setMissingQuoteEmailMsg('Network error.'); }
                            setMissingQuoteSending(false);
                            setTimeout(() => setMissingQuoteEmailMsg(''), 6000);
                          }}
                          disabled={missingQuoteSending}
                          className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50"
                        >
                          {missingQuoteSending ? '…' : '? Email'}
                        </button>
                      )}
                      {suppliersList.find(s => s.name === missingQuoteSupplier)?.whatsapp && (
                        <a
                          href={`https://wa.me/${suppliersList.find(s => s.name === missingQuoteSupplier)!.whatsapp!.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello ${missingQuoteSupplier}, please fill in your prices here: ${missingQuoteLink}`)}`}
                          target="_blank" rel="noopener noreferrer"
                          className="text-xs text-green-600 hover:text-green-700 font-medium"
                        >WhatsApp ?</a>
                      )}
                    </div>
                    {missingQuoteEmailMsg && (
                      <p className={`text-xs font-medium ${missingQuoteEmailMsg.startsWith('?') ? 'text-green-600' : 'text-red-500'}`}>{missingQuoteEmailMsg}</p>
                    )}
                    <p className="text-[11px] text-gray-400">
                      When the supplier submits, go to <strong>Settings ? Suppliers</strong> to accept with margin, then click <strong>? Regenerate</strong> on this proposal.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between gap-2 shrink-0">
              <p className="text-[11px] text-gray-500">Saved items are used automatically next time you generate.</p>
              <button
                onClick={() => setShowMissingModal(false)}
                className="px-4 py-2 text-sm font-semibold text-gray-800 border border-gray-300 hover:bg-gray-100 rounded-xl transition"
              >
                {missingItems.every(i => i.saved) ? 'Done' : 'Skip for now'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast message={toast.message} visible={toast.visible} />

      {/* Pre-flight modal */}
      {preFlightTender && (
        <PreFlightModal
          tenderTitle={preFlightTender.title}
          tenderOrg={preFlightTender.organization}
          onCancel={() => setPreFlightTender(null)}
          onProceed={(data) => {
            setPreFlightTender(null);
            generateProposal(preFlightTender, data.bidPrice, data.currency);
          }}
        />
      )}

      {/* Onboarding Modal */}
      {showOnboarding && userId && (
        <OnboardingModal
          userId={userId}
          isOpen={showOnboarding}
          onClose={handleOnboardingClose}
          initialStep={onboardingStep as any}
        />
      )}

      {/* Onboarding Reminder Modal (bottom-right) */}
      {showOnboardingReminder && onboardingIncompleteItems.length > 0 && (
        <OnboardingReminderModal
          incompleteItems={onboardingIncompleteItems as any}
          onDismiss={handleReminderDismiss}
          onOpenOnboarding={handleOpenOnboarding}
          onGoToSettings={handleGoToSettings}
        />
      )}

      {/* -- Fullscreen Proposal Modal ------------------------------------ */}
      {isFullscreen && proposal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 sm:p-8">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-full flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                </svg>
                <div className="min-w-0">
                  <h2 className="font-bold text-lg text-gray-900">Generated Proposal</h2>
                  {selectedTender && (
                    <p className="text-xs text-gray-500 truncate">{selectedTender.title}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {hasContactEmail(proposal) && (
                  <button
                    onClick={() => {
                      setIsFullscreen(false);
                      // Create a temporary proposal object for the email modal
                      setEmailTarget({
                        id: 'temp-' + Date.now(),
                        tender_name: selectedTender?.title || 'Proposal',
                        content: proposal,
                        created_at: new Date().toISOString(),
                      } as any);
                    }}
                    className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-lg transition"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 7L2 7"/>
                    </svg>
                    Send Email
                  </button>
                )}
                <button
                  onClick={() => { navigator.clipboard.writeText(proposal); showToast('Copied to clipboard'); }}
                  className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-lg transition"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                  Copy
                </button>
                <button
                  onClick={() => { downloadDocx(proposal, selectedTender?.title || 'proposal'); showToast('Exporting'); }}
                  className="inline-flex items-center gap-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded-lg transition"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                  Export .DOCX
                </button>
                <button
                  onClick={() => setIsFullscreen(false)}
                  className="p-2 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition"
                  title="Exit fullscreen"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Body - Scrollable Proposal Content */}
            <div className="flex-1 overflow-y-auto px-8 py-6 bg-gray-50">
              <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-sm p-8 prose prose-sm prose-gray">
                <ProposalRenderer content={proposal} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -- Send Email Modal -------------------------------------------- */}
      <SendEmailModal proposal={emailTarget} onClose={() => setEmailTarget(null)} />

      <Toast message={toast.message} visible={toast.visible} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center"><div className="animate-spin rounded-full h-10 w-10 border-4 border-[#0083FF] border-t-transparent" /></div>}>
      <DashboardContent />
    </Suspense>
  );
}





