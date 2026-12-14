# Manual Deployment Instructions for Contabo

## Server Details
- **IP:** 84.247.178.165
- **User:** root
- **Password:** urQ91p5mhM~hNhkh
- **App Path:** /home/tender.pryro.com/app

## Deployment Steps

### Option 1: Using SSH Client (Recommended)

1. Open your SSH client (PuTTY, Terminal, or Git Bash)

2. Connect to the server:
   ```bash
   ssh root@84.247.178.165
   ```

3. Enter password when prompted: `urQ91p5mhM~hNhkh`

4. Run the following commands:
   ```bash
   cd /home/tender.pryro.com/app
   git pull origin main
   rm -f .next/lock
   npm run build
   pm2 restart tender
   echo "Deployed successfully at $(date)"
   git log --oneline -1
   ```

5. Wait for the build to complete (may take 2-5 minutes)

6. Verify the deployment:
   ```bash
   pm2 status
   pm2 logs tender --lines 20
   ```

### Option 2: Using PuTTY (Windows)

1. Open PuTTY
2. Enter Host Name: `84.247.178.165`
3. Port: `22`
4. Connection Type: SSH
5. Click "Open"
6. Login as: `root`
7. Password: `urQ91p5mhM~hNhkh`
8. Run the commands from Option 1 step 4

### Option 3: Using Git Bash (Windows)

1. Open Git Bash
2. Run:
   ```bash
   ssh root@84.247.178.165
   ```
3. Enter password when prompted
4. Run the commands from Option 1 step 4

## What This Deployment Includes

✅ **Comprehensive Tender Generation System:**
- Database migration for new tender structure fields
- Settings page with detail level selector (specific/expanded/both)
- Document structure toggles (cover page, presentation, bid forms)
- Smart AI-powered document filtering
- Multi-page proposal generation with page breaks
- Signature and stamp integration on all forms
- Enhanced DOCX download with proper formatting

✅ **New Features:**
- Cover page with tender details
- Company presentation page (Who We Are)
- Bid submission form with signature/stamp
- Bidder information form
- Company profile document
- Requirement-specific document filtering

## After Deployment

### 1. Run Database Migration

Go to Supabase SQL Editor and run:
```sql
-- File: supabase-tender-structure-migration.sql
-- (Copy content from the file and run it)
```

### 2. Test New Features

1. Go to https://tender.pryro.com
2. Login to your account
3. Go to Settings → Proposal tab
4. You should see:
   - **Pricing & Detail Level** selector
   - **Tender Document Structure** checkboxes
   - Smart document filtering toggle
5. Configure your preferences
6. Generate a test proposal
7. Download as DOCX and verify structure

### 3. Verify Deployment

Check the application is running:
```bash
ssh root@84.247.178.165
pm2 status
pm2 logs tender --lines 50
```

Look for any errors in the logs.

## Troubleshooting

### Build Fails
```bash
cd /home/tender.pryro.com/app
npm install
npm run build
pm2 restart tender
```

### Port Already in Use
```bash
pm2 delete tender
npm run build
pm2 start npm --name tender -- start
```

### Git Pull Fails
```bash
cd /home/tender.pryro.com/app
git reset --hard origin/main
git pull origin main
```

### Check Application Logs
```bash
pm2 logs tender
pm2 logs tender --err
```

## Deployment Status

The code is already pushed to GitHub on the `main` branch with commit:
```
bbd2780 - update app and add onboarding system
```

All changes are ready to deploy!
