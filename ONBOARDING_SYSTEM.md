# Onboarding System Documentation

## Overview

The PryroTender onboarding system provides a guided, multi-step setup experience for new users after they complete the tour guide. It helps users configure essential settings and informs them about incomplete setup items through multiple interfaces.

## Features

### 1. **Multi-Step Onboarding Modal**
- Appears automatically after tour guide completion for new users
- Guides users through essential setup steps:
  - ✅ **Company Information** (Required)
  - ✅ **Proposal Settings** (Required)
  - ✅ **Notifications** (Required)
  - ⚙️ **Email Settings** (Optional)
  - ⚙️ **Sidebar Categories** (Optional)
  - ⚙️ **Employees** (Optional)
  - ⚙️ **Pricing Catalogue** (Optional)
  - ⚙️ **Suppliers** (Optional)
  - ⚙️ **Documents** (Optional)

### 2. **Notification Badge**
- Located in the dashboard header next to the bell icon
- Shows count of incomplete setup items
- Dropdown displays:
  - Progress bar
  - List of completed/incomplete items
  - Required vs optional indicators
  - Direct links to complete each item

### 3. **Bottom-Right Reminder Modal**
- Appears 5 seconds after dashboard load
- Minimizable to a floating button
- Shows incomplete items with direct action links
- Can be dismissed (tracked via database)

## Components

### `OnboardingModal.tsx`
Main modal component with multi-step form flow.

**Props:**
- `userId: string` - User ID
- `isOpen: boolean` - Modal visibility
- `onClose: () => void` - Close handler
- `initialStep?: OnboardingStep` - Start at specific step

**Features:**
- Form validation for required fields
- Progress tracking
- Skip functionality for optional steps
- Direct navigation to settings for complex sections

### `OnboardingNotificationBadge.tsx`
Header notification badge showing incomplete items.

**Props:**
- `userId: string` - User ID
- `onOpenOnboarding: (step?: string) => void` - Open modal handler
- `onGoToSettings: (tab: string) => void` - Navigate to settings

**Features:**
- Real-time progress tracking
- Color-coded completion status
- Dropdown with item details
- Direct action buttons

### `OnboardingReminderModal.tsx`
Bottom-right floating reminder.

**Props:**
- `incompleteItems: Array<{type, label}>` - Incomplete items
- `onDismiss: () => void` - Dismiss handler
- `onOpenOnboarding: (step?: string) => void` - Open modal
- `onGoToSettings: (tab: string) => void` - Navigate to settings

**Features:**
- Auto-show after 5 seconds
- Minimizable to compact button
- Dismissible with timestamp tracking
- Action buttons for each incomplete item

## Database Schema

### New Columns in `profiles` table

```sql
-- Onboarding tracking fields
onboarding_completed: BOOLEAN DEFAULT FALSE
onboarding_dismissed: BOOLEAN DEFAULT FALSE
onboarding_dismissed_at: TIMESTAMPTZ
last_reminder_shown_at: TIMESTAMPTZ
```

### Migration File
Run `supabase-onboarding-migration.sql` to add required columns.

## Integration

### Dashboard Integration (`app/dashboard/page.tsx`)

```typescript
// 1. Import components
import OnboardingModal from '@/components/OnboardingModal';
import OnboardingReminderModal from '@/components/OnboardingReminderModal';
import OnboardingNotificationBadge from '@/components/OnboardingNotificationBadge';

// 2. Add state
const [userId, setUserId] = useState('');
const [showOnboarding, setShowOnboarding] = useState(false);
const [onboardingStep, setOnboardingStep] = useState<string | undefined>();
const [showOnboardingReminder, setShowOnboardingReminder] = useState(false);
const [onboardingIncompleteItems, setOnboardingIncompleteItems] = useState([]);

// 3. Load user profile and check onboarding status
useEffect(() => {
  // Check if user should see onboarding
  // Show modal if not completed and not dismissed
  // Build incomplete items list
  // Show reminder if dismissed but incomplete
}, []);

// 4. Add handlers
const handleOnboardingClose = async () => {
  // Update dismissed flag in database
  // Show reminder if items incomplete
};

// 5. Render components
<OnboardingNotificationBadge userId={userId} ... />
<OnboardingModal userId={userId} ... />
<OnboardingReminderModal incompleteItems={items} ... />
```

### Settings Page Integration (`app/settings/page.tsx`)

```typescript
// 1. Import useSearchParams
import { useSearchParams } from 'next/navigation';

// 2. Get search params
const searchParams = useSearchParams();

// 3. Handle tab query parameter
useEffect(() => {
  const tabParam = searchParams.get('tab');
  if (tabParam && validTabs.includes(tabParam)) {
    setTab(tabParam);
  }
}, [searchParams]);
```

## User Flow

### First-Time User Journey

1. **User completes tour guide**
   - Onboarding modal appears automatically

2. **User goes through onboarding steps**
   - Fills required information (company, proposal, notifications)
   - Can skip optional items
   - Direct links to settings for complex sections

3. **User closes modal**
   - `onboarding_dismissed` set to `true`
   - If incomplete items exist, reminder scheduled

4. **Reminder appears (5 seconds after dashboard load)**
   - User can:
     - Complete items directly
     - Dismiss reminder
     - Minimize to compact button

5. **Badge shows in header**
   - Persistent indicator until all items complete
   - Quick access to completion status

### Returning User

1. **User logs in**
   - System checks `onboarding_completed` status
   - If incomplete:
     - Badge shows in header
     - Reminder may appear (if not recently dismissed)

2. **User clicks badge or reminder**
   - Direct navigation to specific setup section
   - Either opens modal or goes to settings page

3. **User completes remaining items**
   - Badge updates in real-time
   - Reminder disappears when all complete
   - `onboarding_completed` set to `true`

## Styling & Animations

### CSS Classes (in `app/globals.css`)

```css
/* Slide in from right animation */
.animate-slide-in-right {
  animation: slide-in-right 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

/* Scale in animation */
.animate-scale-in {
  animation: scale-in 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
```

### Color Scheme
- **Blue gradient**: Primary actions, progress
- **Green**: Completed items
- **Red**: Required incomplete items
- **Amber**: Optional incomplete items

## API Integration

### Tracking Onboarding Status

```typescript
// Mark onboarding as completed
await supabase
  .from('profiles')
  .update({ onboarding_completed: true })
  .eq('id', userId);

// Dismiss onboarding
await supabase
  .from('profiles')
  .update({ 
    onboarding_dismissed: true, 
    onboarding_dismissed_at: new Date().toISOString() 
  })
  .eq('id', userId);

// Update reminder shown timestamp
await supabase
  .from('profiles')
  .update({ last_reminder_shown_at: new Date().toISOString() })
  .eq('id', userId);
```

### Checking Completion Status

```typescript
// Check if section is complete
const isCompanyComplete = !!(profile.company_name && profile.company_email);
const isProposalComplete = !!profile.proposal_length;
const isNotificationsComplete = profile.notification_enabled !== null;

// Check external tables
const { data: employees } = await supabase
  .from('employees')
  .select('id')
  .eq('user_id', userId);
const hasEmployees = (employees?.length || 0) > 0;
```

## Customization

### Adding New Onboarding Steps

1. **Update step configuration** in `OnboardingModal.tsx`:
```typescript
const stepConfig = {
  'new-step': {
    title: 'New Step Title',
    icon: <IconComponent />,
    description: 'Description',
    required: false,
    field: 'new_step_completed'
  }
};
```

2. **Add step to steps array**:
```typescript
const steps = [..., 'new-step'];
```

3. **Implement step content**:
```typescript
{currentStep === 'new-step' && (
  <div>
    {/* Step form content */}
  </div>
)}
```

4. **Update save logic**:
```typescript
case 'new-step':
  updateData = {
    new_field: newValue
  };
  break;
```

### Customizing Reminder Timing

In `OnboardingReminderModal.tsx`:
```typescript
// Change delay (default: 5000ms = 5 seconds)
setTimeout(() => {
  setIsVisible(true);
}, 5000); // Change this value
```

## Best Practices

1. **Progressive Disclosure**
   - Only show onboarding to new users
   - Don't overwhelm with all features at once
   - Guide to settings for complex configurations

2. **Clear Visual Hierarchy**
   - Use consistent colors for status
   - Required vs optional indicators
   - Progress tracking

3. **Multiple Entry Points**
   - Modal for first-time setup
   - Badge for quick status check
   - Reminder for gentle nudges
   - Settings for detailed configuration

4. **Persistent but Non-Intrusive**
   - Badge always visible but subtle
   - Reminder can be minimized
   - Easy to dismiss or skip

5. **Context-Aware Navigation**
   - Direct links to relevant sections
   - Query parameter handling in settings
   - Preserve user's place in workflow

## Troubleshooting

### Modal Not Appearing
- Check `onboarding_completed` and `onboarding_dismissed` flags
- Verify user authentication
- Check browser console for errors

### Badge Not Updating
- Verify database queries complete
- Check useEffect dependencies
- Ensure supabase connection active

### Settings Tab Not Opening
- Verify query parameter spelling
- Check tab validation in settings page
- Ensure router.push includes correct path

## Future Enhancements

- [ ] Add onboarding analytics/tracking
- [ ] Implement step-specific tooltips
- [ ] Add "Watch tutorial" links for each step
- [ ] Support for custom onboarding flows per user role
- [ ] Integration with product tours/walkthroughs
- [ ] Email reminders for incomplete onboarding
- [ ] Onboarding completion rewards/gamification

## Support

For issues or questions:
1. Check this documentation
2. Review component source code
3. Test database migrations
4. Check browser console for errors
5. Verify user permissions and authentication
