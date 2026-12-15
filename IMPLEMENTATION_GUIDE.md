# Supplier Directory & Quote Request System - Quick Start Guide

## 🎯 What's New

Your platform now has a **complete supplier discovery and quote request system** where users can:
1. **Browse suppliers** in a public directory
2. **Save favorite suppliers** to their personal list
3. **Send quote requests** directly to other platform users
4. **Receive and respond** to quote requests from buyers
5. **Control visibility** - choose to be visible or hidden from the directory

---

## 🚀 Setup Instructions

### Step 1: Run the Database Migration

Open your Supabase SQL Editor and run:

```sql
-- File: supabase-supplier-directory-migration.sql
```

This creates:
- `target_user_id` column in `supplier_quote_requests`
- `saved_suppliers` table for user's saved supplier lists
- Updated RLS policies for security
- Sets all users visible by default

### Step 2: Verify Changes

After running the migration, verify:
```sql
-- Check if column exists
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'supplier_quote_requests' 
AND column_name = 'target_user_id';

-- Check if table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'saved_suppliers';
```

### Step 3: Test the Features

1. **Test Supplier Directory**:
   - Navigate to: `/dashboard/supplier-directory`
   - You should see other users (not yourself)
   - Try saving a supplier (click the star icon)
   - Try sending a quote request

2. **Test Quote Requests**:
   - Navigate to: `/dashboard/supplier-quotes`
   - Switch between "Sent" and "Received" tabs
   - Verify counts and badges appear correctly

3. **Test Visibility Settings**:
   - Go to: `/settings?tab=subscription`
   - Find "Supplier Profile Visibility" section
   - Toggle visibility on/off
   - Add supplier categories

---

## 📊 Feature Overview

### Supplier Directory (`/dashboard/supplier-directory`)

**What buyers can do:**
- Browse all visible suppliers on the platform
- Search by company name
- Filter by category
- Save suppliers to favorites (star icon)
- Send quote requests with custom item lists
- View supplier info (logo, bio, categories, email)

**UI Changes:**
- Added save/unsave button (star icon) on each supplier card
- Improved card design with hover effects
- Better quote request modal with item builder
- Success message explains that supplier will see it on their dashboard

### Supplier Quotes Page (`/dashboard/supplier-quotes`)

**New Tab System:**
- **Sent Tab**: Quote requests you've sent to suppliers
  - Track status (pending, submitted, accepted, rejected)
  - Send email/WhatsApp reminders
  - View and accept submitted quotes
  - Add accepted quotes to your pricing catalogue

- **Received Tab**: Quote requests others sent to you
  - See who requested quotes from you
  - Notification badges for pending requests
  - Quick "Respond" button to fill in prices
  - View your submission history

**Features:**
- Real-time status tracking
- Filter by status (all, pending, submitted, accepted)
- Badge counts for new submissions/requests
- Detailed item views with pricing
- One-click copy shareable links

### Settings - Visibility Control

**Location**: Settings → Subscription tab → "Supplier Profile Visibility"

**Controls:**
- **Toggle**: Show/hide your profile from supplier directory
- **Categories**: Add tags to improve discoverability (e.g., "IT Equipment", "Construction", "Medical Supplies")
- **Default**: All users are visible by default (can opt-out)

---

## 🔄 User Workflows

### Workflow 1: Buyer Requesting Quotes

```
1. Go to Supplier Directory
2. Browse/search for suppliers
3. (Optional) Save supplier to favorites
4. Click "Request Quote" on supplier card
5. Enter quote title (e.g., "Office Supplies Price Request")
6. Add items:
   - Item name
   - Unit (e.g., "piece", "box", "kg")
   - Quantity
7. Click "Generate Quote Link"
8. System creates request and sends it to supplier's dashboard
9. Track response in "Supplier Quotes → Sent" tab
```

### Workflow 2: Supplier Receiving & Responding

```
1. Receive notification badge in "Supplier Quotes → Received"
2. Click "Received" tab to see pending requests
3. Click "View" to see requested items
4. Click "Respond" button
5. Opens quote response form
6. Fill in unit prices for each item
7. Add optional notes
8. Submit response
9. Buyer gets notified and sees your quote in "Sent" tab
```

### Workflow 3: Managing Visibility

```
1. Go to Settings → Subscription
2. Find "Supplier Profile Visibility" section
3. Toggle "Show my profile to other users"
4. If enabled:
   - Add supplier categories (e.g., "IT", "Construction")
   - Appear in supplier directory
   - Receive quote requests
5. If disabled:
   - Hidden from directory
   - Don't receive quote requests
6. Click "Save Visibility Settings"
```

---

## 🎨 UI/UX Improvements

### Supplier Directory Cards
- **Star Icon**: Save/unsave suppliers (yellow when saved)
- **Hover Effects**: Cards lift on hover for better feedback
- **Company Logo**: Displays logo or initials in colored circle
- **Category Badges**: Shows supplier categories as blue pills
- **Bio Preview**: First 2 lines of company bio
- **Request Quote Button**: Primary action at bottom of card

### Quote Management Interface
- **Tab Navigation**: Clean toggle between Sent/Received
- **Status Badges**: Color-coded (green=submitted, blue=accepted, yellow=pending)
- **Badge Counts**: Red badges show new submissions/requests
- **Expandable Cards**: Click "View" to see details
- **Action Buttons**: Context-aware (Email, WhatsApp, Respond, Copy Link)

---

## 🔒 Security & Privacy

### Row Level Security (RLS)
- Users can only see quote requests they created or are targeted for
- Saved suppliers are private (only visible to the user who saved them)
- Profile visibility is user-controlled

### Access Control
- Users cannot see themselves in supplier directory
- Target users can view and respond to quotes sent to them
- Original requester maintains full control over sent quotes

---

## 📝 Database Schema

### New Column: `supplier_quote_requests.target_user_id`
```sql
target_user_id uuid references profiles(id) on delete set null
```
- Links quote request to a specific platform user
- Used when sending quotes through supplier directory
- Nullable (maintains backward compatibility with external suppliers)

### New Table: `saved_suppliers`
```sql
CREATE TABLE saved_suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  supplier_user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, supplier_user_id)
);
```
- Stores user's saved supplier list
- Many-to-many relationship between users
- Unique constraint prevents duplicates

---

## 🐛 Troubleshooting

### "No suppliers visible in directory"
**Solutions:**
1. Check if users have `show_as_supplier = true` in profiles table
2. Run migration to set default visibility
3. Verify user is not seeing themselves (self-exclusion is intentional)

### "Quote request not appearing for target user"
**Solutions:**
1. Verify `target_user_id` column exists in `supplier_quote_requests`
2. Check RLS policies allow target user to view
3. Ensure user is checking "Received" tab, not "Sent" tab

### "Save supplier button not working"
**Solutions:**
1. Verify `saved_suppliers` table exists
2. Check RLS policies on `saved_suppliers` table
3. Check browser console for errors

### "Visibility toggle not saving"
**Solutions:**
1. Verify `show_as_supplier` column exists in profiles table
2. Check if user has permissions to update their profile
3. Look for validation errors in browser console

---

## 🔄 API Endpoints Used

### POST `/api/supplier-quote/create`
**Purpose**: Create a new quote request
**New Parameter**: `targetUserId` (optional)
```json
{
  "targetUserId": "uuid-of-platform-user",
  "title": "Office Supplies Request",
  "category": "goods",
  "items": [
    { "name": "Paper A4", "unit": "ream", "qty": 10 }
  ]
}
```

### GET `/api/supplier-quote/list`
**Purpose**: Fetch quote requests
**Returns**:
```json
{
  "success": true,
  "requests": [], // Sent by user
  "received": []  // Sent to user
}
```

---

## 📈 Future Enhancements (Optional)

1. **Email Notifications**: Auto-notify users when they receive quote requests
2. **Saved Suppliers Page**: Dedicated page in Settings to manage saved suppliers
3. **Supplier Ratings**: Rating system after transactions
4. **Quote Templates**: Save frequently requested item lists
5. **Bulk Requests**: Send same quote to multiple suppliers at once
6. **Quote Comparison**: Side-by-side comparison tool
7. **Chat Integration**: Real-time messaging with suppliers
8. **Quote History**: Analytics on quote acceptance rates

---

## ✅ Testing Checklist

Before going live, test:

- [ ] Run database migration successfully
- [ ] Supplier directory shows users (excluding self)
- [ ] Save/unsave supplier functionality works
- [ ] Send quote request to platform user
- [ ] Recipient sees request in "Received" tab
- [ ] Respond to quote request
- [ ] Sender sees response in "Sent" tab
- [ ] Visibility toggle works in settings
- [ ] Category tags display correctly
- [ ] Search and filter work
- [ ] Mobile responsive design
- [ ] Badge counts update correctly
- [ ] Email/WhatsApp links work (if supplier has contact info)
- [ ] Copy link functionality works
- [ ] Accept quote adds to pricing catalogue

---

## 💡 Tips for Users

**For Buyers:**
- Save frequently used suppliers for quick access
- Be specific in item descriptions for accurate quotes
- Compare quotes from multiple suppliers before accepting
- Use categories to find specialized suppliers

**For Suppliers:**
- Keep your profile visibility ON to receive more requests
- Add relevant categories to increase discoverability
- Respond quickly to quote requests for better buyer relationships
- Keep your company bio updated with key services

---

## 📞 Support

If you encounter any issues:
1. Check this guide's troubleshooting section
2. Verify database migration ran successfully
3. Check browser console for JavaScript errors
4. Review Supabase logs for API errors

---

## 🎉 Summary

You now have a complete B2B supplier network built into your platform! Users can:
- ✅ Discover suppliers
- ✅ Build supplier relationships
- ✅ Request quotes seamlessly
- ✅ Manage incoming quote requests
- ✅ Control their visibility

This creates a **marketplace effect** where your platform becomes more valuable as more suppliers join!
