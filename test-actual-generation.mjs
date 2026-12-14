import { generateProposal } from './lib/groq.ts';

const tenderDetails = "Tender Notice for Hiring a Web Development Company to Develop Two Websites for Adri Ventures and Serenity Residence";
const requirements = "Develop two professional websites with modern design";

const companyInfo = {
  name: 'pryro LTD',
  address: '1 kn 78 nyarugenge kigali rwanda',
  phone: '0787602568',
  email: 'info@pryro.com',
  website: 'www.pryro.com',
  ownerName: 'Sentore Latif',
  ownerTitle: 'CEO AND MANAGING DIRECTOR',
  rdbNumber: '148431003',
  tinNumber: '148431003',
  organizationType: 'LTD',
};

console.log('🚀 Generating proposal...\n');

const proposal = await generateProposal(tenderDetails, requirements, companyInfo, '1');

console.log('\n📄 PROPOSAL GENERATED\n');
console.log('=' .repeat(80));

// Extract sections by looking for specific headers
const sections = proposal.split('---PAGE_BREAK---').filter(s => s.trim());

console.log(`\n✅ Total sections: ${sections.length}\n`);

sections.forEach((section, idx) => {
  const lines = section.trim().split('\n');
  const firstMeaningfulLine = lines.find(l => l.trim() && !l.trim().startsWith('#'));
  const header = firstMeaningfulLine || lines[0] || 'Unknown';
  console.log(`   ${idx + 1}. ${header.substring(0, 60).toUpperCase()}`);
});

console.log('\n' + '='.repeat(80));
console.log('\n🔍 Checking order...\n');

const hasCorrectOrder = 
  sections[0]?.includes('COVER') &&
  sections[1]?.includes('DECLARATION') &&
  sections[2]?.includes('BIDDER INFORMATION') &&
  sections[3]?.includes('BID SUBMISSION') &&
  sections[4]?.includes('WHO WE ARE');

if (hasCorrectOrder) {
  console.log('✅ SECTIONS ARE IN CORRECT ORDER!');
} else {
  console.log('❌ SECTIONS ARE IN WRONG ORDER!');
  console.log('\nExpected:');
  console.log('  1. Cover Page');
  console.log('  2. Declaration');
  console.log('  3. Bidder Information Form');
  console.log('  4. Bid Submission Form');
  console.log('  5. WHO WE ARE');
  console.log('  6. Executive Proposal');
  console.log('  7. Financial Proposal');
}

// Save to file for inspection
import { writeFileSync } from 'fs';
writeFileSync('./test-generated-proposal.md', proposal, 'utf-8');
console.log('\n💾 Full proposal saved to: test-generated-proposal.md');
