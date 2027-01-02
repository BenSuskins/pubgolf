# Pub Golf

Pub Golf has a Go backend, a Next.js frontend, and Playwright browser tests.

## Frontend rendering

Prefer server rendering where feasible. When data is unavailable, provide useful basic content as the fallback without an error message.

## Commands

Use Make as the entry point. Run `make setup` to install dependencies.
Run `make backend` and `make frontend` in separate terminals.
Run `make backend-test`, `make frontend-test`, `make lint`, and `make e2e` before opening a PR.
Run `make backend-build` for the backend executable and `cd apps/frontend && bun run build` for the frontend production build.

## Backend design

The Go module lives in `apps/backend`. Use Go 1.27.5 and Bun for frontend tools.

- `internal/domain` owns the protected Round aggregate, its rules, typed facts, and failures.
- `internal/application` owns `Service` (the round use cases), PlaceSearch, and their ports.
- `internal/adapters` owns HTTP/SSE, SQLite, upstream HTTP, product metrics, telemetry, and fakes.
  `telemetry` is the same in every Go service: edit it in `repo-templates`, never here.
- `cmd/pubgolf` handles process signals. `internal/bootstrap` wires adapters and owns the server lifecycle.

Dependencies point inward. Keep HTTP, SQL, JSON encoding, and vendor clients in adapters.
Pass time, identifiers, and random outcomes into the core.
Apply rules through `*Round` methods that check everything before changing anything. Keep aggregate state private.
Use validated reconstruction and defensive snapshots. Treat zero as a played score.
Keep permission checks inside use cases against the loaded round. Save a whole round atomically.
Make every round change through `Service.update`, so one lock covers load, save, and publish.
Generate timestamps, identifiers, and random outcomes in `Service`, before applying a change.
Publish domain facts and browser snapshots independently after commit. Record success metrics from committed facts.
Never log a player's name or ID, a game code, or anything a person typed.
Keep external routing calls outside database transactions.

Test pure rules and application use cases through their interfaces.
Run shared repository contracts against the fake and SQLite adapters.
The HTTP suite replays captured Kotlin responses and validates OpenAPI against real SQLite.
Keep real integration and browser tests alongside fake-based tests.

Take plain Go values and validate them in the domain. Do not add single-value wrapper types.
Use one-letter receivers. Longer names elsewhere, as `varnamelen` requires. Use `http.Status` constants and `domain.HoleCount`, and name any number whose meaning is not obvious.
Prefer maintained libraries over custom infrastructure. Keep vendor types in adapters.
`make backend-lint` enforces cyclomatic complexity at most 10 and functions at most 60 lines or 40 statements.
It also rejects ignored errors, and domain or application code that imports HTTP, SQL, JSON, or adapters.
Apply these limits to tests too. Refactor instead of adding exclusions.

## Frontend lint

`bun run lint` in `apps/frontend` checks types, promises, complexity at most 15, and function length: 60 lines, or 100 in `.tsx` files.
`bun run format` applies Prettier. CI fails on lint errors and on unformatted files.
Function length is not limited in tests. A disabled rule needs a reason after `--`.

## Public contracts

The REST API remains under `/api/v1`.
Player mutations use `PubGolf-Player-Id`. Existing rejoin behavior claims a player by name.
SSE streams public game snapshots at `/api/v1/games/{gameCode}/stream`.
The checked-in contract is `apps/backend/internal/adapters/httpapi/openapi.json`.
Swagger UI runs at `/swagger-ui/index.html`.

## References

Read `docs/ARCHITECTURE.md` for interfaces and data flow.
Use `docs/GLOSSARY.md` for domain names. Keep existing wire and stored JSON fields in adapters.
Read `docs/BACKEND-CUTOVER.md` before deploying or rolling back this rewrite.
Follow the local `repo-templates` checkout when changing documentation.
