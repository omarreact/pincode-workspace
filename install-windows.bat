@echo off
setlocal
cd /d "%~dp0"
where docker >nul 2>&1
if errorlevel 1 (
  echo Install Docker Desktop with the WSL2 backend, then run this again.
  exit /b 1
)
if not exist "D:\PINCODE-IT-DATA" mkdir "D:\PINCODE-IT-DATA"
for %%D in (files projects attachments chat-files documentation avatars temporary backups trash) do (
  if not exist "D:\PINCODE-IT-DATA\%%D" mkdir "D:\PINCODE-IT-DATA\%%D"
)
if not exist ".env" copy /Y ".env.example" ".env"
echo Edit .env and set POSTGRES_PASSWORD and BETTER_AUTH_SECRET before starting.
echo Then run start-workspace.bat
