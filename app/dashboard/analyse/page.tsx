'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import { FileUploadZone } from '@/components/FileUploadZone';
import {
  Document, Packer, Paragraph, TextRun, ImageRun, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
} from 'docx';
import { saveAs } from 'file-saver';

const TNR = 'Times New Roman';
const BODY_SIZE = 22;   // 11pt in half-points
const H2_SIZE   = 26;   // 13pt
const H3_SIZE   = 24;   // 12pt
const BLACK     = '000000';

/** Detect image type from ArrayBuffer magic bytes */
function detectImageType(buf: ArrayBuffer): 'png' | 'jpg' | 'gif' | 'bmp' {
  const bytes = new Uint8Array(buf.slice(0, 4));
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return 'png';
  if (bytes[0] === 0xFF && bytes[1] === 0xD8) return 'jpg';
  if (bytes[0] === 0x47 && bytes[1] === 0x49) return 'gif';
  return 'png'; // default
}

/**
 * Get the natural pixel dimensions of an image from its ArrayBuffer.
 * Returns { width, height } in pixels, or null if undetectable.
 */
async function getImageDimensions(buf: ArrayBuffer): Promise<{ width: number; height: number } | null> {
  return new Promise(resolve => {
    try {
      const blob = new Blob([buf]);
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    } catch { resolve(null); }
  });
}

/**
 * Scale image to fit within maxW × maxH while preserving aspect ratio.
 * Returns { width, height } in pixels (for docx transformation).
 */
function scaleToFit(
  naturalW: number,
  naturalH: number,
  maxW: number,
  maxH: number,
): { width: number; height: number } {
  const ratio = Math.min(maxW / naturalW, maxH / naturalH);
  return {
    width:  Math.round(naturalW * ratio),
    height: Math.round(naturalH * ratio),
  };
}

/** Strip ALL markdown symbols: **, *, ##, ---  from a string */
function stripAllMd(text: string): string {
  return text
    .replace(/\*\*([^*]*)\*\*/g, '$1')   // **bold** → bold
    .replace(/\*([^*]+)\*/g, '$1')        // *italic* → italic
    .replace(/^#{1,6}\s+/, '')            // ## heading
    .replace(/^[-*]{3,}$/, '');           // --- or ***
}

/** Split a line on **bold** markers and return TextRun children, stripping all other * */
function boldRuns(line: string, size = BODY_SIZE, color = BLACK): TextRun[] {
  // Process **bold** pairs first, then strip every remaining lone *
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  const runs: TextRun[] = [];
  for (const p of parts) {
    if (p.length === 0) continue;
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4) {
      // Bold run — strip the markers
      runs.push(new TextRun({ text: p.slice(2, -2), bold: true, size, color, font: TNR }));
    } else {
      // Plain run — strip ALL remaining * characters
      const clean = p.replace(/\*/g, '');
      if (clean.length > 0) {
        runs.push(new TextRun({ text: clean, size, color, font: TNR }));
      }
    }
  }
  return runs.length > 0 ? runs : [new TextRun({ text: '', size, color, font: TNR })];
}

/** Detect whether a line is a markdown table pipe row */
function isTableRow(line: string): boolean {
  return line.trim().startsWith('|') && line.trim().endsWith('|');
}

/** Detect separator row: |---|---| */
function isSeparatorRow(line: string): boolean {
  return isTableRow(line) && /^\|[\s:|-]+\|$/.test(line.trim());
}

/** Parse a markdown pipe table block into a docx Table */
function buildDocxTable(tableLines: string[]): Table {
  const dataRows = tableLines.filter(l => !isSeparatorRow(l));

  const rows = dataRows.map((rowLine, rowIdx) => {
    const cells = rowLine
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map(cell => cell.trim());

    return new TableRow({
      children: cells.map(cellText =>
        new TableCell({
          borders: {
            top:    { style: BorderStyle.SINGLE, size: 4, color: BLACK },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: BLACK },
            left:   { style: BorderStyle.SINGLE, size: 4, color: BLACK },
            right:  { style: BorderStyle.SINGLE, size: 4, color: BLACK },
          },
          shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
          children: [new Paragraph({
            children: boldRuns(cellText, 20, BLACK),
            spacing: { before: 40, after: 40 },
          })],
        })
      ),
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows,
  });
}

async function urlToBuffer(url: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch { return null; }
}

// ─── Shared template header builder ──────────────────────────────────────────
function hexToDocx(hex: string): string {
  return hex.replace('#', '').toUpperCase().padEnd(6, '0').slice(0, 6);
}

type HeaderProfile = {
  logoUrl?: string; companyName?: string; companyAddress?: string;
  companyPhone?: string; companyEmail?: string; companyWebsite?: string;
  refNumber?: string; tinNumber?: string; headerTemplate?: string; headerAccentColor?: string;
  headerImageUrl?: string; headerText?: string;
};

async function buildDocxHeader(hp: HeaderProfile): Promise<(Paragraph | Table)[]> {
  const children: (Paragraph | Table)[] = [];
  const tpl    = hp.headerTemplate || 'none';
  const accent = hexToDocx(hp.headerAccentColor || '#1e40af');

  if (['blue-banner', 'green-banner', 'red-banner', 'dark-banner'].includes(tpl)) {
    const bannerCells: TableCell[] = [];
    if (hp.logoUrl) {
      const buf = await urlToBuffer(hp.logoUrl);
      if (buf) {
        const imgType = detectImageType(buf);
        const nat = await getImageDimensions(buf);
        const { width, height } = nat ? scaleToFit(nat.width, nat.height, 100, 55) : { width: 80, height: 45 };
        bannerCells.push(new TableCell({
          width: { size: 20, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, color: 'auto', fill: accent },
          borders: { top: { style: BorderStyle.NONE, size: 0, color: 'auto' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' }, left: { style: BorderStyle.NONE, size: 0, color: 'auto' }, right: { style: BorderStyle.NONE, size: 0, color: 'auto' } },
          children: [new Paragraph({ alignment: AlignmentType.LEFT, children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })], spacing: { before: 60, after: 60 } })],
        }));
      }
    }
    const infoLines = [
      hp.companyName || '',
      hp.companyAddress || '',
      [hp.companyPhone, hp.companyEmail].filter(Boolean).join('  |  '),
      hp.companyWebsite || '',
    ].filter(Boolean);
    bannerCells.push(new TableCell({
      width: { size: bannerCells.length ? 80 : 100, type: WidthType.PERCENTAGE },
      shading: { type: ShadingType.CLEAR, color: 'auto', fill: accent },
      borders: { top: { style: BorderStyle.NONE, size: 0, color: 'auto' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' }, left: { style: BorderStyle.NONE, size: 0, color: 'auto' }, right: { style: BorderStyle.NONE, size: 0, color: 'auto' } },
      children: infoLines.map((line, idx) => new Paragraph({
        children: [new TextRun({ text: line, size: idx === 0 ? 24 : 18, bold: idx === 0, color: 'FFFFFF', font: TNR })],
        spacing: { before: idx === 0 ? 80 : 0, after: idx === infoLines.length - 1 ? 80 : 20 },
      })),
    }));
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: bannerCells })] }));
    children.push(new Paragraph({ text: '', spacing: { after: 60 } }));
    if (hp.headerText) {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: accent },
        children: [new TextRun({ text: hp.headerText, size: 20, bold: true, color: 'FFFFFF', font: TNR })],
        spacing: { before: 0, after: 160 },
      }));
    }
    return children;
  }

  if (tpl === 'minimal-line') {
    if (hp.logoUrl) {
      const buf = await urlToBuffer(hp.logoUrl);
      if (buf) {
        const imgType = detectImageType(buf);
        const nat = await getImageDimensions(buf);
        const { width, height } = nat ? scaleToFit(nat.width, nat.height, 180, 70) : { width: 160, height: 55 };
        children.push(new Paragraph({ alignment: AlignmentType.LEFT, children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })], spacing: { after: 80 } }));
      }
    }
    const lines = [hp.companyName, hp.companyAddress, [hp.companyPhone, hp.companyEmail].filter(Boolean).join('  |  '), hp.companyWebsite].filter(Boolean);
    lines.forEach((line, idx) => children.push(new Paragraph({ children: [new TextRun({ text: line, size: 20, bold: idx === 0, color: BLACK, font: TNR })], spacing: { after: 30 } })));
    children.push(new Paragraph({ border: { bottom: { style: 'single', size: 12, color: accent, space: 4 } }, text: '', spacing: { before: 80, after: 80 } }));
    if (hp.headerText) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: hp.headerText, size: 20, bold: true, color: accent, font: TNR })], spacing: { before: 40, after: 160 } }));
    return children;
  }

  if (tpl === 'custom' && hp.headerImageUrl) {
    const buf = await urlToBuffer(hp.headerImageUrl);
    if (buf) {
      const imgType = detectImageType(buf);
      const nat = await getImageDimensions(buf);
      const { width, height } = nat ? scaleToFit(nat.width, nat.height, 600, 130) : { width: 600, height: 100 };
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })], spacing: { after: 120 } }));
    }
  }

  // none / fallback — original plain logo + text
  if (hp.logoUrl && tpl !== 'custom') {
    const buf = await urlToBuffer(hp.logoUrl);
    if (buf) {
      const imgType = detectImageType(buf);
      const nat = await getImageDimensions(buf);
      const { width, height } = nat ? scaleToFit(nat.width, nat.height, 120, 50) : { width: 100, height: 40 };
      
      // Create table with logo on left and company info on right
      const companyInfoLines: string[] = [
        hp.companyName, 
        hp.companyAddress, 
        [hp.companyPhone, hp.companyEmail].filter(Boolean).join('  |  '),
        hp.companyWebsite,
        hp.tinNumber ? `VAT/TIN ${hp.tinNumber}` : null,
      ].filter((line): line is string => Boolean(line));
      
      const companyInfoParagraphs = companyInfoLines.map((line, idx) => 
        new Paragraph({
          children: [new TextRun({ text: line, size: 20, bold: idx === 0, color: BLACK, font: TNR })],
          spacing: { after: 30 },
        })
      );
      
      const logoTable = new Table({
        rows: [
          new TableRow({
            children: [
              new TableCell({
                children: [
                  new Paragraph({
                    children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })],
                  })
                ],
                borders: { top: { style: BorderStyle.NONE, size: 0, color: 'auto' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' }, left: { style: BorderStyle.NONE, size: 0, color: 'auto' }, right: { style: BorderStyle.NONE, size: 0, color: 'auto' } },
                verticalAlign: 'center',
                width: { size: 30, type: WidthType.PERCENTAGE },
              }),
              new TableCell({
                children: companyInfoParagraphs,
                borders: { top: { style: BorderStyle.NONE, size: 0, color: 'auto' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' }, left: { style: BorderStyle.NONE, size: 0, color: 'auto' }, right: { style: BorderStyle.NONE, size: 0, color: 'auto' } },
                verticalAlign: 'center',
                width: { size: 70, type: WidthType.PERCENTAGE },
              })
            ]
          })
        ],
        width: { size: 100, type: WidthType.PERCENTAGE },
        margins: { top: 0, bottom: 120, left: 0, right: 0 },
      });
      
      children.push(logoTable);
    }
  } else if (!hp.logoUrl && tpl !== 'custom') {
    // No logo, just show company info vertically
    const fallbackLines = [hp.companyName, hp.companyAddress, hp.companyPhone, hp.companyEmail, hp.companyWebsite].filter(Boolean);
    fallbackLines.forEach((line, idx) => children.push(new Paragraph({ children: [new TextRun({ text: line, size: 20, bold: idx === 0, color: BLACK, font: TNR })], spacing: { after: 40 } })));
  }
  if (hp.headerText) children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: hp.headerText, size: 22, bold: true, color: BLACK, font: TNR })], spacing: { before: 120, after: 120 }, border: { bottom: { style: 'single', size: 6, color: '999999', space: 4 } } }));
  return children;
}

// ── PDF export for the analyse page ─────────────────────────────────────────
function analyseMdToHtml(content: string): string {
  const lines = content.split('\n');
  let html = '';
  let inTable = false;
  let tableHtml = '';
  const flush = () => { if (inTable) { html += `<table>${tableHtml}</table>`; tableHtml = ''; inTable = false; } };
  const ri = (t: string) => t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*/g, '');
  for (const line of lines) {
    const tr = line.trim();
    // Skip HTML comments
    if (tr.startsWith('<!--') && tr.endsWith('-->')) continue;
    if (tr.startsWith('|') && tr.endsWith('|')) {
      if (/^\|[\s:|-]+\|$/.test(tr)) continue;
      inTable = true;
      const cells = tr.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      const tag = tableHtml === '' ? 'th' : 'td';
      tableHtml += `<tr>${cells.map(c => `<${tag}>${ri(c)}</${tag}>`).join('')}</tr>`;
      continue;
    }
    flush();
    if (tr.startsWith('## ')) { html += `<h2>${ri(tr.slice(3))}</h2>`; continue; }
    if (tr.startsWith('### ')) { html += `<h3>${ri(tr.slice(4))}</h3>`; continue; }
    if (/^[-*]{3,}$/.test(tr)) continue;
    const bm = line.match(/^[*-]\s+(.+)/);
    if (bm) { html += `<li>${ri(bm[1])}</li>`; continue; }
    if (tr === '') { html += '<br/>'; continue; }
    html += `<p>${ri(line)}</p>`;
  }
  flush();
  return html;
}

function downloadProposalPdf(
  content: string,
  filename: string,
  logoUrl?: string,
  signatureUrl?: string,
  stampUrl?: string,
  companyName?: string,
  companyAddress?: string,
  companyPhone?: string,
  companyEmail?: string,
  companyWebsite?: string,
  refNumber?: string,
  headerImageUrl?: string,
  headerText?: string,
  footerText?: string,
  headerTemplate?: string,
  headerAccentColor?: string,
) {
  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const bodyHtml = analyseMdToHtml(content);
  const color = headerAccentColor || '#1e40af';
  const isBanner = ['blue-banner','green-banner','red-banner','dark-banner'].includes(headerTemplate || '');
  const infoLines = [companyAddress, [companyPhone, companyEmail].filter(Boolean).join('  |  '), companyWebsite].filter(Boolean);

  let headerHtml = '';
  if (isBanner) {
    headerHtml = `<div style="display:flex;align-items:center;gap:14px;padding:12px 16px;margin-bottom:14px;background:${color}">
      ${logoUrl ? `<img src="${logoUrl}" style="max-height:55px;object-fit:contain;filter:brightness(10)" />` : ''}
      <div>${companyName ? `<div style="font-size:13pt;font-weight:bold;color:#fff">${companyName}</div>` : ''}${infoLines.map(l => `<div style="font-size:9pt;color:rgba(255,255,255,0.75)">${l}</div>`).join('')}</div>
    </div>${headerText ? `<div style="font-size:10pt;font-weight:bold;text-align:center;color:${color};border-bottom:2px solid ${color};padding:5px 0 6px;margin-bottom:12px">${headerText}</div>` : ''}`;
  } else if (headerTemplate === 'minimal-line') {
    headerHtml = `<div style="margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:6px">
        ${logoUrl ? `<img src="${logoUrl}" style="max-height:50px;object-fit:contain" />` : ''}
        <div>${companyName ? `<div style="font-size:12pt;font-weight:bold">${companyName}</div>` : ''}${infoLines.map(l => `<div style="font-size:9pt;color:#555">${l}</div>`).join('')}</div>
      </div>
      <div style="height:3px;border-radius:2px;background:${color};margin-bottom:6px"></div>
      ${headerText ? `<div style="font-size:10pt;font-weight:bold;text-align:center;color:${color};padding:3px 0 10px">${headerText}</div>` : ''}
    </div>`;
  } else {
    headerHtml = `${headerImageUrl ? `<img src="${headerImageUrl}" style="width:100%;max-height:130px;object-fit:contain;margin-bottom:12px;display:block" />` : ''}
    ${logoUrl ? `<img src="${logoUrl}" style="max-width:110px;max-height:45px;object-fit:contain;margin-bottom:10px;display:block" />` : ''}
    ${companyName ? `<div style="font-size:10pt;font-weight:bold;margin-bottom:2px">${companyName}</div>` : ''}
    ${infoLines.map(l => `<div style="font-size:10pt;margin-bottom:2px">${l}</div>`).join('')}
    ${headerText ? `<div style="font-size:11pt;font-weight:bold;text-align:center;margin:10px 0;padding-bottom:6px;border-bottom:1px solid #999">${headerText}</div>` : ''}`;
  }

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${filename}</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Times New Roman',Times,serif;font-size:11pt;color:#000;padding:30mm 20mm}
  h2{font-size:13pt;font-weight:bold;margin:18px 0 8px}
  h3{font-size:12pt;font-weight:bold;margin:12px 0 6px}
  p{font-size:11pt;margin:5px 0;line-height:1.5}
  li{font-size:11pt;margin:3px 0 3px 18px;line-height:1.5}
  table{width:100%;border-collapse:collapse;margin:10px 0;font-size:10pt}
  th{background:#ffffff;font-weight:bold;border:1px solid #000;padding:5px 7px;text-align:left}
  td{border:1px solid #000;padding:5px 7px}
  @media print{
    @page{margin:15mm 15mm 15mm 15mm;size:A4}
    body{padding:0;margin:0}
  }
</style></head><body>
${headerHtml}
<div style="height:16px"></div>
${bodyHtml}
<div style="margin-top:40px">
  ${signatureUrl ? `<img src="${signatureUrl}" style="max-width:180px;max-height:90px;object-fit:contain;display:block" />` : ''}
  ${footerText ? `<div style="margin-top:24px;padding-top:8px;border-top:1px solid #999;font-size:9pt;font-style:italic;color:#555;text-align:center">${footerText.replace(/\n/g, '<br/>')}</div>` : ''}
</div>
</body></html>`;

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow!.document;
  doc.open(); doc.write(html); doc.close();
  const imgs = Array.from(doc.querySelectorAll('img'));
  Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = r; img.onerror = r; }))).then(() => {
    iframe.contentWindow!.focus();
    iframe.contentWindow!.print();
    setTimeout(() => document.body.removeChild(iframe), 2000);
  });
}

async function downloadProposalDocx(
  markdown: string,
  filename: string,
  logoUrl?: string,
  signatureUrl?: string,
  stampUrl?: string,
  companyName?: string,
  companyAddress?: string,
  companyPhone?: string,
  companyEmail?: string,
  companyWebsite?: string,
  refNumber?: string,
  tinNumber?: string,
  headerImageUrl?: string,
  headerText?: string,
  footerText?: string,
  headerTemplate?: string,
  headerAccentColor?: string,
) {
  console.log('🚀 downloadProposalDocx called');
  console.log('📄 Markdown length:', markdown.length);
  console.log('📄 Checking for PAGE_BREAK markers...');
  const breakCount = (markdown.match(/---PAGE_BREAK---/g) || []).length;
  console.log(`📄 Found ${breakCount} PAGE_BREAK markers`);

  const children: (Paragraph | Table)[] = [];

  // ── Templated header ─────────────────────────────────────────
  const headerChildren = await buildDocxHeader({
    logoUrl, companyName, companyAddress, companyPhone, companyEmail,
    companyWebsite, refNumber, tinNumber, headerTemplate, headerAccentColor,
    headerImageUrl, headerText,
  });
  children.push(...headerChildren);
  children.push(new Paragraph({ text: '', spacing: { after: 240 } }));

  // ── Body (split by PAGE_BREAK) ───────────────────────────────
  const pages = markdown.split('---PAGE_BREAK---');
  
  console.log('🔍 DOCX Generation - Sections detected:');
  pages.forEach((page, idx) => {
    const firstLine = page.trim().split('\n')[0] || '(empty)';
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

      // Handle image markdown ![alt](url) - support side by side layout
      if (trimmed.match(/^!\[.*\]\(.+\)$/)) {
        // Check if this line contains multiple images (signature + stamp)
        const imagesOnLine = trimmed.match(/!\[([^\]]*)\]\(([^)]+)\)/g);
        
        if (imagesOnLine && imagesOnLine.length > 1) {
          // Multiple images on same line - create side by side layout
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
                urlToBuffer(signature.url),
                urlToBuffer(stamp.url)
              ]);
              
              if (sigBuf && stampBuf) {
                const sigType = detectImageType(sigBuf);
                const stampType = detectImageType(stampBuf);
                
                // Simple table: signature on left, stamp on right
                const imagesTable = new Table({
                  width: { size: 100, type: WidthType.PERCENTAGE },
                  rows: [
                    new TableRow({
                      children: [
                        new TableCell({
                          borders: { top: { style: BorderStyle.NONE, size: 0 }, bottom: { style: BorderStyle.NONE, size: 0 }, left: { style: BorderStyle.NONE, size: 0 }, right: { style: BorderStyle.NONE, size: 0 } },
                          width: { size: 60, type: WidthType.PERCENTAGE },
                          verticalAlign: 'center',
                          children: [new Paragraph({
                            alignment: AlignmentType.LEFT,
                            children: [new ImageRun({ data: sigBuf, transformation: { width: 150, height: 50 }, type: sigType })],
                          })],
                        }),
                        new TableCell({
                          borders: { top: { style: BorderStyle.NONE, size: 0 }, bottom: { style: BorderStyle.NONE, size: 0 }, left: { style: BorderStyle.NONE, size: 0 }, right: { style: BorderStyle.NONE, size: 0 } },
                          width: { size: 40, type: WidthType.PERCENTAGE },
                          verticalAlign: 'center',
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
        
        // Single image per line - stack vertically
        const imageLines: string[] = [line];
        let j = i + 1;
        while (j < lines.length && lines[j].trim().match(/^!\[.*\]\(.+\)$/)) {
          imageLines.push(lines[j]);
          j++;
        }
        
        let successfulImages = 0;
        for (const imgLine of imageLines) {
          const match = imgLine.trim().match(/!\[([^\]]*)\]\(([^)]+)\)/);
          if (match) {
            const [, , imgUrl] = match;
            try {
              const buf = await urlToBuffer(imgUrl);
              if (buf) {
                const imgType = detectImageType(buf);
                const nat = await getImageDimensions(buf);
                const { width, height } = nat ? scaleToFit(nat.width, nat.height, 200, 100) : { width: 180, height: 80 };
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

      // ── Markdown table block ──
      if (isTableRow(line)) {
        const tableLines: string[] = [];
        while (i < lines.length && (isTableRow(lines[i]) || isSeparatorRow(lines[i]))) {
          tableLines.push(lines[i]);
          i++;
        }
        if (tableLines.filter(l => !isSeparatorRow(l)).length > 0) {
          children.push(buildDocxTable(tableLines));
          children.push(new Paragraph({ text: '', spacing: { after: 120 } }));
        }
        continue;
      }

      // ── H2 heading (no underline) ──
      if (line.startsWith('## ')) {
        const text = stripAllMd(line.slice(3).trim());
        children.push(new Paragraph({
          children: [new TextRun({ text, bold: true, size: H2_SIZE, color: BLACK, font: TNR })],
          spacing: { before: 320, after: 120 },
        }));
        i++; continue;
      }

      // ── H3 heading ──
      if (line.startsWith('### ')) {
        const text = stripAllMd(line.slice(4).trim());
        children.push(new Paragraph({
          children: [new TextRun({ text, bold: true, size: H3_SIZE, color: BLACK, font: TNR })],
          spacing: { before: 200, after: 80 },
        }));
        i++; continue;
      }

      // ── Horizontal rule — skip entirely (no line rendered) ──
      if (/^[-*]{3,}$/.test(line.trim())) {
        children.push(new Paragraph({ text: '', spacing: { after: 80 } }));
        i++; continue;
      }

      // ── Bullet point (* text or - text) ──
      const bulletMatch = line.match(/^[*-]\s+(.+)/);
      if (bulletMatch) {
        children.push(new Paragraph({
          bullet: { level: 0 },
          children: boldRuns(bulletMatch[1]),
          spacing: { after: 60 },
        }));
        i++; continue;
      }

      // ── Empty line ──
      if (line.trim() === '') {
        children.push(new Paragraph({ text: '', spacing: { after: 60 } }));
        i++; continue;
      }

      // ── Regular paragraph (strip image markdown and PAGE_BREAK markers) ──
      const cleanLine = line.replace(/!\[([^\]]*)\]\([^)]+\)/g, '').replace(/---PAGE_BREAK---/g, '').trim();
      if (cleanLine) {
        children.push(new Paragraph({
          children: boldRuns(cleanLine),
          spacing: { after: 80 },
        }));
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

  // ── FOOTER: company name + signature (no divider line) ───────────
  children.push(new Paragraph({ text: '', spacing: { before: 480 } }));

  if (companyName) {
    children.push(new Paragraph({
      children: [new TextRun({ text: companyName, bold: true, size: BODY_SIZE, color: BLACK, font: TNR })],
      spacing: { after: 40 },
    }));
  }
  
  children.push(new Paragraph({
    children: [new TextRun({ text: 'Authorized Signatory', size: 20, color: BLACK, font: TNR })],
    spacing: { after: 120 },
  }));

  // Add signature and stamp from database in footer
  if (signatureUrl) {
    const buf = await urlToBuffer(signatureUrl);
    if (buf) {
      const imgType = detectImageType(buf);
      const nat = await getImageDimensions(buf);
      const { width, height } = nat ? scaleToFit(nat.width, nat.height, 200, 100) : { width: 180, height: 80 };
      children.push(new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })],
        spacing: { before: 60, after: 60 },
      }));
    }
  }

  // ── FOOTER: Custom footer text (user-designed) ────────────────
  if (footerText) {
    for (const ftLine of footerText.split('\n').filter(l => l.trim())) {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: ftLine.trim(), size: 18, color: '555555', font: TNR, italics: true })],
        spacing: { before: 240, after: 40 },
        border: { top: { style: 'single', size: 6, color: '999999', space: 4 } },
      }));
    }
  }

  // ── BUILD AND SAVE ───────────────────────────────────────────
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: TNR, size: BODY_SIZE, color: BLACK },
        },
      },
    },
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, filename);
}

type ProposalData = {
  content: string;
  proposalId?: string;
  logoUrl?: string;
  signatureUrl?: string;
  stampUrl?: string;
  companyName?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
  refNumber?: string;
  tinNumber?: string;
  headerImageUrl?: string;
  headerText?: string;
  footerText?: string;
  headerTemplate?: string;
  headerAccentColor?: string;
};

export default function AnalyseTenderPage() {
  const [inputTab, setInputTab] = useState<'upload' | 'paste'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState('');
  const [error, setError] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [proposal, setProposal] = useState<ProposalData | null>(null);
  const [view, setView] = useState<'analysis' | 'proposal'>('analysis');

  // Email composer
  const [contactEmails, setContactEmails] = useState<string[]>([]);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailForm, setEmailForm] = useState({ to: '', subject: '', body: '' });
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState('');
  const [companyName, setCompanyName] = useState('');

  // Missing items modal
  type MissingItemUI = { name: string; description?: string; unit?: string; estimated_qty?: number; unit_price?: string; margin_pct?: string; saved?: boolean };
  const [missingItems, setMissingItems] = useState<MissingItemUI[]>([]);
  const [showMissingModal, setShowMissingModal] = useState(false);
  const [missingItemSaving, setMissingItemSaving] = useState<string | null>(null);
  const [missingItemMsg, setMissingItemMsg] = useState('');
  // Supplier quote link for missing items
  const [missingQuoteLink, setMissingQuoteLink] = useState('');
  const [missingQuoteSupplier, setMissingQuoteSupplier] = useState('');
  const [missingQuoteLoading, setMissingQuoteLoading] = useState(false);
  const [suppliersList, setSuppliersList] = useState<{ id: string; name: string }[]>([]);
  const [missingQuoteCategory, setMissingQuoteCategory] = useState('goods');
  const [categoryOptions, setCategoryOptions] = useState<string[]>(['goods', 'service']);
  const [missingQuoteId, setMissingQuoteId] = useState('');
  const [missingQuoteSending, setMissingQuoteSending] = useState(false);
  const [missingQuoteEmailMsg, setMissingQuoteEmailMsg] = useState('');

  // Load the subscriber's company name once, so we can sign composed emails.
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (user?.id) {
        const { data: p } = await supabase.from('profiles').select('company_name').eq('id', user.id).maybeSingle();
        if (p?.company_name) setCompanyName(p.company_name);
      }
    });
  }, []);

  const reset = () => {
    setFile(null); setPastedText(''); setAnalysis(''); setError('');
    setChatInput(''); setProposal(null); setView('analysis');
    setContactEmails([]); setShowEmailModal(false);
  };

  const canAnalyse = inputTab === 'upload' ? !!file : pastedText.trim().length > 20;

  const handleAnalyse = async (f: File | null = file) => {
    if (!canAnalyse) return;
    setLoading(true); setError(''); setAnalysis(''); setProposal(null); setView('analysis');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const fd = new FormData();

      if (inputTab === 'paste') {
        // Wrap pasted text as a plain-text file blob
        const blob = new Blob([pastedText], { type: 'text/plain' });
        fd.append('file', blob, 'pasted_tender.txt');
      } else {
        fd.append('file', f!);
      }
      if (user?.id) fd.append('userId', user.id);

      const res = await fetch('/api/analyse-tender', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.success) {
        setAnalysis(data.analysis);
        setContactEmails(data.contactEmails || []);
      } else setError(data.error || 'Analysis failed.');
    } catch { setError('Network error.'); }
    finally { setLoading(false); }
  };

  const sendFollowUp = async () => {
    if (!chatInput.trim() || !analysis) return;
    setChatLoading(true);
    try {
      const res = await fetch('/api/adjust-proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposal: analysis, instruction: chatInput }),
      });
      const data = await res.json();
      if (data.success) { setAnalysis(data.proposal); setChatInput(''); }
      else setError(data.error || 'Failed to update analysis.');
    } catch { setError('Network error.'); }
    finally { setChatLoading(false); }
  };

  const handleGenerateProposal = async () => {
    setGenLoading(true); setError('');
    try {
      const tenderName = file?.name?.replace(/\.[^.]+$/, '') || 'Tender';

      // Fetch profile client-side — we have a live session here, no cookie needed
      const { data: { user } } = await supabase.auth.getUser();
      let profileData: any = null;
      let accessToken: string | undefined;

      // Get the current session token to forward to the API
      const { data: { session } } = await supabase.auth.getSession();
      accessToken = session?.access_token;

      if (user?.id) {
        const { data: p, error: pErr } = await supabase
          .from('profiles')
          .select('company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,tin_number,logo_url,signature_url,stamp_url,proposal_header_image_url,proposal_header_text,proposal_footer_text,proposal_header_template,proposal_header_accent_color')
          .eq('id', user.id)
          .single();
        if (p) profileData = p;
        else if (pErr && /column/i.test(pErr.message || '')) {
          // New design columns not in the DB yet — fall back to base columns
          const { data: basic } = await supabase
            .from('profiles')
            .select('company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,logo_url,signature_url,stamp_url')
            .eq('id', user.id)
            .single();
          profileData = basic;
        }
      }

      const res = await fetch('/api/generate-proposal-from-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ analysis, tenderName }),
      });
      const data = await res.json();
      if (data.success) {
        const refNumber = profileData?.company_ref_prefix
          ? `${profileData.company_ref_prefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`
          : undefined;

        setProposal({
          content: data.proposal,
          proposalId: data.proposalId,
          // Prefer client-side profile (reliable) over API response
          logoUrl: profileData?.logo_url || data.profile?.logoUrl,
          signatureUrl: profileData?.signature_url || data.profile?.signatureUrl,
          stampUrl: profileData?.stamp_url || data.profile?.stampUrl,
          companyName: profileData?.company_name || data.profile?.companyName,
          companyAddress: profileData?.company_address || data.profile?.companyAddress,
          companyPhone: profileData?.company_phone || data.profile?.companyPhone,
          companyEmail: profileData?.company_email || data.profile?.companyEmail,
          companyWebsite: profileData?.company_website || data.profile?.companyWebsite,
          refNumber: refNumber || data.profile?.refNumber,
          tinNumber: profileData?.tin_number || data.profile?.tinNumber,
          headerImageUrl: profileData?.proposal_header_image_url || data.profile?.headerImageUrl,
          headerText: profileData?.proposal_header_text || data.profile?.headerText,
          footerText: profileData?.proposal_footer_text || data.profile?.footerText,
          headerTemplate: profileData?.proposal_header_template || data.profile?.headerTemplate,
          headerAccentColor: profileData?.proposal_header_accent_color || data.profile?.headerAccentColor,
        });
        setView('proposal');

        // Show missing items modal if the AI detected items not in the user's catalogue
        if (data.missingItems?.length) {
          setMissingItems(data.missingItems.map((item: any) => ({
            ...item,
            unit_price: '',
            margin_pct: '0',
            saved: false,
          })));
          // Lazy-load suppliers list + pricing categories for the "ask supplier" option
          try {
            const { data: { session: sess } } = await supabase.auth.getSession();
            if (sess?.access_token) {
              const supRes = await fetch('/api/suppliers', { headers: { Authorization: `Bearer ${sess.access_token}` } });
              const supData = await supRes.json();
              if (supData.success) setSuppliersList(supData.suppliers.map((s: any) => ({ id: s.id, name: s.name })));
              const catRes = await fetch('/api/pricing-categories', { headers: { Authorization: `Bearer ${sess.access_token}` } });
              const catData = await catRes.json();
              if (catData.success) setCategoryOptions(['goods', 'service', ...(catData.categories || []).map((c: any) => c.name)]);
            }
          } catch { /* non-critical */ }
          setShowMissingModal(true);
        }
      } else {
        setError(data.error || 'Failed to generate proposal.');
      }
    } catch { setError('Network error.'); }
    finally { setGenLoading(false); }
  };

  const tenderFilename = file?.name?.replace(/\.[^.]+$/, '') || 'proposal';

  const openEmailModal = (email?: string) => {
    const to = email || contactEmails[0] || '';
    const tenderName = file?.name?.replace(/\.[^.]+$/, '') || 'Tender';
    const signature = companyName ? `\n\nBest regards,\n${companyName}` : '\n\nBest regards,';
    setEmailForm({
      to,
      subject: `Inquiry regarding: ${tenderName}`,
      body: `Dear Sir/Madam,\n\nI am writing in reference to the above tender and would like to express our interest and request further information.${signature}`,
    });
    setEmailStatus('');
    setShowEmailModal(true);
  };

  const sendEmail = async () => {
    if (!emailForm.to.trim() || !emailForm.subject.trim() || !emailForm.body.trim()) {
      setEmailStatus('Please fill in the recipient, subject, and body.');
      return;
    }
    setSendingEmail(true); setEmailStatus('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ to: emailForm.to, subject: emailForm.subject, body: emailForm.body }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailStatus('✓ Email sent successfully!');
        setTimeout(() => { setShowEmailModal(false); setEmailStatus(''); }, 1500);
      } else {
        setEmailStatus(data.error || 'Failed to send email.');
      }
    } catch { setEmailStatus('Network error.'); }
    setSendingEmail(false);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <header className="bg-white border-b border-gray-100 px-6 py-3 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-sm font-bold text-gray-800">Analyse Tender</h1>
            <p className="text-xs text-gray-400 mt-0.5">Upload a tender document and AI will analyse it based on your company profile</p>
          </div>
          {analysis && (
            <div className="flex gap-1">
              <button onClick={() => setView('analysis')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${view === 'analysis' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                Analysis
              </button>
              {proposal && (
                <button onClick={() => setView('proposal')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${view === 'proposal' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  Proposal
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5 w-full">

        {view === 'analysis' && (
          <>
            {/* Input tabs: Upload or Paste */}
            {!analysis && (
              <div className="mb-4">
                <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit mb-4">
                  {(['upload', 'paste'] as const).map(t => (
                    <button key={t} onClick={() => setInputTab(t)}
                      className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all capitalize
                        ${inputTab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                      {t === 'upload' ? 'Upload File' : 'Paste Text'}
                    </button>
                  ))}
                </div>

                {inputTab === 'upload' && (
                  <FileUploadZone
                    file={file}
                    accept=".pdf,.txt,.doc,.docx"
                    acceptLabel="PDF, TXT, DOC"
                    onFile={f => { setFile(f); setAnalysis(''); setError(''); setProposal(null); }}
                    onError={setError}
                  />
                )}

                {inputTab === 'paste' && (
                  <div className="mb-4">
                    <textarea
                      value={pastedText}
                      onChange={e => setPastedText(e.target.value)}
                      placeholder="Paste the tender text here…"
                      rows={10}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-400 resize-none placeholder:text-gray-400"
                    />
                    {pastedText.trim().length > 0 && (
                      <p className="text-xs text-gray-400 mt-1 text-right">{pastedText.trim().length} characters</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {error && <div className="mb-4 flex justify-end"><div className="px-4 py-3 bg-red-600 text-white rounded-lg text-sm font-medium inline-block">{error}</div></div>}

            {canAnalyse && !analysis && (
              <div className="flex justify-end mb-4">
                <button onClick={() => handleAnalyse()} disabled={loading}
                  className="flex items-center gap-2 px-5 py-2 bg-gray-900 text-white font-semibold rounded-lg hover:bg-gray-800 disabled:opacity-50 text-sm transition-colors">
                  {loading
                    ? <><span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />Analysing…</>
                    : <><svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>Analyse Tender</>}
                </button>
              </div>
            )}

            {analysis && (
              <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Analysis Result</span>
                  <div className="flex gap-2">
                    <button onClick={() => openEmailModal()} className="text-xs text-blue-600 hover:text-blue-700 font-medium px-2 py-1 rounded hover:bg-blue-50 flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                      Send Email
                    </button>
                    <button onClick={() => navigator.clipboard.writeText(analysis)} className="text-xs text-gray-500 hover:text-blue-600 px-2 py-1 rounded hover:bg-gray-50">Copy</button>
                    <button onClick={reset} className="text-xs text-gray-400 hover:text-red-500 px-2 py-1 rounded hover:bg-gray-50">Reset</button>
                  </div>
                </div>

                {contactEmails.length > 0 && (
                  <div className="flex items-start gap-2 flex-wrap text-xs bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                    <span className="text-blue-600 font-medium shrink-0 mt-0.5">Detected contact emails:</span>
                    {contactEmails.map(em => (
                      <button key={em} onClick={() => openEmailModal(em)}
                        className="px-2 py-0.5 bg-white text-blue-700 border border-blue-200 rounded-full hover:bg-blue-100 transition font-medium">
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <MarkdownRenderer content={analysis} />

                <button onClick={handleGenerateProposal} disabled={genLoading}
                  className="w-full py-2.5 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm">
                  {genLoading
                    ? <span className="flex items-center justify-center gap-2"><span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />Generating Proposal...</span>
                    : '✦ Generate Proposal from Analysis'}
                </button>

                <div className="flex gap-2 pt-2 border-t border-gray-100">
                  <input
                    type="text" value={chatInput} onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendFollowUp()}
                    placeholder="Ask a follow-up question or request changes..."
                    disabled={chatLoading}
                    className="flex-1 text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button onClick={sendFollowUp} disabled={chatLoading || !chatInput.trim()}
                    className="px-3 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50">
                    {chatLoading ? '...' : 'Ask'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {view === 'proposal' && proposal && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Generated Proposal</span>
              <div className="flex gap-2">
                <button onClick={() => navigator.clipboard.writeText(proposal.content)} className="text-xs text-gray-500 hover:text-blue-600 px-2 py-1 rounded hover:bg-gray-50">Copy</button>
                <button
                  onClick={() => downloadProposalDocx(proposal.content, `proposal_${tenderFilename}.docx`, proposal.logoUrl, proposal.signatureUrl, proposal.stampUrl, proposal.companyName, proposal.companyAddress, proposal.companyPhone, proposal.companyEmail, proposal.companyWebsite, proposal.refNumber, proposal.tinNumber, proposal.headerImageUrl, proposal.headerText, proposal.footerText, proposal.headerTemplate, proposal.headerAccentColor)}
                  className="text-xs bg-blue-600 text-white hover:bg-blue-700 px-3 py-1.5 rounded-lg font-semibold">
                  ↓ Download DOCX
                </button>
                <button
                  onClick={() => downloadProposalPdf(proposal.content, `proposal_${tenderFilename}`, proposal.logoUrl, proposal.signatureUrl, proposal.stampUrl, proposal.companyName, proposal.companyAddress, proposal.companyPhone, proposal.companyEmail, proposal.companyWebsite, proposal.refNumber, proposal.headerImageUrl, proposal.headerText, proposal.footerText, proposal.headerTemplate, proposal.headerAccentColor)}
                  className="text-xs bg-red-600 text-white hover:bg-red-700 px-3 py-1.5 rounded-lg font-semibold">
                  ↓ PDF
                </button>
              </div>
            </div>

            {/* Signature preview */}
            {(proposal.logoUrl || proposal.signatureUrl) && (
              <div className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-lg border border-gray-100">
                {proposal.logoUrl && (
                  <img src={proposal.logoUrl} alt="Company logo" className="h-10 object-contain" />
                )}
                <div className="text-right flex flex-col items-end gap-1">
                  {proposal.companyName && <p className="text-xs font-semibold text-gray-700">{proposal.companyName}</p>}
                  {proposal.signatureUrl && (
                    <img src={proposal.signatureUrl} alt="Signature" className="h-12 object-contain" />
                  )}
                </div>
              </div>
            )}

            <MarkdownRenderer content={proposal.content} />

            {/* Bottom signature */}
            {(proposal.logoUrl || proposal.signatureUrl) && (
              <div className="flex items-end justify-between pt-4 border-t border-gray-100">
                <div>
                  {proposal.companyName && <p className="text-xs font-bold text-gray-700">{proposal.companyName}</p>}
                  <p className="text-xs text-gray-400">Authorized Signatory</p>
                </div>
                {proposal.signatureUrl && (
                  <img src={proposal.signatureUrl} alt="Signature" className="h-14 object-contain" />
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Email composer modal ── */}
        {showEmailModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                <h3 className="text-sm font-bold text-gray-800">Send Email</h3>
                <button onClick={() => setShowEmailModal(false)} className="text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">To</label>
                  <input type="email" value={emailForm.to} onChange={e => setEmailForm(f => ({ ...f, to: e.target.value }))}
                    placeholder="recipient@example.com"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  {contactEmails.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {contactEmails.map(em => (
                        <button key={em} type="button" onClick={() => setEmailForm(f => ({ ...f, to: em }))}
                          className={`px-2 py-0.5 text-xs rounded-full border transition ${emailForm.to === em ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-blue-700 border-blue-200 hover:bg-blue-50'}`}>
                          {em}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Subject</label>
                  <input type="text" value={emailForm.subject} onChange={e => setEmailForm(f => ({ ...f, subject: e.target.value }))}
                    placeholder="Subject"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Body</label>
                  <textarea value={emailForm.body} onChange={e => setEmailForm(f => ({ ...f, body: e.target.value }))}
                    rows={8}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                </div>
                {emailStatus && (
                  <p className={`text-xs font-medium ${emailStatus.startsWith('✓') ? 'text-green-600' : 'text-red-500'}`}>{emailStatus}</p>
                )}
                <div className="flex gap-2 pt-1">
                  <button onClick={() => setShowEmailModal(false)} disabled={sendingEmail}
                    className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-semibold rounded-lg hover:bg-gray-50 disabled:opacity-50 text-sm">
                    Cancel
                  </button>
                  <button onClick={sendEmail} disabled={sendingEmail}
                    className="flex-1 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm flex items-center justify-center gap-2">
                    {sendingEmail ? <><span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />Sending...</> : 'Send Email'}
                  </button>
                </div>
                {emailStatus && !emailStatus.startsWith('✓') && /settings|smtp|gmail|not configured|login failed|connect/i.test(emailStatus) && (
                  <p className="text-xs text-center text-gray-500">
                    Set up your sender account in <a href="/settings" className="text-blue-600 underline">Settings → Email</a>.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Missing items modal ── */}
        {showMissingModal && missingItems.length > 0 && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                <div>
                  <h3 className="text-sm font-bold text-gray-800">⚠️ Items Missing from Your Pricing Catalogue</h3>
                  <p className="text-xs text-gray-400 mt-0.5">The tender requires {missingItems.length} item{missingItems.length > 1 ? 's' : ''} not in your catalogue. Add them now or ask a supplier.</p>
                </div>
                <button onClick={() => setShowMissingModal(false)} className="text-gray-400 hover:text-gray-600 text-lg leading-none shrink-0 ml-2">×</button>
              </div>

              <div className="p-5 space-y-3">
                {missingItems.map((item, idx) => (
                  <div key={idx} className={`border rounded-lg p-3 ${item.saved ? 'border-green-200 bg-green-50/50' : 'border-gray-200'}`}>
                    {item.saved ? (
                      <div className="flex items-center gap-2">
                        <span className="text-green-600 font-bold text-sm">✓</span>
                        <span className="text-sm font-medium text-gray-800">{item.name}</span>
                        <span className="text-xs text-gray-400">— saved to catalogue</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-800">{item.name}</p>
                            {item.description && <p className="text-xs text-gray-500 mt-0.5">{item.description}</p>}
                            <div className="flex flex-wrap gap-2 mt-0.5">
                              {item.unit && <span className="text-xs text-gray-400">Unit: {item.unit}</span>}
                              {item.estimated_qty && <span className="text-xs text-gray-400">Est. qty: {item.estimated_qty}</span>}
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] text-gray-500 block">Unit Price</label>
                            <input type="number" min="0" step="0.01" value={item.unit_price}
                              onChange={e => setMissingItems(prev => prev.map((p, j) => j === idx ? { ...p, unit_price: e.target.value } : p))}
                              placeholder="0"
                              className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                          </div>
                          <div>
                            <label className="text-[10px] text-gray-500 block">Margin %</label>
                            <input type="number" min="0" step="0.1" value={item.margin_pct}
                              onChange={e => setMissingItems(prev => prev.map((p, j) => j === idx ? { ...p, margin_pct: e.target.value } : p))}
                              placeholder="0"
                              className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                          </div>
                          <div className="flex items-end">
                            <button
                              onClick={async () => {
                                setMissingItemSaving(item.name);
                                const { data: { session } } = await supabase.auth.getSession();
                                if (!session?.access_token) { setMissingItemSaving(null); return; }
                                const saveRes = await fetch('/api/pricing-items', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
                                  body: JSON.stringify({
                                    name: item.name,
                                    description: item.description || '',
                                    unit: item.unit || '',
                                    unit_price: Number(item.unit_price) || 0,
                                    currency: 'RWF',
                                    category: 'goods',
                                    margin_pct: Number(item.margin_pct) || 0,
                                  }),
                                });
                                const saveData = await saveRes.json();
                                if (saveData.success) {
                                  setMissingItems(prev => prev.map((p, j) => j === idx ? { ...p, saved: true } : p));
                                  setMissingItemMsg(`✓ "${item.name}" saved to your pricing catalog!`);
                                } else {
                                  setMissingItemMsg(saveData.error || 'Failed to save item.');
                                }
                                setMissingItemSaving(null);
                                setTimeout(() => setMissingItemMsg(''), 5000);
                              }}
                              disabled={!item.unit_price || missingItemSaving === item.name}
                              className="w-full py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50">
                              {missingItemSaving === item.name ? 'Saving...' : 'Add'}
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))}

                {/* Ask a supplier section */}
                <div className="border-t border-gray-100 pt-4 space-y-2">
                  <p className="text-xs font-semibold text-gray-600">Don&apos;t know the prices? Ask a supplier:</p>
                  <div className="flex gap-2">
                    <select value={missingQuoteSupplier} onChange={e => setMissingQuoteSupplier(e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="">Select supplier...</option>
                      {suppliersList.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                    </select>
                    <select value={missingQuoteCategory} onChange={e => setMissingQuoteCategory(e.target.value)}
                      className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {categoryOptions.map(c => <option key={c} value={c}>Category: {c}</option>)}
                    </select>
                    <button
                      onClick={async () => {
                        setMissingQuoteLoading(true); setMissingQuoteLink(''); setMissingQuoteId('');
                        const { data: { session } } = await supabase.auth.getSession();
                        if (!session?.access_token) { setMissingQuoteLoading(false); return; }
                        const items = missingItems.filter(i => !i.saved).map(i => ({
                          name: i.name,
                          description: i.description || '',
                          unit: i.unit || '',
                          qty: i.estimated_qty || 1,
                        }));
                        const suppId = suppliersList.find(s => s.name === missingQuoteSupplier)?.id;
                        const res = await fetch('/api/supplier-quote/create', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
                          body: JSON.stringify({ supplierId: suppId || null, title: 'Price Request — Missing Items', category: missingQuoteCategory, items }),
                        });
                        const data = await res.json();
                        if (data.success) { setMissingQuoteLink(data.url); setMissingQuoteId(data.id); }
                        setMissingQuoteLoading(false);
                      }}
                      disabled={missingQuoteLoading || missingItems.every(i => i.saved)}
                      className="px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50">
                      {missingQuoteLoading ? 'Generating...' : '🔗 Ask Supplier'}
                    </button>
                  </div>
                  {missingQuoteLink && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <input type="text" readOnly value={missingQuoteLink}
                          className="flex-1 px-2 py-1.5 bg-white border border-green-200 rounded text-xs text-gray-600" />
                        <button onClick={() => navigator.clipboard.writeText(missingQuoteLink)}
                          className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700">Copy</button>
                        {missingQuoteId && (
                          <button onClick={async () => {
                            setMissingQuoteSending(true);
                            const { data: { session } } = await supabase.auth.getSession();
                            try {
                              const res = await fetch('/api/supplier-quote/send-email', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
                                body: JSON.stringify({ requestId: missingQuoteId, attachProductDocs: true }),
                              });
                              const data = await res.json();
                              setMissingQuoteEmailMsg(data.success ? `✓ Email sent to ${data.to}` : (data.error || 'Failed to send.'));
                            } catch { setMissingQuoteEmailMsg('Network error.'); }
                            setMissingQuoteSending(false);
                            setTimeout(() => setMissingQuoteEmailMsg(''), 6000);
                          }} disabled={missingQuoteSending}
                            className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50">
                            {missingQuoteSending ? '…' : '✉ Send by Email'}
                          </button>
                        )}
                        {(() => {
                          const supp = suppliersList.find(s => s.name === missingQuoteSupplier);
                          return supp ? (
                            <a href={`https://wa.me/${(supp as any).whatsapp || ''}`.replace(/[^0-9]/g, '')} target="_blank" rel="noopener noreferrer"
                              className="text-xs text-green-600 hover:text-green-700 font-medium px-2">WhatsApp →</a>
                          ) : null;
                        })()}
                      </div>
                      {missingQuoteEmailMsg && <p className={`text-xs font-medium ${missingQuoteEmailMsg.startsWith('✓') ? 'text-green-600' : 'text-red-500'}`}>{missingQuoteEmailMsg}</p>}
                    </div>
                  )}
                </div>

                {missingItemMsg && (
                  <div className={`${missingItemMsg.startsWith('✓') ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-600'} border rounded-lg px-3 py-2`}>
                    <p className="text-xs font-medium">{missingItemMsg}</p>
                    {missingItemMsg.startsWith('✓') && (
                      <a href="/settings?tab=pricing" target="_blank" rel="noopener noreferrer" 
                        className="text-xs text-green-600 hover:text-green-700 underline mt-1 inline-block">
                        View in Settings → Pricing →
                      </a>
                    )}
                  </div>
                )}

                <div className="flex gap-2 pt-2 border-t border-gray-100">
                  <button onClick={() => setShowMissingModal(false)}
                    className="flex-1 py-2.5 bg-gray-100 text-gray-600 font-semibold rounded-lg hover:bg-gray-200 text-sm">
                    {missingItems.some(i => i.saved) ? 'Close' : 'Skip for now'}
                  </button>
                  {missingItems.some(i => i.saved) && (
                    <button 
                      onClick={async () => {
                        setShowMissingModal(false);
                        setGenLoading(true);
                        setError('');
                        try {
                          // Regenerate the proposal with the updated pricing catalog
                          const tenderName = file?.name?.replace(/\.[^.]+$/, '') || 'Tender';
                          const { data: { user } } = await supabase.auth.getUser();
                          const { data: { session } } = await supabase.auth.getSession();
                          
                          if (!session?.access_token) {
                            setError('Authentication required');
                            setGenLoading(false);
                            return;
                          }

                          const res = await fetch('/api/generate-proposal-from-analysis', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${session.access_token}`,
                            },
                            body: JSON.stringify({ analysis, tenderName }),
                          });
                          
                          const data = await res.json();
                          if (data.success) {
                            // Fetch fresh profile data
                            let profileData: any = null;
                            if (user?.id) {
                              const { data: p, error: pErr } = await supabase
                                .from('profiles')
                                .select('company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,tin_number,logo_url,signature_url,stamp_url,proposal_header_image_url,proposal_header_text,proposal_footer_text,proposal_header_template,proposal_header_accent_color')
                                .eq('id', user.id)
                                .single();
                              if (p) profileData = p;
                            }

                            const refNumber = profileData?.company_ref_prefix
                              ? `${profileData.company_ref_prefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`
                              : undefined;

                            setProposal({
                              content: data.proposal,
                              proposalId: data.proposalId,
                              logoUrl: profileData?.logo_url || data.profile?.logoUrl,
                              signatureUrl: profileData?.signature_url || data.profile?.signatureUrl,
                              stampUrl: profileData?.stamp_url || data.profile?.stampUrl,
                              companyName: profileData?.company_name || data.profile?.companyName,
                              companyAddress: profileData?.company_address || data.profile?.companyAddress,
                              companyPhone: profileData?.company_phone || data.profile?.companyPhone,
                              companyEmail: profileData?.company_email || data.profile?.companyEmail,
                              companyWebsite: profileData?.company_website || data.profile?.companyWebsite,
                              refNumber: refNumber || data.profile?.refNumber,
                              tinNumber: profileData?.tin_number || data.profile?.tinNumber,
                              headerImageUrl: profileData?.proposal_header_image_url || data.profile?.headerImageUrl,
                              headerText: profileData?.proposal_header_text || data.profile?.headerText,
                              footerText: profileData?.proposal_footer_text || data.profile?.footerText,
                              headerTemplate: profileData?.proposal_header_template || data.profile?.headerTemplate,
                              headerAccentColor: profileData?.proposal_header_accent_color || data.profile?.headerAccentColor,
                            });
                            setView('proposal');
                            setMissingItemMsg('✓ Proposal regenerated with updated prices!');
                            setTimeout(() => setMissingItemMsg(''), 3000);
                          } else {
                            setError(data.error || 'Failed to regenerate proposal.');
                          }
                        } catch (err) {
                          setError('Network error while regenerating proposal.');
                        } finally {
                          setGenLoading(false);
                        }
                      }}
                      disabled={genLoading}
                      className="flex-1 py-2.5 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm flex items-center justify-center gap-2">
                      {genLoading ? (
                        <>
                          <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                          Regenerating...
                        </>
                      ) : (
                        <>
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          Regenerate with New Prices
                        </>
                      )}
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-gray-400 text-center">
                  {missingItems.some(i => i.saved) 
                    ? 'Click "Regenerate" to update your proposal with the new prices.' 
                    : 'Saved items will be available in Settings → Pricing for future proposals.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
