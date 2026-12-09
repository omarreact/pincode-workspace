@echo off
setlocal
cd /d "%~dp0"
if not exist "D:\PINCODE-IT-DATA\backups" mkdir "D:\PINCODE-IT-DATA\backups"
for /f %%I in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmmss"') do set STAMP=%%I
echo Writing PostgreSQL custom dump...
docker compose exec -T db pg_dump -U pincode -d pincode -Fc -f /tmp/pincode.dump
docker compose cp db:/tmp/pincode.dump "D:\PINCODE-IT-DATA\backups\postgres-%STAMP%.dump"
echo Database dump: D:\PINCODE-IT-DATA\backups\postgres-%STAMP%.dump
echo File storage already lives in D:\PINCODE-IT-DATA and is included when you copy that folder.
echo The app also writes its own checked archive from Admin, Backups.
