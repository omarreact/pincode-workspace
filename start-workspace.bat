@echo off
cd /d "%~dp0"
docker compose up -d --build
docker compose ps
echo Open http://192.168.1.8 after the app reports healthy.
