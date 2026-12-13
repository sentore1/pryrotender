-- Migration: Add onboarding tracking fields to profiles table

-- Add onboarding completion tracking
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS onboarding_dismissed BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS onboarding_dismissed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS last_reminder_shown_at TIMESTAMPTZ;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_onboarding_completed ON profiles(onboarding_completed);
CREATE INDEX IF NOT EXISTS idx_profiles_onboarding_dismissed ON profiles(onboarding_dismissed);

-- Set default values for existing users who have already filled some data
-- Check if user has company info, proposal settings, and notification preferences
UPDATE profiles
SET onboarding_completed = TRUE
WHERE company_name IS NOT NULL 
  AND company_email IS NOT NULL
  AND proposal_length IS NOT NULL
  AND onboarding_completed = FALSE
  AND EXISTS (
    SELECT 1 FROM notification_preferences 
    WHERE notification_preferences.user_id = profiles.id
  );

-- Comment the columns
COMMENT ON COLUMN profiles.onboarding_completed IS 'Whether user has completed the initial onboarding flow';
COMMENT ON COLUMN profiles.onboarding_dismissed IS 'Whether user has dismissed the onboarding reminders';
COMMENT ON COLUMN profiles.onboarding_dismissed_at IS 'When the user dismissed onboarding reminders';
COMMENT ON COLUMN profiles.last_reminder_shown_at IS 'Last time the onboarding reminder was shown';
