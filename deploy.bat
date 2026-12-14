@echo off
echo =====================================
echo   Deploying to Contabo Server
echo =====================================
echo.
echo Please connect via SSH and run these commands:
echo.
echo ssh root@84.247.178.165
echo.
echo Then run:
echo.
echo cd /home/tender.pryro.com/app
echo git pull origin main
echo rm -f .next/lock
echo npm run build
echo pm2 restart tender
echo.
echo Password: urQ91p5mhM~hNhkh
echo.
pause
