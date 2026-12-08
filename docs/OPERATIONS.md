# Operations runbook

Baaki is operated as one Express/Vite application backed by the managed MySQL database in `DATABASE_URL`. This document describes the current development workflow and its boundaries; it is not a production operations certification.

## Start and stop

1. Install dependencies with `pnpm install`.
2. Obtain `DATABASE_URL` from the managed project environment. Keep it secret and verify the target database before changing data.
3. Apply checked-in migrations with `pnpm db:migrate`.
4. Start development with `pnpm dev` (default port `3000`; set `PORT` when needed).
5. For a built run, use `pnpm build` followed by `pnpm start`.

Use `pnpm db:push` only for deliberate schema work after reviewing the generated migration. It is not a routine deployment step. There is no supported local substitute database documented here: application persistence is the managed MySQL instance selected by `DATABASE_URL`.

## Useful checks

- `pnpm check` — TypeScript validation.
- `pnpm test` — Vitest unit/domain tests.
- `pnpm lint:design` — implemented design rules.
- `pnpm test:e2e` — Playwright flows when the application and browser dependencies are available.
- `pnpm build` — client and server production bundle.

The checked-in reports contain prior development results and raw evidence paths. The final verification run for the current documentation state is pending; a command listed above is not evidence that every route or release criterion passed.

## Demo workflow

The seven demo accounts all use `Demo@12345`:

| Role/account | Email |
| --- | --- |
| Kaveri owner | `owner@kaveri.demo` |
| Kaveri manager | `manager@kaveri.demo` |
| Kaveri collector | `collector@kaveri.demo` |
| Kaveri accounts | `accounts@kaveri.demo` |
| Nandi owner | `owner@nandi.demo` |
| Brightline owner | `owner@brightline.demo` |
| Baaki admin | `admin@baaki.demo` |

The seeded customer portal is `/a/kaveri-demo`. Demo connector sync, replies, reminders, and payment/reconciliation flows are simulations. They must not be presented as live accounting, messaging, or payment integrations.

## Current operations behavior

The workspace includes inbox, payments, reconciliation, promises, disputes, imports, sequences, and calls screens. Role checks and tenant scoping are enforced by the backend for supported actions. The UI can parse and preview CSV-shaped data, while the persisted import contract is JSON rows for customers, invoices, and bank lines. XLSX/XML upload parsing, complete mapping/row diagnostics, duplicate merge handling, and undo are not available.

Sequence editing and other planner behavior should be described conservatively: existing guarded/simulated flows do not constitute a complete versioned, multi-channel job planner with failure recovery and audit history. Calls, connector records, and other optional collections may be absent from a workspace response; the UI must not invent records or claim a server write that was not confirmed.

## Release gate

This project is not production-ready. Do not use real customer data or enable real messaging before the open security, historical-ledger, import/upload, planner/job, role/resource, portal-token, accessibility, and performance items are resolved. Re-run the full acceptance checklist against a fresh deployed browser session and record the results before changing that status. See [`TEST_REPORT.md`](TEST_REPORT.md), [`AUDIT_REPORT.md`](AUDIT_REPORT.md), and [`ACCEPTANCE.md`](ACCEPTANCE.md).
