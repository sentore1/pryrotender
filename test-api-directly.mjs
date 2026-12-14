// Test the actual API endpoint
const url = 'http://localhost:3000/api/generate-proposal';

const payload = {
  tenderDetails: 'Tender Notice for Hiring a Web Development Company to Develop Two Websites for Adri Ventures and Serenity Residence',
  requirements: 'Develop two professional websites with modern design and user-friendly interface',
  companyInfo: {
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
  }
};

console.log('🚀 Calling API: POST /api/generate-proposal\n');

try {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    console.error(`❌ API Error: ${response.status} ${response.statusText}`);
    const text = await response.text();
    console.error(text);
    process.exit(1);
  }

  const data = await response.json();
  
  if (!data.success) {
    console.error('❌ API returned error:', data.error);
    process.exit(1);
  }

  console.log('✅ API call successful!\n');
  console.log('=' .repeat(80));
  
  const proposal = data.proposal;
  const sections = proposal.split('---PAGE_BREAK---').filter(s => s.trim());
  
  console.log(`\n📄 Generated ${sections.length} sections:\n`);
  
  sections.forEach((section, idx) => {
    const lines = section.trim().split('\n');
    // Find first meaningful header
    let header = '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('**Date:**') && trimmed.length < 100) {
        header = trimmed;
        break;
      }
    }
    console.log(`   ${idx + 1}. ${header}`);
  });
  
  console.log('\n' + '='.repeat(80));
  console.log('\n🔍 Verification:\n');
  
  // Check order
  const section1 = sections[0]?.toUpperCase() || '';
  const section2 = sections[1]?.toUpperCase() || '';
  const section3 = sections[2]?.toUpperCase() || '';
  const section4 = sections[3]?.toUpperCase() || '';
  const section5 = sections[4]?.toUpperCase() || '';
  
  const checks = [
    { name: 'Section 1: Cover Page', pass: section1.includes('COVER') },
    { name: 'Section 2: Declaration', pass: section2.includes('DECLARATION') },
    { name: 'Section 3: Bidder Info Form', pass: section3.includes('BIDDER INFORMATION') },
    { name: 'Section 4: Bid Submission Form', pass: section4.includes('BID SUBMISSION') },
    { name: 'Section 5: WHO WE ARE', pass: section5.includes('WHO WE ARE') },
  ];
  
  let allPass = true;
  checks.forEach(check => {
    console.log(`   ${check.pass ? '✅' : '❌'} ${check.name}`);
    if (!check.pass) allPass = false;
  });
  
  console.log('\n' + '='.repeat(80));
  
  if (allPass) {
    console.log('\n🎉 ALL SECTIONS IN CORRECT ORDER!\n');
  } else {
    console.log('\n❌ SECTIONS STILL IN WRONG ORDER!\n');
    console.log('Expected order:');
    console.log('  1. Cover Page & Declaration');
    console.log('  2. Bidder Information Form');
    console.log('  3. Bid Submission Form');
    console.log('  4. WHO WE ARE');
    console.log('  5. Executive Proposal');
    console.log('  6. Financial Proposal');
  }
  
  // Save for inspection
  const fs = await import('fs');
  fs.writeFileSync('./test-api-output.md', proposal, 'utf-8');
  console.log('💾 Full proposal saved to: test-api-output.md\n');
  
} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}
