# Onboarding System - Setup Instructions

## Quick Start

Follow these steps to get the onboarding system running:

### 1. Database Migration

Run the SQL migration to add onboarding tracking fields:

```bash
# Connect to your Supabase project
# Run the migration file
psql -h your-db-host -U postgres -d postgres -f supabase-onboarding-migration.sql
```

Or use the Supabase dashboard:
1. Go to SQL Editor
2. Copy contents of `supabase-onboarding-migration.sql`
3. Execute the query

### 2. Verify Components

Ensure these files are created:
- ✅ `components/OnboardingModal.tsx`
- ✅ `components/OnboardingReminderModal.tsx`
- ✅ `components/OnboardingNotificationBadge.tsx`

### 3. Install Dependencies (if needed)

The components use Lucide icons:
```bash
npm install lucide-react
# or
yarn add lucide-react
```

### 4. Test the System

1. **Create a new test user** (or use existing user with incomplete profile)

2. **Clear onboarding flags** (for testing):
```sql
UPDATE profiles 
SET onboarding_completed = FALSE, 
    onboarding_dismissed = FALSE 
WHERE id = 'your-user-id';
```

3. **Login and navigate to dashboard**
   - Onboarding modal should appear after 1 second
   - Complete the required steps
   - Close modal to test reminder

4. **Check reminder appearance**
   - Reminder should appear after 5 seconds
   - Try minimizing and dismissing

5. **Verify notification badge**
   - Badge should show in header with count
   - Click to see dropdown with details

## Configuration Options

### Adjust Onboarding Trigger Timing

In `app/dashboard/page.tsx`, find:
```typescript
setTimeout(() => setShowOnboarding(true), 1000);
```
Change `1000` to desired milliseconds.

### Adjust Reminder Timing

In `components/OnboardingReminderModal.tsx`, find:
```typescript
setTimeout(() => {
  setIsVisible(true);
}, 5000);
```
Change `5000` to desired milliseconds.

### Customize Step Requirements

In `components/OnboardingModal.tsx`, modify `stepConfig`:
```typescript
const stepConfig = {
  'step-name': {
    title: 'Step Title',
    icon: <Icon />,
    description: 'Description',
    required: true, // Change to false for optional
    field: 'field_name_completed'
  }
};
```

## Integration Checklist

- [x] Database migration executed
- [x] Components created
- [x] Dashboard updated with imports
- [x] Settings page handles tab parameter
- [x] CSS animations added
- [x] User state management implemented
- [x] Event handlers configured

## Testing Checklist

### New User Flow
- [ ] Onboarding modal appears automatically
- [ ] Can navigate between steps
- [ ] Can save required information
- [ ] Can skip optional steps
- [ ] Progress bar updates correctly
- [ ] Can close modal at any time

### Returning User Flow
- [ ] Badge shows incomplete count
- [ ] Badge dropdown displays correctly
- [ ] Can click items to open modal/settings
- [ ] Progress bar shows accurate percentage
- [ ] Completed items show green checkmark

### Reminder Modal
- [ ] Appears after 5 seconds
- [ ] Shows incomplete items
- [ ] Can minimize to button
- [ ] Can dismiss completely
- [ ] Timestamp tracked in database

### Navigation
- [ ] Can open onboarding from badge
- [ ] Can navigate to settings with tab parameter
- [ ] Settings opens correct tab
- [ ] Can return to dashboard

### Edge Cases
- [ ] Works with no incomplete items
- [ ] Works with all incomplete items
- [ ] Handles missing user data gracefully
- [ ] Updates in real-time as items completed
- [ ] Database updates persist correctly

## Common Issues & Solutions

### Issue: Modal Not Appearing
**Solution:** Check these conditions:
- User is authenticated
- `onboarding_completed` is `FALSE`
- `onboarding_dismissed` is `FALSE`
- Dashboard component mounted properly

### Issue: Badge Shows Wrong Count
**Solution:** 
- Refresh browser
- Check database queries complete
- Verify incomplete items calculation logic
- Check for console errors

### Issue: Settings Tab Not Switching
**Solution:**
- Verify query parameter in URL
- Check tab name matches exactly
- Ensure useSearchParams working
- Check for navigation errors

### Issue: Reminder Always Appears
**Solution:**
- Verify dismiss handler updates database
- Check `last_reminder_shown_at` timestamp
- Clear browser cache/storage

## Performance Considerations

1. **Lazy Loading**: Components only render when needed
2. **Conditional Queries**: Data only fetched when relevant
3. **State Management**: Minimal re-renders with proper dependencies
4. **Database Indexes**: Added for onboarding status fields

## Security Notes

- All database operations use Supabase RLS policies
- User can only update their own profile
- No sensitive data exposed in client state
- Query parameters validated before use

## Maintenance

### Regular Tasks
1. Monitor completion rates via analytics
2. Review user feedback on onboarding flow
3. Update step content as features change
4. Test with new user accounts periodically

### When Adding Features
1. Update onboarding steps if applicable
2. Add to incomplete items check if relevant
3. Update documentation
4. Test integration with existing flow

## Deployment Notes

Before deploying to production:

1. **Test thoroughly** with different user scenarios
2. **Backup database** before running migration
3. **Review RLS policies** for new columns
4. **Monitor logs** for errors after deployment
5. **Prepare rollback plan** if needed

## Support & Documentation

- Full documentation: `ONBOARDING_SYSTEM.md`
- Component source code has inline comments
- Database schema documented in migration file
- UI/UX follows existing PryroTender patterns

## Success Metrics

Track these metrics to measure onboarding effectiveness:

- **Completion Rate**: % of users who complete all required steps
- **Time to Complete**: Average time to finish onboarding
- **Drop-off Points**: Which steps users abandon most
- **Return Rate**: % of users who complete after dismissing
- **Feature Adoption**: % of users who complete optional steps

---

## Quick Reference

### Key Files
```
components/
├── OnboardingModal.tsx           # Main onboarding flow
├── OnboardingReminderModal.tsx   # Bottom-right reminder
└── OnboardingNotificationBadge.tsx  # Header notification

app/
├── dashboard/page.tsx            # Integration point
├── settings/page.tsx             # Tab handling
└── globals.css                   # Animations

supabase-onboarding-migration.sql # Database changes
ONBOARDING_SYSTEM.md             # Full documentation
```

### Database Fields
```sql
profiles table:
- onboarding_completed: BOOLEAN
- onboarding_dismissed: BOOLEAN  
- onboarding_dismissed_at: TIMESTAMPTZ
- last_reminder_shown_at: TIMESTAMPTZ
```

### Entry Points
1. **Automatic**: Modal on first dashboard visit
2. **Badge**: Header notification icon (persistent)
3. **Reminder**: Bottom-right modal (5s delay)
4. **Direct**: `/settings?tab=company` (URL parameter)

---

**Need help?** Review the full documentation in `ONBOARDING_SYSTEM.md`
