@echo off
cd /d "%~dp0"
echo Membangun dan menjalankan Personal Budgeting...
if not exist dist (
  call npm run build
)
start "" http://localhost:4800
node server/index.js
