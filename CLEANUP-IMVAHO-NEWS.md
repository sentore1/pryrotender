# ImvahoNshya News Articles Cleanup Guide

## Problem
News articles from ImvahoNshya (sports, entertainment, politics) are appearing in your tender dashboard instead of only legitimate tenders.

## Root Cause
- Old data was scraped before filtering was implemented
- These news articles are stored in your Supabase `seen_tenders` table
- The scraper has now been fixed to prevent NEW news articles, but old data remains

## Solution

### Option 1: Automated Cleanup (Recommended)

Run the cleanup script that will automatically identify and delete news articles:

```bash
# Install tsx if you don't have it
npm install -D tsx

# Run the cleanup script
npm run cleanup:news
```

This script will:
1. ✅ Fetch all ImvahoNshya records from your database
2. ✅ Identify news articles using keyword matching
3. ✅ Show you a preview of what will be deleted
4. ✅ Delete the news articles
5. ✅ Show you remaining tender records

### Option 2: Manual SQL Cleanup

If you prefer manual control:

1. Open your Supabase SQL Editor
2. Use the SQL file: `cleanup-imvaho-news.sql`
3. Run Steps 1-4 to preview what will be deleted
4. Uncomment and run Steps 5-6 to delete
5. Run Steps 7-8 to verify

## Prevention (Already Fixed)

The scraper has been updated with three layers of protection:

### 1. URL Verification
Only scrapes articles from the correct "amasoko" category page:
- ✅ `/category/amatangazo/amasoko/`
- ❌ Other news categories are skipped

### 2. Enhanced Keyword Filtering
Rejects articles with news/sports/entertainment keywords:
- Sports: `football`, `soccer`, `police fc`, `apr fc`, `rayon`, `kiyovu`, `musanze fc`, `yanyagiwe`, `yanyagiye`, `intsinzi`
- Entertainment: `filimi`, `film`, `sinema`, `comedy`, `show`, `igitaramo`, `concert`
- News: `amakuru`, `inkuru`, `umunyamakuru`, `interview`, `yahishuye`
- Politics: `politics`, `politiki`, `perezida`

### 3. Tender Keyword Requirement
Only accepts articles with tender-related keywords:
- `isoko`, `tender`, `amasoko`, `procurement`, `marché`, `appel offres`
- `supply`, `construction`, `consultancy`, `services`
- OR from known procurement organizations (districts, ministries, hospitals, etc.)

## Examples from Your Database

### News Articles (Will be Deleted) ❌
- "Police FC yanyagiwe na APR FC..." - Sports
- "Filimi 14 zihagarariye sinema..." - Film festival
- "Rayon Sports yatsinze Kiyovu..." - Sports
- "Udushya twaranze igitaramo..." - Concert/Entertainment
- "FIFA yibwe amadosiye..." - Sports news
- "Rutahizamu w'Amavubi... yasezeranye" - Sports player wedding

### Legitimate Tenders (Will be Kept) ✅
- "Isoko ryo kugemura inzugi n'amadirishya..." (Umurenge wa Ndaro)
- "Marché de fourniture des vivres..." (Runda TSS)
- "Isoko ryo gukora isuku n'isukura..." (Ikigo Nderabuzima)
- "Marché d'exécution de travaux d'hygiène..." (Centre de Santé)

## Verification

After cleanup, check your dashboard at `http://localhost:3000/dashboard`:
- ✅ Only tender-related content should appear
- ✅ Filter by "ImvahoNshya" source to verify
- ✅ No sports, entertainment, or political news

## Need Help?

If news articles still appear:
1. Check the article title for keywords we might have missed
2. Update `NEWS_KEYWORDS` in `lib/scraper.ts` and `app/api/tenders/browse/route.ts`
3. Re-run the cleanup script
