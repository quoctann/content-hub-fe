# Repository guidance

## Commands and checks
- Use npm (`package-lock.json`); `npm ci` installs dependencies. Docker builds use Node 24.
- `npm run dev` starts Vite; the backend must run separately on `localhost:8080` for API calls.
- Run `npx tsc -b` for typechecking (the root tsconfig uses project references, so plain `tsc --noEmit` is not equivalent). `npm run build` runs this check before bundling to `dist/`.
- Run `npm run lint`; focused checks: `npx eslint src/path/to/file.tsx` and `npx prettier --check src/path/to/file.tsx`. Prettier is configured separately, not enforced by ESLint.
- No test script or test runner is configured; `src/test/` is empty. Do not assume `npm test` or a single-test command exists.
- CI builds/pushes the Docker image but does not run lint or tests; run lint locally.

## Wiring and data boundaries
- `src/main.tsx` mounts `src/App.tsx`, which owns providers, routes, and the admin route guard. `src/routes/` is empty; add routes in `App.tsx` above the catch-all.
- Public requests use `src/lib/api-client.ts`; admin requests use `src/lib/admin-api-client.ts` via their respective `src/services/` modules. The admin client adds cookies, CSRF headers, and queued refresh/retry on 401; do not replace it with the public client.
- Public wire types become UI types through `mapApiContent` in `src/types/content.ts` (numeric IDs become strings, nullable fields get defaults). Admin wire types are separate in `src/types/admin.ts`.
- Public search uses backend `num`/`cursor` pagination and `keywords`; admin listing uses `page`/`page_size`. Do not interchange these contracts.
- Tailwind v4 is integrated through the Vite plugin; tokens live in `src/index.css`, not a Tailwind JS config. shadcn configuration is `components.json`; add primitives with `npx shadcn@latest add <component>`. `@/` resolves to `src/`.

## API contract and auth
- Read `CLAUDE.md` before changing types/services: it records the backend contract and past nullability/field-clearing failures. The sibling Go/Gin repository `content-hub` is the source of truth.
- Wire types must name the Go struct they mirror and match its fields exactly: Go pointer fields are `T | null`, not optional or non-nullable. Apply public UI defaults once in the mapper, not by changing the wire type.
- `PUT /admin/contents/:id` is a partial update: omitted = unchanged, `null` = clear, value = set. Never omit/serialize `undefined` to clear a field; `type` and `is_hidden` are not nullable.
- Contract changes require coordinated Go DTO, frontend types/mapper, and backend Swagger updates (`make swagger` in `content-hub`). Verify names/nullability against the actual Go DTOs.
- Admin JWTs live in HttpOnly cookies; the Zustand auth store holds CSRF/expiry/auth status, not JWTs. User-initiated logout must call `adminSignOut()` in `src/services/admin.service.ts` so `/account/logout` expires cookies before local cleanup.
- Media uploads use `adminUpload` (multipart boundary left to the browser, 180-second timeout); ordinary admin requests have a 15-second timeout.

## Environment and deployment gotchas
- In dev, `src/config/env.ts` always selects `/api`, ignoring `VITE_API_BASE_URL`; Vite strips `/api` and forwards to `http://localhost:8080`. Change the proxy target in `vite.config.ts` to use a different backend.
- Production `VITE_API_BASE_URL` is baked in at build time. CI explicitly passes `/api`; nginx listens on 8080 and strips `/api/` when proxying to `content-hub:8080`. The Dockerfile's standalone default is `/`, so use `docker build --build-arg VITE_API_BASE_URL=/api .` for that deployment layout.
- `.env.example`, `.doc/`, and some source comments still describe `VITE_API_KEY`/`X-API-Key` injection and direct production backend URLs. The current public client does not inject an API key; trust executable config/clients and the CI/nginx setup over those descriptions. Never put a secret in a `VITE_*` variable (it becomes browser-visible).
- Pushes to `main` publish GHCR images and dispatch `content-gitops/update-image-tag-fe.yml`; deployment manifests live in that separate repository.
