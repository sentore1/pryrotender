# Setting Up Cron on Contabo Server for Daily Tender Scraping

This guide will set up automatic daily tender scraping on your Contabo server (84.247.178.165).

---

## 🎯 Goal

Configure a cron job on your Contabo server to automatically scrape tenders every day at 9:00 AM Rwanda time (6:00 AM UTC).

---

## 📋 Setup Instructions

### Step 1: SSH to Your Contabo Server

```bash
ssh root@84.247.178.165
```

Enter your server password when prompted.

---

### Step 2: Create the Scraper Script

Create a dedicated script for better logging and error handling:

```bash
# Create scripts directory if it doesn't exist
mkdir -p /root/scripts

# Create the scraper script
cat > /root/scripts/scrape-tenders.sh << 'EOF'
#!/bin/bash

# Tender Scraper Script
# Runs daily to fetch new tenders and notify users

# Configuration
API_URL="https://tender.pryro.com/api/cron/new-tenders"
CRON_SECRET="tender-cron-secret-2024"
LOG_FILE="/var/log/tender-scraper.log"
MAX_LOG_SIZE=10485760  # 10MB

# Rotate log if it's too large
if [ -f "$LOG_FILE" ] && [ $(stat -f%z "$LOG_FILE" 2>/dev/null || stat -c%s "$LOG_FILE") -gt $MAX_LOG_SIZE ]; then
    mv "$LOG_FILE" "$LOG_FILE.old"
fi

# Log header
echo "=============================================" >> "$LOG_FILE"
echo "Tender Scraper Run" >> "$LOG_FILE"
echo "Date: $(date '+%Y-%m-%d %H:%M:%S %Z')" >> "$LOG_FILE"
echo "=============================================" >> "$LOG_FILE"

# Make the API call
RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_URL" \
    -H "x-cron-secret: $CRON_SECRET" \
    -H "Content-Type: application/json" \
    --max-time 300 2>&1)

# Extract HTTP code and body
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_CODE:/d')

echo "Response Code: $HTTP_CODE" >> "$LOG_FILE"
echo "Response Body: $BODY" >> "$LOG_FILE"

# Check if successful
if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Status: SUCCESS" >> "$LOG_FILE"
    
    # Parse JSON response (requires jq, install if needed)
    if command -v jq &> /dev/null; then
        NEW_TENDERS=$(echo "$BODY" | jq -r '.new // 0')
        SENT=$(echo "$BODY" | jq -r '.sent // 0')
        TOTAL=$(echo "$BODY" | jq -r '.total_scraped // 0')
        
        echo "📊 Results:" >> "$LOG_FILE"
        echo "   - New tenders: $NEW_TENDERS" >> "$LOG_FILE"
        echo "   - Notifications sent: $SENT users" >> "$LOG_FILE"
        echo "   - Total scraped: $TOTAL" >> "$LOG_FILE"
    fi
    
    exit 0
else
    echo "❌ Status: FAILED" >> "$LOG_FILE"
    echo "Error: Received HTTP code $HTTP_CODE" >> "$LOG_FILE"
    
    # Optionally send alert email (requires mail command)
    if command -v mail &> /dev/null; then
        echo "Tender scraper failed with HTTP $HTTP_CODE at $(date)" | \
            mail -s "⚠️ Tender Scraper Alert" abdousentore@gmail.com
    fi
    
    exit 1
fi
EOF

# Make the script executable
chmod +x /root/scripts/scrape-tenders.sh
```

---

### Step 3: Test the Script

Run it once to make sure it works:

```bash
/root/scripts/scrape-tenders.sh
```

Then check the log:

```bash
tail -50 /var/log/tender-scraper.log
```

You should see:
- ✅ Status: SUCCESS
- Number of new tenders
- Notifications sent

---

### Step 4: Set Up the Cron Job

```bash
# Edit your crontab
crontab -e
```

Add this line at the end:

```bash
# Tender Scraper - Runs daily at 6:00 AM UTC (9:00 AM Rwanda time)
0 6 * * * /root/scripts/scrape-tenders.sh
```

Save and exit (`:wq` in vim, or `Ctrl+X` then `Y` in nano).

---

### Step 5: Verify Cron Job is Active

```bash
# List all cron jobs
crontab -l

# Check cron service is running
systemctl status cron || systemctl status crond
```

You should see your new cron job listed.

---

## 📊 Monitoring & Logs

### View Real-Time Logs

```bash
# Watch the log file (updates live)
tail -f /var/log/tender-scraper.log

# View last 100 lines
tail -100 /var/log/tender-scraper.log

# Search for failures
grep "FAILED" /var/log/tender-scraper.log

# Count successful runs
grep "SUCCESS" /var/log/tender-scraper.log | wc -l
```

### Check Last Run

```bash
# Show last run with results
tail -20 /var/log/tender-scraper.log
```

### Log Rotation

The script automatically rotates logs when they exceed 10MB. Manual rotation:

```bash
# Manually rotate log
mv /var/log/tender-scraper.log /var/log/tender-scraper.log.old

# Or clear the log
> /var/log/tender-scraper.log
```

---

## 🔧 Troubleshooting

### Cron Job Doesn't Run

**Check these:**

1. **Is cron service running?**
```bash
systemctl status cron || systemctl status crond
# If not running:
systemctl start cron
systemctl enable cron
```

2. **Is the script executable?**
```bash
ls -la /root/scripts/scrape-tenders.sh
# Should show: -rwxr-xr-x
# If not:
chmod +x /root/scripts/scrape-tenders.sh
```

3. **Test the script manually:**
```bash
/root/scripts/scrape-tenders.sh
echo $?  # Should print 0 for success
```

4. **Check cron logs:**
```bash
# Ubuntu/Debian
grep CRON /var/log/syslog | tail -20

# CentOS/RHEL
grep CRON /var/log/cron | tail -20
```

---

### Script Runs but Fails

**Check the response:**

```bash
# View the error
tail -50 /var/log/tender-scraper.log

# Common issues:
```

**Issue 1: HTTP 401 (Unauthorized)**
```
Solution: Check if CRON_SECRET matches in script and .env.local
```

**Issue 2: Timeout**
```
Solution: Increase timeout in script:
--max-time 600  # 10 minutes instead of 300
```

**Issue 3: DNS/Network issues**
```
Solution: Test connectivity:
curl -I https://tender.pryro.com
```

**Issue 4: SSL Certificate issues**
```
Solution: Add -k flag (skip SSL verification):
curl -k -X POST ...
```

---

### Manual Test Commands

```bash
# Quick test (minimal logging)
curl -X POST https://tender.pryro.com/api/cron/new-tenders \
  -H "x-cron-secret: tender-cron-secret-2024" \
  -H "Content-Type: application/json"

# Test with verbose output
curl -v -X POST https://tender.pryro.com/api/cron/new-tenders \
  -H "x-cron-secret: tender-cron-secret-2024" \
  -H "Content-Type: application/json" \
  --max-time 300
```

---

## 🔔 Optional: Email Alerts

### Install Mail Utility (if not installed)

**Ubuntu/Debian:**
```bash
apt-get update
apt-get install mailutils
```

**CentOS/RHEL:**
```bash
yum install mailx
```

### Configure Postfix (Simple Setup)

```bash
# Install postfix
apt-get install postfix

# Configure as "Internet Site"
# Set mail name to your domain: tender.pryro.com

# Test
echo "Test email" | mail -s "Test" abdousentore@gmail.com
```

The script will automatically send emails on failures once mail is configured.

---

## 📈 Monitoring Dashboard

### Create a Status Check Script

```bash
cat > /root/scripts/check-scraper-status.sh << 'EOF'
#!/bin/bash

echo "=== Tender Scraper Status ==="
echo ""

# Last 5 runs
echo "Last 5 Runs:"
grep "Date:" /var/log/tender-scraper.log | tail -5

echo ""
echo "Success Rate (Last 7 days):"
SUCCESS=$(grep "SUCCESS" /var/log/tender-scraper.log | grep "$(date -d '7 days ago' '+%Y-%m')" | wc -l)
FAILED=$(grep "FAILED" /var/log/tender-scraper.log | grep "$(date -d '7 days ago' '+%Y-%m')" | wc -l)
TOTAL=$((SUCCESS + FAILED))
echo "  Successful: $SUCCESS"
echo "  Failed: $FAILED"
echo "  Success Rate: $(awk "BEGIN {printf \"%.1f%%\", ($SUCCESS/$TOTAL)*100}")"

echo ""
echo "Last Run Results:"
tail -10 /var/log/tender-scraper.log | grep -A5 "Results:"

echo ""
echo "Next Scheduled Run:"
echo "  Daily at 6:00 AM UTC (9:00 AM Rwanda time)"
echo "  Next run: $(date -d 'tomorrow 06:00' '+%Y-%m-%d %H:%M %Z')"
EOF

chmod +x /root/scripts/check-scraper-status.sh
```

**Run it:**
```bash
/root/scripts/check-scraper-status.sh
```

---

## ⚙️ Advanced Configuration

### Run Twice Daily

If you want to scrape at 9 AM and 6 PM:

```bash
# Edit crontab
crontab -e

# Add both times:
0 6 * * * /root/scripts/scrape-tenders.sh   # 9 AM Rwanda time
0 15 * * * /root/scripts/scrape-tenders.sh  # 6 PM Rwanda time
```

### Run Every 6 Hours

```bash
0 */6 * * * /root/scripts/scrape-tenders.sh
```

### Skip Weekends

```bash
# Monday to Friday only
0 6 * * 1-5 /root/scripts/scrape-tenders.sh
```

---

## 🔐 Security Best Practices

### Protect the Secret

```bash
# Make script readable only by root
chmod 700 /root/scripts/scrape-tenders.sh

# Or store secret in a separate file
echo "tender-cron-secret-2024" > /root/.tender-secret
chmod 600 /root/.tender-secret

# Update script to read from file:
CRON_SECRET=$(cat /root/.tender-secret)
```

### Restrict Log Access

```bash
chmod 600 /var/log/tender-scraper.log
```

---

## ✅ Verification Checklist

After setup, verify:

- [x] Script created at `/root/scripts/scrape-tenders.sh`
- [x] Script is executable (`chmod +x`)
- [x] Manual test successful
- [x] Cron job added to crontab
- [x] Cron service is running
- [x] Log file created at `/var/log/tender-scraper.log`
- [x] Log shows successful run
- [x] Tomorrow: Check log to confirm automatic run

---

## 📞 Quick Reference

### Key Commands

```bash
# Test scraper
/root/scripts/scrape-tenders.sh

# View log
tail -f /var/log/tender-scraper.log

# Check cron jobs
crontab -l

# Edit cron jobs
crontab -e

# Check status
/root/scripts/check-scraper-status.sh

# View cron logs
grep CRON /var/log/syslog | tail -20
```

### Important Files

```
/root/scripts/scrape-tenders.sh       # Main scraper script
/var/log/tender-scraper.log           # Scraper logs
/root/scripts/check-scraper-status.sh # Status checker
/root/.tender-secret                  # Secret key (optional)
```

### Schedule Reference

```bash
# Format: minute hour day month dayofweek command
0 6 * * *     # Daily at 6 AM UTC (9 AM Rwanda)
0 */6 * * *   # Every 6 hours
0 6,18 * * *  # 6 AM and 6 PM UTC
0 6 * * 1-5   # Monday to Friday at 6 AM
*/30 * * * *  # Every 30 minutes
```

---

## 🎓 What You Get

✅ **Automatic daily scraping** at 9:00 AM Rwanda time
✅ **Detailed logs** with timestamps and results
✅ **Automatic log rotation** to prevent disk space issues
✅ **Email alerts** on failures (optional)
✅ **Full control** - you own the server
✅ **100% free** - no external dependencies
✅ **Reliable** - runs even if other services are down

---

**Setup Complete! 🎉**

Your tender scraper will run automatically every day at 9:00 AM Rwanda time. Check the logs tomorrow to verify the first automatic run.

---

**Last Updated:** December 15, 2026
**Server:** 84.247.178.165 (Contabo)
**Version:** 1.0
