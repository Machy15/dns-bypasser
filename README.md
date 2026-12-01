# Proxy (Scramjet) – deploy z gitu

1. Nahraj tuhle složku do svého GitHub repozitáře.
2. Na hostingu s deployem z gitu (Render, Railway, Koyeb, Fly.io, VPS s Dockerem…)
   vyber repozitář – Dockerfile se použije automaticky. Port se bere z `PORT`.
3. Otevři adresu, kterou ti hosting přidělí. Stav, port, IP a log: `/status`.

Volitelné proměnné prostředí:
- `ACCESS_USER` + `ACCESS_PASS` – zapne heslo (doporučeno, jinak je proxy otevřená všem)
- `PORT` – port (výchozí 3030)

Lokálně: `npm install && npm start`.
