import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { scrapeTenders } from '@/lib/scraper';

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });

  try {
    // 1. Try DB first
    const db = supabaseAdmin();
    const { data } = await db
      .from('seen_tenders')
      .select('id, title, organization, category, location, deadline, source, description, url')
      .eq('id', id)
      .single();

    if (data) {
      return NextResponse.json({ success: true, tender: data });
    }

    // 2. Fall back to live scrape and find by id
    const tenders = await scrapeTenders('');
    const found = tenders.find(t => t.id === id);
    if (found) {
      return NextResponse.json({ success: true, tender: found });
    }

    return NextResponse.json({ success: false, error: 'Tender not found' }, { status: 404 });
  } catch (err) {
    console.error('by-id error:', err);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}
