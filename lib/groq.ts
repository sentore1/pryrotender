import { callGroq, hasGroqKey } from '@/lib/groq-client';

const GROQ_MODEL = 'qwen/qwen3.8-27b';

// Extended company info type with document structure preferences
type ExtendedCompanyInfo = {
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  refNumber?: string;
  bio?: string;
  requiredDocuments?: string[];
  formerClients?: { name: string; project: string }[];
  pricingItems?: { name: string; description?: string; unit?: string; unit_price: number; currency?: string; category?: string; margin_pct?: number }[];
  documents?: { name: string; doc_type: string; description?: string | null }[];
  signatureUrl?: string;
  stampUrl?: string;
  // New fields for complete company info
  yearEstablished?: string;
  rdbNumber?: string;
  tinNumber?: string;
  organizationType?: string;
  ownerName?: string;
  ownerTitle?: string;
  // Document structure preferences
  proposalDetailLevel?: 'specific' | 'expanded' | 'both';
  includeCoverPage?: boolean;
  includePresentationPage?: boolean;
  includeBidSubmissionForm?: boolean;
  includeBidderInfoForm?: boolean;
  includeCompanyProfile?: boolean;
  smartDocumentFiltering?: boolean;
};

export async function generateProposal(
  tenderDetails: string,
  requirements: string,
  companyInfo?: ExtendedCompanyInfo,
  proposalLength?: '1' | '10' | '20'
): Promise<string> {
  if (!hasGroqKey()) {
    return generateMockProposal(tenderDetails, requirements, companyInfo);
  }

  const co = companyInfo || {};
  
  console.log('🔨 Building RPPA-compliant proposal structure');
  console.log('  🔥 VERSION: 2026-12-17-RPPA-FORMAT-V2');
  
  // Calculate total amount first (needed for Bid Submission Form)
  let totalAmount = 0;
  if (co.pricingItems && co.pricingItems.length > 0) {
    const relevantItems = await filterRelevantPricingItems(tenderDetails, requirements, co.pricingItems);
    for (const item of relevantItems) {
      const margin = item.margin_pct || 0;
      const finalPrice = margin > 0 ? item.unit_price * (1 + margin / 100) : item.unit_price;
      totalAmount += finalPrice; // Using qty 1 for now, will be AI-generated later
    }
  }
  
  let fullProposal = '';
  
  // COVER PAGE
  console.log('  📄 Adding Cover Page');
  fullProposal += await generateRPPACoverPage(tenderDetails, co);
  
  // TABLE OF CONTENTS
  console.log('  📋 Adding Table of Contents');
  fullProposal += '\n\n---PAGE_BREAK---\n\n' + generateTableOfContents();
  
  // I. BIDDER INFORMATION FORM
  console.log('  📝 Adding I. Bidder Information Form');
  fullProposal += '\n\n---PAGE_BREAK---\n\n' + await generateRPPABidderInfoForm(co, tenderDetails);
  
  // II. BID SUBMISSION FORM (with total amount)
  console.log('  📝 Adding II. Bid Submission Form');
  fullProposal += '\n\n---PAGE_BREAK---\n\n' + await generateRPPABidSubmissionForm(tenderDetails, co, totalAmount > 0 ? totalAmount : undefined);
  
  // III. DOCUMENTS ESTABLISHING QUALIFICATIONS
  console.log('  📋 Adding III. Documents Establishing Qualifications');
  fullProposal += '\n\n---PAGE_BREAK---\n\n' + generateDocumentsQualifications(co);
  
  // IV. TECHNICAL OFFER
  console.log('  🔧 Adding IV. Technical Offer');
  fullProposal += '\n\n---PAGE_BREAK---\n\n' + await generateTechnicalOffer(tenderDetails, requirements, co);
  
  // V. FINANCIAL OFFER
  console.log('  💰 Adding V. Financial Offer');
  fullProposal += '\n\n---PAGE_BREAK---\n\n' + await generateRPPAFinancialOffer(tenderDetails, requirements, co);
  
  console.log('✅ RPPA-compliant proposal generation complete!');
  return fullProposal;
}

// ═══════════════════════════════════════════════════════════════════════════
// RPPA-COMPLIANT DOCUMENT GENERATION FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Extract and clean tender title from details
 * Fixes common truncation issues from database field limits
 */
function extractTenderTitle(tenderDetails: string): string {
  let tenderTitle = tenderDetails.split('\n')[0]?.trim() || '';
  
  // Remove "Tender No:" prefix if present
  tenderTitle = tenderTitle.replace(/^Tender\s*No[.:]?\s*/i, '').trim();
  
  // Remove tender number if it's at the start
  tenderTitle = tenderTitle.replace(/^\d{6}\/[A-Z]\/[A-Z]{2,3}\/\d{4}\/\d{4}\s*[-:]?\s*/i, '').trim();
  
  // Fix common truncations (database field length issues)
  if (tenderTitle.match(/^TICE FOR HIRING/i)) {
    tenderTitle = 'Notice for Hiring' + tenderTitle.substring(15); // Add "Notice for Hiring" and remove "tice for Hiring"
  } else if (tenderTitle.match(/^tice for hiring/i)) {
    tenderTitle = 'Notice for Hiring' + tenderTitle.substring(15); // Fix case and add missing part
  }
  
  // If title is empty or too short, use full first line
  if (!tenderTitle || tenderTitle.length < 10) {
    tenderTitle = tenderDetails.split('\n')[0]?.trim() || 'TENDER TITLE';
  }
  
  return tenderTitle;
}

/**
 * Extract tender number from details
 */
function extractTenderNumber(tenderDetails: string): string {
  // Look for standard RPPA format: 000014/G/NCB/2021/2022
  const tenderNumberMatch = tenderDetails.match(/\b\d{6}\/[A-Z]\/[A-Z]{2,3}\/\d{4}\/\d{4}\b/);
  if (tenderNumberMatch) return tenderNumberMatch[0];
  
  // Try to extract from "Tender No:" line
  const tenderNoMatch = tenderDetails.match(/Tender\s*No[.:]?\s*([^\n]+)/i);
  if (tenderNoMatch) {
    const extracted = tenderNoMatch[1].trim();
    // Don't use if it's too long (probably the full title)
    if (extracted.length < 100) return extracted;
  }
  
  // Generate a clean reference
  return `TND-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
}

/**
 * RPPA Cover Page - Simple format with ORIGINAL stamp
 */
async function generateRPPACoverPage(tenderDetails: string, co: ExtendedCompanyInfo): Promise<string> {
  const currentDate = new Date().toLocaleDateString('en-RW', { year: 'numeric', month: 'long', day: 'numeric' });
  
  const tenderNumber = extractTenderNumber(tenderDetails);
  const tenderTitle = extractTenderTitle(tenderDetails);
  
  // Extract client name (look for "Client:" or use a default)
  const clientMatch = tenderDetails.match(/Client[:\s]+([^\n]+)/i);
  const clientName = clientMatch ? clientMatch[1].trim() : 'PROCURING ENTITY';
  
  return `VAT/TIN ${co.tinNumber || 'XXXXXXXXX'}

Tel: ${co.phone || '+250 XXX XXX XXX'}

Email: ${co.email || 'email@company.rw'}





**ORIGINAL**





${tenderTitle.toUpperCase()}



**Tender No:** ${tenderNumber}

**Client:** ${clientName}



**Submission date:** ${currentDate}`;
}

/**
 * Table of Contents - Roman numerals format
 */
function generateTableOfContents(): string {
  return `**TABLE OF CONTENTS**

I.              Bidder Information Form

II.             Bid Submission Form

III.            Documents Establishing Bidder's Qualifications

IV.             Technical Offer

V.              Financial Offer


**Documents Establishing Bidder's Qualifications**

1. Copy of Business Registration Certificate
2. Original or Certified Copy of Clearance Certificate for Rwanda Social Security Board
3. Copy of Valid Tax Clearance Certificate
4. Three References of Similar Tenders Executed


**FINANCIAL OFFER**

1. Price schedule
2. Delivery Schedules
3. Warranty


**TECHNICAL OFFER**

1. Technical Specifications Compliance
2. Data Sheets If Any
3. Images If Any
4. Drawing If Any`;
}

/**
 * I. Bidder Information Form - RPPA format
 */
async function generateRPPABidderInfoForm(co: ExtendedCompanyInfo, tenderDetails?: string): Promise<string> {
  const companyName = co.name || '[YOUR COMPANY NAME]';
  
  // Extract tender info if provided
  const tenderTitle = tenderDetails ? extractTenderTitle(tenderDetails) : '[TO BE FILLED FROM TENDER DETAILS]';
  const tenderRef = tenderDetails ? extractTenderNumber(tenderDetails) : '[TO BE FILLED FROM TENDER DETAILS]';
  
  // Build signature section
  let signatureSection = '';
  if (co.signatureUrl) {
    signatureSection = `\n\n![Signature](${co.signatureUrl})`;
  }
  
  return `**TITLE OF TENDER:** ${tenderTitle}

**REFERENCE:** ${tenderRef}

**I. Bidder Information Form**

| Field | Information |
|-------|-------------|
| Bidder's legal Name | ${companyName} |
| Bidder's actual Country of registration | RWANDA |
| Company code | ${co.rdbNumber || co.tinNumber || 'XXXXXXXXX'} |
| TIN | ${co.tinNumber || 'XXXXXXXXX'} |
| VAT Code | ${co.tinNumber || 'XXXXXXXXX'} |
| Bidder's Legal address of Registration | ${co.address || 'KIGALI CITY\nDISTRICT [DISTRICT NAME]\nSECTOR [SECTOR NAME]'} |

**Bidder's Authorized Representative Information**

**Names:** ${co.ownerName || 'AUTHORIZED REPRESENTATIVE NAME'}
**Address:** ${co.address?.split('\n')[0] || 'Kigali City'}
**Telephone:** ${co.phone || '+250 XXX XXX XXX'}
**Email:** ${co.email || 'email@company.rw'}

Yours sincerely,${signatureSection}
${co.ownerName || 'AUTHORIZED REPRESENTATIVE NAME'}
${co.ownerTitle || 'MANAGING DIRECTOR'}`;
}

/**
 * II. Bid Submission Form - RPPA format with declarations (a) through (k)
 */
async function generateRPPABidSubmissionForm(tenderDetails: string, co: ExtendedCompanyInfo, totalAmount?: number): Promise<string> {
  const currentDate = new Date().toLocaleDateString('en-RW', { day: '2-digit', month: '2-digit', year: 'numeric' });
  
  const tenderNumber = extractTenderNumber(tenderDetails);
  const tenderTitle = extractTenderTitle(tenderDetails);
  
  // Extract client name
  const clientMatch = tenderDetails.match(/Client[:\s]+([^\n]+)/i);
  const clientName = clientMatch ? clientMatch[1].trim() : 'PROCURING ENTITY';
  
  // Format amount if provided
  const currency = co.pricingItems?.[0]?.currency || 'RWF';
  const amountText = totalAmount ? `${totalAmount.toLocaleString()} ${currency}` : '[AMOUNT] RWF';
  const amountInWords = totalAmount ? numberToWords(totalAmount) : '[Amount in words]';
  
  // Build signature section
  let signatureSection = '';
  if (co.signatureUrl) {
    signatureSection = `\n\n![Signature](${co.signatureUrl})`;
  }
  
  return `**II. Bid Submission Form**



Date: ${currentDate}

Tender No.: ${tenderNumber}



To: **${clientName}**



	



We, the undersigned, declare that:



(a) We have examined and have no reservations to the Bidding Documents, including Addenda No;



(b) We offer to supply in conformity with the Bidding Documents and in accordance with the Delivery Schedules specified in the Schedule of Requirements the following Goods and Related Services: **${tenderTitle}**



The total price of our Bid, excluding any discounts offered in item (d) below, is: **${amountInWords} Rwandan francs**



| **LOT** | **LOT DESCRIPTION** | **DDP AMOUNT** |
|---------|---------------------|----------------|
| LOT 1 | ${tenderTitle} | ${amountText} |

	

(c) The discounts offered and the methodology for their application are:



Discounts: If our bid is accepted, the following discounts shall apply **NA**



Methodology of Application of the Discounts: The discounts shall be applied using the following method **NA**;



(d) Our bid shall be valid for the period of time specified in ITB Sub-Clause 20.1, from the date fixed for the bid submission deadline in accordance with ITB Sub-Clause 24.1, and it shall remain binding upon us and may be accepted at any time before the expiration of that period;



(e) If our bid is accepted, we commit to obtain a performance security in accordance with ITB Clause 44 and GCC Clause 18 for the due performance of the Contract;



(f) We, including any subcontractors or suppliers for any part of the contract, have nationality from eligible countries;



(g) We have no conflict of interest in accordance with ITB Sub-Clause 4.2;



(h) Our firm, its affiliates or subsidiaries—including any subcontractors or suppliers for any part of the contract—has not been declared ineligible by the Bank, under the Purchaser's country laws or official regulations, in accordance with ITB Sub-Clause 4.3;

(i) We understand that this bid, together with your written acceptance thereof included in your notification of award, shall constitute a binding contract between us, until a formal contract is prepared and executed.



(j) We understand that you are not bound to accept the lowest evaluated bid or any other bid that you may receive.



Yours sincerely,${signatureSection}
${co.ownerName || 'AUTHORIZED REPRESENTATIVE NAME'}
${co.ownerTitle || 'MANAGING DIRECTOR'}`;
}

/**
 * III. Documents Establishing Bidder's Qualifications
 */
function generateDocumentsQualifications(co: ExtendedCompanyInfo): string {
  return `**III. Documents Establishing Bidder's Qualifications**



1. Copy of Business Registration Certificate

2. Original or Certified Copy of Clearance Certificate for Rwanda Social Security Board

3. Copy of Valid Tax Clearance Certificate

4. Three References of Similar Tenders Executed`;
}

/**
 * IV. Technical Offer - Compliance table with items from tender requirements
 */
async function generateTechnicalOffer(tenderDetails: string, requirements: string, co: ExtendedCompanyInfo): Promise<string> {
  // Use AI to extract technical items from requirements
  const prompt = `You are analyzing a tender to extract technical items/requirements that need to be listed in a compliance table.

TENDER DETAILS:
${tenderDetails}

REQUIREMENTS:
${requirements}

TASK:
Extract all specific items, quantities, and specifications from the tender. Return them as a JSON array of objects.

Each object should have:
- number: sequential number (1, 2, 3...)
- item: item name/description
- quantity: quantity required (number)
- compliance: "comply" or "comply with [specification]"

OUTPUT FORMAT (JSON only):
[
  {"number": 1, "item": "Item description", "quantity": 5, "compliance": "comply"},
  {"number": 2, "item": "Another item", "quantity": 10, "compliance": "comply"}
]

If no specific items are found, generate 5-10 generic items based on the tender type.
Return ONLY valid JSON, no other text.`;

  try {
    const response = await callGroq({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 2000,
    });

    const cleanedResponse = response.trim().replace(/```json\n?|\n?```/g, '').replace(/```/g, '');
    const items: { number: number; item: string; quantity: number; compliance: string }[] = JSON.parse(cleanedResponse);

    // Build the technical specifications table
    let tableRows = items.map(item => 
      `| ${item.number} | ${item.item} | ${item.quantity} | ${item.compliance} |`
    ).join('\n');

    return `**IV. TECHNICAL OFFER**

**TECHNICAL SPECIFICATIONS COMPLIANCE**

| **Number** | **Items** | **Quantities** | **Compliance** |
|------------|-----------|----------------|----------------|
${tableRows}`;

  } catch (error) {
    console.error('Error generating technical offer:', error);
    // Fallback to generic items
    return `**IV. TECHNICAL OFFER**

**TECHNICAL SPECIFICATIONS COMPLIANCE**

| **Number** | **Items** | **Quantities** | **Compliance** |
|------------|-----------|----------------|----------------|
| 1 | [Item 1 - Based on tender requirements] | [Qty] | comply |
| 2 | [Item 2 - Based on tender requirements] | [Qty] | comply |
| 3 | [Item 3 - Based on tender requirements] | [Qty] | comply |
| 4 | [Item 4 - Based on tender requirements] | [Qty] | comply |
| 5 | [Item 5 - Based on tender requirements] | [Qty] | comply |`;
  }
}

/**
 * V. Financial Offer - LOT-based pricing with warranty
 */
async function generateRPPAFinancialOffer(tenderDetails: string, requirements: string, co: ExtendedCompanyInfo): Promise<string> {
  const currency = co.pricingItems?.[0]?.currency || 'RWF';
  const currentDate = new Date().toLocaleDateString('en-RW', { day: '2-digit', month: '2-digit', year: 'numeric' });
  
  const tenderNumber = extractTenderNumber(tenderDetails);
  const tenderTitle = extractTenderTitle(tenderDetails);
  
  // Extract client name
  const clientMatch = tenderDetails.match(/Client[:\s]+([^\n]+)/i);
  const clientName = clientMatch ? clientMatch[1].trim() : 'PROCURING ENTITY';
  
  let totalCost = 0;
  
  // Calculate total from pricing items
  if (co.pricingItems && co.pricingItems.length > 0) {
    // Filter relevant items
    const relevantItems = await filterRelevantPricingItems(tenderDetails, requirements, co.pricingItems);
    
    if (relevantItems.length > 0) {
      for (const item of relevantItems) {
        const margin = item.margin_pct || 0;
        const finalPrice = margin > 0 ? item.unit_price * (1 + margin / 100) : item.unit_price;
        const quantity = 1; // Default quantity, should be determined by tender
        totalCost += finalPrice * quantity;
      }
    } else {
      // Use a reasonable estimate if no items matched
      totalCost = 10000000; // 10M RWF default
    }
  } else {
    totalCost = 10000000; // 10M RWF default
  }
  
  // Convert number to words
  const totalInWords = numberToWords(totalCost);
  
  return `**V. FINANCIAL OFFER**

**PRICE SCHEDULE**

${totalInWords} Rwandan francs (${totalCost.toLocaleString()} ${currency})



| **LOT** | **LOT DESCRIPTION** | **DDP AMOUNT** |
|---------|---------------------|----------------|
| LOT 1 | ${tenderTitle} | ${totalCost.toLocaleString()} ${currency} |



**DELIVERY SCHEDULES**

Delivery shall be completed within [NUMBER] days/weeks from the date of contract signing, as per the tender requirements.



---PAGE_BREAK---

**WARRANTY**

Tender No: ${tenderNumber}

TO:  **${clientName}**

City:  Kigali

Country: RWANDA

RE: **COMMITMENT TO OFFER TECHNICAL WARRANTY**



I, the undersigned, ${co.ownerName || 'AUTHORIZED REPRESENTATIVE NAME'}, ${co.ownerTitle || 'Managing Director'} of **${co.name || 'COMPANY NAME'}**, we are committed to ${tenderTitle} to ${clientName}. We are committed to provide **One (1) year warranty**.

Yours sincerely,
${co.ownerName || 'AUTHORIZED REPRESENTATIVE NAME'}
${co.ownerTitle || 'Managing Director'}`;
}

/**
 * Convert number to words (simplified for Rwandan context)
 */
function numberToWords(num: number): string {
  if (num === 0) return 'Zero';
  
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  
  function convertBelowThousand(n: number): string {
    if (n === 0) return '';
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' hundred' + (n % 100 !== 0 ? ' and ' + convertBelowThousand(n % 100) : '');
  }
  
  if (num < 1000) return capitalize(convertBelowThousand(num));
  if (num < 1000000) {
    const thousands = Math.floor(num / 1000);
    const remainder = num % 1000;
    return capitalize(convertBelowThousand(thousands) + ' thousand' + (remainder !== 0 ? ' ' + convertBelowThousand(remainder) : ''));
  }
  
  const millions = Math.floor(num / 1000000);
  const remainder = num % 1000000;
  let result = convertBelowThousand(millions) + ' million';
  
  if (remainder >= 1000) {
    const thousands = Math.floor(remainder / 1000);
    const finalRemainder = remainder % 1000;
    result += ' ' + convertBelowThousand(thousands) + ' thousand';
    if (finalRemainder !== 0) {
      result += ' ' + convertBelowThousand(finalRemainder);
    }
  } else if (remainder !== 0) {
    result += ' ' + convertBelowThousand(remainder);
  }
  
  return capitalize(result);
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ═══════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS FOR STRUCTURED DOCUMENT GENERATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Filter pricing items to only include those relevant to the tender requirements
 * Uses AI to intelligently match catalog items to tender needs
 */
async function filterRelevantPricingItems(
  tenderDetails: string,
  requirements: string,
  pricingItems: { name: string; description?: string; unit?: string; unit_price: number; currency?: string; category?: string; margin_pct?: number }[]
): Promise<typeof pricingItems> {
  if (!pricingItems || pricingItems.length === 0) {
    return [];
  }

  console.log(`\n🔍 Starting pricing filter with ${pricingItems.length} items`);
  console.log(`📋 Tender: ${tenderDetails.substring(0, 100)}...`);

  // Build a simplified list of pricing items for analysis
  const itemsList = pricingItems.map((item, idx) => 
    `${idx}. ${item.name}${item.category ? ` [${item.category}]` : ''}${item.description ? ` - ${item.description}` : ''}`
  ).join('\n');

  console.log(`📦 Items to analyze:\n${itemsList}`);

  const prompt = `You are analyzing a tender to determine which pricing items from a company's catalog are relevant.

TENDER DETAILS:
${tenderDetails}

REQUIREMENTS:
${requirements}

AVAILABLE PRICING ITEMS (from company catalog):
${itemsList}

TASK:
Analyze the tender and identify ONLY the pricing items that are directly relevant to fulfilling this specific tender's requirements. 

CRITICAL RULES - READ CAREFULLY:
- BE EXTREMELY STRICT: Only include items that DIRECTLY relate to the tender's main scope
- WRONG EXAMPLE: If tender is "Web Development", DO NOT include "Water Pump Maintenance" - these are completely unrelated
- WRONG EXAMPLE: If tender is "Construction", DO NOT include "Software Development"  
- WRONG EXAMPLE: If tender is "Medical Supplies", DO NOT include "IT Services"
- Match by INDUSTRY and CATEGORY first
- If you're unsure whether an item matches, EXCLUDE it
- Digital content services are NOT web development unless specifically requested
- Maintenance services are NOT construction unless specifically requested

MATCHING GUIDELINES:
✓ Web Development tender → website, software, app development items only
✓ Construction tender → building materials, labor, equipment only  
✓ IT Services tender → hardware, software, support services only
✗ Web Development tender → DO NOT include maintenance, spare parts, unrelated services

OUTPUT FORMAT:
Return ONLY a JSON array of relevant item indices (numbers from the list above).
Example: [4] (if only item 4 is relevant)
Example: [2, 5, 8] (if items 2, 5, and 8 are relevant)

If NO items are relevant, return an empty array: []
If only ONE item is relevant, return single-item array: [3]

Your response must be ONLY the JSON array, nothing else. No explanations, no markdown, just the array.`;

  try {
    const response = await callGroq({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2, // Even lower temperature for stricter matching
      max_tokens: 500,
    });

    // Parse the response to get indices
    const cleanedResponse = response.trim().replace(/```json\n?|\n?```/g, '').replace(/```/g, '');
    console.log('🤖 AI filtering response:', cleanedResponse);
    
    const relevantIndices: number[] = JSON.parse(cleanedResponse);
    
    // Validation: If AI returns ALL items or more than 80%, something is wrong - use rule-based fallback
    if (relevantIndices.length >= pricingItems.length * 0.8) {
      console.warn(`⚠️  AI returned ${relevantIndices.length}/${pricingItems.length} items (suspicious). Using rule-based fallback.`);
      return ruleBasedFilter(tenderDetails, requirements, pricingItems);
    }
    
    // Filter pricing items based on AI-selected indices
    const filteredItems = relevantIndices
      .filter(idx => idx >= 0 && idx < pricingItems.length)
      .map(idx => pricingItems[idx]);

    console.log(`✅ Filtered ${pricingItems.length} pricing items down to ${filteredItems.length} relevant items`);
    console.log('📌 Selected items:', filteredItems.map(item => item.name).join(', '));
    
    return filteredItems;
  } catch (error) {
    console.error('❌ Error filtering pricing items:', error);
    console.log('🔄 Falling back to rule-based filtering');
    return ruleBasedFilter(tenderDetails, requirements, pricingItems);
  }
}

/**
 * Rule-based fallback filtering when AI fails or returns suspicious results
 */
function ruleBasedFilter(
  tenderDetails: string,
  requirements: string,
  pricingItems: { name: string; description?: string; unit?: string; unit_price: number; currency?: string; category?: string; margin_pct?: number }[]
): typeof pricingItems {
  const tenderLower = `${tenderDetails} ${requirements}`.toLowerCase();
  
  // Define exclusion keywords
  const exclusionRules: { keywords: string[]; category?: string }[] = [
    { keywords: ['water pump', 'pump maintenance', 'pump spare', 'pump repair'], category: 'water/plumbing' },
    { keywords: ['construction', 'building material', 'cement', 'steel', 'brick'], category: 'construction' },
    { keywords: ['vehicle', 'car', 'truck', 'transport'], category: 'automotive' },
  ];
  
  // Determine tender type
  let tenderType: string | null = null;
  if (tenderLower.includes('web') || tenderLower.includes('website') || tenderLower.includes('software') || tenderLower.includes('app')) {
    tenderType = 'web/software';
  } else if (tenderLower.includes('construction') || tenderLower.includes('building')) {
    tenderType = 'construction';
  } else if (tenderLower.includes('pump') || tenderLower.includes('water')) {
    tenderType = 'water/plumbing';
  }
  
  console.log(`🎯 Detected tender type: ${tenderType || 'unknown'}`);
  
  const filtered = pricingItems.filter((item) => {
    const itemText = `${item.name} ${item.description || ''} ${item.category || ''}`.toLowerCase();
    
    // Check exclusions
    for (const rule of exclusionRules) {
      if (rule.category && rule.category !== tenderType) {
        for (const keyword of rule.keywords) {
          if (itemText.includes(keyword)) {
            console.log(`🚫 Excluded: "${item.name}" (matched: "${keyword}" from ${rule.category})`);
            return false;
          }
        }
      }
    }
    
    return true;
  });
  
  console.log(`✅ Rule-based filter: ${pricingItems.length} → ${filtered.length} items`);
  return filtered;
}

async function generateCoverPage(tenderDetails: string, co: ExtendedCompanyInfo): Promise<string> {
  const currentDate = new Date().toLocaleDateString('en-RW', { year: 'numeric', month: 'long', day: 'numeric' });
  const refNum = co.refNumber || `REF-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`;
  
  // Build signature section with actual images if available
  let signatureSection = '';
  if (co.signatureUrl) {
    signatureSection = `\n\n![Signature](${co.signatureUrl})\n`;
  } else {
    signatureSection = `\n\n${co.ownerName ? `Name: ${co.ownerName}` : 'Name: __________'}\n${co.ownerTitle ? `Title: ${co.ownerTitle}` : 'Title: __________'}\n\nSignature: __________\n\nDate: ${currentDate}\n`;
  }
  
  return `TENDER SUBMISSION COVER PAGE

**TENDER REFERENCE:**  
${tenderDetails.split('\n')[0] || 'Tender Reference'}

**SUBMISSION DATE:**  
${currentDate}

**PROPOSAL REFERENCE:**  
${refNum}

**SUBMITTED BY:**

**${co.name || '[Your Organization Name]'}**

${co.address || '[Address, Kigali, Rwanda]'}  
Phone: ${co.phone || '[+250 XXX XXX XXX]'}  
Email: ${co.email || '[email@company.rw]'}  
Website: ${co.website || '[www.company.rw]'}

**CONFIDENTIALITY NOTICE:**

This document contains proprietary and confidential information. It is intended solely for the recipient organization and may not be disclosed to third parties without prior written consent.

---PAGE_BREAK---

DECLARATION

This proposal is submitted in response to the above-referenced tender. All information provided herein is true, accurate, and complete to the best of our knowledge. We understand that any misrepresentation may lead to disqualification or contract termination.

We confirm our commitment to deliver all requirements as specified in the tender documentation, within the stated timeline and to the highest professional standards.${signatureSection}`;
}

async function generatePresentationPage(co: ExtendedCompanyInfo, detailLevel: string): Promise<string> {
  const companyName = co.name || '[Your Organization Name]';
  const bio = co.bio || 'We are a professional organization committed to delivering excellence in our field of expertise.';
  
  const detailInstruction = detailLevel === 'expanded' 
    ? 'Write in a descriptive, narrative style with detailed explanations.'
    : detailLevel === 'specific'
    ? 'Be concise and focus on specific facts and numbers.'
    : 'Mix descriptive content with specific facts and figures.';
  
  const prompt = `Write a professional company presentation page titled "WHO WE ARE" for ${companyName}.

COMPANY BACKGROUND:
${bio}

${co.formerClients?.length ? `EXPERIENCE:
The company has worked with: ${co.formerClients.map(c => c.name).join(', ')}` : ''}

INSTRUCTIONS:
- ${detailInstruction}
- Include sections: Company Overview, Our Mission & Vision, Core Capabilities, Why Choose Us (3-5 key differentiators)
- Use ONLY section titles without markdown symbols (no ##, no #)
- Professional business tone
- Length: 400-600 words
- Do NOT use box-drawing characters or * for bullets — use only hyphen (-)
- Do NOT output any markdown heading symbols
- Do NOT repeat the title "WHO WE ARE" in your response - start directly with the content

Format the response as plain text with section titles in bold and clear sections.`;

  try {
    const content = await callGroq({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1500,
    });
    // Strip any markdown heading symbols and remove any duplicate "WHO WE ARE" that might appear
    const cleanContent = content.replace(/^#{1,6}\s+/gm, '').replace(/^WHO WE ARE\s*\n*/gm, '').trim();
    return `---PAGE_BREAK---\n\nWHO WE ARE\n\n${cleanContent}`;
  } catch (error) {
    return `---PAGE_BREAK---\n\nWHO WE ARE

${companyName} is a trusted partner committed to delivering exceptional results. Our experience, professionalism, and dedication to quality set us apart in the industry.

**Company Overview**
${bio}

**Our Mission**
To provide world-class solutions that exceed client expectations while maintaining the highest standards of integrity and professionalism.

**Core Capabilities**
- Extensive industry experience and proven track record
- Qualified and certified professional team
- Strong commitment to quality and timely delivery
- Local expertise with international standards

**Why Choose Us**
- **Proven Excellence:** Consistent delivery of high-quality results
- **Professional Team:** Qualified experts with deep industry knowledge
- **Client-Focused:** Your success is our priority
- **Reliability:** On-time, on-budget project completion`;
  }
}

async function generateMainTenderContent(
  tenderDetails: string,
  requirements: string,
  co: ExtendedCompanyInfo,
  proposalLength?: '1' | '10' | '20',
  detailLevel?: string
): Promise<string> {
  // This uses the existing proposal generation logic but adapted for detail level

  const bioSection = co.bio ? `\nCOMPANY BACKGROUND:\n${co.bio}` : '';

  const docsSection = co.requiredDocuments?.length
    ? `\nAVAILABLE DOCUMENTS FOR SUBMISSION:\n${co.requiredDocuments.map((d, i) => `${i + 1}. ${d}`).join('\n')}`
    : '';

  const clientsSection = co.formerClients?.length
    ? `\nFORMER CLIENTS & PROJECTS (use these in the experience section):\n${co.formerClients.map(c => `- ${c.name}${c.project ? ': ' + c.project : ''}`).join('\n')}`
    : '';

  // Build pricing items section — grouped by category so each tender is
  // priced from the right category's prices and margins
  const pricingSection = co.pricingItems?.length
    ? `\n\nPRICING CATALOGUE (grouped by category — use these exact prices in the budget/cost breakdown where applicable, matching tender items to their category):\n${co.pricingItems.map(item => {
        const margin = item.margin_pct || 0;
        const finalPrice = margin > 0 ? item.unit_price * (1 + margin / 100) : item.unit_price;
        const marginNote = margin > 0 ? ` (includes ${margin}% margin → ${Math.round(finalPrice)} ${item.currency || 'RWF'})` : '';
        const cat = item.category && item.category !== 'goods' && item.category !== 'service' ? `[${item.category}] ` : '';
        return `- ${cat}${item.name}${item.unit ? ` (${item.unit})` : ''}: ${item.unit_price} ${item.currency || 'RWF'}${marginNote}${item.description ? ` — ${item.description}` : ''}`;
      }).join('\n')}`
    : '';

  // Certificates of completion / product attachments the company can submit
  const attachmentsSection = co.documents?.length
    ? `\nCERTIFICATES & ATTACHMENTS AVAILABLE (mention only the relevant ones as enclosures):\n${co.documents.map(d => `- ${d.doc_type === 'certificate' ? 'Certificate of Completion' : d.doc_type === 'client' ? 'Client Reference Document' : 'Product Attachment'}: ${d.name}${d.description ? ` — ${d.description}` : ''}`).join('\n')}`
    : '';

  const lengthGuide = proposalLength === '1'
    ? '400–600 words. Write one concise executive overview only — no sub-sections, no tables, no budget breakdown. Tight and punchy.'
    : proposalLength === '20'
    ? '5000–7000 words. Expand every section with full technical depth, detailed tables, and thorough justification.'
    : '2500–3500 words. Full formal proposal covering all required sections below.';

  const maxTokens = proposalLength === '1' ? 1200 : proposalLength === '20' ? 16000 : 8000;

  const prompt = `You are an expert procurement proposal writer in Rwanda with 15+ years of experience writing winning tenders.

SUBMITTING COMPANY:
Name: ${co.name || '[Your Organization Name]'}
Address: ${co.address || '[Address, Kigali, Rwanda]'}
Phone: ${co.phone || '[+250 XXX XXX XXX]'}
Email: ${co.email || '[email@company.rw]'}
Website: ${co.website || '[www.company.rw]'}
Reference: ${co.refNumber || '[REF-' + new Date().getFullYear() + '-XXX]'}${bioSection}${docsSection}${clientsSection}${pricingSection}${attachmentsSection}

TENDER DETAILS:
${tenderDetails}

REQUIREMENTS:
${requirements}

Write a COMPREHENSIVE, FORMAL, PROFESSIONAL proposal. Length: ${lengthGuide} Use formal business English.

CRITICAL FORMATTING RULES:
- Do NOT use markdown heading symbols (#, ##, ###) — write section titles as plain bold text with blank lines
- Do NOT use box-drawing characters anywhere
- Do NOT use * for bullet points — use only hyphen (-) for all lists
- Use only plain dashes (---) for section dividers
- For ALL tables use this EXACT markdown pipe format with header separator row:
  | Column 1 | Column 2 | Column 3 |
  |----------|----------|----------|
  | Data     | Data     | Data     |
- Use **bold** for section titles and key terms only — do NOT start bullet lines with *

REQUIRED SECTIONS:

**1. EXECUTIVE SUMMARY**
Overview, 4 key value propositions as bullet points, summary of qualifications.

**2. UNDERSTANDING OF REQUIREMENTS**
Detailed analysis, client needs, alignment with Rwanda Vision 2050, challenges and solutions table:
| Challenge | Our Solution | Expected Outcome |
|-----------|-------------|-----------------|

**3. TECHNICAL APPROACH & METHODOLOGY**
Step-by-step plan. Include PROJECT TIMELINE TABLE:
| Phase | Key Activities | Duration | Deliverables |
|-------|---------------|----------|--------------|

**4. ORGANIZATIONAL CAPACITY & EXPERIENCE**
Company background. Past projects table:
| Project Name | Client | Value (RWF) | Duration | Outcome |
|-------------|--------|-------------|----------|---------|
Key personnel table:
| Role | Qualification | Years Experience |
|------|---------------|-----------------|

**5. DELIVERABLES & TECHNICAL SPECIFICATIONS**
Deliverables table:
| # | Deliverable | Specification | Timeline |
|---|-------------|---------------|----------|

**6. PROJECT MANAGEMENT & TIMELINE**
Milestones table:
| Milestone | Description | Target Week |
|-----------|-------------|-------------|

**7. BUDGET & VALUE FOR MONEY**
Cost breakdown table. If a PRICING CATALOGUE was provided above, use those exact prices for matching items and apply the listed margins.
| Item | Description | Estimated Cost (RWF) |
|------|-------------|---------------------|
Payment schedule table:
| Payment | Trigger Milestone | Percentage |
|---------|------------------|------------|

**8. COMPLIANCE & SUSTAINABILITY**
Compliance checklist, environmental and social commitments.

**9. CONCLUSION**
Reaffirm commitment, top 5 competitive advantages, call to action.
If CERTIFICATES & ATTACHMENTS AVAILABLE were provided, finish with an "ENCLOSURES" section listing them as documents to be attached to the submission.

Write formally and persuasively with Rwanda-specific context. Every table must be properly formatted markdown. Do NOT use heading symbols.`;

// For 1-page proposals, override the section list with a minimal structure
const onePagePrompt = prompt.replace(
  /REQUIRED SECTIONS:[\s\S]*?Write formally and persuasively/,
  `REQUIRED STRUCTURE (single page only — do NOT use multiple numbered sections, do NOT include any tables, do NOT include budget breakdowns):\n\n**EXECUTIVE PROPOSAL**\nA single section covering: who you are (1-2 sentences), what you offer (2-3 sentences), 3 key value propositions as hyphen bullets, price summary in one sentence, and a closing commitment statement. That is all — keep it within the word limit.\n\nWrite formally and persuasively`
);

  try {
    const content = await callGroq({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: proposalLength === '1' ? onePagePrompt : prompt }],
      temperature: 0.7,
      max_tokens: maxTokens,
    });
    // Strip any markdown heading symbols from the response
    return `---PAGE_BREAK---\n\n${content.replace(/^#{1,6}\s+/gm, '')}`;
  } catch (error) {
    console.error('Error calling Groq API:', error);
    return `---PAGE_BREAK---\n\n${generateMockProposal(tenderDetails, requirements, co)}`;
  }
}

async function generateBidSubmissionForm(tenderDetails: string, co: ExtendedCompanyInfo): Promise<string> {
  const currentDate = new Date().toLocaleDateString('en-RW', { year: 'numeric', month: 'long', day: 'numeric' });
  const companyName = co.name || '[Your Organization Name]';
  
  // Build signature section with actual images if available
  let signatureSection = '';
  if (co.signatureUrl) {
    // Just the signature image, no text
    signatureSection = `\n\n![Signature](${co.signatureUrl})\n`;
  } else {
    signatureSection = `\n\n**Name:** ${co.ownerName || '__________'}\n\n**Title/Position:** ${co.ownerTitle || '__________'}\n\n**Date:** ${currentDate}\n`;
  }
  
  return `---PAGE_BREAK---

BID SUBMISSION FORM

**To:** The Procurement Officer  
**Subject:** Submission of Tender Proposal  
**Tender Reference:** ${tenderDetails.split('\n')[0] || 'Tender Reference'}  
**Date:** ${currentDate}

We, the undersigned, offer to provide the goods, services, and/or works specified in the tender documents in full conformity with the requirements stated therein.

**BIDDER DETAILS**

**Company Name:** ${companyName}  
**Physical Address:** ${co.address || '[Address, Kigali, Rwanda]'}  
**Postal Address:** ${co.address || '[P.O. Box XXXX, Kigali]'}  
**Telephone:** ${co.phone || '[+250 XXX XXX XXX]'}  
**Email:** ${co.email || '[email@company.rw]'}  
**Website:** ${co.website || '[www.company.rw]'}

**BID VALIDITY**

This bid shall remain valid and binding for a period of **90 days** from the date of bid submission, or as specified in the tender documentation.

**DECLARATIONS**

We hereby declare that:

1. We have examined and have no reservations to the tender documents, including all addenda issued.
2. We offer to execute the work in full conformity with the specifications and requirements.
3. The total bid price is as stated in the financial proposal section.
4. We undertake, if our bid is accepted, to commence and complete the work within the specified timeframe.
5. We understand that you are not bound to accept the lowest or any bid you may receive.
6. No conflict of interest exists between our company and the procuring entity or its employees.
7. We have not been blacklisted or suspended from participating in public procurement.
8. All information provided in this bid is true, accurate, and complete.

---PAGE_BREAK---

**ACCEPTANCE**

If our bid is accepted, we commit to:
- Sign the contract within the specified period
- Provide performance security as required
- Commence work immediately upon contract signing
- Deliver all requirements to the specified quality standards`;
}

async function generateFinancialProposal(co: ExtendedCompanyInfo, tenderDetails?: string, requirements?: string): Promise<string> {
  const currentDate = new Date().toLocaleDateString('en-RW', { year: 'numeric', month: 'long', day: 'numeric' });
  const companyName = co.name || '[Your Organization Name]';
  const currency = co.pricingItems?.[0]?.currency || 'RWF';
  
  // Build signature section with actual images if available
  let signatureSection = '';
  if (co.signatureUrl) {
    // Just the signature image, no text
    signatureSection = `\n\n![Signature](${co.signatureUrl})\n`;
  } else {
    signatureSection = `\n\n**Name:** ${co.ownerName || '__________'}\n\n**Title/Position:** ${co.ownerTitle || '__________'}\n\n**Date:** ${currentDate}\n`;
  }
  
  // Build pricing table from pricing items
  let pricingTable = '';
  let totalCost = 0;
  let introText = `This financial proposal presents our cost breakdown for delivering the services outlined in the technical proposal. All prices are quoted in ${currency} and are valid for 90 days from the date of submission.`;
  
  if (co.pricingItems && co.pricingItems.length > 0) {
    // Use AI to generate tender-specific quantities and refined descriptions
    if (tenderDetails && requirements) {
      try {
        const itemsList = co.pricingItems.map((item, idx) => {
          const margin = item.margin_pct || 0;
          const finalPrice = margin > 0 ? item.unit_price * (1 + margin / 100) : item.unit_price;
          return `${idx}|${item.name}|${item.description || ''}|${item.unit || 'unit'}|${Math.round(finalPrice)}`;
        }).join('\n');

        const aiPrompt = `You are creating a financial proposal cost breakdown for a tender.

TENDER:
${tenderDetails}

REQUIREMENTS:
${requirements}

AVAILABLE PRICING ITEMS (format: index|name|description|unit|unit_price_${currency}):
${itemsList}

TASK:
For each pricing item, determine:
1. An appropriate QUANTITY based on the tender scope
2. A refined DESCRIPTION that's specific to this tender (keep it concise)

OUTPUT FORMAT (JSON only, no other text):
[
  {"idx": 0, "qty": 2, "desc": "Website Design and Development for Adri Ventures"},
  {"idx": 1, "qty": 1, "desc": "SEO Optimization Package"}
]

Rules:
- Use realistic quantities based on tender scope
- Keep descriptions tender-specific but professional
- If an item seems like a one-time service, use qty 1
- Output ONLY valid JSON array`;

        const aiResponse = await callGroq({
          model: GROQ_MODEL,
          messages: [{ role: 'user', content: aiPrompt }],
          temperature: 0.4,
          max_tokens: 1000,
        });

        const cleanedResponse = aiResponse.trim().replace(/```json\n?|\n?```/g, '');
        const itemDetails: { idx: number; qty: number; desc: string }[] = JSON.parse(cleanedResponse);

        pricingTable = `| No. | Item Description | Unit | Quantity | Unit Price (${currency}) | Total Price (${currency}) |\n`;
        pricingTable += `|-----|------------------|------|----------|--------------------------|---------------------------|\n`;

        itemDetails.forEach((detail, index) => {
          const item = co.pricingItems![detail.idx];
          if (!item) return;

          const margin = item.margin_pct || 0;
          const finalPrice = margin > 0 ? item.unit_price * (1 + margin / 100) : item.unit_price;
          const lineTotal = finalPrice * detail.qty;
          totalCost += lineTotal;

          pricingTable += `| ${index + 1} | ${detail.desc} | ${item.unit || 'unit'} | ${detail.qty} | ${Math.round(finalPrice).toLocaleString()} | ${Math.round(lineTotal).toLocaleString()} |\n`;
        });

      } catch (error) {
        console.error('Error generating AI-enhanced pricing:', error);
        // Fallback to simple pricing table
        pricingTable = `| No. | Item Description | Unit | Quantity | Unit Price (${currency}) | Total Price (${currency}) |\n`;
        pricingTable += `|-----|------------------|------|----------|--------------------------|---------------------------|\n`;

        co.pricingItems.forEach((item, index) => {
          const margin = item.margin_pct || 0;
          const finalPrice = margin > 0 ? item.unit_price * (1 + margin / 100) : item.unit_price;
          const quantity = 1;
          const lineTotal = finalPrice * quantity;
          totalCost += lineTotal;

          const description = item.description ? `${item.name} (${item.description})` : item.name;
          const unit = item.unit || 'unit';

          pricingTable += `| ${index + 1} | ${description} | ${unit} | ${quantity} | ${Math.round(finalPrice).toLocaleString()} | ${Math.round(lineTotal).toLocaleString()} |\n`;
        });
      }
    } else {
      // No tender details, use default quantities
      pricingTable = `| No. | Item Description | Unit | Quantity | Unit Price (${currency}) | Total Price (${currency}) |\n`;
      pricingTable += `|-----|------------------|------|----------|--------------------------|---------------------------|\n`;

      co.pricingItems.forEach((item, index) => {
        const margin = item.margin_pct || 0;
        const finalPrice = margin > 0 ? item.unit_price * (1 + margin / 100) : item.unit_price;
        const quantity = 1;
        const lineTotal = finalPrice * quantity;
        totalCost += lineTotal;

        const description = item.description ? `${item.name} (${item.description})` : item.name;
        const unit = item.unit || 'unit';

        pricingTable += `| ${index + 1} | ${description} | ${unit} | ${quantity} | ${Math.round(finalPrice).toLocaleString()} | ${Math.round(lineTotal).toLocaleString()} |\n`;
      });
    }
    
    // Add subtotal, VAT, and total
    const vat = totalCost * 0.18; // 18% VAT
    const grandTotal = totalCost + vat;
    
    pricingTable += `| | | | | **Subtotal** | **${Math.round(totalCost).toLocaleString()}** |\n`;
    pricingTable += `| | | | | **VAT (18%)** | **${Math.round(vat).toLocaleString()}** |\n`;
    pricingTable += `| | | | | **GRAND TOTAL** | **${Math.round(grandTotal).toLocaleString()}** |\n`;
  } else {
    // No relevant pricing items found
    introText = `This financial proposal will be customized based on the specific requirements of this tender. We will provide a detailed cost breakdown upon further discussion of the project scope and deliverables.`;
    pricingTable = `**Note:** Our standard pricing catalog does not contain pre-defined items that directly match this tender's requirements. We will provide a customized quotation based on:

- Detailed analysis of project scope
- Resource allocation requirements
- Timeline and deliverables
- Quality standards and compliance needs

Please contact us to discuss specific pricing for this tender.`;
  }
  
  return `---PAGE_BREAK---

FINANCIAL PROPOSAL

${introText}

**COST BREAKDOWN**

${pricingTable}

${totalCost > 0 ? `**PAYMENT TERMS**

| Payment Stage | Milestone | Percentage | Amount (${currency}) |
|---------------|-----------|------------|----------------------|
| 1 | Contract Signing & Mobilization | 30% | ${Math.round(totalCost * 0.3).toLocaleString()} |
| 2 | Mid-Project Review (50% Complete) | 40% | ${Math.round(totalCost * 0.4).toLocaleString()} |
| 3 | Final Delivery & Acceptance | 30% | ${Math.round(totalCost * 0.3).toLocaleString()} |

**NOTES:**

- All prices are exclusive of VAT unless otherwise stated
- Prices are fixed for the duration of the contract
- Payment terms: Net 30 days from invoice date
- Bank details will be provided upon contract award` : ''}

**PRICE VALIDITY**

This financial proposal remains valid for **90 days** from the date of submission (${currentDate}).`;
}

async function generateBidderInfoForm(co: ExtendedCompanyInfo): Promise<string> {
  const companyName = co.name || '[Your Organization Name]';
  const currentDate = new Date().toLocaleDateString('en-RW', { year: 'numeric', month: 'long', day: 'numeric' });
  
  // Build signature section with actual images if available
  let signatureSection = '';
  if (co.signatureUrl) {
    // Just the signature image, no text
    signatureSection = `\n\n![Signature](${co.signatureUrl})\n`;
  } else {
    signatureSection = `\n\n**Name:** ${co.ownerName || '__________'}\n\n**Title:** ${co.ownerTitle || '__________'}\n\n**Date:** ${currentDate}\n`;
  }
  
  return `---PAGE_BREAK---

BIDDER INFORMATION FORM

This form must be completed in full and submitted with your tender proposal.

**1. COMPANY LEGAL INFORMATION**

**Full Legal Company Name:** ${companyName}
${co.rdbNumber ? `**Company Registration Number (RDB):** ${co.rdbNumber}\n` : '**Company Registration Number (RDB):** _____________________________________\n'}${co.tinNumber ? `**Tax Identification Number (TIN):** ${co.tinNumber}\n` : '**Tax Identification Number (TIN):** _____________________________________\n'}${co.yearEstablished ? `**Date of Registration:** ${co.yearEstablished}\n` : '**Date of Registration:** _____________________________________\n'}**Country of Registration:** Rwanda
${co.organizationType ? `**Type of Organization:** ${co.organizationType}` : '**Type of Organization:** ☐ Limited Company  ☐ Partnership  ☐ Sole Proprietorship  ☐ NGO  ☐ Other: __________'}

**2. CONTACT INFORMATION**

**Physical Address:** ${co.address || '[Street Address, District, Kigali, Rwanda]'}
**Postal Address:** ${co.address || '[P.O. Box XXXX, Kigali, Rwanda]'}
**Primary Phone:** ${co.phone || '[+250 XXX XXX XXX]'}
**Email Address:** ${co.email || '[email@company.rw]'}
**Website:** ${co.website || '[www.company.rw]'}

**3. AUTHORIZED REPRESENTATIVE**

**Full Name:** ${co.ownerName || '_____________________________________'}
**Position/Title:** ${co.ownerTitle || '_____________________________________'}
**Phone:** ${co.phone || '_____________________________________'}
**Email:** ${co.email || '_____________________________________'}

**4. DECLARATION**

I declare that all information provided in this form is true, accurate, and complete to the best of my knowledge. I understand that any false or misleading information may result in disqualification or contract termination.

${signatureSection}`;
}

async function generateCompanyProfile(co: ExtendedCompanyInfo, detailLevel: string): Promise<string> {
  const companyName = co.name || '[Your Organization Name]';
  const bio = co.bio || 'Professional organization with extensive experience in our field.';
  const currentDate = new Date().toLocaleDateString('en-RW', { year: 'numeric', month: 'long', day: 'numeric' });
  
  const clientsList = co.formerClients?.length
    ? co.formerClients.map(c => `- **${c.name}**${c.project ? `: ${c.project}` : ''}`).join('\n')
    : '- [Client examples to be listed]';
  
  const docsList = co.requiredDocuments?.length
    ? co.requiredDocuments.map(d => `- ${d}`).join('\n')
    : '- Company registration certificate\n- Tax clearance certificate\n- Professional licenses';
  
  const detailMultiplier = detailLevel === 'expanded' ? 1.5 : detailLevel === 'specific' ? 0.7 : 1;
  
  // Build signature section with actual images if available
  let signatureSection = '';
  if (co.signatureUrl || co.stampUrl) {
    // Compact layout with images after text
    signatureSection = `**Name:** ${co.ownerName || '__________'}  \n**Title:** ${co.ownerTitle || '__________'}  \n**Date:** ${currentDate}\n\n`;
    if (co.signatureUrl && co.stampUrl) {
      signatureSection += `![Signature](${co.signatureUrl}) ![Company Stamp](${co.stampUrl})\n`;
    } else if (co.signatureUrl) {
      signatureSection += `![Signature](${co.signatureUrl})\n`;
    } else if (co.stampUrl) {
      signatureSection += `![Company Stamp](${co.stampUrl})\n`;
    }
  } else {
    signatureSection = `**Name:** ${co.ownerName || '__________'}\n\n**Title:** ${co.ownerTitle || '__________'}\n\n**Date:** ${currentDate}\n`;
  }
  
  return `---PAGE_BREAK---

COMPANY PROFILE

**${companyName}**

**COMPANY OVERVIEW**

${bio}

${co.yearEstablished ? `**Established:** ${co.yearEstablished}` : ''}  
${co.rdbNumber ? `**Registration:** RDB Registration No. ${co.rdbNumber}` : ''}  
**Location:** ${co.address || '[Address, Kigali, Rwanda]'}  
**Contact:** ${co.phone || '[Phone]'} | ${co.email || '[Email]'}

**OUR MISSION**

To deliver exceptional solutions that exceed client expectations while maintaining the highest standards of quality, professionalism, and integrity.

**OUR VISION**

To be a leading provider of professional services in Rwanda and the East African region, recognized for excellence, innovation, and reliability.

**CORE COMPETENCIES**

**Technical Expertise:**  
${detailLevel === 'expanded' 
  ? 'We bring deep expertise across multiple domains, with specialized knowledge in key technical areas. Our team combines international best practices with local market understanding to deliver solutions that are both world-class and contextually appropriate for the Rwandan market.'
  : 'Specialized technical knowledge and proven expertise in delivering professional solutions.'}

**Quality Assurance:**  
${detailLevel === 'expanded'
  ? 'Our ISO-certified quality management systems ensure consistent delivery of high-standard outputs. Every project undergoes rigorous quality checks at multiple stages, from initial planning through final delivery.'
  : 'ISO-certified quality management ensuring consistent high-standard delivery.'}

**Project Management:**  
${detailLevel === 'expanded'
  ? 'PMP-certified project managers with proven track records lead all our engagements, ensuring on-time, on-budget delivery through systematic planning, execution monitoring, and risk management.'
  : 'PMP-certified managers ensuring on-time, on-budget delivery.'}

**KEY PERSONNEL**

Our team comprises highly qualified professionals with extensive industry experience:

- **Project Managers:** PMP/PRINCE2 certified with 10+ years experience
- **Technical Specialists:** Advanced degrees and professional certifications
- **Quality Assurance:** ISO lead auditors and certified inspectors
- **Support Staff:** Trained administrative and logistics personnel

**PAST PERFORMANCE & CLIENT REFERENCES**

${clientsList}

${detailLevel !== 'specific' ? '\nOur successful track record demonstrates our capability to deliver projects of varying scale and complexity, consistently meeting or exceeding client expectations.' : ''}

**EQUIPMENT & FACILITIES**

${detailLevel === 'specific' 
  ? 'Modern equipment and facilities to support all project requirements. Full inventory available upon request.'
  : detailLevel === 'expanded'
  ? 'We maintain a comprehensive inventory of modern equipment and facilities to support all project requirements. Our head office in Kigali is equipped with state-of-the-art technology and infrastructure, and we have the capacity to mobilize additional resources as needed for large-scale projects. All equipment is regularly maintained and calibrated to ensure optimal performance.'
  : 'Modern equipment and facilities, including up-to-date technology and infrastructure. Additional resources can be mobilized as needed.'}

**FINANCIAL CAPACITY**

${detailLevel === 'specific'
  ? '- Stable financial position with consistent growth\n- Access to working capital and credit facilities\n- Audited financial statements available upon request'
  : detailLevel === 'expanded'
  ? 'Our strong financial position enables us to undertake projects of significant scale and complexity. With consistent revenue growth and access to substantial working capital through established banking relationships, we have the financial capacity to meet all contractual obligations. Our audited financial statements demonstrate stable financial health and sound business management over multiple years, providing assurance of our ability to complete projects as contracted.'
  : 'Strong financial position with proven stability. Access to working capital and credit facilities ensures capacity to meet all contractual obligations. Audited financial statements demonstrate consistent growth and sound financial management.'}

**WHY CHOOSE US**

1. **Proven Track Record:** Consistent delivery of successful projects across multiple sectors
2. **Quality Focus:** ISO-certified processes ensuring excellence at every stage
3. **Experienced Team:** Qualified professionals with deep expertise
4. **Local Knowledge:** Understanding of Rwanda's regulatory and business environment
5. **Reliability:** Commitment to on-time, on-budget project completion
6. **Client Satisfaction:** Long-term relationships based on trust and results

**COMMITMENT TO EXCELLENCE**

${companyName} is committed to maintaining the highest professional standards in all our engagements. We believe in building long-term partnerships with our clients based on trust, transparency, and consistent delivery of exceptional results.

**For more information:**

${companyName}  
${co.address || '[Address]'}  
${co.phone || '[Phone]'} | ${co.email || '[Email]'}  
${co.website || '[Website]'}

**Authorized by:**

${signatureSection}`;
}

function generateMockProposal(
  tenderDetails: string,
  requirements: string,
  companyInfo?: { name?: string; address?: string; phone?: string; email?: string; website?: string; refNumber?: string; tinNumber?: string; ownerName?: string; ownerTitle?: string; pricingItems?: { name: string; unit_price: number; currency?: string; margin_pct?: number }[] }
): string {
  const co = companyInfo || {};
  const currentDate = new Date().toLocaleDateString('en-RW', { day: '2-digit', month: '2-digit', year: 'numeric' });
  
  // Extract basic info
  const tenderTitle = tenderDetails.split('\n')[0]?.trim() || 'TENDER TITLE';
  const tenderNumber = 'XXXXXX/G/NCB/YYYY/YYYY';
  const companyName = co.name || '[YOUR COMPANY NAME]';

  return `VAT/TIN ${co.tinNumber || 'XXXXXXXXX'}

Tel: ${co.phone || '+250 XXX XXX XXX'}

Email: ${co.email || 'email@company.rw'}





**ORIGINAL**





${tenderTitle.toUpperCase()}



**Tender No:** ${tenderNumber}

**Client:** PROCURING ENTITY










**Submission date:** ${currentDate}

---PAGE_BREAK---

**TABLE OF CONTENTS**

I.              Bidder Information Form

II.             Bid Submission Form

III.            Documents Establishing Bidder's Qualifications

IV.             Technical Offer

V.              Financial Offer

---PAGE_BREAK---

**I. Bidder Information Form**

| **Field** | **Information** |
|-----------|-----------------|
| **Bidder's legal Name** | ${companyName} |
| **Bidder's actual Country of registration** | RWANDA |
| **Bidder's Year of Registration** | YYYY |
| **TIN** | ${co.tinNumber || 'XXXXXXXXX'} |
| **VAT Code** | ${co.tinNumber || 'XXXXXXXXX'} |

**Bidder's Authorized Representative Information**

**Names:** ${co.ownerName || 'AUTHORIZED REPRESENTATIVE NAME'}

**Telephone:** ${co.phone || '+250 XXX XXX XXX'}

**Email:** ${co.email || 'email@company.rw'}

---PAGE_BREAK---

**II. Bid Submission Form**

Date: ${currentDate}

Tender No.: ${tenderNumber}

To: **PROCURING ENTITY**

We, the undersigned, declare that:

(a) We have examined and have no reservations to the Bidding Documents;

(b) We offer to supply in conformity with the Bidding Documents: **${tenderTitle}**

The total price of our Bid is: **[Amount in words] Rwandan francs**

| **LOT** | **LOT DESCRIPTION** | **DDP AMOUNT** |
|---------|---------------------|----------------|
| LOT 1 | ${tenderTitle} | [AMOUNT] RWF |

Yours sincerely,

${co.ownerName || 'AUTHORIZED REPRESENTATIVE NAME'}

${co.ownerTitle || 'MANAGING DIRECTOR'}

---PAGE_BREAK---

**III. Documents Establishing Bidder's Qualifications**

1. Copy of Business Registration Certificate
2. Original or Certified Copy of Clearance Certificate for Rwanda Social Security Board
3. Copy of Valid Tax Clearance Certificate
4. Three References of Similar Tenders Executed

---PAGE_BREAK---

**IV. TECHNICAL OFFER**

**TECHNICAL SPECIFICATIONS COMPLIANCE**

| **Number** | **Items** | **Quantities** | **Compliance** |
|------------|-----------|----------------|----------------|
| 1 | [Item 1 - Based on tender requirements] | [Qty] | comply |
| 2 | [Item 2 - Based on tender requirements] | [Qty] | comply |
| 3 | [Item 3 - Based on tender requirements] | [Qty] | comply |

---PAGE_BREAK---

**V. FINANCIAL OFFER**

**PRICE SCHEDULE**

[Amount in words] Rwandan francs ([AMOUNT] RWF)

| **LOT** | **LOT DESCRIPTION** | **DDP AMOUNT** |
|---------|---------------------|----------------|
| LOT 1 | ${tenderTitle} | [AMOUNT] RWF |

**WARRANTY**

We are committed to provide **One (1) year warranty**.

Yours sincerely,

${co.ownerName || 'AUTHORIZED REPRESENTATIVE NAME'}

${co.ownerTitle || 'MANAGING DIRECTOR'}`;
}

/** Missing item returned by extractMissingItems */
export interface MissingItem {
  name: string;
  description?: string;
  unit?: string;
  estimated_qty?: number;
}

/**
 * Ask the LLM to scan the tender for goods/products/services that are required
 * but NOT already in the user's pricing catalogue.
 *
 * Returns an array of missing items. On any error or no-Groq-key, returns []
 * so the caller can proceed gracefully.
 */
export async function extractMissingItems(
  tenderDetails: string,
  existingItems: { name: string; category?: string }[]
): Promise<MissingItem[]> {
  if (!hasGroqKey()) return [];

  const existingNames = existingItems.map(i => i.name).filter(Boolean);

  const prompt = `You are a procurement analyst. Analyze the following tender and identify all specific goods, products, equipment, or services that are required or mentioned as deliverables.

TENDER DETAILS:
${tenderDetails}

The user already has these items in their pricing catalogue:
${existingNames.length > 0 ? existingNames.map((n, i) => `${i + 1}. ${n}`).join('\n') : '(empty catalogue)'}

TASK: List items that appear in the tender requirements but are NOT already in the user's catalogue above.
- Focus on concrete, purchasable items: equipment, materials, products, supplies, software, services
- Do NOT include generic compliance items like "tax clearance", "insurance", or "certificates"
- Do NOT include items that are already in the user's catalogue (even if named slightly differently)
- For each item, give the name, a short description, the likely unit of measurement, and an estimated quantity if mentioned

Respond with ONLY a JSON array (no markdown fences, no explanation). Each element:
{"name":"Item Name","description":"Brief spec","unit":"piece/kg/month","estimated_qty":10}

If no missing items are found, respond with: []`;

  try {
    const raw = await callGroq({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 2000,
    });

    // Parse the JSON response — strip any markdown fences if present
    let cleaned = raw.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
    }

    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item: any) => item && typeof item.name === 'string' && item.name.trim())
      .map((item: any) => ({
        name: String(item.name).trim(),
        description: item.description ? String(item.description).trim() : undefined,
        unit: item.unit ? String(item.unit).trim() : undefined,
        estimated_qty: typeof item.estimated_qty === 'number' ? item.estimated_qty : undefined,
      }));
  } catch (error) {
    console.error('extractMissingItems error:', error);
    return [];
  }
}

/**
 * Filter documents based on tender requirements using AI.
 * Returns only documents that are specifically mentioned or relevant to the tender.
 * 
 * @param tenderDetails - Full tender details text
 * @param requirements - Tender requirements text
 * @param availableDocuments - All documents available to the company
 * @param smartFiltering - Whether to use AI filtering (if false, returns all documents)
 * @returns Filtered array of relevant documents
 */
export async function filterRequiredDocuments(
  tenderDetails: string,
  requirements: string,
  availableDocuments: { name: string; doc_type: string; description?: string | null }[],
  smartFiltering: boolean = true
): Promise<{ name: string; doc_type: string; description?: string | null }[]> {
  // If smart filtering is disabled, return all documents
  if (!smartFiltering || !availableDocuments?.length) {
    return availableDocuments || [];
  }

  // If no AI key, return all documents
  if (!hasGroqKey()) {
    return availableDocuments;
  }

  const docsList = availableDocuments.map((d, i) => 
    `${i + 1}. ${d.name} (Type: ${d.doc_type})${d.description ? ` - ${d.description}` : ''}`
  ).join('\n');

  const prompt = `You are a procurement compliance expert. Analyze the tender requirements and identify which documents from the available list are specifically required or highly relevant.

TENDER DETAILS:
${tenderDetails}

TENDER REQUIREMENTS:
${requirements}

AVAILABLE DOCUMENTS:
${docsList}

TASK: Return ONLY the documents that are:
1. Explicitly mentioned or required in the tender documentation
2. Commonly required for this type of tender (e.g., tax clearance, company registration for most tenders)
3. Directly relevant to meeting compliance or technical requirements

DO NOT include documents that are:
- Not mentioned and not standard requirements
- Product-specific when the tender doesn't request those products
- Client references when not specifically requested
- Certifications for capabilities not needed in this tender

Respond with ONLY a JSON array of document indices (1-based). For example: [1, 3, 5, 7]
If all documents are relevant, return all indices.
If no documents are specifically required, return: []`;

  try {
    const raw = await callGroq({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
      max_tokens: 500,
    });

    // Parse the JSON response — strip any markdown fences if present
    let cleaned = raw.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
    }

    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) {
      console.warn('Invalid response from document filtering AI, returning all documents');
      return availableDocuments;
    }

    // Convert 1-based indices to actual documents
    const filteredDocs = parsed
      .filter((idx: any) => typeof idx === 'number' && idx >= 1 && idx <= availableDocuments.length)
      .map((idx: number) => availableDocuments[idx - 1]);

    // If filtering resulted in empty array but we have documents, return all as fallback
    if (filteredDocs.length === 0 && availableDocuments.length > 0) {
      console.warn('Document filtering returned empty, using all documents as fallback');
      return availableDocuments;
    }

    return filteredDocs;
  } catch (error) {
    console.error('filterRequiredDocuments error:', error);
    // On error, return all documents as safe fallback
    return availableDocuments;
  }
}
