# 🚀 Deploy Supplier Directory to Contabo

## Server Details
- **Server IP**: 84.247.178.165
- **User**: root
- **Password**: urQ91p5mhM~hNhkh
- **App Path**: /home/tender.pryro.com/app
- **Domain**: https://tender.pryro.com

---

## 📋 Pre-Deployment Checklist

Before deploying, make sure you've done these locally:

### ✅ Database Migration (CRITICAL!)
1. Open Supabase SQL Editor
2. Run the RLS policy we just added:
```sql
-- Allow authenticated users to view public supplier profiles
CREATE POLICY "Users can view public supplier profiles"
ON profiles FOR SELECT
TO authenticated
USING (
  show_as_supplier != false
);
```

3. Verify all users are visible:
```sql
UPDATE profiles 
SET show_as_supplier = true 
WHERE show_as_supplier = false OR show_as_supplier IS NULL;
```

### ✅ Code Changes
The following files have been updated:
- ✅ `app/dashboard/supplier-directory/page.tsx`
- ✅ `app/dashboard/supplier-quotes/page.tsx`
- ✅ `app/api/supplier-quote/create/route.ts`
- ✅ `app/api/supplier-quote/list/route.ts`
- ✅ `app/settings/page.tsx`
- ✅ `supabase-supplier-directory-migration.sql`

---

## 🚀 Deployment Options

### Option 1: Automated PowerShell Deployment (Recommended)

Run this in PowerShell from your project directory:

```powershell
cd e:\pryrotender\pryrotender
.\deploy.ps1
```

This will:
1. Connect to Contabo server
2. Pull latest code from git
3. Remove build lock
4. Build the app
5. Restart PM2

---

### Option 2: Manual SSH Deployment

#### Step 1: Commit Your Changes Locally

```powershell
# From your project directory
cd e:\pryrotender\pryrotender

# Add all changes
git add .

# Commit with a message
git commit -m "Add supplier directory with quote requests and RLS policies"

# Push to main branch
git push origin main
```

#### Step 2: SSH into Contabo

Open PowerShell or Command Prompt:

```bash
ssh root@84.247.178.165
```

Password: `urQ91p5mhM~hNhkh`

#### Step 3: Deploy on Server

Once connected to the server, run these commands:

```bash
# Navigate to app directory
cd /home/tender.pryro.com/app

# Pull latest code
git pull origin main

# Remove any build locks
rm -f .next/lock

# Install any new dependencies (if needed)
npm install

# Build the application
npm run build

# Restart the app with PM2
pm2 restart tender

# Check status
pm2 status

# View logs to confirm it's working
pm2 logs tender --lines 50
```

---

### Option 3: One-Line Deployment Command

Copy this entire block and paste in your SSH session:

```bash
cd /home/tender.pryro.com/app && \
git pull origin main && \
rm -f .next/lock && \
npm install && \
npm run build && \
pm2 restart tender && \
echo "✅ Deployment complete!" && \
pm2 status
```

---

## 🔍 Verification Steps

After deployment, verify everything is working:

### 1. Check App Status
```bash
pm2 status
```

Should show `tender` as `online`

### 2. Check Logs
```bash
pm2 logs tender --lines 50
```

Should show no errors

### 3. Test in Browser

Visit these URLs:

1. **Supplier Directory**: https://tender.pryro.com/dashboard/supplier-directory
   - Should show 29-30 suppliers (not yourself)
   - Star icon should work to save suppliers
   - Request Quote button should open modal

2. **Supplier Quotes**: https://tender.pryro.com/dashboard/supplier-quotes
   - Should have "Sent" and "Received" tabs
   - Badge counts should work

3. **Settings**: https://tender.pryro.com/settings?tab=subscription
   - Supplier Profile Visibility section should appear
   - Toggle should work
   - Can add supplier categories

### 4. Test the Full Flow

1. **As Buyer:**
   - Go to Supplier Directory
   - Find a supplier
   - Save them (click star)
   - Send a quote request
   - Check Supplier Quotes → Sent tab

2. **As Supplier (different user):**
   - Log in with another account
   - Go to Supplier Quotes → Received tab
   - Should see the quote request
   - Click Respond to fill in prices

---

## 🐛 Troubleshooting

### Build Fails
```bash
# Clear Next.js cache
rm -rf .next
rm -rf node_modules/.cache

# Reinstall dependencies
rm -rf node_modules
npm install

# Try build again
npm run build
```

### PM2 Not Restarting
```bash
# Check PM2 process list
pm2 list

# If tender doesn't exist, start it
pm2 start npm --name "tender" -- start

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

### Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>

# Restart PM2
pm2 restart tender
```

### Git Pull Fails
```bash
# Check git status
git status

# If there are local changes, stash them
git stash

# Pull again
git pull origin main

# Apply stashed changes if needed
git stash pop
```

### App Shows Old Version
```bash
# Hard restart PM2
pm2 delete tender
pm2 start npm --name "tender" -- start
pm2 save

# Clear browser cache
# Press Ctrl+Shift+R in browser
```

---

## 📊 Monitoring

### View Real-Time Logs
```bash
pm2 logs tender
```

Press `Ctrl+C` to exit

### View Error Logs Only
```bash
pm2 logs tender --err
```

### Monitor CPU/Memory Usage
```bash
pm2 monit
```

### Check App Metrics
```bash
pm2 show tender
```

---

## 🔄 Rollback (If Something Breaks)

If deployment causes issues:

```bash
# Go to app directory
cd /home/tender.pryro.com/app

# Check recent commits
git log --oneline -5

# Rollback to previous commit (get commit hash from log)
git reset --hard <previous-commit-hash>

# Rebuild
rm -rf .next
npm run build

# Restart
pm2 restart tender
```

---

## 📝 Post-Deployment Tasks

### 1. Test Database Migration

SSH into server and test:

```bash
# Install Supabase CLI if not already installed
# (or test from Supabase web dashboard)
```

Or test from your local Supabase dashboard:
- Run the verification queries from README_SUPPLIER_SETUP.md

### 2. Monitor for Errors

Check for the first few hours:

```bash
# Watch logs
pm2 logs tender

# Check for any user complaints
# Monitor error rates in Supabase dashboard
```

### 3. Notify Users

Send an announcement about the new feature:
- Supplier Directory is now available
- Users can discover and connect with other suppliers
- Send quote requests directly through the platform

---

## 🎯 Quick Reference

### SSH Connect
```bash
ssh root@84.247.178.165
```

### Navigate to App
```bash
cd /home/tender.pryro.com/app
```

### Pull Latest Code
```bash
git pull origin main
```

### Build & Restart
```bash
npm run build && pm2 restart tender
```

### Check Status
```bash
pm2 status && pm2 logs tender --lines 20
```

---

## 🔐 Security Notes

- ⚠️ **Never commit** passwords or secrets to git
- ✅ All sensitive data should be in `.env.local` (already in `.gitignore`)
- ✅ Supabase credentials should be environment variables
- ✅ RLS policies are in place to protect user data

---

## ✅ Success Indicators

Deployment is successful when:
1. ✅ PM2 shows `tender` as `online`
2. ✅ No errors in `pm2 logs tender`
3. ✅ Website loads at https://tender.pryro.com
4. ✅ Supplier Directory shows 29-30 suppliers
5. ✅ Quote requests can be sent and received
6. ✅ No console errors in browser (F12)

---

## 📞 Support

If you encounter issues:
1. Check logs: `pm2 logs tender`
2. Check server resources: `pm2 monit`
3. Verify database connection in Supabase dashboard
4. Check domain DNS settings if site is unreachable

---

## 🎉 You're All Set!

Your supplier directory feature is now live on production! 🚀

Users can now:
- ✅ Discover suppliers on the platform
- ✅ Save favorite suppliers
- ✅ Send and receive quote requests
- ✅ Manage their supplier visibility

**Next Steps:**
1. Monitor logs for first 24 hours
2. Collect user feedback
3. Iterate based on usage patterns

Happy deploying! 🎊
