# Acceptance status

The master specification is not fully satisfied. Unchecked items are release gates, not implied passes. Testing so far is against development unless a later deployment verification section explicitly says otherwise.

| Source requirement | Status and evidence |
| --- | --- |
| Seven demo logins | Seven identities passed the Playwright API authentication test; normal sign-in UI also passed. |
| Wrong password / lockout | Wrong password and CSRF rejection passed; five-failure lock exists in code. Full timed lockout recovery not verified. |
| Signup/onboarding/import/sync/sequence | Implemented, including persisted onboarding values and simulated sample sync; full browser walkthrough remains unverified. |
| Routes / light / dark / viewports | Responsive code and selected screenshots exist; full route-matrix audit is recorded separately, not automatically passed. |
| Outstanding/aging/DSO/CEI | Timezone/DSO/CEI pure tests pass; seeded ledger historical normalization and live CEI trend coverage remain incomplete. |
| Scheduled ladder and fair guard | Tested guard and simulated dispatcher, 5-minute cron, touch reasons, hourly promise checks exist. Full editable ladder planner/channel fallback/job-history acceptance is incomplete. |
| Multilingual replies | Deterministic English, Hinglish and Kannada-English intent tests pass; inbound actions are integrated. Full language-complete conversation scripts are not verified. |
| Portal isolation and actions | Customer-scoped PDF/read tests and claim → payment queue → bank verify smoke checks pass. Full localization, screenshot uploads, token rotation and call request flow remain incomplete. |
| Reconciliation | Transactional allocation and duplicate-protection API checks pass. Split/ignore UI, alias learning, complete 40-line fixture distribution and all matching heuristics remain incomplete. |
| Promise outcomes | Hourly customer-level checks exist; precise invoice linkage, automatic firmer-step restart/task escalation and full history need completion. |
| Risk/forecast | Seeded numeric risk, 13-week weighted forecast and invoice drill-down work. Nightly factor recomputation and forecast-vs-actual validation remain incomplete. |
| Design enforcement | `pnpm lint:design` passes its implemented colour/type/arbitrary-value checks. Full requested Tailwind/GSAP lint enforcement and complete visual baselines remain incomplete. |
| Motion/3D | Lazy R3F landing scene, reduced-motion guards, GSAP/Lenis cleanup and CSS fallback exist. Auth/onboarding R3F, scene-rendered WebP, all signature Flip moments and measured 60fps are not complete. |
| Performance/accessibility/tests | See TEST_REPORT; do not infer budget or WCAG certification from compilation or screenshots. |
| No forbidden providers | No Supabase, external database or payment gateway was added. All app data uses the managed MySQL database. |

## Release gate

Do not use real customer data or enable real messaging before the open security, ledger history, job/planner, upload/import and accessibility/performance items in AUDIT_REPORT are resolved and the original Section 17 checklist has been re-run on the deployed version.
