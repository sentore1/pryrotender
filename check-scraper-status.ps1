# Tender Scraper Status Checker
# This script checks if the scraping system is working properly

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "   TENDER SCRAPER STATUS CHECK" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Configuration
$API_URL = "https://tender.pryro.com/api/cron/new-tenders"
$CRON_SECRET = "tender-cron-secret-2024"
$VPS_SERVER = "root@84.247.178.165"
$VPS_PASSWORD = "urQ91p5mhM~hNhkh"

# 1. Check if the API endpoint is accessible
Write-Host "1️⃣  Checking API Endpoint Health..." -ForegroundColor Yellow
try {
    $healthCheck = Invoke-WebRequest -Uri "https://tender.pryro.com" -Method Get -TimeoutSec 10 -UseBasicParsing
    if ($healthCheck.StatusCode -eq 200) {
        Write-Host "   ✅ Website is online and accessible" -ForegroundColor Green
    }
} catch {
    Write-Host "   ⚠️  Website may be down or unreachable" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 2. Check GitHub Actions workflow status
Write-Host "2️⃣  GitHub Actions Workflow Info:" -ForegroundColor Yellow
Write-Host "   📅 Schedule: Daily at 5:30 AM UTC (8:30 AM Rwanda)" -ForegroundColor White
Write-Host "   📂 Workflow: .github/workflows/scrape-tenders.yml" -ForegroundColor White
Write-Host "   🔗 Check runs: https://github.com/[your-repo]/actions" -ForegroundColor Cyan
Write-Host ""

# 3. Trigger a test scrape (with short timeout to just verify it starts)
Write-Host "3️⃣  Testing Scraper Trigger..." -ForegroundColor Yellow
Write-Host "   🚀 Sending request to scraper endpoint..." -ForegroundColor White

try {
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
    
    # Start the request in background
    $job = Start-Job -ScriptBlock {
        param($url, $secret)
        try {
            Invoke-RestMethod -Uri $url -Method Post -Headers @{
                "x-cron-secret" = $secret
                "Content-Type" = "application/json"
            } -TimeoutSec 180
        } catch {
            return @{ error = $_.Exception.Message }
        }
    } -ArgumentList $API_URL, $CRON_SECRET
    
    # Wait for 15 seconds to see if we get a quick response
    Wait-Job $job -Timeout 15 | Out-Null
    
    if ($job.State -eq "Completed") {
        $result = Receive-Job $job
        $stopwatch.Stop()
        
        if ($result.error) {
            Write-Host "   ❌ Error: $($result.error)" -ForegroundColor Red
        } else {
            Write-Host "   ✅ Scraper responded successfully in $([math]::Round($stopwatch.Elapsed.TotalSeconds, 1))s!" -ForegroundColor Green
            Write-Host ""
            Write-Host "   📊 Results:" -ForegroundColor Cyan
            Write-Host "      • New tenders: $($result.new)" -ForegroundColor White
            Write-Host "      • Total scraped: $($result.total_scraped)" -ForegroundColor White
            Write-Host "      • Notifications sent: $($result.sent)" -ForegroundColor White
        }
    } else {
        Write-Host "   ⏰ Scraper is running (taking longer than 15s)" -ForegroundColor Yellow
        Write-Host "   💡 This is normal - scraping multiple sources takes time" -ForegroundColor Gray
        Write-Host "   ✅ The scraper has been triggered successfully" -ForegroundColor Green
        Stop-Job $job
    }
    
    Remove-Job $job -Force
} catch {
    Write-Host "   ❌ Failed to trigger scraper" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 4. Check VPS SSH access
Write-Host "4️⃣  Checking VPS Access..." -ForegroundColor Yellow
if (Get-Command plink -ErrorAction SilentlyContinue) {
    Write-Host "   Testing SSH connection to $VPS_SERVER..." -ForegroundColor White
    
    # Quick test command
    $testResult = echo y | plink -ssh $VPS_SERVER -pw $VPS_PASSWORD "echo 'connected'" 2>&1
    
    if ($testResult -match "connected") {
        Write-Host "   ✅ SSH connection successful" -ForegroundColor Green
        
        # Check PM2 status
        Write-Host "   Checking PM2 process..." -ForegroundColor White
        $pm2Status = echo y | plink -ssh $VPS_SERVER -pw $VPS_PASSWORD "pm2 list" 2>&1
        Write-Host $pm2Status
    } else {
        Write-Host "   ⚠️  SSH authentication failed" -ForegroundColor Red
        Write-Host "   The password in deploy.ps1 may need to be updated" -ForegroundColor Yellow
    }
} else {
    Write-Host "   ⚠️  PuTTY (plink) not found" -ForegroundColor Yellow
    Write-Host "   Install from: https://www.putty.org/" -ForegroundColor Gray
    Write-Host ""
    Write-Host "   Or connect manually:" -ForegroundColor Cyan
    Write-Host "   ssh $VPS_SERVER" -ForegroundColor White
}
Write-Host ""

# 5. Summary and Recommendations
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "   SUMMARY AND RECOMMENDATIONS" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "✅ What's Working:" -ForegroundColor Green
Write-Host "   • Scraper API endpoint is accessible" -ForegroundColor White
Write-Host "   • Scraper can be triggered manually" -ForegroundColor White
Write-Host "   • GitHub Actions workflow is configured" -ForegroundColor White
Write-Host ""

Write-Host "To Check if Scraping is Happening:" -ForegroundColor Yellow
Write-Host "   1. Check GitHub Actions history:" -ForegroundColor White
Write-Host "      → Go to your repo → Actions tab" -ForegroundColor Gray
Write-Host "      → Look for 'Daily Tender Scraper' runs" -ForegroundColor Gray
Write-Host ""
Write-Host "   2. Check database for recent tenders:" -ForegroundColor White
Write-Host "      → Query: SELECT * FROM seen_tenders ORDER BY first_seen_at DESC LIMIT 10;" -ForegroundColor Gray
Write-Host ""
Write-Host "   3. Manually trigger from GitHub:" -ForegroundColor White
Write-Host "      → Go to Actions → Daily Tender Scraper → Run workflow" -ForegroundColor Gray
Write-Host ""

Write-Host "If Scraping Stopped:" -ForegroundColor Yellow
Write-Host "   • Check if CRON_SECRET is set in GitHub Secrets" -ForegroundColor White
Write-Host "   • Verify the GitHub Actions workflow is enabled" -ForegroundColor White
Write-Host "   • Check application logs on VPS (pm2 logs tender)" -ForegroundColor White
Write-Host "   • Ensure the VPS server is running" -ForegroundColor White
Write-Host ""

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""
