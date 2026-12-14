# Deploy to Contabo Server
$password = "urQ91p5mhM~hNhkh"
$server = "root@84.247.178.165"
$deployPath = "/home/tender.pryro.com/app"

Write-Host "Connecting to Contabo server..." -ForegroundColor Cyan

# Use plink (PuTTY) if available, otherwise use ssh with expect
$commands = @"
cd $deployPath
git pull origin main
rm -f .next/lock
npm run build
pm2 restart tender
echo 'Deployed successfully at $(date)'
git log --oneline -1
"@

# Try using plink (PuTTY command line)
if (Get-Command plink -ErrorAction SilentlyContinue) {
    Write-Host "Using plink..." -ForegroundColor Yellow
    echo y | plink -ssh $server -pw $password $commands
} else {
    Write-Host "plink not found. Manual deployment needed." -ForegroundColor Red
    Write-Host "Commands to run on server:" -ForegroundColor Yellow
    Write-Host $commands -ForegroundColor White
}
