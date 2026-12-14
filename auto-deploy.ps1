# Automated Deployment Script for Contabo
# This script uses SSH.NET library for automated deployment

$server = "84.247.178.165"
$username = "root"
$password = "urQ91p5mhM~hNhkh"
$appPath = "/home/tender.pryro.com/app"

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "  Deploying to Contabo Server" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Deployment commands
$deployCommands = @"
set -e
cd $appPath
echo "Current directory: \$(pwd)"
echo ""
echo "Pulling latest code from GitHub..."
git pull origin main
echo ""
echo "Removing Next.js build lock..."
rm -f .next/lock
echo ""
echo "Building application..."
npm run build
echo ""
echo "Restarting PM2 process..."
pm2 restart tender
echo ""
echo "======================================"
echo "Deployment completed successfully!"
echo "======================================"
echo ""
echo "Latest commit:"
git log --oneline -1
echo ""
echo "PM2 Status:"
pm2 status tender
"@

# Try using ssh with password in a secure way
Write-Host "Connecting to server: $server" -ForegroundColor Yellow
Write-Host "User: $username" -ForegroundColor Yellow
Write-Host ""

# Method 1: Try with PowerShell SSH
try {
    Write-Host "Attempting deployment..." -ForegroundColor Green
    
    # Create a temporary expect-like script
    $expectScript = @"
#!/usr/bin/expect -f
set timeout -1
spawn ssh $username@$server "$deployCommands"
expect "password:"
send "$password\r"
expect eof
"@
    
    # Save to temp file
    $tempFile = [System.IO.Path]::GetTempFileName() + ".exp"
    $expectScript | Out-File -FilePath $tempFile -Encoding ASCII
    
    # Try to run with expect if available
    if (Get-Command expect -ErrorAction SilentlyContinue) {
        expect $tempFile
        Remove-Item $tempFile -Force
        Write-Host ""
        Write-Host "Deployment completed!" -ForegroundColor Green
    } else {
        Remove-Item $tempFile -Force
        throw "Expect not found"
    }
} catch {
    Write-Host ""
    Write-Host "Automated deployment not available on this system." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please deploy manually using one of these methods:" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "METHOD 1: Using Windows PowerShell" -ForegroundColor White
    Write-Host "1. Install OpenSSH: Settings > Apps > Optional Features > OpenSSH Client" -ForegroundColor Gray
    Write-Host "2. Run: ssh root@84.247.178.165" -ForegroundColor Gray
    Write-Host "3. Enter password when prompted" -ForegroundColor Gray
    Write-Host ""
    Write-Host "METHOD 2: Using PuTTY" -ForegroundColor White
    Write-Host "1. Download PuTTY from https://putty.org" -ForegroundColor Gray
    Write-Host "2. Connect to: 84.247.178.165:22" -ForegroundColor Gray
    Write-Host "3. Login and run commands below" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Commands to run on server:" -ForegroundColor Yellow
    Write-Host "-------------------------------------------" -ForegroundColor DarkGray
    Write-Host $deployCommands -ForegroundColor White
    Write-Host "-------------------------------------------" -ForegroundColor DarkGray
    Write-Host ""
    Write-Host "Or open DEPLOY_INSTRUCTIONS.md for detailed steps" -ForegroundColor Cyan
}
