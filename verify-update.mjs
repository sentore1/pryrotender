import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://tnihkxuncphqbverstgd.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRuaWhreHVuY3BocWJ2ZXJzdGdkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzE4OTg1MCwiZXhwIjoyMTA4NzY1ODUwfQ.5lSIUB8BlAxT6CM8TZ6dwIuXpcMNyfbD5HrW6gP0-8I';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

console.log('🔍 Checking database for recent updates...\n');

// Get total count
const { count: totalCount } = await supabase
  .from('seen_tenders')
  .select('*', { count: 'exact', head: true });

console.log(`📊 Total tenders in database: ${totalCount}\n`);

// Get tenders added in the last hour
const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
const { data: recentTenders, count: recentCount } = await supabase
  .from('seen_tenders')
  .select('*', { count: 'exact' })
  .gte('first_seen_at', oneHourAgo)
  .order('first_seen_at', { ascending: false });

if (recentCount > 0) {
  console.log(`✅ Found ${recentCount} tenders added in the last hour!\n`);
  console.log('Recent additions:');
  recentTenders?.slice(0, 10).forEach((t, i) => {
    console.log(`\n${i + 1}. ${t.title}`);
    console.log(`   Source: ${t.source}`);
    console.log(`   Organization: ${t.organization || 'N/A'}`);
    console.log(`   Deadline: ${t.deadline || 'Not specified'}`);
    console.log(`   Added: ${new Date(t.first_seen_at).toLocaleString()}`);
  });
} else {
  console.log('⏳ No new tenders in the last hour yet. The scraper may still be running.');
  console.log('   Check again in a few minutes.');
}

// Get tenders by source
const { data: sourceData } = await supabase
  .from('seen_tenders')
  .select('source');

const sources = {};
sourceData?.forEach(t => {
  sources[t.source] = (sources[t.source] || 0) + 1;
});

console.log('\n\n📈 Tenders by Source:');
Object.entries(sources).forEach(([source, count]) => {
  console.log(`   ${source}: ${count}`);
});

// Check for some of the specific tenders we know should be there
console.log('\n\n🔎 Checking for specific tenders:');
const specificChecks = [
  'Digital Content Creation',
  'Titus Beverage Factory',
  'Campus Security Guarding',
  'Mining Rescue Equipment'
];

for (const keyword of specificChecks) {
  const { data, count } = await supabase
    .from('seen_tenders')
    .select('title', { count: 'exact' })
    .ilike('title', `%${keyword}%`);
  
  if (count > 0) {
    console.log(`   ✅ Found "${keyword}": ${data[0]?.title}`);
  } else {
    console.log(`   ⏳ "${keyword}": Not yet in database`);
  }
}
