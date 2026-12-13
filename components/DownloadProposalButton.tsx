'use client';

import { saveAs } from 'file-saver';
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, HeadingLevel, BorderStyle, PageBreak, ImageRun,
} from 'docx';

interface DownloadProposalButtonProps {
  proposalContent: string;
  tenderName?: string;
  companyName?: string;
  signatureUrl?: string;
  stampUrl?: string;
}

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

function heading(text: string, level: typeof HeadingLevel[keyof typeof HeadingLevel] = HeadingLevel.HEADING_2) {
  return new Paragraph({
    text,
    heading: level,
    spacing: { before: 300, after: 100 },
  });
}

function body(text: string) {
  return new Paragraph({
    children: [new TextRun({ text, size: 20 })],
    spacing: { after: 100 },
  });
}

async function fetchImageAsBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Error fetching image:', error);
    return '';
  }
}

function parseMarkdownToDocx(markdown: string): Paragraph[] {
  const lines = markdown.split('\n');
  const elements: Paragraph[] = [];
  let inTable = false;
  let tableRows: string[][] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip empty lines
    if (!line) {
      if (!inTable) {
        elements.push(new Paragraph({ text: '' }));
      }
      continue;
    }

    // Handle page breaks
    if (line.includes('---PAGE BREAK---')) {
      elements.push(new Paragraph({ children: [new PageBreak()] }));
      continue;
    }

    // Handle headings
    if (line.startsWith('# ')) {
      elements.push(heading(line.replace(/^# /, ''), HeadingLevel.HEADING_1));
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(heading(line.replace(/^## /, ''), HeadingLevel.HEADING_2));
      continue;
    }
    if (line.startsWith('### ')) {
      elements.push(heading(line.replace(/^### /, ''), HeadingLevel.HEADING_3));
      continue;
    }

    // Handle tables
    if (line.startsWith('|') && line.endsWith('|')) {
      const cells = line.split('|').slice(1, -1).map(c => c.trim());
      
      // Check if it's a separator row
      if (cells.every(c => /^[-:]+$/.test(c))) {
        continue;
      }

      if (!inTable) {
        inTable = true;
        tableRows = [];
      }
      
      tableRows.push(cells);
    } else {
      // End of table
      if (inTable && tableRows.length > 0) {
        const table = new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: tableRows.map((rowCells, idx) => 
            new TableRow({
              children: rowCells.map(cellText => cell(cellText, idx === 0))
            })
          ),
        });
        elements.push(new Paragraph({ children: [] })); // spacing
        elements.push(table as any);
        elements.push(new Paragraph({ children: [] })); // spacing
        tableRows = [];
        inTable = false;
      }

      // Handle horizontal rules
      if (line.match(/^[-*_]{3,}$/)) {
        elements.push(new Paragraph({
          text: '___________________________________________________________________________',
          spacing: { before: 100, after: 100 },
        }));
        continue;
      }

      // Handle bullet points
      if (line.startsWith('- ')) {
        elements.push(new Paragraph({
          text: line.replace(/^- /, ''),
          bullet: { level: 0 },
          spacing: { after: 50 },
        }));
        continue;
      }

      // Handle bold text
      let processedLine = line;
      const boldMatches = processedLine.match(/\*\*([^*]+)\*\*/g);
      
      if (boldMatches) {
        const children: TextRun[] = [];
        let lastIndex = 0;
        
        processedLine.replace(/\*\*([^*]+)\*\*/g, (match, boldText, offset) => {
          if (offset > lastIndex) {
            children.push(new TextRun({ text: processedLine.substring(lastIndex, offset), size: 20 }));
          }
          children.push(new TextRun({ text: boldText, bold: true, size: 20 }));
          lastIndex = offset + match.length;
          return match;
        });
        
        if (lastIndex < processedLine.length) {
          children.push(new TextRun({ text: processedLine.substring(lastIndex), size: 20 }));
        }
        
        elements.push(new Paragraph({ children, spacing: { after: 100 } }));
      } else {
        // Regular paragraph
        elements.push(body(processedLine));
      }
    }
  }

  // Handle remaining table if any
  if (inTable && tableRows.length > 0) {
    const table = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: tableRows.map((rowCells, idx) => 
        new TableRow({
          children: rowCells.map(cellText => cell(cellText, idx === 0))
        })
      ),
    });
    elements.push(table as any);
  }

  return elements;
}

export default function DownloadProposalButton({ 
  proposalContent, 
  tenderName = 'Tender Proposal',
  companyName = 'Company',
  signatureUrl,
  stampUrl 
}: DownloadProposalButtonProps) {
  async function handleDownload() {
    try {
      // Parse the markdown proposal content
      let docElements = parseMarkdownToDocx(proposalContent);

      // Add signature and stamp images if available
      if (signatureUrl || stampUrl) {
        const signatureParagraphs: Paragraph[] = [];
        
        if (signatureUrl) {
          try {
            const sigBase64 = await fetchImageAsBase64(signatureUrl);
            if (sigBase64) {
              const base64Data = sigBase64.split(',')[1];
              signatureParagraphs.push(
                new Paragraph({
                  children: [
                    new ImageRun({
                      type: 'png',
                      data: Buffer.from(base64Data, 'base64'),
                      transformation: {
                        width: 150,
                        height: 50,
                      },
                    }),
                  ],
                  spacing: { before: 200, after: 100 },
                })
              );
            }
          } catch (e) {
            console.error('Failed to load signature:', e);
          }
        }

        if (stampUrl) {
          try {
            const stampBase64 = await fetchImageAsBase64(stampUrl);
            if (stampBase64) {
              const base64Data = stampBase64.split(',')[1];
              signatureParagraphs.push(
                new Paragraph({
                  children: [
                    new ImageRun({
                      type: 'png',
                      data: Buffer.from(base64Data, 'base64'),
                      transformation: {
                        width: 60,
                        height: 60,
                      },
                    }),
                  ],
                  spacing: { before: 100, after: 200 },
                })
              );
            }
          } catch (e) {
            console.error('Failed to load stamp:', e);
          }
        }

        // Replace signature and stamp placeholders with actual images
        docElements = docElements.map(el => {
          if (el instanceof Paragraph) {
            const text = (el as any).text || '';
            if (text.includes('[Authorized signature') || text.includes('[signature')) {
              return signatureParagraphs[0] || el;
            }
            if (text.includes('[Company stamp') || text.includes('[stamp')) {
              return signatureParagraphs[1] || el;
            }
          }
          return el;
        });
      }

      const doc = new Document({
        sections: [{
          properties: {
            page: {
              margin: {
                top: 1440,  // 1 inch
                right: 1440,
                bottom: 1440,
                left: 1440,
              },
            },
          },
          children: docElements,
        }],
      });

      const blob = await Packer.toBlob(doc);
      const fileName = `${tenderName.replace(/[^a-zA-Z0-9]/g, '-').substring(0, 50)}-${companyName.replace(/[^a-zA-Z0-9]/g, '-').substring(0, 30)}.docx`;
      saveAs(blob, fileName);
    } catch (error) {
      console.error('Error generating document:', error);
      alert('Failed to generate document. Please try again.');
    }
  }

  return (
    <button
      onClick={handleDownload}
      className="flex-1 py-2 bg-blue-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-blue-700 transition"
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
