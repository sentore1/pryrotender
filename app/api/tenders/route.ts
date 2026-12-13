import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { searchTenders } from '@/lib/scraper';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get('category') || '';

    // If there's a search query, use the live search API
    if (category.trim()) {
      const tenders = await searchTenders(category);
      return NextResponse.json({
        success: true,
        tenders,
        count: tenders.length
      });
    }

    // Otherwise, fetch from database (much faster!)
    const db = supabaseAdmin();
    const { data, error } = await db
      .from('seen_tenders')
      .select('id, title, category, deadline, description, source, url, location, organization')
      .eq('is_active', true)
      .order('first_seen_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch tenders from database' },
        { status: 500 }
      );
    }

    // Transform to match expected Tender format
    const tenders = (data || []).map(t => ({
      id: t.id,
      title: t.title || '',
      category: t.category || 'Tender',
      deadline: t.deadline || 'Not specified',
      description: t.description || '',
      requirements: 'Click to view full tender details',
      source: t.source || '',
      url: t.url || '',
      type: 'tender' as const,
      location: t.location || 'Rwanda',
      organization: t.organization || 'Not specified'
    }));

    return NextResponse.json({
      success: true,
      tenders,
      count: tenders.length
    });
  } catch (error) {
    console.error('Error in tenders API:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch tenders' },
      { status: 500 }
    );
  }
}
