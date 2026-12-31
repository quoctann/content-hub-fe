# content-hub-fe

React + Vite SPA for Content Hub. Backend: sibling repo `content-hub` (Go/Gin).
In prod the SPA is served by nginx, which proxies `/api/*` to the backend (same origin).

## API contract with the backend (read before touching `src/types/` or `src/services/`)

The backend is the source of truth. Contract mismatches here have caused silent
bugs (a crash on untitled items; clearing a field in the editor did nothing), so:

- **Types mirror the Go response structs exactly**, not what the UI would like.
  Each API type must name the Go struct it mirrors, e.g.
  `internal/delivery/http/content_response.go#ContentResponse`.
- **Nullability**: every Go pointer field (`*string`, `*time.Time`, ...) is
  `T | null` in TS. Never type it as plain `T` or optional `T?`. A field that the
  Go struct does not have must not exist in the TS type (no phantom fields).
- **Defaults are applied once, in the mapper** (`mapApiContent` etc.), which turns
  `ApiX` (nullable, wire shape) into the UI type. Components must not read raw
  API types for rendering.
- **Update payloads are partial updates** (`PUT /admin/contents/:id`):
  omitted field = leave unchanged; `null` = clear the column; value = set.
  Do not send `undefined`/omit to mean "clear", and do not send `null` for a field
  you did not intend to change. `type` and `is_hidden` are not nullable.
- **Changing the contract is a two-repo change**: update the Go DTO, this repo's
  types/mapper, and `docs/` swagger (`make swagger` in `content-hub`) together.
  Before finishing, grep the backend DTOs and confirm every field, name and
  nullability matches.

## Structure

- `src/features/admin/`: everything only admins need (pages, components, hooks, form
  rules). It is loaded on demand, so public code must not import from it.
- Server state lives in TanStack Query (`use-search.ts`, `use-admin-contents.ts`).
  Mutations invalidate the list; do not patch cached lists by hand.
- `validateContent` in `features/admin/lib/content-form.ts` mirrors the backend rules in
  `internal/usecase/content_validation.go`. Change both together.

## Auth

Admin auth is stateless JWT in HttpOnly cookies + a CSRF token (double submit).
There is no server-side session/blacklist by design. Logout = `signOut()` from
`src/lib/admin-session.ts`:
call `/account/logout` (the only way to expire HttpOnly cookies) and clear the
store. Never just clear the store.

## Checks

`npx tsc -b`, `npm run lint`, `npm run format:check` and `npm test` must pass (CI runs them
before building the image).
