@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
  echo Usage: restore-workspace.bat D:\PINCODE-IT-DATA\backups\postgres-YYYYMMDD-HHMMSS.dump
  exit /b 1
)
echo This replaces the office database. Stop people from using the workspace first.
docker compose stop app
docker compose cp "%~1" db:/tmp/restore.dump
docker compose exec -T db pg_restore -U pincode -d pincode --clean --if-exists /tmp/restore.dump
docker compose start app
echo If file storage was copied separately, put it back under D:\PINCODE-IT-DATA before starting work.
echo See BACKUP-RESTORE.md.
