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
    children: [new Paragraph({ 
      children: [new TextRun({ text, bold, size: 22 })],
      spacing: { before: 60, after: 60 }
    })],
    margins: {
      top: 100,
      bottom: 100,
      left: 100,
      right: 100,
    },
    shading: {
      fill: "FFFFFF", // White background (transparent)
      type: "clear",
      color: "auto",
    },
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
    spacing: { before: 400, after: 200 },
  });
}

function body(text: string) {
  return new Paragraph({
    children: [new TextRun({ text, size: 22 })],
    spacing: { after: 120, before: 20 },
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

async function parseMarkdownToDocx(markdown: string): Promise<(Paragraph | Table)[]> {
  const lines = markdown.split('\n');
  const elements: (Paragraph | Table)[] = [];
  let inTable = false;
  let tableRows: string[][] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip HTML comments
    if (line.startsWith('<!--') && line.endsWith('-->')) {
      continue;
    }

    // Skip empty lines
    if (!line) {
      if (!inTable) {
        elements.push(new Paragraph({ text: '', spacing: { after: 50 } }));
      }
      continue;
    }

    // Handle page breaks
    if (line.includes('---PAGE BREAK---')) {
      elements.push(new Paragraph({ children: [new PageBreak()] }));
      continue;
    }

    // Handle image markdown - check for multiple images on same line 
    if (line.match(/^!\[.*\]\(.+\)$/)) {
      const imagesOnLine = line.match(/!\[([^\]]*)\]\(([^)]+)\)/g);
      
      if (imagesOnLine && imagesOnLine.length > 1) {
        // Multiple images on same line - simple side by side layout like Canva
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
            const [sigBase64, stampBase64] = await Promise.all([
              fetchImageAsBase64(signature.url),
              fetchImageAsBase64(stamp.url)
            ]);
            
            if (sigBase64 && stampBase64) {
              const sigData = sigBase64.split(',')[1];
              const stampData = stampBase64.split(',')[1];
              
              // Simple table: signature on left, stamp on right - clean and visible
              const imagesTable = new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [
                  new TableRow({
                    children: [
                      // Signature
                      new TableCell({
                        borders: {
                          top: { style: BorderStyle.NONE, size: 0 },
                          bottom: { style: BorderStyle.NONE, size: 0 },
                          left: { style: BorderStyle.NONE, size: 0 },
                          right: { style: BorderStyle.NONE, size: 0 },
                        },
                        width: { size: 60, type: WidthType.PERCENTAGE },
                        verticalAlign: "center",
                        children: [
                          new Paragraph({
                            children: [
                              new ImageRun({
                                type: 'png',
                                data: Buffer.from(sigData, 'base64'),
                                transformation: { width: 150, height: 50 },
                              } as any),
                            ],
                          }),
                        ],
                      }),
                      // Stamp
                      new TableCell({
                        borders: {
                          top: { style: BorderStyle.NONE, size: 0 },
                          bottom: { style: BorderStyle.NONE, size: 0 },
                          left: { style: BorderStyle.NONE, size: 0 },
                          right: { style: BorderStyle.NONE, size: 0 },
                        },
                        width: { size: 40, type: WidthType.PERCENTAGE },
                        verticalAlign: "center",
                        children: [
                          new Paragraph({
                            children: [
                              new ImageRun({
                                type: 'png',
                                data: Buffer.from(stampData, 'base64'),
                                transformation: { width: 70, height: 70 },
                              } as any),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              });
              
              elements.push(new Paragraph({ children: [], spacing: { before: 100 } }));
              elements.push(imagesTable);
              elements.push(new Paragraph({ children: [], spacing: { after: 100 } }));
            }
          } catch (e) {
            console.error('Failed to load images:', e);
          }
        }
        continue;
      }
      
      // Single image - handle normally
      const match = line.match(/!\[([^\]]*)\]\(([^)]+)\)/);
      if (match) {
        const [, alt, imgUrl] = match;
        try {
          const imgBase64 = await fetchImageAsBase64(imgUrl);
          if (imgBase64) {
            const base64Data = imgBase64.split(',')[1];
            elements.push(
              new Paragraph({
                children: [
                  new ImageRun({
                    type: 'png',
                    data: Buffer.from(base64Data, 'base64'),
                    transformation: {
                      width: alt.toLowerCase().includes('stamp') ? 60 : 180,
                      height: alt.toLowerCase().includes('stamp') ? 60 : 90,
                    },
                  } as any),
                ],
                spacing: { before: 100, after: 100 },
              })
            );
          }
        } catch (e) {
          console.error('Failed to load image:', imgUrl, e);
        }
      }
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
        elements.push(new Paragraph({ children: [], spacing: { before: 100 } }));
        elements.push(table);
        elements.push(new Paragraph({ children: [], spacing: { after: 100 } }));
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
          spacing: { after: 80 },
        }));
        continue;
      }

      // Handle numbered lists
      if (line.match(/^\d+\.\s/)) {
        elements.push(new Paragraph({
          text: line.replace(/^\d+\.\s/, ''),
          numbering: { reference: 'default-numbering', level: 0 },
          spacing: { after: 80 },
        }));
        continue;
      }

      // Handle bold text with better parsing
      let processedLine = line;
      const boldMatches = processedLine.match(/\*\*([^*]+)\*\*/g);
      
      if (boldMatches) {
        const children: TextRun[] = [];
        let lastIndex = 0;
        
        processedLine.replace(/\*\*([^*]+)\*\*/g, (match, boldText, offset) => {
          if (offset > lastIndex) {
            children.push(new TextRun({ text: processedLine.substring(lastIndex, offset), size: 22 }));
          }
          children.push(new TextRun({ text: boldText, bold: true, size: 22 }));
          lastIndex = offset + match.length;
          return match;
        });
        
        if (lastIndex < processedLine.length) {
          children.push(new TextRun({ text: processedLine.substring(lastIndex), size: 22 }));
        }
        
        elements.push(new Paragraph({ 
          children, 
          spacing: { after: 120, before: 40 },
          alignment: AlignmentType.LEFT 
        }));
      } else {
        // Regular paragraph with better spacing
        elements.push(new Paragraph({
          children: [new TextRun({ text: processedLine, size: 22 })],
          spacing: { after: 120, before: 20 },
          alignment: AlignmentType.LEFT
        }));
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
    elements.push(new Paragraph({ children: [], spacing: { before: 100 } }));
    elements.push(table);
    elements.push(new Paragraph({ children: [], spacing: { after: 100 } }));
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
      // Parse the markdown proposal content (now handles images including side-by-side signature + stamp)
      const docElements = await parseMarkdownToDocx(proposalContent);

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
