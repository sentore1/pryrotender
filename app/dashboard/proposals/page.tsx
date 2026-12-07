'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import SendEmailModal from '@/components/SendEmailModal';
import {
  Document, Packer, Paragraph, TextRun, ImageRun, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
} from 'docx';
import { saveAs } from 'file-saver';

// ─── DOCX helpers (identical to analyse page) ────────────────────────────────

const TNR = 'Times New Roman';
const BODY_SIZE = 22;
const H2_SIZE = 26;
const H3_SIZE = 24;
const BLACK = '000000';

function detectImageType(buf: ArrayBuffer): 'png' | 'jpg' | 'gif' | 'bmp' {
  const b = new Uint8Array(buf.slice(0, 4));
  if (b[0] === 0x89 && b[1] === 0x50) return 'png';
  if (b[0] === 0xFF && b[1] === 0xD8) return 'jpg';
  if (b[0] === 0x47 && b[1] === 0x49) return 'gif';
  return 'png';
}

async function getImageDimensions(buf: ArrayBuffer): Promise<{ width: number; height: number } | null> {
  return new Promise(resolve => {
    try {
      const url = URL.createObjectURL(new Blob([buf]));
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve({ width: img.naturalWidth, height: img.naturalHeight }); };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    } catch { resolve(null); }
  });
}

function scaleToFit(w: number, h: number, maxW: number, maxH: number) {
  const r = Math.min(maxW / w, maxH / h);
  return { width: Math.round(w * r), height: Math.round(h * r) };
}

async function urlToBuffer(url: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(url);
    return res.ok ? res.arrayBuffer() : null;
  } catch { return null; }
}

function stripAllMd(text: string): string {
  return text
    .replace(/\*\*([^*]*)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/, '')
    .replace(/^[-*]{3,}$/, '');
}

function boldRuns(line: string, size = BODY_SIZE, color = BLACK): TextRun[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  const runs: TextRun[] = [];
  for (const p of parts) {
    if (!p.length) continue;
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4) {
      runs.push(new TextRun({ text: p.slice(2, -2), bold: true, size, color, font: TNR }));
    } else {
      const clean = p.replace(/\*/g, '');
      if (clean.length) runs.push(new TextRun({ text: clean, size, color, font: TNR }));
    }
  }
  return runs.length ? runs : [new TextRun({ text: '', size, color, font: TNR })];
}

function isTableRow(line: string) { return line.trim().startsWith('|') && line.trim().endsWith('|'); }
function isSepRow(line: string) { return isTableRow(line) && /^\|[\s:|-]+\|$/.test(line.trim()); }

function buildTable(tableLines: string[]): Table {
  const rows = tableLines.filter(l => !isSepRow(l)).map((rowLine, idx) => {
    const cells = rowLine.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
    return new TableRow({
      children: cells.map(cellText => new TableCell({
        borders: {
          top:    { style: BorderStyle.SINGLE, size: 4, color: BLACK },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: BLACK },
          left:   { style: BorderStyle.SINGLE, size: 4, color: BLACK },
          right:  { style: BorderStyle.SINGLE, size: 4, color: BLACK },
        },
        shading: idx === 0
          ? { type: ShadingType.CLEAR, color: 'auto', fill: 'D9D9D9' }
          : { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
        children: [new Paragraph({ children: boldRuns(cellText, 20, BLACK), spacing: { before: 40, after: 40 } })],
      })),
    });
  });
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows });
}

// ─── Shared template header builder ─────────────────────────────────────────
/** Hex string like '#1e40af' → 'ffffff' (6-char uppercase, no hash) for DOCX */
function hexToDocx(hex: string): string {
  return hex.replace('#', '').toUpperCase().padEnd(6, '0').slice(0, 6);
}

type HeaderProfile = {
  logoUrl: string; companyName: string; companyAddress: string;
  companyPhone: string; companyEmail: string; companyWebsite: string;
  refNumber: string; headerTemplate: string; headerAccentColor: string;
  headerImageUrl: string; headerText: string;
};

async function buildDocxHeader(hp: HeaderProfile): Promise<(Paragraph | Table)[]> {
  const children: (Paragraph | Table)[] = [];
  const tpl = hp.headerTemplate || 'none';
  const accent = hexToDocx(hp.headerAccentColor || '#1e40af');

  // ── Banner templates ───────────────────────────────────────────────────────
  if (['blue-banner', 'green-banner', 'red-banner', 'dark-banner'].includes(tpl)) {
    // Coloured banner row: logo + company name + address in white
    const bannerCells: TableCell[] = [];

    // Left cell: logo if available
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

    // Right cell: company name + address in white
    const infoLines = [
      hp.companyName,
      hp.companyAddress,
      [hp.companyPhone, hp.companyEmail].filter(Boolean).join('  |  '),
      hp.companyWebsite,
      hp.refNumber ? `Ref: ${hp.refNumber}` : '',
      `Date: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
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

    children.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [new TableRow({ children: bannerCells })],
    }));
    children.push(new Paragraph({ text: '', spacing: { after: 60 } }));

    // Header text below banner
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

  // ── Minimal line template ──────────────────────────────────────────────────
  if (tpl === 'minimal-line') {
    // Logo
    if (hp.logoUrl) {
      const buf = await urlToBuffer(hp.logoUrl);
      if (buf) {
        const imgType = detectImageType(buf);
        const nat = await getImageDimensions(buf);
        const { width, height } = nat ? scaleToFit(nat.width, nat.height, 180, 70) : { width: 160, height: 55 };
        children.push(new Paragraph({
          alignment: AlignmentType.LEFT,
          children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })],
          spacing: { after: 80 },
        }));
      }
    }
    // Company info
    for (const [line, idx] of [
      hp.companyName, hp.companyAddress,
      [hp.companyPhone, hp.companyEmail].filter(Boolean).join('  |  '),
      hp.companyWebsite,
      hp.refNumber ? `Ref: ${hp.refNumber}` : '',
      `Date: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    ].filter(Boolean).map((l, i) => [l, i] as [string, number])) {
      children.push(new Paragraph({
        children: [new TextRun({ text: line, size: 20, bold: idx === 0, color: BLACK, font: TNR })],
        spacing: { after: 30 },
      }));
    }
    // Coloured rule
    children.push(new Paragraph({
      border: { bottom: { style: 'single', size: 12, color: accent, space: 4 } },
      text: '',
      spacing: { before: 80, after: 80 },
    }));
    // Header text
    if (hp.headerText) {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: hp.headerText, size: 20, bold: true, color: accent, font: TNR })],
        spacing: { before: 40, after: 160 },
      }));
    }
    return children;
  }

  // ── Custom image upload ───────────────────────────────────────────────────
  if (tpl === 'custom' && hp.headerImageUrl) {
    const buf = await urlToBuffer(hp.headerImageUrl);
    if (buf) {
      const imgType = detectImageType(buf);
      const nat = await getImageDimensions(buf);
      const { width, height } = nat ? scaleToFit(nat.width, nat.height, 600, 130) : { width: 600, height: 100 };
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })],
        spacing: { after: 120 },
      }));
    }
  }

  // ── Fallback / 'none': logo + plain company info (original behaviour) ─────
  if (hp.logoUrl && tpl !== 'custom') {
    const buf = await urlToBuffer(hp.logoUrl);
    if (buf) {
      const imgType = detectImageType(buf);
      const nat = await getImageDimensions(buf);
      const { width, height } = nat ? scaleToFit(nat.width, nat.height, 200, 80) : { width: 160, height: 60 };
      children.push(new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })],
        spacing: { after: 120 },
      }));
    }
  }
  for (const [line, idx] of [
    hp.companyName, hp.companyAddress, hp.companyPhone, hp.companyEmail, hp.companyWebsite,
    hp.refNumber ? `Ref: ${hp.refNumber}` : '',
    `Date: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
  ].filter(Boolean).map((l, i) => [l, i] as [string, number])) {
    children.push(new Paragraph({
      children: [new TextRun({ text: line, size: 20, bold: idx === 0, color: BLACK, font: TNR })],
      spacing: { after: 40 },
    }));
  }
  if (hp.headerText) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: hp.headerText, size: 22, bold: true, color: BLACK, font: TNR })],
      spacing: { before: 120, after: 120 },
      border: { bottom: { style: 'single', size: 6, color: '999999', space: 4 } },
    }));
  }
  return children;
}

async function downloadDocx(content: string, filename: string) {
  const { data: { user } } = await supabase.auth.getUser();
  let logoUrl = '', sigUrl = '', companyName = '', companyAddress = '',
      companyPhone = '', companyEmail = '', companyWebsite = '', refNumber = '',
      headerImageUrl = '', headerText = '', footerText = '',
      headerTemplate = 'none', headerAccentColor = '#1e40af';

  if (user) {
    let p: any = null;
    {
      const { data, error } = await supabase
        .from('profiles')
        .select('logo_url,signature_url,company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,proposal_header_image_url,proposal_header_text,proposal_footer_text,proposal_header_template,proposal_header_accent_color')
        .eq('id', user.id)
        .single();
      if (data) p = data;
      else if (error && /column/i.test(error.message || '')) {
        const { data: basic } = await supabase
          .from('profiles')
          .select('logo_url,signature_url,company_name,company_address,company_phone,company_email,company_website,company_ref_prefix')
          .eq('id', user.id)
          .single();
        p = basic || null;
      }
    }
    if (p) {
      logoUrl            = p.logo_url        || '';
      sigUrl             = p.signature_url   || '';
      companyName        = p.company_name    || '';
      companyAddress     = p.company_address || '';
      companyPhone       = p.company_phone   || '';
      companyEmail       = p.company_email   || '';
      companyWebsite     = p.company_website || '';
      headerImageUrl     = p.proposal_header_image_url   || '';
      headerText         = p.proposal_header_text        || '';
      footerText         = p.proposal_footer_text        || '';
      headerTemplate     = p.proposal_header_template    || 'none';
      headerAccentColor  = p.proposal_header_accent_color || '#1e40af';
      refNumber          = p.company_ref_prefix
        ? `${p.company_ref_prefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`
        : '';
    }
  }

  const children: (Paragraph | Table)[] = [];

  // ── Templated header ─────────────────────────────────────────
  const headerChildren = await buildDocxHeader({
    logoUrl, companyName, companyAddress, companyPhone, companyEmail,
    companyWebsite, refNumber, headerTemplate, headerAccentColor,
    headerImageUrl, headerText,
  });
  children.push(...headerChildren);

  children.push(new Paragraph({ text: '', spacing: { after: 240 } }));

  // ── Body ─────────────────────────────────────────────────────
  const lines = content.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (isTableRow(line)) {
      const tbl: string[] = [];
      while (i < lines.length && (isTableRow(lines[i]) || isSepRow(lines[i]))) { tbl.push(lines[i]); i++; }
      if (tbl.filter(l => !isSepRow(l)).length > 0) {
        children.push(buildTable(tbl));
        children.push(new Paragraph({ text: '', spacing: { after: 120 } }));
      }
      continue;
    }

    if (line.startsWith('## ')) {
      children.push(new Paragraph({
        children: [new TextRun({ text: stripAllMd(line.slice(3).trim()), bold: true, size: H2_SIZE, color: BLACK, font: TNR })],
        spacing: { before: 320, after: 120 },
      }));
      i++; continue;
    }

    if (line.startsWith('### ')) {
      children.push(new Paragraph({
        children: [new TextRun({ text: stripAllMd(line.slice(4).trim()), bold: true, size: H3_SIZE, color: BLACK, font: TNR })],
        spacing: { before: 200, after: 80 },
      }));
      i++; continue;
    }

    if (/^[-*]{3,}$/.test(line.trim())) {
      children.push(new Paragraph({ text: '', spacing: { after: 80 } }));
      i++; continue;
    }

    const bm = line.match(/^[*-]\s+(.+)/);
    if (bm) {
      children.push(new Paragraph({ bullet: { level: 0 }, children: boldRuns(bm[1]), spacing: { after: 60 } }));
      i++; continue;
    }

    if (line.trim() === '') {
      children.push(new Paragraph({ text: '', spacing: { after: 60 } }));
      i++; continue;
    }

    children.push(new Paragraph({ children: boldRuns(line), spacing: { after: 80 } }));
    i++;
  }

  // ── Footer ───────────────────────────────────────────────────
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
  if (sigUrl) {
    const buf = await urlToBuffer(sigUrl);
    if (buf) {
      const imgType = detectImageType(buf);
      const nat = await getImageDimensions(buf);
      const { width, height } = nat ? scaleToFit(nat.width, nat.height, 200, 100) : { width: 180, height: 80 };
      children.push(new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [new ImageRun({ data: buf, transformation: { width, height }, type: imgType })],
        spacing: { before: 60 },
      }));
    }
  }

  // ── Custom footer text (user-designed) ──────────────────────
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

  const doc = new Document({
    styles: { default: { document: { run: { font: TNR, size: BODY_SIZE, color: BLACK } } } },
    sections: [{ children }],
  });
  saveAs(await Packer.toBlob(doc), filename);
}

// ─── Page component ───────────────────────────────────────────────────────────

/** Convert markdown to clean HTML for PDF printing */
function mdToHtml(content: string): string {
  const lines = content.split('\n');
  let html = '';
  let inTable = false;
  let tableHtml = '';

  const flush = () => { if (inTable) { html += `<table>${tableHtml}</table>`; tableHtml = ''; inTable = false; } };

  const renderInline = (text: string) =>
    text
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*/g, '');

  for (const line of lines) {
    const trimmed = line.trim();

    // Table rows
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      if (/^\|[\s:|-]+\|$/.test(trimmed)) continue; // separator
      inTable = true;
      const cells = trimmed.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      const tag = tableHtml === '' ? 'th' : 'td';
      tableHtml += `<tr>${cells.map(c => `<${tag}>${renderInline(c)}</${tag}>`).join('')}</tr>`;
      continue;
    }

    flush();

    if (trimmed.startsWith('## '))       { html += `<h2>${renderInline(trimmed.slice(3))}</h2>`; continue; }
    if (trimmed.startsWith('### '))      { html += `<h3>${renderInline(trimmed.slice(4))}</h3>`; continue; }
    if (/^[-*]{3,}$/.test(trimmed))     { continue; } // skip hr
    const bm = line.match(/^[*-]\s+(.+)/);
    if (bm)                              { html += `<li>${renderInline(bm[1])}</li>`; continue; }
    if (trimmed === '')                  { html += '<br/>'; continue; }
    html += `<p>${renderInline(line)}</p>`;
  }
  flush();
  return html;
}

async function downloadPdf(content: string, tenderName: string) {
  const { data: { user } } = await supabase.auth.getUser();
  let logoUrl = '', sigUrl = '', companyName = '', companyAddress = '',
      companyPhone = '', companyEmail = '', companyWebsite = '', refNumber = '',
      headerImageUrl = '', headerText = '', footerText = '',
      headerTemplate = 'none', headerAccentColor = '#1e40af';

  if (user) {
    let p: any = null;
    {
      const { data, error } = await supabase
        .from('profiles')
        .select('logo_url,signature_url,company_name,company_address,company_phone,company_email,company_website,company_ref_prefix,proposal_header_image_url,proposal_header_text,proposal_footer_text,proposal_header_template,proposal_header_accent_color')
        .eq('id', user.id)
        .single();
      if (data) p = data;
      else if (error && /column/i.test(error.message || '')) {
        const { data: basic } = await supabase
          .from('profiles')
          .select('logo_url,signature_url,company_name,company_address,company_phone,company_email,company_website,company_ref_prefix')
          .eq('id', user.id)
          .single();
        p = basic || null;
      }
    }
    if (p) {
      logoUrl            = p.logo_url        || '';
      sigUrl             = p.signature_url   || '';
      companyName        = p.company_name    || '';
      companyAddress     = p.company_address || '';
      companyPhone       = p.company_phone   || '';
      companyEmail       = p.company_email   || '';
      companyWebsite     = p.company_website || '';
      headerImageUrl     = p.proposal_header_image_url   || '';
      headerText         = p.proposal_header_text        || '';
      footerText         = p.proposal_footer_text        || '';
      headerTemplate     = p.proposal_header_template    || 'none';
      headerAccentColor  = p.proposal_header_accent_color || '#1e40af';
      companyWebsite = p.company_website || '';
      refNumber      = p.company_ref_prefix
        ? `${p.company_ref_prefix}-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`
        : '';
    }
  }

  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const bodyHtml = mdToHtml(content);

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<title>${tenderName}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Times New Roman', Times, serif; font-size: 11pt; color: #000; padding: 30mm 20mm; }
  .header-banner { width: 100%; max-height: 130px; object-fit: contain; margin-bottom: 12px; display: block; }
  .header-logo { max-width: 180px; max-height: 70px; object-fit: contain; margin-bottom: 10px; display: block; }
  .header-info { font-size: 10pt; margin-bottom: 2px; }
  .header-info.bold { font-weight: bold; }
  .custom-header-text { font-size: 11pt; font-weight: bold; text-align: center; margin: 10px 0; padding-bottom: 6px; border-bottom: 1px solid #999; }
  .spacer { height: 16px; }
  h2 { font-size: 13pt; font-weight: bold; color: #000; margin: 18px 0 8px 0; }
  h3 { font-size: 12pt; font-weight: bold; color: #000; margin: 12px 0 6px 0; }
  p  { font-size: 11pt; margin: 5px 0; line-height: 1.5; }
  li { font-size: 11pt; margin: 3px 0 3px 18px; line-height: 1.5; }
  br { display: block; margin: 4px 0; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 10pt; }
  th { background: #d9d9d9; font-weight: bold; border: 1px solid #000; padding: 5px 7px; text-align: left; }
  td { border: 1px solid #000; padding: 5px 7px; }
  .footer { margin-top: 40px; }
  .footer-name { font-weight: bold; font-size: 11pt; }
  .footer-label { font-size: 10pt; color: #444; margin: 2px 0 8px 0; }
  .footer-sig { max-width: 180px; max-height: 90px; object-fit: contain; margin-top: 6px; display: block; }
  .custom-footer-text { margin-top: 24px; padding-top: 8px; border-top: 1px solid #999; font-size: 9pt; font-style: italic; color: #555; text-align: center; line-height: 1.4; }
  /* banner templates */
  .tpl-banner { display:flex; align-items:center; gap:14px; padding:12px 16px; margin-bottom:14px; }
  .tpl-banner img { max-height:55px; object-fit:contain; }
  .tpl-banner-info .name { font-size:13pt; font-weight:bold; color:#fff; }
  .tpl-banner-info .sub  { font-size:9pt; color:rgba(255,255,255,0.75); }
  .tpl-banner-text { font-size:10pt; font-weight:bold; text-align:center; padding:5px 0 6px; margin-bottom:12px; }
  /* minimal-line template */
  .tpl-minimal { margin-bottom:12px; }
  .tpl-minimal-row { display:flex; align-items:center; gap:12px; margin-bottom:6px; }
  .tpl-minimal-row img { max-height:50px; object-fit:contain; }
  .tpl-minimal-info .name { font-size:12pt; font-weight:bold; color:#000; }
  .tpl-minimal-info .sub  { font-size:9pt; color:#555; }
  .tpl-minimal-rule { height:3px; border-radius:2px; margin-bottom:6px; }
  .tpl-minimal-text { font-size:10pt; font-weight:bold; text-align:center; padding:3px 0 10px; }
  /* custom / legacy */
  .header-banner { width:100%; max-height:130px; object-fit:contain; margin-bottom:12px; display:block; }
  .header-logo { max-width:180px; max-height:70px; object-fit:contain; margin-bottom:10px; display:block; }
  .header-info { font-size:10pt; margin-bottom:2px; }
  .header-info.bold { font-weight:bold; }
  .custom-header-text { font-size:11pt; font-weight:bold; text-align:center; margin:10px 0; padding-bottom:6px; border-bottom:1px solid #999; }
  .spacer { height:16px; }
  @media print { body { padding: 15mm 15mm; } }
</style>
</head><body>
${(() => {
  const isBanner = ['blue-banner','green-banner','red-banner','dark-banner'].includes(headerTemplate);
  const color = headerAccentColor || '#1e40af';
  const infoLines = [companyAddress, [companyPhone, companyEmail].filter(Boolean).join('  |  '), companyWebsite, refNumber ? `Ref: ${refNumber}` : '', `Date: ${dateStr}`].filter(Boolean);
  if (isBanner) {
    return `<div class="tpl-banner" style="background:${color}">
      ${logoUrl ? `<img src="${logoUrl}" style="max-height:55px;object-fit:contain;filter:brightness(10)" />` : ''}
      <div class="tpl-banner-info">
        ${companyName ? `<div class="name">${companyName}</div>` : ''}
        ${infoLines.map(l => `<div class="sub">${l}</div>`).join('')}
      </div>
    </div>
    ${headerText ? `<div class="tpl-banner-text" style="color:${color};border-bottom:2px solid ${color}">${headerText}</div>` : ''}`;
  }
  if (headerTemplate === 'minimal-line') {
    return `<div class="tpl-minimal">
      <div class="tpl-minimal-row">
        ${logoUrl ? `<img src="${logoUrl}" style="max-height:50px;object-fit:contain" />` : ''}
        <div class="tpl-minimal-info">
          ${companyName ? `<div class="name">${companyName}</div>` : ''}
          ${infoLines.map(l => `<div class="sub">${l}</div>`).join('')}
        </div>
      </div>
      <div class="tpl-minimal-rule" style="background:${color}"></div>
      ${headerText ? `<div class="tpl-minimal-text" style="color:${color}">${headerText}</div>` : ''}
    </div>`;
  }
  // custom image or none/legacy
  return `${headerImageUrl ? `<img class="header-banner" src="${headerImageUrl}" />` : ''}
    ${logoUrl ? `<img class="header-logo" src="${logoUrl}" />` : ''}
    ${companyName    ? `<div class="header-info bold">${companyName}</div>`    : ''}
    ${companyAddress ? `<div class="header-info">${companyAddress}</div>`      : ''}
    ${companyPhone   ? `<div class="header-info">${companyPhone}</div>`        : ''}
    ${companyEmail   ? `<div class="header-info">${companyEmail}</div>`        : ''}
    ${companyWebsite ? `<div class="header-info">${companyWebsite}</div>`      : ''}
    ${refNumber      ? `<div class="header-info">Ref: ${refNumber}</div>`      : ''}
    <div class="header-info">Date: ${dateStr}</div>
    ${headerText ? `<div class="custom-header-text">${headerText}</div>` : ''}`;
})()}
<div class="spacer"></div>
${bodyHtml}
<div class="footer">
  ${companyName ? `<div class="footer-name">${companyName}</div>` : ''}
  <div class="footer-label">Authorized Signatory</div>
  ${sigUrl ? `<img class="footer-sig" src="${sigUrl}" />` : ''}
  ${footerText ? `<div class="custom-footer-text">${footerText.replace(/\n/g, '<br/>')}</div>` : ''}
</div>
</body></html>`;

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow!.document;
  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  // Wait for images to load before printing
  const images = Array.from(iframeDoc.querySelectorAll('img'));
  await Promise.all(images.map(img =>
    img.complete ? Promise.resolve() : new Promise(res => { img.onload = res; img.onerror = res; })
  ));

  iframe.contentWindow!.focus();
  iframe.contentWindow!.print();

  setTimeout(() => document.body.removeChild(iframe), 2000);
}

type Proposal = { id: string; tender_name: string; content: string; analysis?: string | null; created_at: string };

// ── Extract contact emails from proposal content ──────────────────────────────
function hasContactEmail(content: string): boolean {
  const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const matches = content.match(EMAIL_RE) || [];
  return matches.some(e =>
    !e.includes('example.com') &&
    !e.includes('test.com') &&
    !e.endsWith('.png') &&
    !e.endsWith('.jpg')
  );
}

export default function ProposalsPage() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading]     = useState(true);
  const [selected, setSelected]   = useState<Proposal | null>(null);
  const [deleting, setDeleting]   = useState<string | null>(null);
  const [emailTarget, setEmailTarget] = useState<Proposal | null>(null);
  const [regenerating, setRegenerating] = useState<string | null>(null);
  const [regenMsg, setRegenMsg] = useState('');

  // Re-run generation with the latest pricing catalogue (accepted supplier
  // quotes, category margins) and update this proposal in place.
  const regenerate = async (p: Proposal) => {
    if (!confirm('Regenerate this proposal using your latest prices and margins?')) return;
    setRegenerating(p.id); setRegenMsg('');
    const { data: { session } } = await supabase.auth.getSession();
    try {
      const res = await fetch('/api/proposals/regenerate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ proposalId: p.id }),
      });
      const data = await res.json();
      if (data.success) {
        setProposals(prev => prev.map(x => x.id === p.id ? { ...x, content: data.proposal } : x));
        if (selected?.id === p.id) setSelected(s => s ? { ...s, content: data.proposal } : s);
        setRegenMsg('✓ Proposal regenerated with your latest prices!');
      } else {
        setRegenMsg(data.error || 'Failed to regenerate.');
      }
    } catch {
      setRegenMsg('Network error while regenerating.');
    }
    setRegenerating(null);
    setTimeout(() => setRegenMsg(''), 6000);
  };

  useEffect(() => {
    // Fetch directly from Supabase client-side — no cookie auth issues
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data, error } = await supabase
        .from('proposals')
        .select('id,tender_name,content,analysis,created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) setProposals(data);
      setLoading(false);
    };
    load();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this proposal?')) return;
    setDeleting(id);
    const { error } = await supabase.from('proposals').delete().eq('id', id);
    if (!error) {
      setProposals(p => p.filter(x => x.id !== id));
      if (selected?.id === id) setSelected(null);
    }
    setDeleting(null);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <header className="bg-white border-b border-gray-100 px-6 py-3 shrink-0">
        <h1 className="text-sm font-bold text-gray-800">My Proposals</h1>
        <p className="text-xs text-gray-400 mt-0.5">All proposals generated from tender analyses</p>
      </header>

      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5 w-full">
        {loading && (
          <div className="flex justify-center py-12">
            <span className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent" />
          </div>
        )}

        {!loading && proposals.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-sm font-medium">No proposals yet</p>
            <p className="text-xs mt-1">Analyse a tender and generate a proposal to see it here.</p>
          </div>
        )}

        {!loading && proposals.length > 0 && !selected && (
          <div className="space-y-3">
            {regenMsg && (
              <div className={`px-4 py-3 rounded-lg text-sm font-medium ${regenMsg.startsWith('✓') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
                {regenMsg}
              </div>
            )}
            {proposals.map(p => (
              <div key={p.id} className="bg-white shadow-[0_2px_12px_rgba(0,0,0,0.10)] rounded-[4px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:shadow-[0_4px_20px_rgba(0,0,0,0.15)] transition">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{p.tender_name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button onClick={() => setSelected(p)}
                    className="text-xs px-3 py-1.5 text-gray-800 font-semibold rounded hover:bg-gray-100 border border-gray-200">
                    View
                  </button>
                  {p.analysis && (
                    <button onClick={() => regenerate(p)} disabled={regenerating === p.id}
                      className="text-xs px-3 py-1.5 text-blue-700 font-semibold rounded-lg hover:bg-blue-50 border border-blue-200 disabled:opacity-50" title="Regenerate with your latest catalogue prices and margins">
                      {regenerating === p.id ? '⟳ Regenerating…' : '⟳ Regenerate'}
                    </button>
                  )}
                  {hasContactEmail(p.content) && (
                    <button onClick={() => setEmailTarget(p)}
                      className="text-xs px-3 py-1.5 text-gray-700 font-semibold rounded-lg hover:bg-gray-100 border border-gray-200 flex items-center gap-1.5">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 7L2 7"/>
                      </svg>
                      Send
                    </button>
                  )}
                  <button onClick={() => downloadDocx(p.content, `proposal_${p.tender_name.replace(/\s+/g, '_')}.docx`)}
                    className="text-xs px-3 py-1.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700">
                    ↓ DOCX
                  </button>
                  <button onClick={() => downloadPdf(p.content, p.tender_name)}
                    className="text-xs px-3 py-1.5 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700">
                    ↓ PDF
                  </button>
                  <button onClick={() => handleDelete(p.id)} disabled={deleting === p.id}
                    className="text-xs px-2 py-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 disabled:opacity-50">
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {selected && (
          <div className="bg-white shadow-[0_2px_12px_rgba(0,0,0,0.10)] rounded-[4px] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <button onClick={() => setSelected(null)} className="text-xs text-gray-400 hover:text-gray-700 mb-1">← Back to list</button>
                <p className="text-sm font-bold text-gray-800">{selected.tender_name}</p>
                <p className="text-xs text-gray-400">
                  {new Date(selected.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>              <div className="flex flex-wrap gap-2">
                {selected.analysis && (
                  <button onClick={() => regenerate(selected)} disabled={regenerating === selected.id}
                    className="text-xs text-blue-700 font-semibold px-3 py-1.5 rounded-lg hover:bg-blue-50 border border-blue-200 disabled:opacity-50" title="Regenerate with your latest catalogue prices and margins">
                    {regenerating === selected.id ? '⟳ Regenerating…' : '⟳ Regenerate with new prices'}
                  </button>
                )}
                <button onClick={() => navigator.clipboard.writeText(selected.content)}
                  className="text-xs text-gray-500 hover:text-blue-600 px-2 py-1 rounded hover:bg-gray-50 border border-gray-200">
                  Copy
                </button>
                {hasContactEmail(selected.content) && (
                  <button onClick={() => setEmailTarget(selected)}
                    className="text-xs text-gray-700 font-semibold px-3 py-1.5 rounded-lg hover:bg-gray-100 border border-gray-200 flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 7L2 7"/>
                    </svg>
                    Send
                  </button>
                )}
                <button onClick={() => downloadDocx(selected.content, `proposal_${selected.tender_name.replace(/\s+/g, '_')}.docx`)}
                  className="text-xs bg-blue-600 text-white hover:bg-blue-700 px-3 py-1.5 rounded-lg font-semibold">
                  ↓ DOCX
                </button>
                <button onClick={() => downloadPdf(selected.content, selected.tender_name)}
                  className="text-xs bg-red-600 text-white hover:bg-red-700 px-3 py-1.5 rounded-lg font-semibold">
                  ↓ PDF
                </button>
              </div>
            </div>
            {regenMsg && (
              <div className={`px-4 py-3 rounded-lg text-sm font-medium ${regenMsg.startsWith('✓') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
                {regenMsg}
              </div>
            )}
            <MarkdownRenderer content={selected.content} />
          </div>
        )}
      </div>

      {/* ── Send Email Modal ── */}
      <SendEmailModal proposal={emailTarget} onClose={() => setEmailTarget(null)} />
    </div>
  );
}
