# AGENTS.md

Sources: codebase (README, manifests, scripts, tests, result files under `.verification/`). Scope and rules below are inferred from the code.

## What this is (inferred from the code)

A Korean-language demo app for MO-601 production-line rebalancing after a delivery-date delay risk (journey `J-01`). A planner (생산계획 담당자) runs a flow in one of three execution modes (`분석`, `승인`, `승인 후 가용시간 변경`). A production-plan manager (생산계획 책임자) approves or rejects the rebalancing card. All external integrations are mocks: no work order or notice is ever sent. The result data is deterministic and hard-coded in `backend/app/adapters.py`.

## Layout

| Path | Owns |
|---|---|
| `backend/` | FastAPI service (Python package `app`), Alembic migrations, backend tests, Dockerfile |
| `backend/app/` | `main.py` (app, CORS, error handlers, `/health`), `routers.py` (HTTP routes), `services.py` (auth, flow, audit logic), `repositories.py` (DB access), `models.py` (SQLAlchemy tables), `schemas.py` (Pydantic), `adapters.py` (mock workflow boundary), `config.py` (settings), `database.py` (engine/session), `middleware.py` (correlation id, error handlers), `seed.py` |
| `backend/alembic/` | `env.py`, `versions/001_initial_schema.py`, `versions/002_unique_indexes.py` |
| `backend/tests/` | pytest suites |
| `frontend/` | React + Vite + TypeScript + Tailwind UI (`src/App.tsx` 조립, `src/components/` 화면 구성 요소, `src/lib/api-client.ts`, `src/lib/auth-context.tsx`, `src/lib/utils.ts`, `src/lib/view-model.ts` 표시용 순수 함수, `src/__tests__/`), nginx template, Dockerfile |
| `tests/e2e/` | Playwright specs (`app.spec.ts`, `_pipeline_guard.ts`) |
| `shared_config.json` | Values shared by frontend and backend contract: `api_base_path` (`/v1`), session storage key, login field names, execution modes |
| `.github/workflows/ci.yml` | CI for backend and frontend |
| `.verification/` | Test result XML (`pytest.xml`, `vitest.xml`, `playwright.xml`) |
| `.pass_summaries/` | Notes from earlier fix passes |
| `backend/build/`, `backend/line_rebalancing_api.egg-info/` | Generated packaging output; git-ignored; do not edit |

## Stack

- Backend (`backend/pyproject.toml`): Python >=3.11; fastapi >=0.111, uvicorn[standard], sqlalchemy >=2.0, alembic >=1.13, pydantic-settings >=2.3, bcrypt >=4.1, PyJWT >=2.8, psycopg[binary] >=3.1. Dev extras: pytest 8, httpx, ruff, mypy, pytest-cov. Ruff line length 120.
- Frontend (`frontend/package.json`): Node >=22.12; react, react-dom, react-router-dom, vite, typescript, tailwindcss 3.4.10, vitest, jsdom, testing-library, eslint (most are `latest`).
- Root `package.json`: `@playwright/test` ^1.66.0 only.
- Databases: SQLite by default (`sqlite:///./app.db`); PostgreSQL 16.4 via `docker-compose.postgres.yml` and CI.

## Run it

Declared in the files named; none were run while writing this file.

- Clean start, Unix (`start.sh`): checks Python 3.11+ and Node 22.12+, copies `backend/dev.env` to `backend/.env` if absent, rewrites `CORS_ORIGINS` in `backend/.env` to the frontend port, creates `.venv`, then in `backend/`: `pip install .`, `alembic upgrade head`, `python -c 'from app.seed import seed; seed()'`, `uvicorn app.main:app --host 0.0.0.0 --port "$BACKEND_PORT"`; and in `frontend/`: `npm install`, `npm run dev -- --port "$FRONTEND_PORT"`. PIDs go to `.pids`. `start.bat` / `stop.bat` are the Windows equivalents.
- Stop: `stop.sh` (kills the PIDs in `.pids`).
- Ports: backend `BACKEND_PORT` default 9000; frontend `FRONTEND_PORT` default 5173. UI `http://127.0.0.1:5173`, health `http://127.0.0.1:9000/health`. FastAPI's own docs routes are at the default `/docs`.
- Docker Compose (`docker-compose.yml`): services `backend` (port 9000 inside the network, SQLite on volume `app-data` at `/data/app.db`) and `frontend` (nginx on port 80, proxies `/api/` to `backend:9000`). Requires `JWT_SECRET_KEY` in the shell (`export JWT_SECRET_KEY=...; docker compose up --build`). The backend container runs `alembic upgrade head`, the seed, then uvicorn (`backend/Dockerfile`). For PostgreSQL add `-f docker-compose.postgres.yml` (README documents the SQLite form; the postgres file overrides `DATABASE_URL` and adds a `postgres` service).
- Manual backend (README): `cd backend`, create venv, `pip install ".[dev]"`, `cp dev.env .env`, `alembic upgrade head`, run the seed, `uvicorn app.main:app --port 9000`.
- Frontend scripts (`frontend/package.json`): `npm run dev`, `npm run build` (`tsc --noEmit && vite build`), `npm run type-check`, `npm run lint`, `npm test` (`vitest run`). The Vite dev server proxies `/api` to `127.0.0.1:${BACKEND_PORT:-9000}` (`frontend/vite.config.ts`).

## Tests

- Backend all: `cd backend && pytest` (CI, `ci.yml`, runs `ruff check app && mypy app && pytest --cov=app --cov-report=term-missing`). README shows `python -m pytest tests/ --timeout=60`; `pytest-timeout` is not in the dev extras of `backend/pyproject.toml`, so that flag is unverified.
- One backend file: `cd backend && pytest tests/test_flow_service.py`.
- Backend test DB: `backend/tests/conftest.py` builds an in-memory SQLite (`StaticPool`) with `Base.metadata.create_all` and overrides `get_db`; the app database is untouched. `test_pipeline_migration_parity.py` runs the Alembic migrations on an empty SQLite file and compares them to the models.
- Frontend: `cd frontend && npx vitest --run` or `npm test`. One file: `npx vitest run src/__tests__/App.test.tsx`.
- E2E (`playwright.config.ts`): `testDir ./tests/e2e`, 1 worker, base URL `http://127.0.0.1:5200`, no web server started by the config. Start backend and frontend first, with the frontend on port 5200 (for example `FRONTEND_PORT=5200 ./start.sh`), then run `npx playwright test` from the repo root. Specs import `test`/`expect` from `./_pipeline_guard`, which fails a test on any API response with status >= 400.
- Results left behind: `.verification/pytest.xml` (13 tests), `.verification/vitest.xml` (1 test), `.verification/playwright.xml` (7 tests): 0 failures, errors or skips in each. Tests that call `pytest.skip` exist in `test_pipeline_migration_parity.py` only when migrations do not apply or alembic cannot compare.

## API

All routes are under `/api/v1` (mounted in `backend/app/routers.py`); `/health` is outside it. The frontend builds `${VITE_API_URL ?? '/api'}${shared_config.api_base_path}${path}` (`frontend/src/lib/api-client.ts`), which yields the same prefix.

- `POST /api/v1/auth/login` (body `username`, `password`; returns `access_token`, `user`)
- `GET /api/v1/me`
- `POST /api/v1/flows` (body `execution_mode`, `correlation_id`)
- `POST /api/v1/flows/{correlation_id}/approval` (body `decision`: `APPROVED` or `REJECTED`)
- `GET /api/v1/flows/{correlation_id}`
- `GET /api/v1/flows/{correlation_id}/history` (`page`, `page_size`); 각 항목은 기존 7개 키와 오프셋 포함 ISO 8601 `occurred_at`을 가진다(최신순). `actor`는 start에서 사용자 이름, approve에서 역할이며 backend는 통일하지 않고 frontend가 둘 다 처리한다.

Auth: Bearer JWT (HS256) whose hash is stored in `session_records`; 60-minute sessions (`session_minutes`); more than 5 failed logins per username per minute returns 429 (in-memory). Every request gets an `X-Correlation-ID` response header. Errors return `{"detail", "status_code"}` with Korean messages. Only GET and POST are allowed by CORS.

Tables (`backend/app/models.py`): `users`, `session_records`, `flow_runs`, `audit_logs`.

## Data, seed, reset

- Seed (`backend/app/seed.py`, also run in the app lifespan when `SEED_DEMO` is true): creates `planner` (role 생산계획 담당자) and `manager` (role 생산계획 책임자). It skips creation when user `planner` exists (read from the code, not run). Passwords are literals in `seed.py` and are also printed by `start.sh`; they are not repeated here.
- Reset: delete the SQLite file (`backend/app.db` locally, volume `app-data` in Docker, volume `postgres_data` for PostgreSQL), then run `alembic upgrade head` and the seed again.
- New migration: add `backend/alembic/versions/NNN_name.py` with `down_revision` set to the previous revision (latest is `002_unique_indexes`). SQLite cannot alter columns or constraints in place, so migrations use `op.batch_alter_table` (as in 002). Keep `backend/schema.sql` consistent by hand if you change tables (unverified how it is used).

## Configuration

`backend/app/config.py` (`Settings`, reads `backend/.env`): `APP_ENV`, `DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS`, `SEED_DEMO`, `SESSION_MINUTES`. Defaults live in that class. Templates: `backend/.env.example`, `backend/dev.env`. Outside `APP_ENV=development` an empty `JWT_SECRET_KEY` raises at startup. Frontend: `VITE_API_URL` (optional), `BACKEND_PORT` (dev proxy), `BACKEND_HOST` (nginx template). Never commit real values; `.env` is git-ignored.

Logs: uvicorn writes to the console; Alembic logging is configured in `backend/alembic.ini` (level INFO for `alembic`, WARN otherwise).

## Rules for changes (all tagged `code`, i.e. conventions inferred from the repo)

1. **Keep every external integration mocked.** Put workflow results only in `backend/app/adapters.py` (`MockWorkflowAdapter`); do not add network clients or real sends. The product states that real work orders and notices are not transmitted, and the notices text says so. Check: `backend/tests/test_flow_acceptance.py`.
2. **Layer direction: `routers.py` -> `services.py` -> `repositories.py` -> `models.py`.** Routers call services; services use repositories and the adapter. Keep DB queries in `repositories.py`. (Existing `routers.py` `flow` route reads through `FlowService(db).repo`; follow the service route for new code.)
3. **Only a user whose role is `생산계획 책임자` may approve or reject**, and only a flow in state `승인 대기`; others get 403 / 409 (`FlowService.approve`). Approval must not change the plan: `plan_changed` stays false. Check: `backend/tests/test_flow_e2e_http.py`.
4. **Read settings only through `app.config.settings`**; do not read environment variables elsewhere.
5. **Change the schema only through Alembic migrations**, and keep them matching `models.py`. Check: `backend/tests/test_pipeline_migration_parity.py`. Do not edit or delete that file or `tests/e2e/_pipeline_guard.ts`; the pipeline rewrites them.
6. **All frontend HTTP goes through `frontend/src/lib/api-client.ts`**, which takes the base path, storage key and execution modes from `shared_config.json`. Change the shared values there, not inline. A 401 clears the session and redirects to `/login`.
7. **Keep user-facing text in Korean** and keep the `분석` / `승인` / `승인 후 가용시간 변경` mode names identical in `shared_config.json`, `adapters.py` and the UI.
8. **Never write secret values, passwords or `.env` contents into docs or commits.**

## Add something

- Endpoint: schema in `schemas.py`, logic in `services.py`, query in `repositories.py`, route in `routers.py`, then a test in `backend/tests/` (HTTP style in `test_flow_e2e_http.py`) and the client method in `frontend/src/lib/api-client.ts`.
- Table: model in `models.py`, new Alembic revision, then the repository.
- Page: routes are declared in `frontend/src/App.tsx` (`/login`, `/`, catch-all `*`); add the route there and an e2e spec in `tests/e2e/`.

## Known differences between files

- README suggests `--timeout=60` for pytest; the dependency is not declared (see Tests).
- CI uses Node 20.19 while `frontend/package.json` and `start.sh` require Node >=22.12.
- `frontend/src/__tests__/App.test.tsx` is a single contract-text test.

## Reports

Result XML: `.verification/pytest.xml`, `.verification/vitest.xml`, `.verification/playwright.xml` (older run in `.verification/archive/`). Fix-pass notes: `.pass_summaries/*.md`. Demo walkthrough: `README.md`.
