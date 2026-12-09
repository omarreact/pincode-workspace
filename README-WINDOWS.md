# PINCODE IT on the office Surface

This is the self-hosted setup for the Windows computer at `192.168.1.8`. The hosted preview is a separate mode and is not the office database.

## What you need

- Windows 10 Pro
- Docker Desktop using the WSL2 backend
- The project folder on the Surface
- `D:\PINCODE-IT-DATA` for files and backups

Do not turn off Windows Firewall. Allow inbound TCP port 80 on private networks only.

## First install

1. Reserve `192.168.1.8` for this laptop in the router (`192.168.1.1`). Use the laptop's Wi-Fi MAC address and a DHCP reservation so the address does not move.
2. Double-click `install-windows.bat`.
3. Edit `.env`. Set `POSTGRES_PASSWORD` and `BETTER_AUTH_SECRET` to long random values. Leave `AUTH_INSECURE_LAN=1` only while the site is plain HTTP on the office LAN.
4. Double-click `start-workspace.bat`.
5. From another office computer, open `http://192.168.1.8`.
6. Create the first account and finish setup. That person is Super Admin.
7. Invite everyone else. On this LAN server, sign-up without an invitation is rejected.

PostgreSQL is not published to the office network. Only the workspace app is reachable on port 80.

## HTTPS

Prefer a private certificate that office PCs trust, then set:

- `BETTER_AUTH_URL=https://192.168.1.8`
- `AUTH_INSECURE_LAN=0`
- `LAN_ORIGINS=https://192.168.1.8`

Put TLS in front of port 80 (a reverse proxy on the Surface). Insecure cookies are refused unless `AUTH_INSECURE_LAN=1` and the site host is a private address.

## Startup

Docker Desktop can start with Windows. `restart: unless-stopped` brings the database and app back after a reboot.

## Health

Open Admin → Server health. It should say the database is Postgres and storage is filesystem.

## Limits

Uploads default to 500 MB (`MAX_UPLOAD_BYTES`). The storage quota in Admin is separate and starts at 5 GB.
