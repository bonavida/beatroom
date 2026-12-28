.PHONY: dev install check check-backend check-frontend e2e format api-types

dev: ## Start the database, API and frontend
	docker compose up --build

install: ## Install dependencies on the host
	cd backend && uv sync --locked
	cd frontend && pnpm install --frozen-lockfile
	cd tools/api-types && pnpm install --frozen-lockfile

check: check-backend check-frontend ## Run every check except the API types drift check

check-backend: ## Needs the database: docker compose up -d db
	cd backend && uv run ruff format --check .
	cd backend && uv run ruff check .
	cd backend && uv run mypy
	cd backend && uv run pytest

check-frontend:
	cd frontend && pnpm run format:check
	cd frontend && pnpm run lint
	cd frontend && pnpm run typecheck
	cd frontend && pnpm test
	cd frontend && pnpm run build

e2e: ## Needs a browser once: cd frontend && pnpm exec playwright install chromium
	cd frontend && pnpm run e2e

format: ## Format the code in place
	cd backend && uv run ruff format .
	cd frontend && pnpm run format

api-types: ## Regenerate the OpenAPI schema and the frontend types
	cd backend && uv run python -m app.openapi > openapi.json
	cd tools/api-types && pnpm run generate
