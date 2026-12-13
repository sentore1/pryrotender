# Onboarding System - Fixes Applied

## Issue: `notification_enabled` Column Not Found

### Problem
The initial implementation assumed notification settings were stored in the `profiles` table with a `notification_enabled` column. However, the actual schema uses a separate `notification_preferences` table.

### Error Message
```
ERROR: 42703: column "notification_enabled" does not exist
LINE 20: AND notification_enabled IS NOT NULL
```

### Root Cause
Notifications are stored in a separate table (`notification_preferences`) with the following structure:
```sql
create table notification_preferences (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade unique,
  enabled boolean default true,
  frequency text default 'daily',
  keywords text[],
  categories text[],
  notification_email text,
  extra_emails text[]
);
```

## Fixes Applied

### 1. Database Migration (`supabase-onboarding-migration.sql`)

**Before:**
```sql
UPDATE profiles
SET onboarding_completed = TRUE
WHERE company_name IS NOT NULL 
  AND company_email IS NOT NULL
  AND proposal_length IS NOT NULL
  AND notification_enabled IS NOT NULL  -- ❌ Column doesn't exist
  AND onboarding_completed = FALSE;
```

**After:**
```sql
UPDATE profiles
SET onboarding_completed = TRUE
WHERE company_name IS NOT NULL 
  AND company_email IS NOT NULL
  AND proposal_length IS NOT NULL
  AND onboarding_completed = FALSE
  AND EXISTS (
    SELECT 1 FROM notification_preferences 
    WHERE notification_preferences.user_id = profiles.id
  );  -- ✅ Check separate table
```

### 2. OnboardingModal Component

**Changes:**
- Load notification settings from `notification_preferences` table
- Save to `notification_preferences` table (not `profiles`)
- Handle case where no preferences exist yet (insert vs update)

**Key Code:**
```typescript
// Check notification preferences
const { data: notifPrefs } = await supabase
  .from('notification_preferences')
  .select('*')
  .eq('user_id', userId)
  .single();

if (notifPrefs) {
  newProgress.notifications_completed = true;
  setNotificationsEnabled(notifPrefs.enabled !== false);
  setNotificationFrequency(notifPrefs.frequency || 'daily');
  setNotificationEmail(notifPrefs.notification_email || profile.email || '');
  setSelectedCategories(notifPrefs.categories || []);
}

// When saving:
case 'notifications':
  const { data: existingNotif } = await supabase
    .from('notification_preferences')
    .select('id')
    .eq('user_id', userId)
    .single();

  if (existingNotif) {
    // Update existing
    await supabase.from('notification_preferences').update({...}).eq('user_id', userId);
  } else {
    // Create new
    await supabase.from('notification_preferences').insert({...});
  }
  break;
```

### 3. OnboardingNotificationBadge Component

**Before:**
```typescript
completed: profile.notification_enabled !== null  // ❌ Wrong field
```

**After:**
```typescript
// Check notification preferences separately
const { data: notifPrefs } = await supabase
  .from('notification_preferences')
  .select('id')
  .eq('user_id', userId)
  .single();

completed: !!notifPrefs  // ✅ Check separate table
```

### 4. Dashboard Page

**Before:**
```typescript
const hasNotificationSettings = data.notification_enabled !== null;  // ❌ Wrong field
```

**After:**
```typescript
// Check notification preferences separately
supabase.from('notification_preferences')
  .select('id')
  .eq('user_id', user.id)
  .single()
  .then(({ data: notifPrefs }) => {
    const hasNotificationSettings = !!notifPrefs;  // ✅ Check separate table
    // ... rest of logic
  });
```

## Testing the Fix

### 1. Run Updated Migration

```bash
# Execute the corrected migration
psql -h your-db-host -U postgres -d postgres -f supabase-onboarding-migration.sql
```

Or via Supabase SQL Editor:
1. Open SQL Editor in Supabase Dashboard
2. Copy contents of `supabase-onboarding-migration.sql`
3. Run the query
4. Verify no errors

### 2. Verify Database Changes

```sql
-- Check new columns exist
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
  AND column_name IN ('onboarding_completed', 'onboarding_dismissed', 
                      'onboarding_dismissed_at', 'last_reminder_shown_at');

-- Check existing users marked as complete
SELECT id, company_name, onboarding_completed 
FROM profiles 
WHERE onboarding_completed = TRUE;
```

### 3. Test Onboarding Flow

1. **Create test user** or reset existing:
```sql
UPDATE profiles 
SET onboarding_completed = FALSE, 
    onboarding_dismissed = FALSE 
WHERE id = 'test-user-id';

-- Optional: Clear notification preferences for full test
DELETE FROM notification_preferences WHERE user_id = 'test-user-id';
```

2. **Login and verify**:
   - Modal appears after 1 second ✅
   - Company step saves correctly ✅
   - Proposal step saves correctly ✅
   - Notifications step saves to `notification_preferences` table ✅
   - Badge shows correct incomplete count ✅
   - Reminder appears after 5 seconds ✅

3. **Check database after each step**:
```sql
-- Check notification preferences created
SELECT * FROM notification_preferences WHERE user_id = 'test-user-id';

-- Check onboarding status
SELECT onboarding_completed, onboarding_dismissed 
FROM profiles 
WHERE id = 'test-user-id';
```

## Schema Reference

### Tables Involved

#### `profiles` (main user profile)
```sql
-- Existing columns used:
company_name TEXT
company_email TEXT
company_phone TEXT
proposal_length TEXT
email_provider TEXT
sender_name TEXT
show_as_supplier BOOLEAN

-- New columns added:
onboarding_completed BOOLEAN DEFAULT FALSE
onboarding_dismissed BOOLEAN DEFAULT FALSE
onboarding_dismissed_at TIMESTAMPTZ
last_reminder_shown_at TIMESTAMPTZ
```

#### `notification_preferences` (separate table)
```sql
id UUID PRIMARY KEY
user_id UUID REFERENCES profiles(id) UNIQUE
enabled BOOLEAN DEFAULT TRUE
frequency TEXT DEFAULT 'daily'
keywords TEXT[]
categories TEXT[]
notification_email TEXT
extra_emails TEXT[]
```

#### Related tables checked for completion:
- `employees` - Has user added team members?
- `pricing_items` - Has user added pricing catalogue?
- `company_documents` - Has user uploaded documents?

## Prevention

To avoid similar issues in the future:

1. **Always check actual schema** before implementing features
2. **Review existing migrations** to understand data structure
3. **Test queries** in SQL editor before adding to code
4. **Use TypeScript types** that match database schema
5. **Document table relationships** in schema files

## Rollback Plan

If you need to rollback the changes:

```sql
-- Remove new columns
ALTER TABLE profiles 
DROP COLUMN IF EXISTS onboarding_completed,
DROP COLUMN IF EXISTS onboarding_dismissed,
DROP COLUMN IF EXISTS onboarding_dismissed_at,
DROP COLUMN IF EXISTS last_reminder_shown_at;

-- Remove indexes
DROP INDEX IF EXISTS idx_profiles_onboarding_completed;
DROP INDEX IF EXISTS idx_profiles_onboarding_dismissed;
```

## Related Files Changed

✅ `supabase-onboarding-migration.sql` - Fixed UPDATE query
✅ `components/OnboardingModal.tsx` - Use notification_preferences table
✅ `components/OnboardingNotificationBadge.tsx` - Query correct table
✅ `app/dashboard/page.tsx` - Check notification_preferences separately

## Status

✅ **Issue Resolved** - All components now correctly reference `notification_preferences` table
✅ **Migration Updated** - SQL query fixed to use EXISTS check
✅ **Testing Required** - Run through complete onboarding flow to verify

---

**Last Updated:** December 13, 2026
**Issue:** Column reference error in migration
**Resolution:** Use separate notification_preferences table instead of profiles columns
