# Baaki backend

Baaki uses one Express server for the REST API and the built frontend. The API is rooted at `/api/v1`; Drizzle ORM persists tenant-scoped records in the managed MySQL database named by `DATABASE_URL`. Organization context is resolved from the authenticated membership, and business reads/writes must carry that organization scope.

## Authentication and sessions

The custom email/password routes are:

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/demo`
- `GET /api/v1/auth/me`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/signup`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`

Session tokens are random values whose SHA-256 hashes are stored server-side. The `bk_session` cookie is HttpOnly, Secure, and configured for the embedded preview; the session lifetime is 14 days. New and reset passwords use bcrypt with cost 12. Older accounts containing scrypt hashes remain on a legacy login path and are rehashed to bcrypt12 after a successful password check. This compatibility path is not a reason to claim production readiness.

The seven seeded demo accounts all use `Demo@12345`:

- `owner@kaveri.demo`
- `manager@kaveri.demo`
- `collector@kaveri.demo`
- `accounts@kaveri.demo`
- `owner@nandi.demo`
- `owner@brightline.demo`
- `admin@baaki.demo`

`GET /api/v1/demo` is read-only. Mutating demo data still requires a normal authenticated session from `POST /api/v1/auth/demo` or the login route.

## Workspace and actions

`GET /api/v1/demo` and authenticated `GET /api/v1/workspace` return the workspace contract from `shared/model.ts`. Monetary values are integer paise. `POST /api/v1/actions` validates payloads with Zod, applies role checks, performs the domain write, and returns the refreshed workspace. Implemented domain operations include promises, disputes, reconciliation/verification, reminders and simulated replies, connector sync, customer creation, settings, team/invite flows, calls, and demo reset/sequence actions where the corresponding feature is enabled.

Connector and messaging integrations are simulations. They do not send messages, call external accounting systems, or move money.

## Portal

The customer portal is exposed through `/api/v1/portal/:token` and `/api/v1/portal/:token/actions`. The seeded Kaveri path is `/a/kaveri-demo` in the client and uses the token `kaveri-demo` server-side. Portal reads and actions are customer/token scoped. Supported demo actions include claim (also accepted as `paid`), promise, dispute, and call. Invoice PDFs are available through the portal and authenticated invoice routes, subject to organization/customer scope.

## Persistence and imports

The backend persists JSON rows for customers, invoices, and bank lines through the import action. The import path is not an XLSX feature: multipart XLSX/XML parsing, upload type sniffing, detailed mapping and row-error workflows, duplicate-merge rules, and undo are not implemented. A browser CSV preview is only a preview and must not be reported as successful persistence for unsupported formats.

Kaveri's deterministic seed contains 46 customers and 420 invoices generated relative to the current date, plus related promises, disputes, conversations/messages, bank lines, payments, and activity. Nandi and Brightline contain the seeded account roster; their full fixture datasets are intentionally limited.

## Evidence and limitations

Pure tests cover paise arithmetic, aging, oldest-first allocation, and RBAC. Development reports also record selected API smoke and Playwright checks. The final verification run for the current state is pending, and the reports do not establish full route, accessibility, performance, lockout-recovery, or production-deployment coverage.

Open release work includes historical ledger normalization, complete import staging and validation, planner/job failure recovery, full role/resource coverage, portal token rotation/revocation, structured operational hardening, and comprehensive accessibility/performance testing. Do not use real customer data or enable real messaging before the release gates in [`AUDIT_REPORT.md`](AUDIT_REPORT.md) and [`ACCEPTANCE.md`](ACCEPTANCE.md) are closed.
