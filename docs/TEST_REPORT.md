# Test report

Run date: 3 December 2026. Results refer to the development implementation unless stated otherwise. Managed database writes affect the same database used by publication.

## Completed checks

- Strict TypeScript: `pnpm check` passed after final source integrations.
- Design lint: `pnpm lint:design` passed its implemented rules.
- Vitest: **31 tests passed across 5 files**. Coverage: original platform/session tests, four ledger/RBAC tests, three date/DSO/CEI tests, sixteen guard/intent/template tests.
- Production bundle build passed. Vite reports a platform-config script warning and a large lazy 3D chunk; neither is hidden.
- API smoke checks include owner login, copy-only portal details, valid PDF, wrong-customer PDF 404, portal claim persistence, bank-row import, verification, exact outstanding delta, claim reuse, repeat confirmation rejection, cross-tenant PDF 404 and collector verification 403. Raw latest evidence: `test-results/api-smoke.json`.
- Browser sign-in and all seven identity checks passed. Earlier multi-route attempts were interrupted by server source restarts and a public stylesheet regression; they were not counted as clean passes. Latest Playwright JSON: `test-results/playwright.json`. Final summary is appended after the last run.

## Reproducible arithmetic

All money inputs are integer paise.

- Outstanding example: 10,000 − 2,500 allocation − 500 credit − 1,000 write-off = 6,000 paise. Over-allocation clamps at zero in the pure helper.
- DSO: 4,000,000 outstanding / 10,000,000 last-90-day credit sales × 90 = **36 days**.
- CEI: (5,000,000 opening + 3,000,000 sales − 4,000,000 closing) / (5,000,000 + 3,000,000 − 1,000,000 current) × 100 = **57.142857%**.
- India boundary: invoice due 2 December is **1 DPD** at 00:10 IST on 3 December; an invoice due 3 December is Current.
- The API claim→bank test records before/after sums in JSON rather than relying on a screenshot of the KPI.

These tests do not prove all historical seeded invoice balances equal a complete imported allocation/credit/write-off history.

## Bundle measurements

A production build after lazy route splitting reported approximately:

| Chunk | gzip |
| --- | ---: |
| Main application runtime | 138 KB |
| Public pages | 41 KB |
| Shared GSAP tokens/runtime chunk | 28 KB |
| Dashboard/chart route | 117 KB |
| Receivables route | 33 KB |
| Operations route | 13 KB |
| Lazy InvoiceScene | **254 KB** |

The 3D **220 KB target is not met**. The main runtime alone is below 230 KB, but aggregate first app-route JavaScript can exceed the requested 230 KB once charts and GSAP are included; do not equate individual chunk size with full initial-load compliance.

## Not verified / not passed

Lighthouse 90+/95+, mobile LCP/INP/CLS, real Android 60fps, no-long-task traces, 10,000 invoices, 2,000-line statement under 3 seconds, full WCAG 2.2 AA, screen-reader checks, every route at 360/768/1280/1920 in both themes and worst-case text, all screenshot baselines, 50-line animation stress, timed lockout expiry, full onboarding/reset/invite browser flows, and full Section 17 on a deployed fresh browser have not all been established. No certification or production-readiness claim is made.

## Final stable run

After all source edits stopped, the IPv4 Playwright run completed: **9/9 tests passed (1.5 minutes)**. This includes all seven identities, negative password/CSRF checks, browser sign-in, 18 core routes at 360/1440 in light/dark, four sampled serious/critical axe checks, and customer-scoped portal PDFs. The API smoke completed **14/14 passing**, including collector membership read scope of exactly 18 customers. This does not cover the larger unverified original matrix above.

## Product-video addition — 4 December 2026

Two focused Playwright tests passed for below-hero placement, native playback, seek behavior, sampled section axe and mobile reflow. Actual managed-storage playback also succeeded through Preview (157.64 seconds; no media error; real poster loaded). TypeScript, design lint and production build passed. This is scoped evidence for the video addition, not closure of the original release gates. See PRODUCT_VIDEO.md and test-results/product-video-playwright.json. Raw current playwright.json represents this focused run; the earlier nine-test run log is preserved as pre-video-browser-run.txt.

## Explanatory narration update — 4 December 2026

TypeScript, design lint and production build pass. Both focused narrated-player tests pass (11.6 seconds total), including the final narrated URL matching its manifest, user-initiated unmuted playback, positive decoded audio bytes, all 42 verbatim caption cues loaded, exact chapter seeking, sampled section axe and 360 px reflow. See `test-results/product-video-narration-playwright.txt` and `.json`; the generic `playwright.json` is kept as the earlier focused-run evidence.

An independent managed Preview check used no interception: the final `3aa1ff7a` narrated asset played with volume 1 and muted false, duration 157.64, 52,144 decoded audio bytes, no media error, no autoplay and preload none. Seeking reached exactly 105.28 seconds, with all 42 caption cues loaded. Raw evidence: `test-results/product-video-narration-managed-preview.json`. A separate gateway download was byte-identical to the final upload, with both video and audio streams 157.64 seconds long.

The original and final demuxed H.264 SHA-256 hashes match exactly; all real screen-recording frames and burned-in captions are preserved. Final encoded audio measures −16.31 LUFS integrated and −1.50 dBTP true peak. Full-track transcription confirms spoken content, and audio-aware video analysis reports clear, natural speech, clean phrase endings and screen correspondence, including “fictional bank credit” and the final demo disclaimer. This is scoped media verification, not a human voice review or closure of original production-readiness gates. No demo database capture flow was rerun for this narration change.

## Design Nexus branding and audio/visual alignment — 4 December 2026

TypeScript, design lint and production build pass; 31/31 unit tests pass. Four focused Playwright tests pass (22.7 seconds), covering developer credit on ten representative route families, correct website/WhatsApp destinations, 360px wrapping and 44px targets, contact hit-testing above the fixed workspace phone navigation, footer/section axe, branded tour placement, audible playback, 42 caption cues, exact seeking and mobile reflow. A reduced-opacity watermark contrast failure and a WhatsApp label-content mismatch were fixed and the affected checks rerun. Evidence: `test-results/branding-playwright.txt` and `.json`.

Non-intercepted managed Preview playback loaded the current branded asset at 1600×1080, duration157.64, advanced to1.588711 seconds, decoded31,394 audio bytes, was unmuted and had no media error. The actual footer WhatsApp href was `https://wa.me/918861241984`. A gateway download matched the uploaded file byte-for-byte. Evidence: `test-results/branding-managed-preview.json`.

All three delivered MP4s and two short WebM companions contain audio and an uncropped 80px developer-credit rail. The main tour AAC stream is bit-identical before and after branding, keeping all speech/visual/chapter/caption timing unchanged. Six short-clip voice cues were separately fitted to actual visible actions, with no truncation or speed change. Tool-assisted audio/video reviews found clear speech and corresponding displayed actions in all three final films, including all17 full-tour scenes; see the three `branding-*-audio-review.md` files. This does not claim human auditory review, coverage of unbuilt features, blanket accessibility certification or original full-spec production acceptance. No database-mutating capture was rerun.

The independent read-only implementation review found no remaining runtime integration defect. Its three documentation issues were corrected: original picture hashes now explicitly reference and verify archived pre-branding files, original silent-capture provenance is distinguished from current narrated exports, and the canonical branded filename/1600×1080 dimensions are consistent. Original product acceptance gates remain open and were not marked complete by this scoped update.
