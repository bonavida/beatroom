.PHONY: dev install check check-backend check-frontend format api-types

dev: ## Start the database, API and frontend
	docker compose up --build

install: ## Install dependencies on the host
	cd backend && uv sync --locked
	cd frontend && npm ci
	cd tools/api-types && npm ci

check: check-backend check-frontend ## Run every check except the API types drift check

check-backend: ## Needs the database: docker compose up -d db
	cd backend && uv run ruff format --check .
	cd backend && uv run ruff check .
	cd backend && uv run mypy
	cd backend && uv run pytest

check-frontend:
	cd frontend && npm run format:check
	cd frontend && npm run lint
	cd frontend && npm run typecheck
	cd frontend && npm test
	cd frontend && npm run build

format: ## Format the code in place
	cd backend && uv run ruff format .
	cd frontend && npm run format

api-types: ## Regenerate the OpenAPI schema and the frontend types
	cd backend && uv run python -m app.openapi > openapi.json
	cd tools/api-types && npm run generate
