'use client';

import { saveAs } from 'file-saver';
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, HeadingLevel, BorderStyle,
} from 'docx';

function cell(text: string, bold = false) {
  return new TableCell({
    children: [new Paragraph({ children: [new TextRun({ text, bold, size: 20 })] })],
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1 },
      bottom: { style: BorderStyle.SINGLE, size: 1 },
      left: { style: BorderStyle.SINGLE, size: 1 },
      right: { style: BorderStyle.SINGLE, size: 1 },
    },
  });
}

function row(...cells: string[]) {
  return new TableRow({ children: cells.map(c => cell(c)) });
}

function heading(text: string) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 300, after: 100 },
  });
}

function body(text: string) {
  return new Paragraph({
    children: [new TextRun({ text, size: 20 })],
    spacing: { after: 100 },
  });
}

export default function DownloadProposalButton() {
  async function handleDownload() {
    const doc = new Document({
      sections: [{
        children: [
          new Paragraph({
            text: 'TECHNICAL AND FINANCIAL PROPOSAL',
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
          }),
          new Paragraph({
            children: [new TextRun({ text: 'Tender Notice for Supply of Three (3) Interactive Smart Screens — BRD Head Office', size: 20 })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          }),

          // Submission details
          ...(['Submitted By: Tech Supplies Rwanda Ltd', 'Address: KG 7 Ave, Kigali, Rwanda', 'Email: info@techsupplies.rw', 'Tel: +250 788 000 000', 'Proposal Reference: REF-2026-001', 'Submission Date: 28 October 2026', 'Validity Period: 90 days'].map(body)),

          heading('1. Executive Summary'),
          body('Tech Supplies Rwanda Ltd is pleased to submit this Technical and Financial Proposal in response to the Rwanda Development Bank (BRD) tender for the supply of three (3) Interactive Smart Screens to BRD Head Office, Kigali.'),

          heading('2. Company Profile'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              row('Year Established', '2016', 'Registered Staff', '24 Engineers'),
              row('RDB Registration', 'No. 100012345', 'RPPA Portal Status', 'Active Supplier'),
              row('ISO Certification', 'ISO 9001:2015', 'Tax Clearance', 'Valid to Dec 2026'),
              row('Annual Turnover', 'RWF 2.4 Billion', 'Bank', 'Equity Bank Rwanda'),
            ],
          }),

          heading('3. Technical Specifications'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ children: [cell('Specification', true), cell('Proposed Value', true), cell('Tender Minimum', true)] }),
              ...([
                ['Display Size', '75 inches (diagonal)', '≥ 70 inches'],
                ['Resolution', '4K UHD (3840 × 2160)', '≥ Full HD'],
                ['Panel Type', 'IPS LED, anti-glare', 'IPS or equivalent'],
                ['Touch Technology', 'Infrared, 20-point multi-touch', '≥ 10-point touch'],
                ['Operating System', 'Android 13 (upgradable)', 'Android 11 or higher'],
                ['RAM', '4 GB LPDDR4X', '≥ 4 GB'],
                ['Storage', '64 GB eMMC', '≥ 32 GB'],
                ['Warranty', '3 years on-site — full parts & labour', '≥ 1 year'],
              ].map(([s, p, m]) => new TableRow({ children: [cell(s), cell(p), cell(m)] }))),
            ],
          }),

          heading('4. Financial Proposal'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({ children: [cell('Item', true), cell('Description', true), cell('Qty', true), cell('Unit (RWF)', true), cell('Total (RWF)', true)] }),
              ...([
                ['1', 'Interactive Smart Screen 75" — ViewSonic IFP7552-1A', '3', '4,500,000', '13,500,000'],
                ['2', 'Heavy-duty VESA Wall Mounting Bracket', '3', '120,000', '360,000'],
                ['3', 'Installation, Cable Conduit & In-wall Routing', '3', '150,000', '450,000'],
                ['4', 'Network Integration & IP Config', '3', '50,000', '150,000'],
                ['5', 'Staff Training — 1 full day', '1', '200,000', '200,000'],
                ['6', 'Project Management & Site Supervision', '1', '180,000', '180,000'],
              ].map(([n, d, q, u, t]) => new TableRow({ children: [cell(n), cell(d), cell(q), cell(u), cell(t)] }))),
              new TableRow({ children: [cell(''), cell(''), cell(''), cell('Sub-total (excl. VAT)', true), cell('14,840,000', true)] }),
              new TableRow({ children: [cell(''), cell(''), cell(''), cell('VAT (18%)', true), cell('2,671,200', true)] }),
              new TableRow({ children: [cell(''), cell(''), cell(''), cell('GRAND TOTAL', true), cell('17,511,200', true)] }),
            ],
          }),

          heading('5. Delivery Schedule'),
          body('Delivery and full installation will be completed within 18 working days of contract signing.'),

          heading('6. Declaration'),
          body('We, the undersigned, hereby declare that all information provided in this proposal is accurate, complete, and truthful to the best of our knowledge.'),

          new Paragraph({ text: '', spacing: { before: 600 } }),
          body('Authorised Signature: ____________________________'),
          body('Name & Title: ____________________________'),
          body('Date: ____________________________'),
          body('Company Stamp: ____________________________'),
        ],
      }],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, 'BRD-Smart-Screens-Proposal-REF-2026-001.docx');
  }

  return (
    <button
      onClick={handleDownload}
      className="flex-1 py-2 bg-blue-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
      style={{ borderRadius: '4px' }}
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      Download DOCX
    </button>
  );
}
