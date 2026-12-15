import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import * as cheerio from 'cheerio';

const SUPABASE_URL = 'https://tnihkxuncphqbverstgd.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRuaWhreHVuY3BocWJ2ZXJzdGdkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MzE4OTg1MCwiZXhwIjoyMTA4NzY1ODUwfQ.5lSIUB8BlAxT6CM8TZ6dwIuXpcMNyfbD5HrW6gP0-8I';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function scrapeLiveJobInRwanda() {
  console.log('\n=== Scraping LIVE from Job in Rwanda ===');
  const url = 'https://www.jobinrwanda.com/jobs/tender';
  
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    const $ = cheerio.load(response.data);
    const tenders = [];
    
    $('.views-row').each((index, element) => {
      const $el = $(element);
      const title = $el.find('h5.card-title, .card-title').text().trim();
      const url = $el.find('a').first().attr('href') || '';
      const cardBody = $el.find('.card-body').text();
      
      let organization = '';
      let location = '';
      let deadline = '';
      
      const lines = cardBody.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        if (line.includes('|') && !line.includes('Published')) {
          const parts = line.split('|').map(p => p.trim());
          if (parts.length >= 2) {
            organization = parts[0];
            location = parts[1];
          }
        }
        
        if (line.toLowerCase().includes('deadline')) {
          if (i + 1 < lines.length && lines[i + 1].match(/\d{2}-\d{2}-\d{4}/)) {
            deadline = lines[i + 1];
          }
        }
      }
      
      if (title && title.length > 10) {
        tenders.push({
          title,
          organization,
          location,
          deadline,
          url: url.startsWith('http') ? url : `https://www.jobinrwanda.com${url}`,
        });
      }
    });
    
    console.log(`\nFound ${tenders.length} live tenders on Job in Rwanda:`);
    tenders.forEach((t, i) => {
      console.log(`\n${i + 1}. ${t.title}`);
      console.log(`   Org: ${t.organization || 'N/A'}`);
      console.log(`   Location: ${t.location || 'N/A'}`);
      console.log(`   Deadline: ${t.deadline || 'Not specified'}`);
      console.log(`   URL: ${t.url}`);
    });
    
    return tenders;
  } catch (error) {
    console.error('Error scraping Job in Rwanda:', error.message);
    return [];
  }
}

async function checkDatabaseTenders() {
  console.log('\n=== Checking Database Tenders ===');
  
  // Get total count
  const { count: totalCount } = await supabase
    .from('seen_tenders')
    .select('*', { count: 'exact', head: true });
  
  console.log(`\nTotal tenders in database: ${totalCount}`);
  
  // Get recent tenders from Job in Rwanda
  const { data: jobInRwandaTenders, error } = await supabase
    .from('seen_tenders')
    .select('*')
    .eq('source', 'Job in Rwanda')
    .order('first_seen_at', { ascending: false })
    .limit(20);
  
  if (error) {
    console.error('Database error:', error);
    return [];
  }
  
  console.log(`\nRecent Job in Rwanda tenders in database (last 20):`);
  jobInRwandaTenders.forEach((t, i) => {
    console.log(`\n${i + 1}. ${t.title}`);
    console.log(`   Org: ${t.organization || 'N/A'}`);
    console.log(`   Location: ${t.location || 'N/A'}`);
    console.log(`   Deadline: ${t.deadline || 'Not specified'}`);
    console.log(`   First seen: ${new Date(t.first_seen_at).toLocaleString()}`);
    console.log(`   Slug: ${t.slug || 'N/A'}`);
  });
  
  // Get breakdown by source
  const { data: sourceBreakdown } = await supabase
    .from('seen_tenders')
    .select('source')
    .order('source');
  
  const sources = {};
  sourceBreakdown?.forEach(t => {
    sources[t.source] = (sources[t.source] || 0) + 1;
  });
  
  console.log('\n=== Tenders by Source ===');
  Object.entries(sources).forEach(([source, count]) => {
    console.log(`${source}: ${count}`);
  });
  
  return jobInRwandaTenders;
}

async function compareTenders() {
  const liveTenders = await scrapeLiveJobInRwanda();
  const dbTenders = await checkDatabaseTenders();
  
  console.log('\n\n=== COMPARISON ===');
  
  // Check which live tenders are NOT in the database
  const missingInDb = liveTenders.filter(live => {
    return !dbTenders.some(db => 
      db.title.toLowerCase().includes(live.title.toLowerCase().substring(0, 30)) ||
      live.title.toLowerCase().includes(db.title.toLowerCase().substring(0, 30))
    );
  });
  
  if (missingInDb.length > 0) {
    console.log(`\n⚠️  Found ${missingInDb.length} live tenders NOT in database:`);
    missingInDb.forEach((t, i) => {
      console.log(`\n${i + 1}. ${t.title}`);
      console.log(`   Deadline: ${t.deadline || 'Not specified'}`);
      console.log(`   URL: ${t.url}`);
    });
  } else {
    console.log('\n✅ All live tenders from Job in Rwanda are in the database!');
  }
  
  // Check which DB tenders are no longer live
  const noLongerLive = dbTenders.filter(db => {
    return !liveTenders.some(live => 
      live.title.toLowerCase().includes(db.title.toLowerCase().substring(0, 30)) ||
      db.title.toLowerCase().includes(live.title.toLowerCase().substring(0, 30))
    );
  });
  
  if (noLongerLive.length > 0) {
    console.log(`\n📦 Found ${noLongerLive.length} DB tenders no longer on live page (may have expired or moved to later pages):`);
    noLongerLive.slice(0, 5).forEach((t, i) => {
      console.log(`\n${i + 1}. ${t.title}`);
      console.log(`   First seen: ${new Date(t.first_seen_at).toLocaleString()}`);
    });
  }
}

// Run the comparison
compareTenders().catch(console.error);
