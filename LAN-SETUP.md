# Office network

| Item | Value |
| --- | --- |
| Server | Surface Laptop 4, 16 GB RAM |
| Address | `192.168.1.8` |
| Router | `192.168.1.1` |
| App | `http://192.168.1.8` |
| Data | `D:\PINCODE-IT-DATA` |

## DHCP reservation

1. Open the router admin page at `http://192.168.1.1`.
2. Find the Surface under DHCP clients and copy its MAC address.
3. Add a reservation: MAC → `192.168.1.8`.
4. Renew the laptop's Wi-Fi lease, or reboot it, and confirm `ipconfig` shows `192.168.1.8`.

## Firewall

Keep Windows Firewall on.

Allow an inbound rule:

- Program or port: TCP 80
- Scope: local subnet, or remote addresses `192.168.0.0/16`, `10.0.0.0/8`, `172.16.0.0/12`
- Profile: Private only

Do not allow port 5432. The database stays on the Docker network.

## If a teammate cannot connect

- Confirm both machines are on the same office Wi-Fi, not a guest network.
- From the other PC, `ping 192.168.1.8`.
- On the Surface, `docker compose ps` should show `app` and `db` as healthy.
- Do not use the public preview login for office data. Office accounts live only in this Postgres database.
