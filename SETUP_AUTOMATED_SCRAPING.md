# Setting Up Automated Daily Tender Scraping

This guide will help you set up automatic daily tender scraping using **GitHub Actions** (100% free and reliable).

---

## 🎯 Goal

Automatically scrape new tenders from all sources (Job in Rwanda, ImvahoNshya, Umucyo, New Times) every day at 9:00 AM Rwanda time and send notifications to users.

---

## ✅ Prerequisites

- [x] GitHub repository with your code
- [x] Tender scraper API endpoint working (`/api/cron/new-tenders`)
- [x] CRON_SECRET environment variable (`tender-cron-secret-2024`)

---

## 📋 Setup Steps

### Step 1: Add GitHub Secret

1. Go to your GitHub repository
2. Click **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret**
4. Add:
   - **Name:** `CRON_SECRET`
   - **Value:** `tender-cron-secret-2024`
5. Click **Add secret**

### Step 2: Commit the Workflow File

The workflow file has already been created at `.github/workflows/scrape-tenders.yml`

Commit and push it to your repository:

```bash
cd pryrotender
git add .github/workflows/scrape-tenders.yml
git commit -m "Add GitHub Actions workflow for daily tender scraping"
git push origin main
```

### Step 3: Verify the Workflow

1. Go to your GitHub repository
2. Click **Actions** tab
3. You should see "Daily Tender Scraper" in the workflows list
4. Click on it to view details

### Step 4: Test Manual Trigger

Before waiting for the scheduled run, test it manually:

1. In GitHub Actions, click on "Daily Tender Scraper"
2. Click **Run workflow** button (top right)
3. Click the green **Run workflow** button in the dropdown
4. Wait 3-5 minutes
5. Check the results in the workflow run

---

## 🔧 How It Works

### Schedule
- **Runs:** Every day at **6:00 AM UTC** (9:00 AM Rwanda time)
- **Cron expression:** `0 6 * * *`

### What It Does
1. Makes a POST request to `https://tender.pryro.com/api/cron/new-tenders`
2. Includes the secret header for authentication
3. Waits up to 5 minutes for scraping to complete
4. Displays results in GitHub Actions summary
5. Fails the workflow if scraper returns an error

### Workflow Output
You'll see results like:
```
📊 Results:
   - New tenders added: 118
   - Notifications sent to: 29 users
   - Total tenders scraped: 128
```

---

## 📊 Monitoring

### View Scraping History

1. Go to **GitHub Actions** → **Daily Tender Scraper**
2. See list of all runs (success/failure)
3. Click any run to see detailed logs

### Check if It's Running

Look for:
- ✅ Green checkmark = Success
- ❌ Red X = Failed
- 🟡 Yellow dot = In progress

### Get Notifications

**Option 1: Email Notifications (Recommended)**
1. Go to GitHub Settings → Notifications
2. Enable "Actions" notifications
3. You'll receive emails when workflows fail

**Option 2: GitHub Mobile App**
- Download GitHub mobile app
- Get push notifications for workflow runs

---

## 🐛 Troubleshooting

### Workflow Doesn't Run

**Check these:**
1. Is the workflow file in `.github/workflows/`?
2. Is `CRON_SECRET` added to repository secrets?
3. Is the repository public? (GitHub Actions free tier)
4. Check GitHub Actions quota (free: 2,000 minutes/month)

### Workflow Fails

**Common issues:**
1. **Wrong secret:** Double-check `CRON_SECRET` value
2. **API timeout:** Scraper takes >5 minutes (increase timeout)
3. **Server error:** Check if `tender.pryro.com` is accessible
4. **Rate limiting:** Too many requests to source websites

**How to debug:**
1. Click on the failed workflow run
2. Expand the "Trigger tender scraper" step
3. Read the error message
4. Check the HTTP response code

### Workflow Succeeds but No New Tenders

This is normal when:
- All tenders are already in database
- No new tenders posted today
- Sources haven't updated

**To verify:**
```bash
# Run locally to check
node check-tenders.mjs
```

---

## 🔄 Alternative: Manual Triggering

If you prefer to run manually or as a backup:

### Using Node.js Script
```bash
cd pryrotender
node trigger-scraper.mjs
```

### Using PowerShell (Windows)
```powershell
Invoke-WebRequest -Uri "https://tender.pryro.com/api/cron/new-tenders" `
  -Method POST `
  -Headers @{"x-cron-secret"="tender-cron-secret-2024"} `
  -UseBasicParsing
```

### Using curl (Linux/Mac/Git Bash)
```bash
curl -X POST https://tender.pryro.com/api/cron/new-tenders \
  -H "x-cron-secret: tender-cron-secret-2024" \
  -H "Content-Type: application/json"
```

---

## 📈 Expected Behavior

### Daily Run
- **Time:** 9:00 AM Rwanda time (every day)
- **Duration:** 2-5 minutes
- **New tenders:** 5-15 per day (average)
- **Notifications:** Sent to 20-30 active users

### Database Growth
- **Starting:** 549 tenders (Nov 30)
- **After first run:** ~667 tenders (+118)
- **After 1 week:** ~700-750 tenders
- **After 1 month:** ~850-950 tenders

### Success Indicators
1. ✅ Workflow runs daily without failures
2. ✅ New tenders added every day
3. ✅ Users receive email notifications
4. ✅ All 4 sources scraped successfully

---

## 🎓 Advanced Configuration

### Change Schedule

Edit `.github/workflows/scrape-tenders.yml`:

```yaml
schedule:
  # Run twice a day: 6 AM and 6 PM UTC
  - cron: '0 6,18 * * *'
  
  # Run every 6 hours
  - cron: '0 */6 * * *'
  
  # Run every day at 8 AM UTC (11 AM Rwanda time)
  - cron: '0 8 * * *'
```

### Add Slack/Discord Notifications

Add to workflow after scraper step:

```yaml
- name: Notify Slack
  if: success()
  run: |
    curl -X POST ${{ secrets.SLACK_WEBHOOK_URL }} \
      -H 'Content-Type: application/json' \
      -d '{"text":"✅ Daily scraper: $NEW_TENDERS new tenders added"}'
```

### Increase Timeout

If scraper takes longer than 5 minutes:

```yaml
jobs:
  scrape-tenders:
    timeout-minutes: 15  # Increase from 10 to 15
```

And in curl command:
```bash
--max-time 600  # 10 minutes instead of 300 (5 minutes)
```

---

## 📞 Support & Resources

### Documentation
- [GitHub Actions Cron Syntax](https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#schedule)
- [Crontab Guru](https://crontab.guru/) - Cron expression helper

### Quick Links
- **Workflow file:** `.github/workflows/scrape-tenders.yml`
- **API endpoint:** `https://tender.pryro.com/api/cron/new-tenders`
- **Debug endpoint:** `https://tender.pryro.com/api/cron/debug?secret=tender-cron-secret-2024`

### Scripts Created
- `trigger-scraper.mjs` - Manually trigger scraper
- `verify-update.mjs` - Check if new tenders were added
- `check-tenders.mjs` - Compare live vs database

---

## ✅ Verification Checklist

After setup, verify everything works:

- [ ] GitHub Secret `CRON_SECRET` added
- [ ] Workflow file committed to `.github/workflows/`
- [ ] Manual trigger test successful
- [ ] Workflow runs at scheduled time
- [ ] New tenders appear in database
- [ ] Users receive email notifications
- [ ] No errors in GitHub Actions logs

---

**Setup Complete! 🎉**

Your tender scraper will now run automatically every day at 9:00 AM Rwanda time. Check the GitHub Actions tab tomorrow morning to see the results!

---

**Last Updated:** December 15, 2026
**Version:** 1.0
**Author:** Tender System Setup
