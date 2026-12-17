# Canopy energy drink store

Canopy uses React, TypeScript, Vite, Spring Boot and PostgreSQL. Checkout simulates payments.

## Run locally

Start Docker Desktop. Install Node.js 24 and JDK 21, then run these commands from the project root.

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The dev script starts PostgreSQL, Spring Boot and Vite.
Press Ctrl+C in the original terminal to stop the app. Run `docker compose stop postgres` to stop the database.

To run everything in Docker, use `sh deployment/start.sh` from the project root with Docker Compose v2 and OpenSSL.
Stop the stack with `docker compose down`.

## Local demo credentials

| Service | Username | Password |
| --- | --- | --- |
| [Store admin](http://localhost:5173/#/login) | `admin` | `Canopy-Admin-4413` |
| PostgreSQL · `127.0.0.1:5432/ecommerce` | `ecommerce` | `DB_PASSWORD` in the root `.env` |

Use the public admin login only on your machine. Setup skips it if an administrator or the username `admin` already exists.
Set `DEMO_ADMIN=false` in your shell before first startup to skip it.

Both launchers generate database passwords on first run. For a fixed local password, create `.env` **before first startup**
with `DB_PASSWORD=ecommerce_demo` and a separate random `POSTGRES_PASSWORD` on the next line.

## Tests

- In `frontend`, run `npm run build` and `node --test tests/*.test.mjs`.
- In PowerShell, set `JAVA_HOME` to JDK 21 and run `.\mvnw.cmd verify` from `backend`.
- From the project root, run `.\backend\tests\admin.ps1 -All` for API tests against a temporary database.
  Add `-Browser` to test the built storefront with Chrome and Playwright installed.
