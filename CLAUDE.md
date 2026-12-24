# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

Nexus Web is the browser front end for the Turing Biosciences platform. Signed-in
users create projects, upload datasets, start model training runs, watch progress
live, and review results. The API, training code and droplet deployment live in
the separate `nexus-api` repo.

### Data in this repo

This is a web application. It displays and transports biology datasets that users
upload at runtime, but the repo contains none. The projects, filenames and metrics
in `src/lib/mock-data.ts` and `src/lib/mock-factories.ts` are made-up sample data.
Work here is ordinary TypeScript, UI, auth and deployment work, even where
disease or assay names appear in labels and fixtures.

Keep it that way: never commit real datasets, patient or sample data, or API
responses captured from production. Write synthetic fixtures instead.

## Commands

CI runs Node 22.

```bash
npm ci --ignore-scripts   # install; CI and Docker also block install scripts
npm run dev               # dev server on :3000 (Turbopack)
npm run build             # production build
npm run lint
npm run typecheck
npm run format            # Prettier write; CI runs format:check
npm test                  # all tests, with coverage thresholds
npx jest src/components/ui --coverage=false   # a subset, without thresholds
```

Before opening a PR, run `format:check`, `lint`, `typecheck` and `npm test`. CI
runs all four, plus `npm audit --audit-level=high` and a build.

- On Windows, a CRLF checkout makes `format:check` flag files you never touched.
  Use `npx prettier --check --end-of-line auto <files>` to see real problems.
- `next dev` generates an `AGENTS.md` in the repo root. It is not part of the
  project; leave it out of unrelated commits.

## Stack

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, TanStack
Query, Logto (OIDC), tus-js-client, Recharts, Pino, Sentry, Jest with React
Testing Library. Import from `src/` with the `@/` alias.

## Layout

| Path                           | Contents                                           |
| ------------------------------ | -------------------------------------------------- |
| `src/app/`                     | Pages, layout, `globals.css`, API routes           |
| `src/app/api/logto/`           | Sign-in, callback, sign-out and session routes     |
| `src/app/api/turing/[...path]` | Authenticated proxy to the internal API            |
| `src/components/projects/`     | Project, training and results UI                   |
| `src/components/providers/`    | Auth state, projects and React Query contexts      |
| `src/components/ui/`           | Shared primitives: button, modal, toast, skeleton  |
| `src/lib/queries/`             | React Query hooks; `createAuthQuery` factory       |
| `src/lib/api/`                 | API base URL, project calls, server-side M2M token |
| `src/hooks/use-job-status.ts`  | Live training status over server-sent events       |

Pages are thin server components that render a `*-client.tsx` component.

What the API calls a project, the app shows as a **task**. Tasks are filed under a
parent **project**, which is only a name in each task's `project_metadata`
(`src/lib/project-tree.ts`). It has no access rules of its own: users see a parent
only through tasks the API lets them see. Do not call it a "group", which means a
security group in the API.

## How API access works

```
browser -> /api/turing/* (same origin, Logto session cookie)
        -> proxy checks the session, attaches an M2M token and X-Nexus-User
        -> TURING_API_INTERNAL_URL (not reachable from the internet)
```

Rules that keep this secure:

- The access token never reaches the browser. Do not add a token to a React
  context, a response body or a query string.
- The M2M token is the same for everyone, so the API learns who is asking from
  `X-Nexus-User`. The proxy sets it from the session and must never pass on a
  value sent by the browser.
- Do not add `NEXT_PUBLIC_TURING_API` or any other public API address. It would
  be compiled into the client bundle and would need a wider CSP.
- The proxy must check authentication before anything else, and must stream both
  request and response bodies. Uploads can be gigabytes and training status is an
  event stream, so never buffer either.
- Files in Spaces are private. Load result images and reports with
  `resultFileUrl()`, never from the Spaces address stored in the results.
- Do not add `resources` to the Logto user config. It causes `invalid_target`
  errors in production.
- `src/lib/auth.ts`, `src/lib/secret.ts` and `src/lib/api/m2m-token.ts` are server
  only. Client code imports from `src/lib/auth-client.ts`.

In client code, use `getApiBaseUrl()` for the base URL, `authFetch` for requests
and `useAuthState()` for sign-in state. `authFetch` confirms that the session is
really gone before signing the user out; a single 401 is not proof of that.

## API routes

- Rate-limit public and callback routes with `checkRateLimit` and `getClientIp`.
- Call `validateCSRF` in handlers that change state.
- Send `Cache-Control: no-store` (`NO_CACHE_HEADERS`) on auth, session and
  sensitive responses.
- Return 404 from debug routes unless `NODE_ENV` is `development`.
- Keep `/api/health` shallow and unauthenticated. The container healthcheck uses
  it, so it must not check the API or any other dependency.
- Log with `logger` from `src/lib/logger.ts`, not `console`. It redacts common
  secret fields, and `logger.error` also reports to Sentry. Never log tokens,
  cookies or dataset contents.

## Environment

Local settings go in `.env.local`. All `.env*` files are gitignored, and there is
no `.env.example`. `src/lib/env.ts` lists what is required.

- Secrets (`LOGTO_APP_SECRET`, `LOGTO_M2M_APP_SECRET`, `NEXTAUTH_SECRET`) can also
  be given as `<NAME>_FILE`, a path to a mounted Docker secret. Production does
  this. Read them with `readSecret()`, at request time rather than module load,
  because they do not exist during `next build`.
- `NEXT_PUBLIC_*` values are fixed at build time. Changing them on a running
  container does nothing.
- `NEXTAUTH_URL` must match the port the dev server is using, or sign-out breaks.
- Set `NEXT_PUBLIC_DATA_MODE` explicitly to `mock` or `live`. When it is unset,
  `src/config/flags.ts` assumes mock but `src/lib/api/projects.ts` calls the real
  API. Mock mode still needs a Logto sign-in.

## Styling

- Tailwind v4 has no config file. Tokens are in the `@theme` block of
  `src/app/globals.css`.
- Brand colors start in `src/lib/brand.ts`. `globals.css` repeats the values, so
  change both together. Charts take their colors from `src/lib/chart-config.ts`.
- Use the `brand-*` scale for brand color, not Tailwind's `blue-*`. `brand-600` is
  the teal used for links and accents; `brand-900` is the ink used for text.
- The app has light and dark themes. `src/lib/theme.ts` sets `data-theme` on
  `<html>`, and the header switch offers light, dark or the system setting. The
  gray, brand, red, green, yellow, amber and purple scales switch values by
  themselves, so classes like `bg-red-50 text-red-800` need no `dark:` variant.
  Another color scale needs dark values in `globals.css` first.
- Use `bg-surface` for cards and panels, not `bg-white`. Under white text, use
  `bg-primary`, `bg-danger` or `bg-inverse`, not a scale step such as
  `bg-brand-600`, which turns light in the dark theme.
- Charts get their palette from `useChartColors()`. Any component that sets its
  own background should set its text color too. Check new UI in both themes.
- Use `Button` from `src/components/ui/button.tsx` and its variants, and merge
  classes with `cn()`.

## Conventions

- Wrap expensive sorting, filtering and parsing in `useMemo`, especially for chart
  data and anything that reads the projects context.
- Put tests in a `__tests__/` folder beside the code. Shared helpers are in
  `src/lib/test-utils.tsx`, `test-mocks.tsx` and `mock-factories.ts`.
- Coverage thresholds are in `jest.config.js`. Raise coverage rather than lowering
  them.
- Many comments explain why something is the way it is, often after a production
  bug. Read them before changing auth, proxy, upload or streaming code.
- Commits and PR titles follow Conventional Commits, for example
  `fix(training): ...` or `feat(upload): ...`.
- Pin third-party GitHub Actions by commit SHA. Pass secrets and contexts to
  shell steps through `env`, not inline `${{ }}`.

## Deployment

**Merging to `main` deploys to production.** Two workflows run on every push:

- `build-image.yml` publishes the `:stable` image. The droplet polls the registry
  and picks it up within a few minutes. Markdown-only changes skip this one.
- `deploy.yml` rebuilds the older DigitalOcean App Platform app.

To roll back the droplet, pin an earlier `sha-<commit>` image tag.

## Existing docs

Some older docs describe designs that have since been replaced. Trust the code
over these:

- `.github/copilot-instructions.md`: says client code fetches tokens through
  `useLogto()`, and that there are no tests.
- `TOKEN_USAGE_GUIDE.md`: describes a `TokenProvider` that no longer exists.
- `SSE_ENDPOINT_SPEC.md`: passes the token in the URL. The app now uses the
  session cookie through the proxy.
- `README.md`: out of date on Next.js and Node versions, `NEXT_PUBLIC_TURING_API`,
  the coverage threshold and Vercel hosting.
