# Baaki implementation plan

Baaki is a React/TypeScript client with a Vite build, an Express API, and Drizzle persistence in the managed MySQL database named by `DATABASE_URL`. Adapters for connectors, messaging, and payments are simulated. This plan records implementation status from the checked-in reports; it does not convert partial evidence into acceptance or production readiness.

## Status legend

- **Evidenced:** the referenced report records an implementation or targeted check.
- **Partial:** a core path exists, but acceptance or important scope remains open.
- **Open:** the report identifies unfinished work or a release gate.
- **Pending verification:** a final/current run has not yet been recorded.

## Phase status

| Phase | Status | Evidence and remaining work |
| --- | --- | --- |
| 1. Skills, specification, and project structure | Evidenced | The repository structure and implementation docs exist. Current-state verification remains pending. |
| 2. Design tokens, typography, UI, motion | Partial | Implemented design lint and selected visual work are recorded; full visual baselines, route matrix, motion coverage, and device traces remain open. |
| 3. Data, ledger invariants, and relative-date seed | Partial | Paise arithmetic, aging, oldest-first allocation, and relative-date checks are covered by reported tests. Historical seeded allocations/credits/write-offs are not fully normalized or integration-tested. |
| 4. Email/password auth, roles, and isolation | Partial | Seven demo identities, normal sign-in, RBAC checks, and legacy scrypt-to-bcrypt12 upgrade behavior are evidenced. Timed lockout recovery, complete role UI/resource coverage, and broader deployed verification remain open. |
| 5. Imports and simulated connectors | Partial | JSON customer, invoice, and bank-line rows persist, and connector sync is simulated. XLSX/XML parsing, staging, mapping/row errors, duplicate rules, upload sniffing, and undo remain open. |
| 6. Receivables, invoices, customers, and aging | Partial | Seeded Kaveri customers/invoices and core aging behavior exist. Complete historical ledger normalization and all balance invariants remain open. |
| 7. Sequences, guard, and simulated outbox | Partial | Guarded/simulated dispatch and sequence-related flows exist. A complete editable multi-channel ladder, failure recovery, attribution, and job history remain open. |
| 8. Inbox, calls, promises, and disputes | Partial | Core screens and selected actions exist, including promise/dispute/reply flows. Full call records, precise promise linkage, escalation, and complete browser walkthroughs remain open. |
| 9. Customer portal | Partial | Customer-scoped reads/PDFs and claim-to-verification smoke paths are evidenced. Localization, uploads, call-request completion, and token rotation/revocation remain open. |
| 10. Reconciliation and payments | Partial | Transactional allocation, oldest-first behavior, excess credit handling, and duplicate protection have targeted evidence. Full matching heuristics, split/ignore UI, alias learning, and fixture coverage remain open. |
| 11. Risk, forecast, reports, and dashboard | Partial | Seeded risk values, weighted forecast, and drill-down paths exist. Nightly factor recomputation and forecast-versus-actual validation remain open. |
| 12. Landing page | Partial | Landing/public styling work is present and a stylesheet regression was fixed. Full screenshot and responsive acceptance coverage remains open. |
| 13. Tests and hardening | Pending verification | Prior reports record TypeScript, design lint, Vitest, build, API smoke, and selected Playwright evidence. A final run for the current state is pending; Lighthouse, full accessibility, performance, stress, and complete browser matrices are not established. |
| 14. Targeted visual and accessibility audit | Partial | Audit findings and selected axe/screenshot attempts are recorded. Full route, keyboard, screen-reader, mobile, and device certification remains open. |
| 15. Honest checklist and delivery | Open | The acceptance checklist still has release gates. Do not use real customer data, enable real messaging, or describe the project as production-ready until the open findings are closed and the deployed checklist is rerun. |

## Next work, in order

1. Normalize seeded ledger history and run concurrency, negative-amount, credit, write-off, partial/excess, and rollback invariants.
2. Complete planner state, channel opt-outs, broken-promise escalation, multi-instance job behavior, and failure recovery.
3. Build staged CSV/XLSX/XML import workflows with mapping, row validation, duplicate rules, upload type checks, and undo.
4. Finish role-aware resource APIs and UI, portal token lifecycle, admin/outbox coverage, invitations, exports, and audit history.
5. Validate risk and forecast calculations against historical actuals and remove illustrative operational claims.
6. Measure and improve bundle, mobile performance, accessibility, motion, and 3D behavior against the requested budgets.
7. Re-run the full original acceptance checklist on a fresh deployed browser session and update status only from recorded evidence.

Final development evidence: TypeScript, design lint, bundle build, 31 unit tests, 14 API smoke checks and 9 Playwright tests passed. Two real browser captures and all seven requested screenshot types were saved. Publication is a separate operation; source check success is not deployed acceptance.
