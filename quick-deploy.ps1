# Quick Deploy Script
# Run this manually to deploy to Contabo

Write-Host "`n🚀 DEPLOYING TO CONTABO SERVER`n" -ForegroundColor Cyan

$server = "root@84.247.178.165"
$deployPath = "/home/tender.pryro.com/app"

Write-Host "📋 Commands that will run on server:" -ForegroundColor Yellow
Write-Host "-----------------------------------" -ForegroundColor Gray
Write-Host "cd $deployPath"
Write-Host "git pull origin main"
Write-Host "rm -f .next/lock"
Write-Host "npm run build"
Write-Host "pm2 restart tender"
Write-Host "-----------------------------------`n" -ForegroundColor Gray

Write-Host "🔐 You will be prompted for the server password`n" -ForegroundColor Yellow

# Open SSH session
ssh $server "cd $deployPath && git pull origin main && rm -f .next/lock && npm run build && pm2 restart tender && echo '✅ Deployment complete!' && git log --oneline -1"

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ DEPLOYMENT SUCCESSFUL!`n" -ForegroundColor Green
} else {
    Write-Host "`n❌ Deployment failed. Check the error above.`n" -ForegroundColor Red
}
