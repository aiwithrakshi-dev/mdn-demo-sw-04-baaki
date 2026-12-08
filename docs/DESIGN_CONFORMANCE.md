# Design conformance

The supplied Section 6 is preserved in DESIGN.md. Tokens define both light and dark colours, Geist type, spacing and shape. Shared UI/product primitives provide buttons, panels, pills, aging strips, risk meters, money, modals and empty states. Operational screens use hairlines, tabular figures and restrained age heat; no stock photos, purple, glass, neon or surface gradients were added.

## Evidence

- `pnpm lint:design`: passes colour literals, pixel CSS font sizes and arbitrary Tailwind checks across authored app, feature, motion and style files.
- Selected desktop screens: dashboard, invoice ladder, forecast and living design guide.
- Mobile dashboard and portal were inspected at 390 px; a larger route matrix is in the test report.
- Public-page CSS was accidentally overwritten during scene integration. A screenshot exposed the regression. The full stylesheet was restored; 155/155 public selectors, parsing, formatting and token scans passed, and the landing was re-captured.
- GSAP reveal/stamp timing is tokenized. Landing-only SplitText, ScrollTrigger and Lenis clean up on route changes; reduced-motion uses a static fallback.
- 3D is isolated from working screens and lazy loaded. Its measured gzip size exceeds the requested budget; see TEST_REPORT.

## Not fully conformant

The design lint does not yet enforce every GSAP argument or all inherited shadcn utility classes. A full replaced Tailwind scale and no-custom-classname rule were not delivered. Not every shared component/state is represented in the living guide. Complete Flip list movement, DrawSVG ladder, aging reflow, per-phase visual regression, 2000-line/stress text and assistive-technology audits remain open. Current invoice detail ladder uses a visual demo sequence rather than a complete per-invoice touch-history planner. Some illustrative landing preview figures are sample design content rather than live ledger values. These are not claimed as production passes.

Mobile observation: portal invoice table remains horizontally scrollable instead of the requested card collapse. Auth illustration is still visible on small screens. Both are explicit design gaps, not hidden by the route-overflow assertion.

## Narrated product player — 4 December 2026

Only the player media path, optional narration caption path and audio-status microcopy changed. Existing token-based layout, poster, controls, below-hero position, responsive rules and reduced-motion chapter scrolling are preserved. The two obsolete “No audio” labels are replaced with voice-guided/caption wording. Design lint and focused 360 px reflow/section axe checks pass; no new visual theme, animation or operational-screen changes were introduced.

## Developer credit and watermarked films — 4 December 2026

The shared footer uses existing paper/ink/accent/type/spacing tokens, normal document flow, phone-safe wrapping and 44px links. Removed reduced text opacity after axe identified insufficient watermark contrast; removed a redundant accessible label so the WhatsApp link's name is its visible text. Workspace-only phone padding keeps contact above fixed navigation. Focused footer/section scans and 360px checks pass. The film credit rail sits outside the original screen/caption area; matching aspect ratio and contain-fit prevent cropping. No new motion or decorative theme was added.
