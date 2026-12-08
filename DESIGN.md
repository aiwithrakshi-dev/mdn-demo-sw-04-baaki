# Baaki design system

 (follow it exactly)

This section is the source of truth for every pixel and every motion. Write it into `DESIGN.md` at the repo root before any feature code, implement it as tokens (Section 6.9), and build every screen only from these tokens and components. If a skill suggests a change, log the reason in `docs/DECISIONS.md` and update `DESIGN.md` first; never diverge silently.

### 6.1 Theme: "Settled accounts"

Baaki should feel like a calm, competent accounts desk: cool paper, charcoal ink, one sky-blue thread for focus and links, and a single heat scale showing how old a due is. Money and dates are the hero. The tone is firm and fair, never alarming: no flashing reds, no countdowns, no shame. No gradients on surfaces, no glass, no neon, no purple, no emoji as icons, no stock illustrations.

### 6.2 Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#F7F8F9` | `#0E1013` | App background |
| `--surface` | `#FFFFFF` | `#16191E` | Cards, panels, tables |
| `--surface-2` | `#EFF1F4` | `#1D2127` | Hover, headers, inputs at rest |
| `--line` | `#E1E4E9` | `#2A2F37` | Hairlines |
| `--ink` | `#111418` | `#EEF0F3` | Primary text, figures |
| `--ink-2` | `#59606B` | `#A5ACB7` | Secondary text, labels |
| `--primary` | `#1B1F26` | `#EEF0F3` | Primary buttons (charcoal in light, near-white in dark) |
| `--on-primary` | `#FFFFFF` | `#111418` | Text on primary |
| `--accent` | `#0B6FB8` | `#6CB8F0` | Links, focus ring, selection, brand mark |
| `--paid` | `#157347` | `#5CC98F` | Paid, verified, promise kept |
| `--age-1` | `#A16207` | `#EAB54E` | 1 to 30 days past due |
| `--age-2` | `#C2410C` | `#F48A4E` | 31 to 60 days |
| `--age-3` | `#B42318` | `#F07A6E` | 61 to 90 days, broken promise, errors |
| `--age-4` | `#7A1712` | `#E25A4F` | 90+ days, destructive actions |

Rules: the heat scale (`--age-1` to `--age-4`) is used only for age and risk, always together with a text label; "Current" (not yet due) is neutral (`--ink-2`). `--accent` never marks a status. Every text pair meets WCAG 2.2 AA; record ratios in `DESIGN.md`. Charts use the heat scale for aging and the series order `--accent`, `--paid`, `--ink-2` otherwise; never rely on colour alone.

**Statuses** (each with a fixed token and icon): invoice (Current, Overdue by bucket, Promised, Part paid, Disputed, Paid, Written off); payment (Claimed, Verified, Rejected, Unallocated); promise (Upcoming, Due today, Kept, Broken); dispute (Open, Waiting on customer, Resolved).

### 6.3 Typography

One matched family: **Geist** (400, 500, 600, 700) for all UI and headings, **Geist Mono** (400, 500) for invoice numbers, UTRs, GSTINs and the amount columns in reconciliation; **Noto Sans Kannada** and **Noto Sans Devanagari** as script fallbacks. Load only these weights with `font-display: swap`; preload Geist 400 and 600.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 56 / 60 (clamp 40 to 56) | 700 | Landing hero only |
| `h1` | 28 / 34 | 700 | Page titles |
| `h2` | 21 / 28 | 600 | Section titles |
| `h3` | 17 / 24 | 600 | Card titles |
| `body` | 15 / 24 | 400 | Default text |
| `body-sm` | 13 / 20 | 400 | Tables, meta |
| `label` | 12 / 16 | 500 | Labels, pills (sentence case) |
| `figure-xl` | 40 / 44 | 600, tabular | Hero money figures |
| `mono` | 13 / 20 | 400 | Identifiers |

Money as "₹12,34,567" (Indian grouping; paise only in invoice detail and reconciliation; compact "₹12.3 L" or "₹1.2 Cr" in KPIs with the exact value in a tooltip), tabular and right-aligned in tables. Days past due as "42 days overdue", never negative. Sentence case everywhere.

### 6.4 Space, shape, depth and the receipt motif

- 4 px base; spacing tokens 4, 8, 12, 16, 20, 24, 32, 40, 56, 80.
- Radius tokens: 6 px (inputs, pills), 10 px (buttons, cards), 16 px (dialogs, sheets).
- Three shadow tokens from `beautiful-shadows`: `shadow-1` (popovers), `shadow-2` (dialogs), `shadow-lift` (rows and chips being moved).
- **Receipt motif:** a fine perforated bottom edge (CSS mask) on invoice preview cards, the portal statement header and empty states only. Nowhere else gets decorative shapes.
- **Aging heat strip:** a full-width stacked bar of outstanding by bucket with labels and amounts, used on the dashboard, receivables, every customer page and the portal statement. It is the product's signature picture.

### 6.5 Components and states

Build once in `client/src/components/ui/` and reuse everywhere: Button (four variants, three sizes, loading), form controls, Tabs, Dialog, Sheet, Popover, Tooltip, Toast, CommandMenu, Skeleton, EmptyState, ErrorState, StatusPill, KPI, ChartCard, DataTable (virtualised, bulk actions, keyboard navigation), and product components: **Money**, **AgeBadge**, **AgingStrip**, **InvoiceCard** (with the receipt edge), **StatementTable**, **PromiseChip** (date, amount, kept or broken), **DisputeCard**, **LadderTimeline** (the escalation steps for an invoice, with the next one marked), **ReconcilePair** (bank line and invoice side by side with confidence and differences), **RiskMeter** (0 to 100 with a band label), **ForecastWeek**, **Bubble** (customer, AI and human variants). Every interactive component has hover, active, focus-visible (2 px `--accent` ring with 2 px offset), disabled and loading states, and 44 px touch targets on phones.

### 6.6 Motion system (GSAP)

Motion shows money moving toward settled; it never decorates or alarms. Tokens in `client/src/motion/tokens.ts`:

| Token | Value | Use |
|---|---|---|
| `dur.xs` | 0.12 s | Hover, press, toggles |
| `dur.sm` | 0.2 s | Pills, tooltips, messages |
| `dur.md` | 0.32 s | Dialogs, sheets, row moves |
| `dur.lg` | 0.5 s | Signature moments |
| `dur.hero` | 0.9 to 1.2 s | Landing page only |
| `ease.enter` | `power2.out` | Arriving |
| `ease.exit` | `power2.in` | Leaving |
| `ease.emphasis` | `expo.out` | Signature moments |
| `stagger` | 0.04 s, max 10 items | Lists |
| `distance` | 6 to 12 px | Entrance offsets |

**Primitives** in `client/src/motion/` (with `useGSAP`, scoped refs, automatic cleanup): `<Reveal>`, `<Stagger>`, `usePageTransition` (opacity plus 6 px rise, 0.2 s, never blocking input), `useFlipList`, `<DrawLine>` (DrawSVG), `<Stamp>`, `useCountTo` (only for one hero figure per moment).

**Signature moments:**
1. **Paid:** confirming a ReconcilePair fuses the bank line into its invoice with Flip, the AgeBadge is replaced by a `--paid` "Paid" stamp pressing in (scale 1.12 to 1, rotation −4° to −2°, `ease.emphasis`, 0.5 s), and "Overdue now" counts down once.
2. **Aging re-flow:** after a sync or reconciliation, AgingStrip segments tween to their new widths with `scaleX` (`dur.lg`, small stagger), labels updating after the move.
3. **Promise recorded:** the PromiseChip travels with Flip into its ForecastWeek column.
4. **Ladder progress:** on an invoice, the LadderTimeline line draws up to the latest step with DrawSVG and the next step's marker fades in.
5. **Broken promise:** one `--age-3` outline pulse on the chip (0.4 s, once). No shaking, no flashing.

**Rules:** animate only `transform`, `opacity` and SVG strokes; nothing in the app runs over 0.6 s except the stamp; motion never delays input or navigation; `gsap.matchMedia()` makes everything instant and disables ScrollTrigger scrubbing, Lenis and 3D animation under `prefers-reduced-motion: reduce`; no infinite loops in the app; kill ScrollTriggers on route change.

### 6.7 3D system (React Three Fiber)

Only on the landing page, the sign-in and sign-up side panel, and the onboarding finish screen; never inside working screens.

- **The scene, "From pile to paid":** a loose pile of invoice sheets, each edged in its age colour, on a cool paper surface. On the landing page ScrollTrigger scrubs the story: sheets lift one by one, a `--paid` stamp presses each, and they settle into one squared stack with a band around it, the oldest, reddest sheet last. On sign-in the pile floats gently (pointer tilt up to 6°); on onboarding finish one sheet is stamped once.
- **Build:** procedural geometry (thin curled planes, a box for the band) or one GLB under 400 KB (Draco or Meshopt); matte materials; soft key and rim lights, a drei contact shadow; colours from the tokens.
- **Performance:** lazy-load after first paint (under 220 KB gzip); `<Canvas dpr={[1, 1.5]} frameloop="demand">`, invalidating only while animating; pause off screen; no post-processing; 60 fps on a mid-range Android phone.
- **Fallbacks:** without WebGL, with reduced motion, Save-Data, or 4 GB of device memory or less, show a crisp WebP poster rendered from the scene. LCP never waits for 3D.

### 6.8 Icons and imagery

lucide-react at 1.5 px stroke, 16 or 20 px, in `--ink-2` unless marking a status. Empty states use small line illustrations with the receipt edge. No emoji, no stock photos, no people.

### 6.9 Enforcement and the living style guide

1. **Single source:** `client/src/styles/tokens.css` holds every variable for both themes; `tailwind.config.ts` **replaces** (not extends) the colour, font size, radius, shadow and spacing scales with these tokens.
2. **Lint:** `npm run lint:design` fails on hex, `rgb()` or `hsl()` literals and pixel font sizes outside `tokens.css`, `DESIGN.md` and the 3D colour import, on Tailwind arbitrary values, and on any `gsap` call not using `motion/tokens.ts`; `eslint-plugin-tailwindcss` with no-custom-classname.
3. **Living style guide** at `/app/design-system`: colours with contrast ratios, the heat scale with its labels, type scale, spacing, radius, shadows, every component in every state in both themes, motion primitives with replay buttons, and the 3D scene with its poster.
4. **Visual regression:** Playwright screenshots of the style guide and ten key screens in both themes.
5. **Design conformance check** after every phase (tokens only; `ui/` components only; heat scale only for age and risk with labels; motion through primitives with reduced-motion support; 3D only in the three allowed places; all states present), logged in `docs/DESIGN_CONFORMANCE.md`.

---


## Computed light-theme contrast on white

- ink: 18.47:1.
- ink-2: 6.34:1.
- accent: 5.28:1.
- paid: 5.87:1.
- age-1: 4.92:1.
- age-2: 5.18:1.
- age-3: 6.57:1.
- age-4: 10.72:1.
