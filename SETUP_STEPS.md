# 🚀 Supplier Directory - Setup Steps

## Why You're Seeing "No suppliers found"

The supplier directory is showing 0 suppliers because:
1. The database columns (`show_as_supplier`, `supplier_categories`) don't exist yet
2. You haven't run the migration SQL yet

## ✅ Step-by-Step Setup

### Step 1: Run the Migration

1. Open your **Supabase Dashboard**
2. Go to **SQL Editor**
3. Open the file: `supabase-supplier-directory-migration.sql`
4. Copy **ALL the SQL code**
5. Paste it into the SQL Editor
6. Click **"Run"** or press `Ctrl+Enter`

You should see: `Success. No rows returned`

### Step 2: Verify Migration Worked

Run this query in SQL Editor:

```sql
-- Check if columns were created
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'profiles'
  AND column_name IN ('show_as_supplier', 'supplier_categories');
```

You should see **2 rows** returned:
- `show_as_supplier` - boolean - true
- `supplier_categories` - ARRAY - '{}'

### Step 3: Check Your Users

Run this query to see all users:

```sql
SELECT 
  id,
  company_name,
  email,
  show_as_supplier,
  supplier_categories
FROM profiles
ORDER BY created_at DESC;
```

**What you should see:**
- Multiple rows (your users)
- `show_as_supplier` column showing `true` for new users
- Existing users might have `NULL` (which is treated as visible)

### Step 4: Refresh the Supplier Directory Page

1. Go to: `http://localhost:3000/dashboard/supplier-directory`
2. Press `Ctrl+Shift+R` (hard refresh)
3. You should now see other users in the directory (not yourself)

---

## 🔍 Troubleshooting

### Still seeing "No suppliers found"?

**Possible Causes:**

#### 1️⃣ You're the only user in the system
The directory **excludes yourself** from the list. If you're the only user, it will be empty.

**Solution:** Create a test user or wait for real users to sign up.

**Quick test:** Create a dummy supplier account:
```sql
INSERT INTO auth.users (id, email)
VALUES (gen_random_uuid(), 'test-supplier@example.com')
RETURNING id;

-- Note the returned ID, then:
INSERT INTO profiles (id, email, company_name, company_email, show_as_supplier, supplier_categories)
VALUES (
  'PASTE-ID-FROM-ABOVE',
  'test-supplier@example.com',
  'Test Supplier Company',
  'contact@testsupplier.com',
  true,
  ARRAY['IT Equipment', 'Office Supplies']
);
```

#### 2️⃣ Migration didn't run properly

**Check:**
```sql
-- This should return 2 rows
SELECT column_name 
FROM information_schema.columns
WHERE table_name = 'profiles'
  AND column_name IN ('show_as_supplier', 'supplier_categories');
```

**If it returns 0 rows:** The migration didn't run. Go back to Step 1.

#### 3️⃣ All users have show_as_supplier = false

**Check:**
```sql
SELECT 
  COUNT(*) as total,
  COUNT(CASE WHEN show_as_supplier = true THEN 1 END) as visible,
  COUNT(CASE WHEN show_as_supplier = false THEN 1 END) as hidden,
  COUNT(CASE WHEN show_as_supplier IS NULL THEN 1 END) as null_value
FROM profiles;
```

**If all are false:** Manually set them to true:
```sql
UPDATE profiles 
SET show_as_supplier = true 
WHERE show_as_supplier = false OR show_as_supplier IS NULL;
```

#### 4️⃣ RLS (Row Level Security) blocking access

The supplier directory doesn't need RLS for reading public profiles. Check if there's a policy blocking SELECT:

```sql
-- See current policies
SELECT policyname, cmd, qual
FROM pg_policies
WHERE tablename = 'profiles';
```

If there's a restrictive SELECT policy, you might need to add:
```sql
-- Allow everyone to read public supplier profiles
CREATE POLICY "Anyone can view supplier profiles"
ON profiles FOR SELECT
USING (show_as_supplier = true);
```

---

## 📊 Expected Behavior After Setup

### Supplier Directory (`/dashboard/supplier-directory`)
- ✅ Shows all users except yourself
- ✅ Users with `show_as_supplier = true` or `NULL` are visible
- ✅ Users with `show_as_supplier = false` are hidden
- ✅ Can search and filter by category
- ✅ Can save suppliers (star icon)
- ✅ Can send quote requests

### Settings (`/settings?tab=subscription`)
- ✅ "Supplier Profile Visibility" section appears
- ✅ Toggle defaults to ON for new users
- ✅ Can add supplier categories
- ✅ Changes save immediately

### Supplier Quotes (`/dashboard/supplier-quotes`)
- ✅ Has "Sent" and "Received" tabs
- ✅ Badge shows count of received pending requests
- ✅ Can respond to received quotes

---

## 🧪 Testing with Multiple Users

To properly test, you need **at least 2 user accounts**:

### Method 1: Use Incognito Window
1. Open your app in a regular browser window (User A - logged in)
2. Open an incognito window (User B - create new account)
3. As User B: Enable "Show my profile" in settings
4. As User A: Refresh supplier directory → should see User B
5. As User A: Send a quote request to User B
6. As User B: Go to Supplier Quotes → Received tab → see the request

### Method 2: Create Test Account via SQL
```sql
-- Get your auth secret from Supabase Settings → API
-- Then create user via Supabase Auth Dashboard (Users → Add User)
-- Or use the signup endpoint
```

---

## 🎯 Quick Validation Checklist

Run these in order:

```sql
-- 1. Columns exist?
SELECT COUNT(*) FROM information_schema.columns 
WHERE table_name = 'profiles' 
  AND column_name IN ('show_as_supplier', 'supplier_categories');
-- Expected: 2

-- 2. saved_suppliers table exists?
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_name = 'saved_suppliers';
-- Expected: 1

-- 3. target_user_id column exists?
SELECT COUNT(*) FROM information_schema.columns 
WHERE table_name = 'supplier_quote_requests' 
  AND column_name = 'target_user_id';
-- Expected: 1

-- 4. How many visible suppliers?
SELECT COUNT(*) FROM profiles 
WHERE show_as_supplier != false;
-- Expected: At least 1 (your account)

-- 5. Total users?
SELECT COUNT(*) FROM profiles;
-- Expected: At least 1
```

---

## 💡 Pro Tips

1. **Default Visibility**: New users are visible by default (`show_as_supplier = true`)
2. **Self-Exclusion**: You never see yourself in the directory
3. **NULL = Visible**: If `show_as_supplier` is NULL, user is treated as visible
4. **Categories Optional**: Suppliers can be visible without categories
5. **Saved Suppliers**: The star icon saves suppliers to your personal list

---

## 📞 Still Having Issues?

Run the debug script:
```bash
# File: debug-supplier-directory.sql
```

This will show you:
- Column existence
- User counts
- Visibility status
- Sample data
- RLS policies

Then check the browser console (F12) for JavaScript errors.

---

## ✅ Success Indicators

You'll know it's working when:
1. ✅ Supplier directory shows at least one other user
2. ✅ Star icon saves/unsaves suppliers
3. ✅ Quote request modal opens and sends
4. ✅ Recipient sees request in "Received" tab
5. ✅ Settings visibility toggle works
6. ✅ No console errors

**Next:** Share the platform with colleagues to populate the supplier directory! 🚀
