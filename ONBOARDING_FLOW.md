# Onboarding System - User Flow Diagram

## Visual Flow Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER COMPLETES TOUR GUIDE                   │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           ↓
                  ┌─────────────────┐
                  │  Check Profile  │
                  │  Completion     │
                  └────────┬────────┘
                           │
              ┌────────────┴────────────┐
              │                         │
              ↓                         ↓
    ┌──────────────────┐      ┌──────────────────┐
    │ Profile Complete │      │ Profile Missing  │
    │ onboarding_      │      │ Required Info    │
    │ completed=true   │      └────────┬─────────┘
    └──────────────────┘               │
                                       ↓
                            ┌──────────────────────┐
                            │  ONBOARDING MODAL    │
                            │  Opens after 1 sec   │
                            └──────────┬───────────┘
                                       │
                        ┌──────────────┼──────────────┐
                        │              │              │
                        ↓              ↓              ↓
            ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
            │   COMPANY    │  │  PROPOSAL    │  │NOTIFICATIONS │
            │   (Required) │→ │  (Required)  │→ │  (Required)  │
            └──────────────┘  └──────────────┘  └──────────────┘
                        │              │              │
                        └──────────────┼──────────────┘
                                       ↓
                        ┌──────────────────────────┐
                        │   Optional Steps         │
                        │   • Email Settings       │
                        │   • Categories           │
                        │   • Employees            │
                        │   • Pricing              │
                        │   • Suppliers            │
                        │   • Documents            │
                        └──────────┬───────────────┘
                                   │
                                   ↓
                        ┌──────────────────────────┐
                        │   User Action            │
                        └──────┬──────────┬────────┘
                               │          │
                        Complete │        │ Close/Skip
                               │          │
                               ↓          ↓
                    ┌──────────────┐  ┌──────────────────┐
                    │ Mark Complete│  │ Set dismissed    │
                    │ Hide all UI  │  │ dismissed=true   │
                    └──────────────┘  └────────┬─────────┘
                                               │
                            ┌──────────────────┴──────────────────┐
                            │                                     │
                            ↓                                     ↓
                 ┌────────────────────┐              ┌────────────────────┐
                 │ All Items Complete │              │ Items Incomplete   │
                 │ No Badge/Reminder  │              └──────────┬─────────┘
                 └────────────────────┘                         │
                                                                 │
                                            ┌────────────────────┴────────────────────┐
                                            │                                         │
                                            ↓                                         ↓
                                 ┌────────────────────┐                  ┌────────────────────┐
                                 │  NOTIFICATION      │                  │  REMINDER MODAL    │
                                 │  BADGE IN HEADER   │                  │  Bottom-Right      │
                                 │  (Persistent)      │                  │  (After 5 sec)     │
                                 └──────────┬─────────┘                  └──────────┬─────────┘
                                            │                                       │
                                            └───────────────┬───────────────────────┘
                                                            │
                                                            ↓
                                                ┌────────────────────┐
                                                │  User Clicks to    │
                                                │  Complete Item     │
                                                └──────────┬─────────┘
                                                           │
                                            ┌──────────────┴──────────────┐
                                            │                             │
                                            ↓                             ↓
                                 ┌────────────────────┐       ┌────────────────────┐
                                 │  Open Onboarding   │       │  Navigate to       │
                                 │  Modal at Step     │       │  Settings Tab      │
                                 └────────────────────┘       └────────────────────┘
```

## Component Interaction Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                           DASHBOARD                                     │
│                                                                         │
│  ┌────────────────────────────────────────────────────────────────┐   │
│  │                         HEADER                                  │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │   │
│  │  │   Logo       │  │  Search Bar  │  │ Notifications│        │   │
│  │  └──────────────┘  └──────────────┘  └──────┬───────┘        │   │
│  │                                               │                 │   │
│  │  ┌────────────────────────────────────────────┴──────────┐    │   │
│  │  │  OnboardingNotificationBadge                          │    │   │
│  │  │  • Shows incomplete count                             │    │   │
│  │  │  • Dropdown with details                              │    │   │
│  │  │  • Click to open modal/settings                       │    │   │
│  │  └───────────────────────────────────────────────────────┘    │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌────────────────────────────────────────────────────────────────┐   │
│  │                      MAIN CONTENT                               │   │
│  │  (Tender feed, filters, etc.)                                  │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────┐          │
│  │  OnboardingModal (Center overlay)                       │          │
│  │  ┌───────────────────────────────────────────────────┐  │          │
│  │  │  Progress: Step 1 of 9             [X]            │  │          │
│  │  ├───────────────────────────────────────────────────┤  │          │
│  │  │  [Company] [Proposal] [Notifications] [Email]...  │  │          │
│  │  ├───────────────────────────────────────────────────┤  │          │
│  │  │                                                    │  │          │
│  │  │  Form Content Here                                │  │          │
│  │  │                                                    │  │          │
│  │  ├───────────────────────────────────────────────────┤  │          │
│  │  │                        [Skip]  [Next →]           │  │          │
│  │  └───────────────────────────────────────────────────┘  │          │
│  └─────────────────────────────────────────────────────────┘          │
│                                                                         │
│                                                     ┌─────────────────┐ │
│                                                     │ Reminder Modal  │ │
│                                                     │ ┌─────────────┐ │ │
│                                                     │ │ Setup Items │ │ │
│                                                     │ │ • Company   │ │ │
│                                                     │ │ • Proposal  │ │ │
│                                                     │ │ [Complete]  │ │ │
│                                                     │ └─────────────┘ │ │
│                                                     │   [−] [X]       │ │
│                                                     └─────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

## State Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                        DATABASE STATE                            │
│                                                                  │
│  profiles table:                                                 │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ onboarding_completed: false                                │ │
│  │ onboarding_dismissed: false                                │ │
│  │ onboarding_dismissed_at: null                              │ │
│  │ last_reminder_shown_at: null                               │ │
│  │ company_name: null                                         │ │
│  │ company_email: null                                        │ │
│  │ proposal_length: null                                      │ │
│  │ notification_enabled: null                                 │ │
│  └────────────────────────────────────────────────────────────┘ │
└────────────────────────┬─────────────────────────────────────────┘
                         │
                         ↓
┌──────────────────────────────────────────────────────────────────┐
│                      FRONTEND STATE                              │
│                                                                  │
│  Dashboard Component:                                            │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ userId: 'user-123'                                         │ │
│  │ showOnboarding: true                                       │ │
│  │ showOnboardingReminder: false                              │ │
│  │ onboardingIncompleteItems: [                               │ │
│  │   { type: 'company', label: 'Company Information' },       │ │
│  │   { type: 'proposal', label: 'Proposal Settings' },        │ │
│  │   { type: 'notifications', label: 'Notifications' }        │ │
│  │ ]                                                          │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  OnboardingModal:                                                │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ currentStep: 'company'                                     │ │
│  │ progress: { company_completed: false, ... }                │ │
│  │ companyName: ''                                            │ │
│  │ companyEmail: ''                                           │ │
│  │ ...form fields...                                          │ │
│  └────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

## Decision Tree

```
User lands on dashboard
        │
        ↓
Is user authenticated?
        │
  ┌─────┴─────┐
  NO          YES
  │            │
  ↓            ↓
Redirect    Load profile
to login         │
                 ↓
        onboarding_completed?
                 │
           ┌─────┴─────┐
           YES         NO
           │            │
           ↓            ↓
     Show normal   onboarding_dismissed?
     dashboard          │
                  ┌─────┴─────┐
                  YES         NO
                  │            │
                  ↓            ↓
           Has incomplete?  Show modal
                  │         after 1s
            ┌─────┴─────┐
            NO          YES
            │            │
            ↓            ↓
       Hide all    Show badge +
       onboarding  reminder (5s)
```

## Data Flow: Completing a Step

```
1. User fills form
        ↓
2. User clicks "Next"
        ↓
3. Frontend validation
        ↓
4. Call supabase.update()
        ↓
5. Update profiles table
        ↓
6. Update local state
        ↓
7. Mark step as completed
        ↓
8. Update progress bar
        ↓
9. Remove from incomplete list
        ↓
10. Update badge count
        ↓
11. Move to next step
        ↓
12. If all complete:
    - Set onboarding_completed = true
    - Hide all onboarding UI
```

## Timeline: New User Experience

```
Time    Event
─────────────────────────────────────────────────────────────
0:00    User completes tour guide
        │
0:01    Dashboard loads
        │
0:02    Onboarding modal appears
        │
0:05    User fills company info
        │
0:08    User fills proposal settings
        │
0:10    User fills notifications
        │
0:11    User closes modal (skips optional steps)
        │
        → onboarding_dismissed = true
        → Badge shows: 6 incomplete items
        │
0:16    Reminder modal appears (bottom-right)
        │
0:20    User minimizes reminder
        │
        → Compact button shows in corner
        │
0:30    User clicks badge
        │
        → Dropdown shows incomplete items
        │
0:32    User clicks "Pricing Catalogue"
        │
        → Navigate to /settings?tab=pricing
        │
0:45    User adds pricing items
        │
        → Badge updates: 5 incomplete items
        │
...     User completes remaining items over time
        │
1:30    All items complete
        │
        → onboarding_completed = true
        → Badge disappears
        → Reminder disappears
```

## Integration Points

```
┌──────────────────────────────────────────────────────────┐
│                   External Systems                       │
└───────────────────┬──────────────────────────────────────┘
                    │
    ┌───────────────┼───────────────┐
    │               │               │
    ↓               ↓               ↓
┌─────────┐  ┌──────────┐  ┌─────────────┐
│Supabase │  │Next.js   │  │Lucide Icons │
│Database │  │Router    │  │Library      │
└────┬────┘  └────┬─────┘  └──────┬──────┘
     │            │               │
     └────────────┼───────────────┘
                  │
                  ↓
       ┌──────────────────────┐
       │  Onboarding System   │
       │                      │
       │  • OnboardingModal   │
       │  • ReminderModal     │
       │  • NotificationBadge │
       └──────────┬───────────┘
                  │
    ┌─────────────┼─────────────┐
    │             │             │
    ↓             ↓             ↓
┌─────────┐  ┌─────────┐  ┌──────────┐
│Dashboard│  │Settings │  │API       │
│Page     │  │Page     │  │Routes    │
└─────────┘  └─────────┘  └──────────┘
```

---

## Quick Reference Legend

```
Symbol  Meaning
──────  ────────────────────────────
  │     Flow continues
  ↓     Direction of flow
  →     Action or result
  ┌─┐   Component or state
  [X]   User action
  •     List item
```
