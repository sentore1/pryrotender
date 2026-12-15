-- ═══════════════════════════════════════════════════════════════════
-- DEBUG: Supplier Directory - Check Current State
-- ═══════════════════════════════════════════════════════════════════
-- Run these queries in Supabase SQL Editor to diagnose issues

-- 1. Check if show_as_supplier column exists
SELECT column_name, data_type, column_default, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles'
  AND column_name IN ('show_as_supplier', 'supplier_categories');

-- 2. Check if supplier_categories column exists
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'profiles'
  AND column_name = 'supplier_categories';

-- 3. Count total users in system
SELECT 
  COUNT(*) as total_users,
  COUNT(CASE WHEN show_as_supplier = true THEN 1 END) as visible_suppliers,
  COUNT(CASE WHEN show_as_supplier = false THEN 1 END) as hidden_suppliers,
  COUNT(CASE WHEN show_as_supplier IS NULL THEN 1 END) as null_suppliers
FROM profiles;

-- 4. List all users with their visibility status
SELECT 
  id,
  company_name,
  email,
  show_as_supplier,
  supplier_categories,
  company_email,
  logo_url,
  created_at
FROM profiles
ORDER BY created_at DESC
LIMIT 20;

-- 5. Check if saved_suppliers table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'saved_suppliers';

-- 6. Check if target_user_id column exists in supplier_quote_requests
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'supplier_quote_requests'
  AND column_name = 'target_user_id';

-- 7. Sample query to see what supplier directory would show
-- (excluding a specific user - replace 'YOUR-USER-ID' with actual ID)
SELECT 
  id,
  company_name,
  company_email,
  logo_url,
  supplier_categories,
  company_bio,
  show_as_supplier
FROM profiles
WHERE id != 'YOUR-USER-ID'  -- Replace with your actual user ID
  AND show_as_supplier != false  -- NULL or true means visible
ORDER BY company_name;

-- 8. Check RLS policies on profiles table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'profiles';

-- ═══════════════════════════════════════════════════════════════════
-- QUICK FIXES
-- ═══════════════════════════════════════════════════════════════════

-- If columns don't exist, run the migration first:
-- Then run: supabase-supplier-directory-migration.sql

-- If you want to manually set all users to visible:
-- UPDATE profiles SET show_as_supplier = true WHERE show_as_supplier IS NULL;

-- If you want to test with fake data, create a test supplier:
-- INSERT INTO profiles (id, email, company_name, company_email, show_as_supplier, supplier_categories)
-- VALUES (
--   gen_random_uuid(),
--   'test@supplier.com',
--   'Test Supplier Co.',
--   'test@supplier.com',
--   true,
--   ARRAY['IT Equipment', 'Software']
-- );

