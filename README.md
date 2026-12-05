# DeskFlow – Full-Stack Support Tickets (CSC337 Lab Assignment 4)

Multi-tenant support-ticket SaaS: **Next.js 15** (App Router, React 19, TypeScript, Tailwind CSS 4, TanStack Query 5, zod) and an **Express 5 + SQLite** API with live updates over Server-Sent Events.

**Live application:** https://deskflow-web-rho.vercel.app  
**Deployed API:** https://deskflow-api-nu.vercel.app/api/v1/plans

 (Node.js 24+)

```bash
git clone https://github.com/HasnatKhan010/deskflow-web.git
cd deskflow-web
npm run setup
npm run dev
```

Open http://localhost:3000 (API on http://localhost:4000). No configuration is needed for development.

### Or with Docker Compose (one command)

```bash
docker compose up --build
```

## Demo accounts (seeded, password `Password123!`)

| Company | Admin | Agent | Customer |
|---|---|---|---|
| Acme | admin@acme.test | agent@acme.test | customer@acme.test |
| Globex | admin@globex.test | agent@globex.test | customer@globex.test |

## Rendering strategies

| Route | Build symbol | Strategy | Justification |
|---|---|---|---|
| `/` | ○ | SSG | Marketing content is identical for everyone, so it is built once and served from the CDN. |
| `/pricing` | ○ (revalidate 2m) | ISR, 120 s | Plans change rarely but must update without a redeploy. |
| `/login`, `/register` | ○ | Static shell + client form | The HTML has no user data; only the form needs JavaScript. |
| `/forbidden`, `/_not-found` | ○ | Static | Fixed error pages. |
| `/dashboard` | ƒ | SSR | Statistics are private, per-tenant and must be current on every request. |
| `/tickets` | ƒ | Dynamic shell + client fetching | The session is checked on the server; filters, search and paging run in the browser with TanStack Query. |
| `/tickets/[id]` | ƒ | SSR + client cache | First paint comes from the server, then comments and status stay live in the browser. |
| `/admin/users` | ƒ | SSR | The role must be verified on the server for every request. |
| `/api/*` | ƒ | Route handlers | They read httpOnly cookies and forward requests to the API. |

## Architecture

```
Browser ──cookies──▶ Next.js (middleware, server components, actions, /api/bff, /api/events) ──Bearer──▶ Express API ──▶ SQLite
```

- **Tokens:** a 15-minute JWT access token and a rotating 7-day refresh token, both in `httpOnly`, `SameSite=Lax`, `Secure` cookies. The database stores only SHA-256 hashes of refresh tokens; replaying an old one revokes all sessions of the user.
- **Authorization:** middleware (refresh, redirect, 403) + server-side session check (`/auth/me`) + role checks in the API.
- **Tenant isolation:** the tenant id comes from the verified token, never from the request, and every query filters by it. Foreign ids return 404.
- **Live updates:** the API publishes events per tenant (customers only receive events of their own tickets); Next.js pipes the SSE stream to the browser.

## Client boundaries (`"use client"`)

| Component | Why it must run in the browser |
|---|---|
| `AuthForm` | form state, client-side zod validation |
| `AppNav`, `ThemeToggle` | active link, logout and theme click handlers |
| `Providers`, `Toast`, `LiveUpdates` | React context, timers, `EventSource` |
| `TicketsBoard` (and `NewTicketForm` below it) | filters, debounce, TanStack Query, `useActionState` |
| `TicketView` (and `StatusControl` below it) | optimistic mutation and comment form |
| `UsersTable` | role-change mutation |
| `tickets/[id]/error.tsx` | Next.js requires error boundaries to be client components |

## Tests

```bash
npm test                                      # Jest + React Testing Library, then Postman/Newman
cd frontend && npx playwright install chromium
npm run e2e                                   # from the repository root: build + Playwright
```

## Deployment

1. **Backend (Vercel, current):** root directory `backend` (`vercel.json`, `api/index.js`), environment variables `JWT_SECRET` and `DATABASE_FILE=/tmp/deskflow.db`. Alternative for a long-running server: Render Blueprint (`render.yaml`).
2. **Frontend (Vercel):** root directory `frontend`, environment variable `API_URL=<backend URL>`.

Environment variables are documented in [backend/.env.example](backend/.env.example) and [frontend/.env.example](frontend/.env.example). No secrets are committed.

**Limitation:** serverless storage is temporary, so the hosted demo database can be re-seeded at any time and live events are only shared within one running instance. Docker Compose or Render give a persistent single instance.

## API

`POST /api/v1/auth/{register,login,refresh,logout}` · `GET /api/v1/auth/me` · `GET|POST /api/v1/tickets` · `GET|PATCH /api/v1/tickets/:id` · `POST /api/v1/tickets/:id/comments` · `GET /api/v1/stats` · `GET /api/v1/users` · `PATCH /api/v1/users/:id/role` · `GET /api/v1/plans` · `GET /api/v1/events`

Errors always look like `{ "error": { "code": "...", "message": "...", "details": [] } }`.
