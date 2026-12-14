/**
 * GET /api/tenders/browse
 * Query params: q, category, page (default 1)
 * Returns tenders from DB, falling back to live scrape when DB is empty.
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { scrapeTenders, searchTenders, Tender } from '@/lib/scraper';

const PAGE_SIZE = 25;

// Maps category slugs to keywords used to filter scraped results
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'ict-software':    ['ict', 'software', 'it ', 'digital', 'network', 'system', 'computer', 'tech', 'laptop', 'tablet', 'server', 'data', 'cyber', 'cloud'],
  'construction':    ['construction', 'civil', 'build', 'road', 'bridge', 'infrastructure', 'contractor', 'works', 'renovation', 'architect'],
  'consultancy':     ['consult', 'advisory', 'audit', 'research', 'assessment', 'feasibility', 'study', 'evaluation', 'legal', 'expert'],
  'goods-supply':    ['supply', 'goods', 'equipment', 'furniture', 'vehicle', 'material', 'procurement', 'purchase', 'delivery'],
  'medical-health':  ['medical', 'health', 'hospital', 'pharmaceutical', 'drug', 'medicine', 'clinical', 'lab', 'ppe', 'sanitary'],
  'ngo-development': ['ngo', 'ingo', 'development', 'humanitarian', 'community', 'capacity', 'monitoring', 'evaluation', 'programme', 'project'],
  'government':      ['government', 'rwanda', 'ministry', 'district', 'sector', 'public', 'state', 'umucyo', 'reb', 'rura', 'rdb'],
  'private-sector':  ['private', 'company', 'ltd', 'limited', 'hotel', 'bank', 'telecom', 'industry'],
};

// Keywords that indicate a result is news/sports/politics, not a tender
const IMVAHO_NEWS_KEYWORDS = [
  'amafoto', 'foto', 'intsinzi', 'yanyagiwe', 'ibitego', 'umupira',
  'football', 'soccer', 'police fc', 'apr fc', 'rayon', 'kiyovu',
  'perezida', 'yasize', 'yabaye', 'imyidagaduro', 'urukino', 'concert',
  'ikiganiro', 'interview', 'urupfu', 'intwaro', 'amakuru', 'politics',
  'ibyamamare', 'inkuru', 'yibye', 'yafashwe', 'yagiye', 'yashatse',
  'musicals', 'politiki', 'imikino', 'umunyamabanga', 'umunyamakuru', 'umukuru', 
  'yashyinguwe', 'yashizweho', 'yashyizweho', 'abakinnyi', 'shampiyona', 
  'igikombe', 'match', 'goals', 'score', 'filimi', 'film', 'sinema',
  'comedy', 'show', 'igitaramo', 'rutonde', 'kuzamuka', 'yasezeranye',
  'yasezeye', 'igihembo', 'afcon', 'fifa', 'irushanwa', 'yahishuye',
  'irakangurira', 'yanyagiye', 'musanze fc',
];

const TENDER_KEYWORDS = [
  'isoko', 'tender', 'amasoko', 'procurement', 'itangazo', 'gukora',
  'gutanga', 'kwita', 'kubaka', 'kugura', 'isuku', 'umutekano',
  'serivisi', 'supply', 'construction', 'consultancy', 'services',
  'delivery', 'marché', 'travaux', 'fourniture', 'prestation',
  'bid', 'rfp', 'provision', 'installation', 'appel', 'offres',
  'recrutement', 'recruitment', 'gutera', 'gutegura', 'gusaba',
];

interface TenderRow {
  id: string;
  slug: string | null;
  title: string;
  organization: string | null;
  category: string | null;
  location: string | null;
  deadline: string | null;
  source: string | null;
  first_seen_at: string;
}

function isValidTender(row: TenderRow): boolean {
  if (row.source !== 'ImvahoNshya') return true;
  const text = `${row.title} ${row.organization ?? ''}`.toLowerCase();
  
  // First check: reject obvious news/entertainment content
  if (IMVAHO_NEWS_KEYWORDS.some(kw => text.includes(kw))) return false;
  
  // Second check: must have tender keywords OR be from a procurement organization
  const hasTenderKw = TENDER_KEYWORDS.some(kw => text.includes(kw));
  const isProcurementOrg = /centre|hospital|kigo|ikigo|school|ecole|district|umujyi|intara|ministry|minisitere|rbc|rdb|rra|rssb|minaloc|minisante|minagri|rema|rura|reb|rwanda\s*(revenue|energy|education|health|transport)|national|public/.test(text);
  
  return hasTenderKw || isProcurementOrg;
}

function liveToRow(t: Tender): TenderRow {
  return {
    id: t.id,
    slug: null,
    title: t.title,
    organization: t.organization ?? null,
    category: t.category,
    location: t.location ?? null,
    deadline: t.deadline,
    source: t.source,
    first_seen_at: new Date().toISOString(),
  };
}

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const query = sp.get('q') ?? '';
    const category = sp.get('category') ?? '';
    const source = sp.get('source') ?? '';
    const page = Math.max(1, parseInt(sp.get('page') ?? '1', 10));

    const db = supabaseAdmin();
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let q = db
      .from('seen_tenders')
      .select(
        'id, slug, title, organization, category, location, deadline, source, first_seen_at',
        { count: 'exact' },
      )
      .not('slug', 'is', null)
      .order('first_seen_at', { ascending: false })
      .range(from, to);

    if (query.trim()) {
      const term = query.trim().replace(/,/g, ' ');
      q = q.or(`title.ilike.%${term}%,description.ilike.%${term}%,organization.ilike.%${term}%`);
    }
    if (category.trim()) {
      const keywords = CATEGORY_KEYWORDS[category.trim()];
      if (keywords) {
        const orClause = keywords.map(kw => `title.ilike.%${kw}%,category.ilike.%${kw}%`).join(',');
        q = q.or(orClause);
      } else {
        q = q.ilike('category', `%${category.trim()}%`);
      }
    }
    if (source.trim()) q = q.eq('source', source.trim());

    const { data, count, error } = await q;

    if (error) {
      console.error('[browse API] DB error:', error.message);
    }

    let rows: TenderRow[] = ((data ?? []) as TenderRow[]).filter(isValidTender);
    let total = count ?? 0;

    // Fallback to live scrape when DB returns no results.
    // When there's a search query, use searchTenders() which calls Umucyo's
    // built-in search API to find tenders across ALL pages (not just the
    // latest 4 pages), plus filtered results from other sources.
    if (rows.length === 0) {
      try {
        let live: Tender[];

        if (query.trim()) {
          live = await searchTenders(query);
        } else {
          live = await scrapeTenders('');
        }

        let scraped = live.map(liveToRow).filter(isValidTender);

        // Filter by category using keyword mapping
        if (category.trim()) {
          const keywords = CATEGORY_KEYWORDS[category.trim()] ?? [category.trim()];
          scraped = scraped.filter(r => {
            const haystack = `${r.title} ${r.category} ${r.organization ?? ''} ${r.location ?? ''}`.toLowerCase();
            return keywords.some(kw => haystack.includes(kw));
          });
        }

        // Apply source filter
        if (source.trim()) {
          scraped = scraped.filter(r => r.source === source.trim());
        }

        total = scraped.length;
        rows = scraped.slice(from, to + 1);
      } catch {
        /* degrade silently */
      }
    }

    return NextResponse.json({
      success: true,
      rows,
      total,
      page,
      pageSize: PAGE_SIZE,
    });
  } catch (err) {
    console.error('[browse API] error:', err);
    return NextResponse.json({ success: false, error: 'Failed to fetch tenders' }, { status: 500 });
  }
}
