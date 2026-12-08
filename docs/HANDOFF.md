# Baaki handoff

## Application

Managed MySQL + React/Express implementation. Publication URL is reported by the publication card/final task response after success; no temporary Preview URL is used as a live URL. First publication is private unless the owner changes visibility on its result card.

All demo passwords: **Demo@12345**. Accounts: `owner@kaveri.demo`, `manager@kaveri.demo`, `collector@kaveri.demo`, `accounts@kaveri.demo`, `owner@nandi.demo`, `owner@brightline.demo`, `admin@baaki.demo`. Seeded portal path: `/a/kaveri-demo`.

## Documents

| Deliverable | File |
| --- | --- |
| Setup, environment, scripts, architecture, definitions, guard rules, provider boundaries | [README](../README.md) |
| Supplied design system and contrast notes | [DESIGN](../DESIGN.md) |
| Phase plan | [PLAN](PLAN.md) |
| Acceptance coverage and release gate | [ACCEPTANCE](ACCEPTANCE.md) |
| Test results and budgets | [TEST_REPORT](TEST_REPORT.md) |
| Findings and exact next steps | [AUDIT_REPORT](AUDIT_REPORT.md) |
| Design evidence and exceptions | [DESIGN_CONFORMANCE](DESIGN_CONFORMANCE.md) |
| Decisions | [DECISIONS](DECISIONS.md) |
| Skill provenance | [SKILLS_USED](SKILLS_USED.md) |
| Backend and operating runbook | [BACKEND](BACKEND.md), [OPERATIONS](OPERATIONS.md) |

## Requested screenshots

| Screen | Evidence |
| --- | --- |
| Landing hero | [PNG](screenshots/landing-hero.png) |
| Dashboard | [PNG](screenshots/dashboard.png) |
| Invoice with ladder | [PNG](screenshots/invoice-ladder.png) |
| Reconciliation after real verification | [PNG](screenshots/reconcile.png) |
| Customer portal on phone | [PNG](screenshots/portal-phone.png) |
| Forecast | [PNG](screenshots/forecast.png) |
| Living design system | [PNG](screenshots/design-system.png) |

Additional full landing and mobile dashboard captures are in the same directory. Screenshots were taken at different points during the fictional QA flows, so balances can differ by verified QA credits; none are fabricated balances.

## Requested screen recordings

[Landing scroll — MP4, 17 seconds](recordings/landing-scroll.mp4) records the current implemented scroll experience, not the full unbuilt pinned 3D narrative. [Paid moment — MP4, 14 seconds](recordings/paid-moment.mp4) records an actual imported fictional bank credit, confirmation, updated invoice zero balance and Paid stamp. Both now include explanatory narration aligned to their visible actions and a permanent 80px `mydesignnexus` developer-credit/WhatsApp rail. Branded narrated WebM companions and original capture provenance are retained. `scripts/record-demo.mjs` reproduces original captures while explicitly writing one fictional demo credit; do not rerun it merely to update attribution.

## Verification and limitations

Final stable development checks: strict TypeScript, design lint and production build pass; Vitest **31/31**, API smoke **14/14**, Playwright **9/9**. Browser matrix covers 18 core routes at 360/1440 in both themes, not every route at every requested breakpoint or stress state. Serious/critical axe findings were zero on four sampled pages, not a blanket WCAG certification.

This is **not production-ready or full-spec acceptance**. Open gates include complete historical ledger normalization, exact role/resource coverage, full imports/upload/undo, full planner/escalation and metrics histories, remaining portal/admin functionality, full accessibility/performance audits and remaining signature motion. The lazy 3D chunk is approximately 254 KB gzip and misses the 220 KB target. See the audit for exact next steps. No live messaging provider, payment gateway, lending or money movement exists.

## Added product walkthrough — 4 December 2026

A 2:38, seventeen-scene real screen-recorded tour sits directly after the landing hero, with synchronized English explanatory narration, preserved on-screen captions, 42 optional verbatim narration caption cues and seven seek chapters. See [product video implementation and verification](PRODUCT_VIDEO.md) and [the spoken transcript](recordings/product-tour/TRANSCRIPT.md). The final file is `recordings/product-tour/baaki-product-tour-narrated-branded.mp4`; durable media paths are in `recordings/product-tour/assets.json`. The 1600×1000 screen/caption area is preserved with a separate 80px branding rail; video was re-encoded for the watermark, while AAC audio was copied byte-identically. Legacy local download names are branded aliases, not unwatermarked deliverables. All three final films were checked for clear speech and corresponding visible actions.

## Design Nexus credit and contact

Every route has a shared footer with “Design and developed by https://www.mydesignnexus.in/”, `mydesignnexus`, and Contact us on WhatsApp: **+91 8861 241984**, linking to `https://wa.me/918861241984` only on user action. Comment-capable first-party code carries the same non-executing attribution; generated sources, licenses and SQL migration hashes remain preserved through the project manifest. See [attribution scope](ATTRIBUTION.md). Four focused branding/player browser checks pass, including phone contact clearance and real Preview audio playback. This is a saved Preview update; it has not been published. Original production-readiness gaps above remain open.
