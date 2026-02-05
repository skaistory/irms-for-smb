# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**IRMS** (Internal Record Management System) — a no-code internal workflow platform for small businesses. Users define document types (DocTypes) and business processes entirely through the UI, without code changes. The spec is in `project.md`.

## Current Status

Phase 1 (Foundation) scaffold is in place. Docker Compose, FastAPI backend, React SPA, Keycloak realm definition, and Alembic migration harness are all wired up. Phase 2 (DocType Engine & Form Designer) is next.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11+ — FastAPI + SQLAlchemy (async) |
| Frontend | React 18 + TypeScript + Vite |
| Auth/Identity | Keycloak (OIDC/SSO) |
| Database | PostgreSQL 16 — JSONB for dynamic schemas |
| PDF generation | WeasyPrint or Playwright (not yet chosen) |
| Orchestration | Docker + Docker Compose |
| Reverse proxy | Nginx |

## Commands

### Docker (full stack)
```sh
cp .env.example .env          # edit secrets if needed
docker compose up -d          # start all services
docker compose logs -f backend
docker compose down
```

### Backend (local dev)
```sh
cd backend
pip install -e ".[dev]"       # installs app + dev deps (pytest, ruff, psycopg2)
uvicorn app.main:app --reload # runs on localhost:8000

# Migrations (requires DATABASE_URL env var or running postgres locally)
alembic revision --autogenerate -m "describe change"
alembic upgrade head
```

### Frontend (local dev)
```sh
cd frontend
npm install
npm run dev                   # Vite dev server on localhost:5173, proxies /api → 8000
npm run build                 # production bundle
npm run lint                  # eslint
```

### During local dev, start only the services the frontend/backend need:
```sh
docker compose up -d postgres keycloak
```
Then run the backend and frontend outside Docker. The Vite proxy forwards `/api/*` to `localhost:8000`; Keycloak is directly at `localhost:8080`.

## Architecture & Key Design Decisions

### Service topology (Docker Compose)
Five containers are planned: **Nginx** (reverse proxy) → **Frontend** (static SPA) and **Backend API** (business logic). **Keycloak** handles auth. **PostgreSQL** stores both application data and Keycloak's own user database.

### Dynamic schema via JSONB
DocTypes are *not* backed by dedicated database tables. Instead:
- **DocType Metadata** (field definitions, types, validation rules) is stored as JSONB.
- **Document Content** (user-submitted data) is also stored as JSONB.

This means queries against document field values will need to use PostgreSQL's JSONB operators. Index strategy for JSONB fields should be considered early.

### Permission model
Permissions are **group-scoped** and **lifecycle-state-scoped**. A permission record looks like:
`(Group, DocType, LifecycleState) → {read, write, modify, delete, approve}`

Keycloak owns group/role membership. The backend must fetch group info from Keycloak tokens (or via the Keycloak Admin API) and evaluate permissions at the middleware level before every request.

### Document lifecycle
Documents flow through states: **Draft → Review → Approval → Complete**. State transitions and which roles/groups can trigger them are defined per DocType. The transition engine is a core backend component.

### Print/PDF pipeline
Templates are registered per DocType using HTML + Handlebars. At export time, document data is mapped into the template, and the resulting HTML is converted to PDF.

## Phased Roadmap (from project.md)

1. **Foundation** — Docker Compose setup (PostgreSQL, Keycloak), backend↔Keycloak OIDC integration, basic SPA scaffold + routing.
2. **DocType Engine & Form Designer** — Dynamic form rendering from metadata, Form Designer UI, document CRUD.
3. **Workflow & Advanced Authorization** — State-transition logic, Keycloak group/role → permission middleware.
4. **Output & Stabilization** — PrintTemplate registration, PDF conversion, UI/UX polish.

## Layout

```
backend/
  app/
    main.py            – FastAPI app instance, router registration
    settings.py        – pydantic-settings: DATABASE_URL, KEYCLOAK_* pulled from env
    auth/keycloak.py   – JWT validation against Keycloak; public-key TTL cache
    database/
      engine.py        – async SQLAlchemy engine, Base class, get_db() dependency
      models.py        – DocType, Document, Permission ORM models
    routers/health.py  – GET /api/health (smoke-test endpoint)
  alembic/             – migration harness; env.py swaps +asyncpg → sync driver
  pyproject.toml       – single source of deps; pip install -e ".[dev]"

frontend/
  src/
    App.tsx            – top-level router (/, /login, /callback)
    pages/
      Login.tsx        – starts the Keycloak PKCE authorize flow
      Callback.tsx     – exchanges the auth code for tokens
  .env.development     – VITE_KEYCLOAK_* vars for local dev
  vite.config.ts       – dev-server proxy: /api → localhost:8000

nginx/nginx.conf       – reverse proxy: /api/ → backend, / → frontend
keycloak/irms-realm.json – realm + clients + seed admin user (auto-imported)
postgres/init.sql      – creates the keycloak database on first run
```

## Important Conventions to Maintain

- **Language in spec docs is Korean** — preserve that convention for any new documentation or comments that are domain/business-facing.
- **No-code philosophy** — any new DocType field type, workflow state, or permission rule should be data-driven (defined via the UI/database), never requiring a code deployment.
- **Keycloak is the identity source of truth** — do not duplicate user/group data in the application database. Fetch or cache from Keycloak only.
