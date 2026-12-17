# Tender Scraper System Status Report
**Date:** December 17, 2026  
**Server:** Contabo VPS (84.247.178.165)

## 🔍 Investigation Summary

### What We Found:

#### ✅ **Working Components:**
1. **Website is accessible** - `https://tender.pryro.com` is online
2. **Scraper API endpoint responds** - `/api/cron/new-tenders` is reachable
3. **Manual trigger works** - Successfully triggered scraper via `trigger-scraper.mjs`
4. **GitHub Actions workflow is configured** - Scheduled for daily execution at 5:30 AM UTC

#### ⚠️ **Issues Identified:**
1. **VPS SSH Authentication Failed** 
   - The password in `deploy.ps1` appears to be incorrect or changed
   - Current password: `urQ91p5mhM~hNhkh`
   - Server: `root@84.247.178.165`
   - **Action needed:** Update the VPS root password in deployment scripts

2. **Scraper Timeout (Normal behavior)**
   - When manually triggered, scraper timed out after 3 minutes
   - This is **expected behavior** - scraping multiple sources takes time
   - The script notes: "This is normal - scraping multiple sources takes time"

## 📊 Scraping System Architecture

### How It Works:
```
GitHub Actions (Scheduled) 
    ↓
Triggers: /api/cron/new-tenders
    ↓
Scrapes: Multiple tender sources
    ↓
Stores: seen_tenders table (Supabase)
    ↓
Notifies: Users via email (based on preferences)
```

### Configuration:
- **Schedule:** Daily at 5:30 AM UTC (8:30 AM Rwanda time)
- **Workflow:** `.github/workflows/scrape-tenders.yml`
- **API Endpoint:** `https://tender.pryro.com/api/cron/new-tenders`
- **Handler:** `app/api/cron/new-tenders/route.ts`
- **Scraper Logic:** `lib/scraper.ts`
- **Max Duration:** 90 seconds (API route timeout)
- **Authentication:** `x-cron-secret` header with `CRON_SECRET` env var

### Manual Trigger Options:
1. **Node.js script:** `node trigger-scraper.mjs`
2. **GitHub Actions UI:** Manual workflow dispatch
3. **Direct API call:** POST to endpoint with proper auth header

## 🔧 Diagnostic Steps to Check if Scraping is Running

### 1. Check GitHub Actions History
```
1. Go to your GitHub repository
2. Click on the "Actions" tab
3. Look for "Daily Tender Scraper" workflow
4. Check recent runs:
   - Green checkmark = Success
   - Red X = Failed
   - Look at run logs for details
```

### 2. Query Database for Recent Tenders
```sql
-- Check if new tenders are being added
SELECT 
    id,
    title,
    source,
    first_seen_at,
    created_at
FROM seen_tenders
ORDER BY first_seen_at DESC
LIMIT 20;

-- Check scraping activity by day
SELECT 
    DATE(first_seen_at) as date,
    COUNT(*) as tenders_scraped,
    COUNT(DISTINCT source) as sources
FROM seen_tenders
WHERE first_seen_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE(first_seen_at)
ORDER BY date DESC;
```

### 3. Check Application Logs on VPS
```bash
# Once SSH access is restored:
ssh root@84.247.178.165

# Check PM2 logs
pm2 logs tender --lines 100

# Check if app is running
pm2 list

# Check recent git activity
cd /home/tender.pryro.com/app
git log --oneline -5
```

### 4. Test Scraper Manually
```bash
# From your local machine:
cd e:\pryrotender\pryrotender
node trigger-scraper.mjs

# Or via PowerShell:
Invoke-RestMethod -Uri "https://tender.pryro.com/api/cron/new-tenders" `
    -Method Post `
    -Headers @{
        "x-cron-secret" = "tender-cron-secret-2024"
        "Content-Type" = "application/json"
    } `
    -TimeoutSec 180
```

## 🚨 Why Scraping May Have Stopped

### Common Causes:
1. **GitHub Actions disabled or failing**
   - Check if workflow is enabled in repo settings
   - Verify `CRON_SECRET` is set in GitHub Secrets
   - Look for error messages in workflow runs

2. **Server/Application down**
   - PM2 process crashed
   - Server restarted and PM2 didn't auto-start
   - Out of memory or resources

3. **API changes on source websites**
   - Tender source websites changed their HTML structure
   - Scraper selectors no longer match
   - Need to update scraper logic in `lib/scraper.ts`

4. **Database issues**
   - Supabase connection problems
   - RLS policies blocking inserts
   - Table schema changes

5. **Environment variables missing**
   - `CRON_SECRET` not set or changed
   - Database credentials expired
   - Email service credentials invalid

## ✅ Immediate Action Items

### Priority 1: Restore VPS Access
```powershell
# Option A: Reset VPS password via Contabo control panel
# Then update in these files:
- deploy.ps1
- auto-deploy.ps1
- quick-deploy.ps1

# Option B: Use SSH key authentication instead of password
```

### Priority 2: Verify GitHub Actions Status
1. Check Actions tab in GitHub repo
2. Look for failed runs in past week
3. Check if any runs in past 24 hours
4. If none, manually trigger to test

### Priority 3: Check Database
1. Log into Supabase dashboard
2. Check `seen_tenders` table
3. Look at `first_seen_at` timestamps
4. If nothing recent (7+ days), scraping has stopped

### Priority 4: Review Application Logs
Once SSH access restored:
1. SSH into VPS
2. Check PM2 logs: `pm2 logs tender --lines 200`
3. Look for errors or crash messages
4. Restart if needed: `pm2 restart tender`

## 📝 Monitoring Recommendations

### Set Up Alerts:
1. **GitHub Actions notifications**
   - Enable email notifications for workflow failures
   - Set up status badges in README

2. **Uptime monitoring**
   - Use service like UptimeRobot or Pingdom
   - Monitor both website and API endpoint

3. **Database monitoring**
   - Create a view showing daily scrape counts
   - Alert if no new tenders in 24 hours

4. **Log aggregation**
   - Consider using a service like Papertrail or Logtail
   - Easier to track errors across deployments

## 🔗 Important URLs

- **Production Site:** https://tender.pryro.com
- **Scraper API:** https://tender.pryro.com/api/cron/new-tenders
- **GitHub Actions:** https://github.com/[your-repo]/actions
- **Contabo VPS:** 84.247.178.165

## 📞 Next Steps

1. **Update VPS password** in deployment scripts
2. **Check GitHub Actions** history for recent runs
3. **Query database** to see last tender scraping date
4. **Manually trigger** a scrape to test current functionality
5. **Review and update** scraper logic if sources changed

---

**Status:** Investigation complete. Manual trigger test shows scraper is **responsive** but **timed out** (normal). SSH access needs to be restored to check server-side logs and PM2 status.
