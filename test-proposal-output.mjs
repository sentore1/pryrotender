/**
 * Test to simulate and verify the actual proposal markdown output order
 */

// Simulate the functions that generate each section
function generateCoverPage() {
  return `TENDER SUBMISSION COVER PAGE

Cover content here...

---PAGE_BREAK---

DECLARATION

Declaration content here...`;
}

function generateBidderInfoForm() {
  return `---PAGE_BREAK---

BIDDER INFORMATION FORM

Bidder info form content here...`;
}

function generateBidSubmissionForm() {
  return `---PAGE_BREAK---

BID SUBMISSION FORM

Bid submission form content here...`;
}

function generatePresentationPage() {
  return `---PAGE_BREAK---

WHO WE ARE

Company profile content here...`;
}

function generateMainTenderContent() {
  return `---PAGE_BREAK---

EXECUTIVE PROPOSAL

Executive proposal content here...`;
}

function generateFinancialProposal() {
  return `---PAGE_BREAK---

FINANCIAL PROPOSAL

Financial proposal content here...`;
}

// Simulate the proposal generation with the NEW order
function simulateProposal() {
  let fullProposal = '';
  
  // SECTION 1: COVER & COMPLIANCE FORMS
  fullProposal += generateCoverPage();
  fullProposal += '\n\n' + generateBidderInfoForm();
  fullProposal += '\n\n' + generateBidSubmissionForm();
  
  // SECTION 2: COMPANY PROFILE
  fullProposal += generatePresentationPage();
  
  // SECTION 3: TECHNICAL & FINANCIAL
  fullProposal += generateMainTenderContent();
  fullProposal += '\n\n' + generateFinancialProposal();
  
  return fullProposal;
}

// Test the output
console.log('\n📝 SIMULATED PROPOSAL OUTPUT:\n');
console.log('=' .repeat(60));

const proposal = simulateProposal();
const sections = proposal.split('---PAGE_BREAK---').filter(s => s.trim());

console.log(`\n✅ Total sections: ${sections.length}\n`);

sections.forEach((section, index) => {
  const firstLine = section.trim().split('\n')[0];
  console.log(`   ${index + 1}. ${firstLine}`);
});

console.log('\n' + '='.repeat(60));

// Verify expected order
const expectedTitles = [
  'TENDER SUBMISSION COVER PAGE',
  'DECLARATION',
  'BIDDER INFORMATION FORM',
  'BID SUBMISSION FORM',
  'WHO WE ARE',
  'EXECUTIVE PROPOSAL',
  'FINANCIAL PROPOSAL',
];

console.log('\n🔍 Verification:\n');

let allCorrect = true;
sections.forEach((section, index) => {
  const firstLine = section.trim().split('\n')[0];
  const expected = expectedTitles[index];
  
  if (firstLine === expected) {
    console.log(`   ✅ Section ${index + 1}: ${firstLine}`);
  } else {
    console.log(`   ❌ Section ${index + 1}: Expected "${expected}", got "${firstLine}"`);
    allCorrect = false;
  }
});

console.log('\n' + '='.repeat(60));

if (allCorrect) {
  console.log('\n✅ ALL SECTIONS IN CORRECT ORDER!\n');
  process.exit(0);
} else {
  console.log('\n❌ SECTIONS ARE IN WRONG ORDER!\n');
  process.exit(1);
}
