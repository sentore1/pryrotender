#!/bin/bash
# Quick script to set up cron job on Contabo
# Run this on the server after deployment

echo "🔧 Setting up tender scraper cron job..."
echo ""

# Create scripts directory
mkdir -p /root/scripts

# Create the scraper script
cat > /root/scripts/scrape-tenders.sh << 'EOF'
#!/bin/bash
API_URL="https://tender.pryro.com/api/cron/new-tenders"
CRON_SECRET="tender-cron-secret-2024"
LOG_FILE="/var/log/tender-scraper.log"
echo "=============================================" >> "$LOG_FILE"
echo "Tender Scraper - $(date '+%Y-%m-%d %H:%M:%S')" >> "$LOG_FILE"
RESPONSE=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$API_URL" -H "x-cron-secret: $CRON_SECRET" -H "Content-Type: application/json" --max-time 300 2>&1)
HTTP_CODE=$(echo "$RESPONSE" | grep "HTTP:" | cut -d':' -f2)
echo "Response Code: $HTTP_CODE" >> "$LOG_FILE"
echo "$RESPONSE" | sed '/HTTP:/d' >> "$LOG_FILE"
if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ Status: SUCCESS" >> "$LOG_FILE"
  exit 0
else
  echo "❌ Status: FAILED" >> "$LOG_FILE"
  exit 1
fi
EOF

chmod +x /root/scripts/scrape-tenders.sh
echo "✅ Scraper script created at /root/scripts/scrape-tenders.sh"

# Test it
echo ""
echo "🧪 Testing scraper..."
/root/scripts/scrape-tenders.sh

echo ""
echo "📊 Test results:"
tail -15 /var/log/tender-scraper.log

# Add to crontab if not exists
if ! crontab -l 2>/dev/null | grep -q "scrape-tenders.sh"; then
    (crontab -l 2>/dev/null; echo "# Tender Scraper - Runs daily at 5:30 AM UTC (8:30 AM Rwanda time)") | crontab -
    (crontab -l 2>/dev/null; echo "30 5 * * * /root/scripts/scrape-tenders.sh") | crontab -
    echo ""
    echo "✅ Cron job added!"
else
    echo ""
    echo "✅ Cron job already exists"
fi

echo ""
echo "============================================="
echo "✅ Setup complete!"
echo "============================================="
echo ""
echo "📅 Schedule: Daily at 8:30 AM Rwanda time"
echo "📋 Log file: /var/log/tender-scraper.log"
echo "🔧 Script: /root/scripts/scrape-tenders.sh"
echo ""
echo "View cron jobs: crontab -l"
echo "View log: tail -f /var/log/tender-scraper.log"
echo ""
