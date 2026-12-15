#!/bin/bash
# Quick Setup Script for Tender Scraper on Contabo
# Run this on your Contabo server: bash setup-contabo-cron.sh

echo "🚀 Setting up automatic tender scraping on Contabo..."
echo ""

# Create scripts directory
mkdir -p /root/scripts
echo "✅ Created /root/scripts directory"

# Create the scraper script
cat > /root/scripts/scrape-tenders.sh << 'EOFSCRIPT'
#!/bin/bash

# Tender Scraper Script
# Runs daily to fetch new tenders and notify users

# Configuration
API_URL="https://tender.pryro.com/api/cron/new-tenders"
CRON_SECRET="tender-cron-secret-2024"
LOG_FILE="/var/log/tender-scraper.log"
MAX_LOG_SIZE=10485760  # 10MB

# Rotate log if it's too large
if [ -f "$LOG_FILE" ]; then
    LOG_SIZE=$(stat -c%s "$LOG_FILE" 2>/dev/null || stat -f%z "$LOG_FILE" 2>/dev/null || echo 0)
    if [ "$LOG_SIZE" -gt "$MAX_LOG_SIZE" ]; then
        mv "$LOG_FILE" "$LOG_FILE.old"
    fi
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
    
    # Parse JSON response (requires jq)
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
    exit 1
fi
EOFSCRIPT

chmod +x /root/scripts/scrape-tenders.sh
echo "✅ Created scraper script at /root/scripts/scrape-tenders.sh"

# Create status checker script
cat > /root/scripts/check-scraper-status.sh << 'EOFSTATUS'
#!/bin/bash

echo "=== Tender Scraper Status ==="
echo ""

if [ ! -f /var/log/tender-scraper.log ]; then
    echo "❌ Log file not found. Scraper hasn't run yet."
    exit 0
fi

echo "Last 5 Runs:"
grep "Date:" /var/log/tender-scraper.log | tail -5

echo ""
echo "Recent Results:"
tail -20 /var/log/tender-scraper.log | grep -E "(Status:|Results:|New tenders:|Notifications sent:)"

echo ""
echo "Next Scheduled Run:"
echo "  Daily at 6:00 AM UTC (9:00 AM Rwanda time)"

echo ""
echo "Log file: /var/log/tender-scraper.log"
echo "Total runs: $(grep "Date:" /var/log/tender-scraper.log | wc -l)"
EOFSTATUS

chmod +x /root/scripts/check-scraper-status.sh
echo "✅ Created status checker at /root/scripts/check-scraper-status.sh"

# Install jq if not present (for JSON parsing)
if ! command -v jq &> /dev/null; then
    echo "📦 Installing jq for JSON parsing..."
    if [ -f /etc/debian_version ]; then
        apt-get update -qq && apt-get install -y jq > /dev/null 2>&1
    elif [ -f /etc/redhat-release ]; then
        yum install -y jq > /dev/null 2>&1
    fi
    if command -v jq &> /dev/null; then
        echo "✅ jq installed successfully"
    else
        echo "⚠️  Could not install jq. Script will work but won't show detailed results."
    fi
else
    echo "✅ jq already installed"
fi

# Test the script
echo ""
echo "🧪 Testing the scraper script..."
/root/scripts/scrape-tenders.sh

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Test successful! Here are the results:"
    tail -15 /var/log/tender-scraper.log
else
    echo ""
    echo "⚠️  Test completed with errors. Check the log:"
    tail -20 /var/log/tender-scraper.log
fi

# Check if cron job already exists
if crontab -l 2>/dev/null | grep -q "scrape-tenders.sh"; then
    echo ""
    echo "✅ Cron job already exists"
else
    echo ""
    echo "📅 Adding cron job..."
    (crontab -l 2>/dev/null; echo "# Tender Scraper - Runs daily at 5:30 AM UTC (8:30 AM Rwanda time)") | crontab -
    (crontab -l 2>/dev/null; echo "30 5 * * * /root/scripts/scrape-tenders.sh") | crontab -
    echo "✅ Cron job added"
fi

echo ""
echo "============================================="
echo "✅ Setup Complete!"
echo "============================================="
echo ""
echo "The tender scraper will run automatically every day at:"
echo "  🕒 6:00 AM UTC (9:00 AM Rwanda time)"
echo ""
echo "📋 Quick Commands:"
echo "  • Test scraper:    /root/scripts/scrape-tenders.sh"
echo "  • Check status:    /root/scripts/check-scraper-status.sh"
echo "  • View log:        tail -f /var/log/tender-scraper.log"
echo "  • View cron jobs:  crontab -l"
echo ""
echo "📊 Monitor the first automatic run tomorrow morning!"
echo ""
