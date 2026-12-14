/**
 * Script to clean up news articles from ImvahoNshya in the seen_tenders table
 * Run with: npm run cleanup:news
 */

// IMPORTANT: Load env vars FIRST before any other imports
import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

// Now safe to import modules that use env vars
import { createClient } from '@supabase/supabase-js';

const NEWS_KEYWORDS = [
  'amafoto', 'foto', 'intsinzi', 'yanyagiwe', 'yanyagiye', 'ibitego', 'umupira',
  'football', 'soccer', 'police fc', 'apr fc', 'musanze fc', 'rayon', 'kiyovu',
  'perezida', 'yasize', 'yabaye', 'imyidagaduro', 'urukino', 'concert',
  'ikiganiro', 'interview', 'urupfu', 'intwaro', 'amakuru', 'politics',
  'ibyamamare', 'inkuru', 'yibye', 'yafashwe', 'yagiye', 'yashatse',
  'musicals', 'politiki', 'imikino', 'umunyamabanga', 'umunyamakuru', 'umukuru',
  'yashyinguwe', 'yashizweho', 'yashyizweho', 'abakinnyi', 'shampiyona',
  'igikombe', 'match', 'goals', 'score', 'filimi', 'film', 'sinema',
  'comedy', 'show', 'igitaramo', 'rutonde', 'kuzamuka', 'yasezeranye',
  'yasezeye', 'igihembo', 'afcon', 'fifa', 'irushanwa', 'yahishuye',
  'irakangurira',
];

async function cleanupNewsArticles() {
  // Create Supabase client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error('❌ Missing environment variables:');
    if (!url) console.error('  - NEXT_PUBLIC_SUPABASE_URL');
    if (!serviceKey) console.error('  - SUPABASE_SERVICE_ROLE_KEY');
    console.error('\nMake sure .env.local file exists and contains these values.');
    process.exit(1);
  }

  const db = createClient(url, serviceKey);

  console.log('🔍 Fetching ImvahoNshya records...');

  // Fetch all ImvahoNshya records
  const { data: records, error } = await db
    .from('seen_tenders')
    .select('id, title, organization, url, first_seen_at')
    .eq('source', 'ImvahoNshya');

  if (error) {
    console.error('❌ Error fetching records:', error.message);
    return;
  }

  if (!records || records.length === 0) {
    console.log('✅ No ImvahoNshya records found in database');
    return;
  }

  console.log(`📊 Found ${records.length} ImvahoNshya records`);

  // Filter out news articles
  const newsArticles = records.filter((record) => {
    const text = `${record.title} ${record.organization ?? ''}`.toLowerCase();
    return NEWS_KEYWORDS.some((kw) => text.includes(kw));
  });

  console.log(`\n🗑️  Identified ${newsArticles.length} news articles to delete:`);
  
  // Show preview of what will be deleted
  newsArticles.slice(0, 10).forEach((article, i) => {
    console.log(`${i + 1}. ${article.title.substring(0, 80)}...`);
  });
  
  if (newsArticles.length > 10) {
    console.log(`... and ${newsArticles.length - 10} more`);
  }

  // Delete news articles
  if (newsArticles.length > 0) {
    const idsToDelete = newsArticles.map((a) => a.id);
    
    console.log('\n🔥 Deleting news articles...');
    const { error: deleteError } = await db
      .from('seen_tenders')
      .delete()
      .in('id', idsToDelete);

    if (deleteError) {
      console.error('❌ Error deleting records:', deleteError.message);
      return;
    }

    console.log(`✅ Successfully deleted ${newsArticles.length} news articles`);
  }

  // Check remaining records
  const { count: remainingCount } = await db
    .from('seen_tenders')
    .select('id', { count: 'exact', head: true })
    .eq('source', 'ImvahoNshya');

  console.log(`\n📈 Remaining ImvahoNshya tenders: ${remainingCount ?? 0}`);

  // Show sample of remaining records
  const { data: remaining } = await db
    .from('seen_tenders')
    .select('title, organization')
    .eq('source', 'ImvahoNshya')
    .order('first_seen_at', { ascending: false })
    .limit(5);

  if (remaining && remaining.length > 0) {
    console.log('\n✨ Sample of remaining tenders:');
    remaining.forEach((tender, i) => {
      console.log(`${i + 1}. ${tender.title.substring(0, 80)}... (${tender.organization})`);
    });
  }

  console.log('\n✅ Cleanup complete!');
}

cleanupNewsArticles().catch((err) => {
  console.error('❌ Script failed:', err);
  process.exit(1);
});
