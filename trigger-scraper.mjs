import axios from 'axios';

const CRON_SECRET = 'tender-cron-secret-2024';
const API_URL = 'https://tender.pryro.com/api/cron/new-tenders';

console.log('🚀 Triggering tender scraper...\n');
console.log(`API URL: ${API_URL}`);
console.log(`Time: ${new Date().toLocaleString()}\n`);

try {
  const response = await axios.post(API_URL, {}, {
    headers: {
      'x-cron-secret': CRON_SECRET,
      'Content-Type': 'application/json'
    },
    timeout: 180000 // 3 minutes
  });

  console.log('✅ Scraper completed successfully!\n');
  console.log('Response:', JSON.stringify(response.data, null, 2));
  
  if (response.data.new) {
    console.log(`\n🎉 ${response.data.new} new tenders added to database!`);
  }
  if (response.data.sent) {
    console.log(`📧 Notifications sent to ${response.data.sent} users`);
  }
  console.log(`\n📊 Total tenders scraped: ${response.data.total_scraped}`);
  
} catch (error) {
  if (error.code === 'ECONNABORTED') {
    console.log('⏰ Request timed out after 3 minutes');
    console.log('This is normal - scraping multiple sources takes time.');
    console.log('\n💡 The scraper is likely still running on the server.');
    console.log('Check the database in a few minutes to see the new tenders.');
  } else if (error.response) {
    console.error('❌ Server error:', error.response.status);
    console.error('Response:', JSON.stringify(error.response.data, null, 2));
  } else if (error.request) {
    console.error('❌ No response received from server');
    console.error('Error:', error.message);
  } else {
    console.error('❌ Error:', error.message);
  }
  process.exit(1);
}
