---
name: add-endpoint
description: Add an endpoint to the Beatroom API, or change one, with its tests, migration and generated types. Use for any new or changed route in backend/app.
argument-hint: "[what the endpoint does]"
---

# Add an endpoint

Endpoint: $ARGUMENTS

`backend/CLAUDE.md` has the conventions. This is the order of the work, and what is easy to forget.
`backend/app/sounds/` and `backend/tests/sounds/test_router.py` are a complete example.

## 1. Agree on the contract

Before writing code, say in a few lines: method and path, who can use it, what it receives and returns, and each
error with its status. Stop and ask only if something cannot be deduced from the request or `docs/specs/`.

## 2. Build it, from the inside out

1. **Model**, only if the data changes: the model, its import in `migrations/env.py` if the file is new, and the
   migration. The previous version answers while it runs, so add now, and remove one deployment after the last use.
2. **Errors**: a `DomainError` in the `errors.py` of the domain, and its status in `app/error_handler.py`.
3. **Service**: functions that receive `db`. Filter by owner in the query itself, and answer the same for something
   that is missing and something of another person.
4. **Schemas**: limit the length of every text and list that comes from outside.
5. **Router**: `response_model`, the status if it is not 200, and every error in `responses`, because the frontend
   types come from there. The function name becomes the operation id. A new router is included in `app/main.py`.

Ask what happens when two requests arrive at once, and whether an open page of the previous version still works.

## 3. Test it through HTTP

In `backend/tests/<domain>/test_router.py`, with the `client` fixture and the helpers of `tests/requests.py`:

- It works, and a later request sees the change.
- Each error of the contract, including the values just outside each limit.
- Without a session it answers 401, and with the session of another person, 404. If the domain has a `ROUTES` list,
  add the route there.

From `backend/`, `uv run pytest tests/<domain>` runs only these.

Then check that the tests can fail. Stage the work with `git add`, break the code on purpose, for example by
removing the filter by owner, and run them. Undo it with `git restore <file>`, not with another edit, and check that
`git diff` is empty.

## 4. Connect the frontend

1. `make api-types`, and commit both generated files with the change that causes them.
2. If the interface uses it, add a query or mutation to the `api.ts` of the feature. Components never call the API.

## 5. Finish

Run `make check`. Say what was checked, and what was not.
