# Audit report

Scope: source review, an independent integration reviewer, targeted desktop/mobile screenshots, Vitest, API smoke and Playwright/axe attempts. This is **not a clean production audit**. No Lighthouse, screen-reader certification, physical-device 60fps trace or comprehensive stress matrix is claimed.

| ID | Area | Severity | Finding / action | Status |
| --- | --- | --- | --- | --- |
| API-01 | Portal | High | Payment details were not read from settings; added merged settings and scoped copy-only details. | Fixed |
| API-02 | Portal claims | High | Claims only wrote activity; now recorded as Claimed and reused on matching verification. | Fixed; smoke verified |
| API-03 | PDFs | High | Download routes returned 404; PDFKit endpoints now enforce org/customer scope. | Fixed; positive/negative tests |
| API-04 | Imports | High | Preview-only imports; JSON customer/invoice/bank rows now persist. | Partly fixed; XLSX/validation/undo open |
| LED-01 | Reconcile | High | Allocation only touched one invoice; now transaction, row lock, oldest-first remainder, excess credit. | Fixed core path |
| LED-02 | Reconcile | High | MySQL left-to-right UPDATE could derive wrong status; now explicit next outstanding/status/bucket values. | Fixed |
| LED-03 | Seed | High | Verified seed bank lines remained suggested; repair marks corresponding lines matched. | Fixed |
| SEC-01 | Collector | High | Reads used a collector name rather than membership IDs; updated to membership assigned IDs across customer-linked records. | Fixed; final smoke result recorded |
| SEC-02 | Auth | High | Password hashing differed from spec; new/reset passwords bcrypt12, legacy login upgrades. | Fixed |
| SEC-03 | Invitations | High | Existing-user invite could replace their password; now requires their matching signed-in identity. | Fixed |
| SEC-04 | HTTP | High | Added write header, rate limits, Helmet, body bound and request IDs. Full distributed limiting, CSP/browser integration review, portal rotation remain. | Open release gate |
| DEF-01 | Aging/DSO | Medium | India date-only boundary and all-time sales denominator; shared cached calendar arithmetic and 90-day invoiceDate filter. | Fixed; pure tests |
| UX-01 | Reconcile | Medium | Confirmed row vanished before stamp; retain just-confirmed row, show Paid only for settled invoices, otherwise Verified. | Fixed |
| UX-02 | Public CSS | High | Motion integration overwrote public stylesheet; restored full selector coverage and re-captured landing. | Fixed |
| PERF-01 | Reports | High | Repeated Intl construction in large aging reports; cache formatters/calendar conversions. | Fixed source; route retest recorded |
| PROD-01 | Historical ledger | High | Full seeded credits/write-offs/allocations and every invariant are not normalized or integration-tested. | Open |
| PROD-02 | Planner/jobs | High | Basic guarded dispatch/cron present; full versioned multi-channel ladder, failure recovery and event attribution not complete. | Open |
| PROD-03 | Imports | High | No XLSX/XML multipart path, detailed mapping/row errors/duplicate merge/undo or upload sniffing. | Open |
| PROD-04 | CRUD/roles | Medium | Not every specified resource, bulk action, role-disabled UI, team lifecycle or admin sub-screen is complete. | Open |
| PERF-02 | Bundle/3D | Medium | 3D chunk exceeds 220KB gzip; full app route can exceed initial aggregate JS target. | Open |
| A11Y-01 | Coverage | High | Automated sampled axe results are recorded, but full every-route/keyboard/screen-reader/mobile matrix is not certified. | Open |
| MOT-01 | Motion | Medium | Not all Flip/DrawSVG/stress traces or true 3D poster/auth/onboarding scenes complete. | Open |

## Exact next steps

1. Normalize seed ledger history and run HTTP/Supertest concurrency, negative amount, credit, write-off, partial/excess and rollback invariants.
2. Complete per-invoice planner/touch state, multi-channel opt-outs and broken-promise escalation; exercise cron under multi-instance rollout and database failure.
3. Finish CSV/XLSX/XML import jobs with staging, mapping, row validation, duplicate rules and 24-hour undo; implement allowed attachment upload/type sniffing.
4. Finish role-aware UI/resource APIs, token rotate/revoke, full admin outbox UI, session lifecycle, invitation existing-account UI and exports/audit coverage.
5. Complete metrics/attribution/risk factors and historical forecast actuals; eliminate illustrative operational claims.
6. Bring lazy 3D below budget, add actual scene poster and remaining required motion; measure device traces, Lighthouse and stress performance.
7. Re-run the entire original Section 17 checklist against a fresh published browser session; close all High and Medium findings before describing this as production-ready.

### Additional implementation boundaries

The current Kaveri database still contains 47 customers (the seed source has since been restricted to 46); a final reset was not run because it would erase the audited claim/payment and recording evidence. The next clean fixture reset should be rechecked for the exact 46/420 target. The static frontend admin overview is not wired to the protected live admin overview endpoint. Manager permissions remain broader than the requested business-settings/reset restrictions, and some Accountant/Collector customer/sync actions need narrower role gates. Do not enable real users until the full Section 3.2 role matrix is corrected and integration-tested. The customer portal is not fully localized or complete for attachments/token lifecycle/call requests. Import success can still be partial across a multi-row job rather than atomic; staging/undo remains required.
