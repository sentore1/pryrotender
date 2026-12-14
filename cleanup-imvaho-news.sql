-- SQL Script to Clean Up ImvahoNshya News Articles from Tenders Database
-- Run this in your Supabase SQL Editor

-- Step 1: Check how many ImvahoNshya records might be news (not tenders)
SELECT 
  count(*) as total_imvaho_news,
  'Records with news keywords' as description
FROM seen_tenders
WHERE source = 'ImvahoNshya'
  AND (
    lower(title) LIKE ANY(ARRAY[
      '%amafoto%', '%foto%', '%intsinzi%', '%yanyagiwe%', '%ibitego%', 
      '%umupira%', '%football%', '%soccer%', '%police fc%', '%apr fc%', 
      '%rayon%', '%kiyovu%', '%perezida%', '%yasize%', '%yabaye%',
      '%imyidagaduro%', '%urukino%', '%concert%', '%ikiganiro%',
      '%interview%', '%urupfu%', '%intwaro%', '%amakuru%', '%politics%',
      '%ibyamamare%', '%inkuru%', '%yibye%', '%yafashwe%', '%yagiye%',
      '%yashatse%', '%musicals%', '%politiki%', '%imikino%',
      '%umunyamabanga%', '%umukuru%', '%yashyinguwe%', '%yashizweho%',
      '%abakinnyi%', '%shampiyona%', '%igikombe%', '%match%', '%goals%', '%score%'
    ])
    OR lower(organization) LIKE ANY(ARRAY[
      '%amafoto%', '%foto%', '%intsinzi%', '%yanyagiwe%', '%ibitego%', 
      '%umupira%', '%football%', '%soccer%', '%police fc%', '%apr fc%'
    ])
  );

-- Step 2: Preview the news articles that will be deleted
SELECT 
  id,
  title,
  organization,
  url,
  source,
  first_seen_at
FROM seen_tenders
WHERE source = 'ImvahoNshya'
  AND (
    lower(title) LIKE ANY(ARRAY[
      '%amafoto%', '%foto%', '%intsinzi%', '%yanyagiwe%', '%ibitego%', 
      '%umupira%', '%football%', '%soccer%', '%police fc%', '%apr fc%', 
      '%rayon%', '%kiyovu%', '%perezida%', '%yasize%', '%yabaye%',
      '%imyidagaduro%', '%urukino%', '%concert%', '%ikiganiro%',
      '%interview%', '%urupfu%', '%intwaro%', '%amakuru%', '%politics%',
      '%ibyamamare%', '%inkuru%', '%yibye%', '%yafashse%', '%yagiye%',
      '%yashatse%', '%musicals%', '%politiki%', '%imikino%',
      '%umunyamabanga%', '%umukuru%', '%yashyinguwe%', '%yashizweho%',
      '%abakinnyi%', '%shampiyona%', '%igikombe%', '%match%', '%goals%', '%score%'
    ])
    OR lower(organization) LIKE ANY(ARRAY[
      '%amafoto%', '%foto%', '%intsinzi%', '%yanyagiwe%', '%ibitego%', 
      '%umupira%', '%football%', '%soccer%', '%police fc%', '%apr fc%'
    ])
  )
ORDER BY first_seen_at DESC
LIMIT 50;

-- Step 3: Also check for articles NOT from the amasoko category by checking URL patterns
-- (News articles have different URL structures)
SELECT 
  count(*) as suspicious_urls,
  'Articles not matching tender URL patterns' as description
FROM seen_tenders
WHERE source = 'ImvahoNshya'
  AND url NOT LIKE '%/category/amatangazo/amasoko/%'
  AND url NOT LIKE '%isoko%'
  AND url NOT LIKE '%tender%';

-- Step 4: Preview these suspicious URL articles
SELECT 
  id,
  title,
  organization,
  url,
  first_seen_at
FROM seen_tenders
WHERE source = 'ImvahoNshya'
  AND url NOT LIKE '%/category/amatangazo/amasoko/%'
  AND url NOT LIKE '%isoko%'
  AND url NOT LIKE '%tender%'
ORDER BY first_seen_at DESC
LIMIT 50;

-- Step 5: DELETE news articles with news keywords
-- UNCOMMENT THE LINES BELOW TO EXECUTE THE DELETION
/*
DELETE FROM seen_tenders
WHERE source = 'ImvahoNshya'
  AND (
    lower(title) LIKE ANY(ARRAY[
      '%amafoto%', '%foto%', '%intsinzi%', '%yanyagiwe%', '%yanyagiye%', '%ibitego%', 
      '%umupira%', '%football%', '%soccer%', '%police fc%', '%apr fc%', 
      '%rayon%', '%kiyovu%', '%musanze fc%', '%perezida%', '%yasize%', '%yabaye%',
      '%imyidagaduro%', '%urukino%', '%concert%', '%igitaramo%', '%ikiganiro%',
      '%interview%', '%urupfu%', '%intwaro%', '%amakuru%', '%politics%',
      '%ibyamamare%', '%inkuru%', '%yibye%', '%yafashse%', '%yafashwe%', '%yagiye%',
      '%yashatse%', '%musicals%', '%politiki%', '%imikino%', '%filimi%', '%film%',
      '%umunyamabanga%', '%umunyamakuru%', '%umukuru%', '%yashyinguwe%', '%yashizweho%',
      '%abakinnyi%', '%shampiyona%', '%igikombe%', '%match%', '%goals%', '%score%',
      '%comedy%', '%show%', '%rutonde%', '%kuzamuka%', '%yasezeranye%', '%yasezeye%',
      '%igihembo%', '%afcon%', '%fifa%', '%irushanwa%', '%sinema%', '%yahishuye%',
      '%winnie%', '%king saha%', '%irakangurira%', '%ibiti%', '%reg %'
    ])
    OR lower(organization) LIKE ANY(ARRAY[
      '%amafoto%', '%foto%', '%intsinzi%', '%yanyagiwe%', '%ibitego%', 
      '%umupira%', '%football%', '%soccer%', '%police fc%', '%apr fc%'
    ])
  );
*/

-- Step 6: DELETE articles with suspicious URLs (not from amasoko category)
-- UNCOMMENT THE LINES BELOW TO EXECUTE THE DELETION
/*
DELETE FROM seen_tenders
WHERE source = 'ImvahoNshya'
  AND url NOT LIKE '%/category/amatangazo/amasoko/%'
  AND url NOT LIKE '%isoko%'
  AND url NOT LIKE '%tender%'
  AND NOT EXISTS (
    -- Keep articles that have strong tender keywords despite odd URLs
    SELECT 1 WHERE 
      lower(title) LIKE ANY(ARRAY[
        '%tender%', '%isoko%', '%amasoko%', '%procurement%',
        '%marché%', '%appel%offres%', '%bid%', '%rfp%'
      ])
  );
*/

-- Step 7: Verify cleanup - check remaining ImvahoNshya records
SELECT 
  count(*) as remaining_imvaho_tenders,
  'Total ImvahoNshya tenders after cleanup' as description
FROM seen_tenders
WHERE source = 'ImvahoNshya';

-- Step 8: Sample remaining records to verify they look like real tenders
SELECT 
  title,
  organization,
  url,
  first_seen_at
FROM seen_tenders
WHERE source = 'ImvahoNshya'
ORDER BY first_seen_at DESC
LIMIT 20;
