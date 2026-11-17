# Swap Shop: Student Marketplace

[![CI](https://github.com/Prajan-Malla/Swap_shop/actions/workflows/ci.yml/badge.svg)](https://github.com/Prajan-Malla/Swap_shop/actions/workflows/ci.yml)

A web app where university students buy and sell used items within their campus:
create an account, post a listing with a photo, browse, search and filter by
category, view details, and edit, delete or mark your own listings as sold.
Only the seller can change a listing; the server enforces it.

**Live demo:** <https://swap-shop.onrender.com>. It is on a free tier, so the first load after a quiet period takes about a minute.

```
Browser (React + TypeScript)  →  Spring Boot REST API  →  PostgreSQL
```

## Quick start

```bash
# backend (Java 21): http://localhost:8080
cd main/backend
cp application-local.properties.example application-local.properties   # set your DB password
./mvnw spring-boot:run

# frontend (Node 20+): http://localhost:5173
cd main/frontend
npm install
npm run dev
```

Full setup, environment variables and a no-PostgreSQL demo mode: **[main/README.md](main/README.md)**.

## Repository layout

| Path | What it is |
|------|------------|
| [`main/backend`](main/backend) | Spring Boot API (Java 21, Maven wrapper) and its integration tests |
| [`main/frontend`](main/frontend) | React + TypeScript app (Vite) |
| [`main/docs`](main/docs) | [API reference](main/docs/API.md), [architecture and DB design](main/docs/Tech-Stack.md), [test results](main/docs/TESTING.md), [known limitations](main/docs/KNOWN-LIMITATIONS.md), [work division](main/docs/Checkpoint-Work-Divison.md) |
| [`main/Dockerfile`](main/Dockerfile) | One container serving the built frontend and the API |
| [`render.yaml`](render.yaml) | Render blueprint: free web service and PostgreSQL |
| [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | Runs backend tests and frontend type check, lint and build on every push and pull request |

## Tests

```bash
cd main/backend && ./mvnw test                                       # 14 API integration tests (H2, no PostgreSQL needed)
cd main/frontend && npm run typecheck && npm run lint && npm run build
```

## Team

- **Prajan Malla**: backend (Spring Boot, database, security)
- **Mir**: frontend (React)
