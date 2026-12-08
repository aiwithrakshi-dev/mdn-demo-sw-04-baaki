# Baaki

**MDN-DEMO-SW-04** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-04 |
| Live demo | https://baaki-2ce2frnh.manus.space/ |
| Prompt | https://drive.google.com/file/d/1-mjZMEIOJNOtWAz76zxE_1A_MeNMQ9X2/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/1CJPcbBs9RoeN1MCxm0nQ-pu8g_TPN2bV/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

# Baaki

Baaki is a tenant-scoped receivables workspace for customer follow-up, invoices, reconciliation, promises, disputes, and a customer portal. It is a **development implementation**, not a production-ready accounting or payments system.

## Quick start

Requirements: Node.js 22 and pnpm 10.18.0. This managed project already supplies MySQL; no database account or provider setup is needed.

```bash
pnpm install --frozen-lockfile
# DATABASE_URL is injected by the managed environment.
# Startup applies the checked-in Baaki SQL migrations and seeds missing demos.
pnpm dev                         # http://localhost:3000, or PORT=<port> pnpm dev
```

`DATABASE_URL` is required by the server and must point to the managed MySQL database supplied for this project. Confirm the target before running migrations: managed database writes are shared with the environment used by the published application. Do not add a second database provider or place credentials in source control.

For a production-style local build:

```bash
pnpm build
pnpm start
```

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Run the Express/Vite development server; `PORT` defaults to `3000`. |
| `pnpm build` | Build the Vite client and bundled server into `dist/`. |
| `pnpm start` | Serve the built application with `NODE_ENV=production`. |
| `pnpm db:migrate` | Apply checked-in Drizzle migrations to `DATABASE_URL`. |
| `pnpm db:push` | Generate and apply schema changes; use only for deliberate schema work. |
| `pnpm check` | Run TypeScript checks without emitting files. |
| `pnpm test` | Run the Vitest suite. |
| `pnpm test:e2e` | Run the Playwright suite when the required server/browser setup is available. |
| `pnpm lint:design` | Run the checked-in design lint rules. |

## Architecture

- **Client:** React, TypeScript, Vite, and the feature modules under `client/src/`.
- **Server:** Express serves the application and REST API under `/api/v1`.
- **Persistence:** Drizzle ORM and MySQL using the managed `DATABASE_URL`; tenant-scoped records carry organization context.
- **Shared contracts:** Common models and validation live under `shared/`; money values use integer paise.
- **Sessions:** Email/password sessions use an HttpOnly cookie. New and reset passwords use bcrypt cost 12; legacy scrypt hashes are upgraded to bcrypt on successful login.
- **Adapters:** Connector sync, messaging, and payment behavior is simulated. The app does not send real messages or move real money.

## Demo access

All seven demo accounts use the password `Demo@12345`:

- `owner@kaveri.demo`
- `manager@kaveri.demo`
- `collector@kaveri.demo`
- `accounts@kaveri.demo`
- `owner@nandi.demo`
- `owner@brightline.demo`
- `admin@baaki.demo`

The seeded customer portal is available at `/a/kaveri-demo`.

## Data and import boundaries

JSON row imports for customers, invoices, and bank lines are persisted by the backend. XLSX/XML upload parsing, rich mapping/error workflows, and undo are not implemented. A CSV preview in the operations UI must not be read as XLSX support or as proof that every previewed row was persisted.

## Verification status

The checked-in reports record development checks for TypeScript, design lint, Vitest, build, API smoke, and selected Playwright flows. The final stable run passed 31/31 Vitest tests, 14/14 API smoke checks and 9/9 Playwright tests. Compilation, design lint and production build also passed. Known release gates include historical ledger normalization, complete import workflows, planner/job recovery, broader role/resource coverage, token lifecycle, accessibility, and performance validation. Do not use real customer data or describe this project as production-ready until those gates and the deployed checklist are closed; see [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md), [`docs/AUDIT_REPORT.md`](docs/AUDIT_REPORT.md), and [`docs/ACCEPTANCE.md`](docs/ACCEPTANCE.md).


## Definitions and operational policies

Money is integer paise. Outstanding equals invoice total minus verified allocations, credit notes and write-offs; current seeded historical credit/write-off normalization is incomplete. DPD uses the organization's calendar day in Asia/Kolkata, floored at zero. DSO divides current outstanding by last 90 days' credit sales and multiplies by 90. CEI is `(opening receivables + credit sales − closing receivables) / (opening receivables + credit sales − current receivables) × 100`; the pure formula is tested, but a full historical CEI UI is outstanding. Promise kept uses verified amount by the promised date plus one day; precise invoice attribution remains open. Collected-by-Baaki attribution requires a qualifying touch or portal action in the prior 30 days; full reason/history reporting remains open.

The guard permits reminders only 9 am–7 pm organization time, excludes Sundays/holidays, honors listed contacts and opt-outs, caps cross-channel touches at three weekly by default, pauses promises/disputes and low balances, and prevents auto-follow-up after the 60-day boundary. Old debts are task-only. The template linter rejects threats, shaming and false urgency. Messages and calls are simulated and logged; no external sending occurs. No gateways, UPI payment intents, payment links, lending or QR payments exist; the portal displays copy-only bank/UPI details, and payment claims require bank verification.

## Environment and deployment

`DATABASE_URL` is supplied by Manus and is private. `PORT` defaults to 3000. `NODE_ENV=production` serves built client assets; `APP_URL` optionally controls simulated invitation links. The requested complete environment validation matrix (`SESSION_SECRET`, `DEMO_MODE`, `AI_PROVIDER`, timezone validation) is not implemented. Session tokens are independently random, not application-signed payloads. Session cookies are HttpOnly/Secure/SameSite=None for cross-site embedded Preview rather than the requested Lax; see decisions. `/api/health` exposes server health plus initialization readiness. Application-owned cron jobs run inside the published container, guarded by MySQL advisory locks; the filesystem is not durable storage.

## Real provider boundaries

A real messaging adapter should accept a deterministic validated touch only **after** the fair-collection guard, return a provider delivery ID, and process authenticated idempotent delivery webhooks. Voice transcripts feed the same intent processor, with low-confidence human review. Accounting adapters normalize records into validated staged rows with source reference keys and transactional import jobs. A bank-feed adapter may suggest matches but must not automatically verify claims; an authorized human confirms the bank credit. These adapter contracts are guidance, not claims that live providers have been connected. No API key is needed to use the demo.

## Evidence and reproducibility

The development server is already registered on port 3000; do not launch a duplicate copy. Tests can run with `BAAKI_TEST_URL=http://127.0.0.1:3000 pnpm test:e2e` (system Chromium required). `node scripts/smoke.mjs` and `node scripts/record-demo.mjs` intentionally write fictional credits into the seeded Kaveri workspace; never use them on a real business. Demo reset is available in settings, not a separate seed CLI. Screenshots, silent recordings and raw test summaries are checked in under `docs/`. The complete deliverable index is `docs/HANDOFF.md`.
