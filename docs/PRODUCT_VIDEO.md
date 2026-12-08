# Branded, voice-guided product walkthrough — 4 December 2026

The real product walkthrough sits immediately after the landing hero and before the proof band. The hero’s “See how it works” link targets `#product-video`. It includes clear English explanatory narration, preserved chapter/caption content and seven accurately timed seek buttons. No autoplay; sound starts on user action with normal mute/volume controls.

## Current delivered film

The current file is `docs/recordings/product-tour/baaki-product-tour-narrated-branded.mp4`: **157.64 seconds (2:38), 1600×1080, H.264 at 25 fps with 48 kHz mono AAC audio**, 7,001,497 bytes. The original 1600×1000 product recording and caption band remain entirely visible; a separate 80-pixel branding rail was added below them. Video is re-encoded only to burn the rail into every frame. The narration’s AAC elementary stream is copied unchanged, verified by identical pre/post SHA-256 hashes in `../branding-manifest.json`. Therefore no narration, chapter boundary or spoken-caption timing shifted during watermarking. Earlier `video-integrity.json` records the pre-branding picture baseline, not the new branded picture checksum.

The permanent rail shows **mydesignnexus**, “Design and developed by”, **https://www.mydesignnexus.in/** and **Contact us on WhatsApp: +91 8861 241984**. It never covers product controls or captions. The player uses the matching `40 / 27` aspect ratio and `object-fit: contain`; its new poster is a frame from the branded video, so the credit is also visible before playback.

Final durable media keys are recorded in `assets.json` and `client/src/lib/product-tour.ts`. The video key is `/manus-storage/public/baaki-product-tour-narrated-branded_016d7218.mp4`; the poster key is `/manus-storage/public/baaki-product-tour-branded-poster_b4cbc4fe.jpg`. Media is stored in managed object storage, not bundled into application JavaScript or committed as a new large product-video asset.

The existing burned-in title/explanation band remains. Optional `client/public/media/baaki-product-tour-narrated.vtt` contains **42 verbatim narration cues** using measured word timestamps and canonical script spelling. It is not default, avoiding duplicate captions unless a viewer selects them. `TRANSCRIPT.md` is the complete spoken transcript. Seven chapter times remain 0, 8.08, 36.84, 80.72, 105.28, 120.12 and 136.68 seconds.

## Coverage and honest scope

Seventeen scenes explain dashboard, receivables/aging filters, invoice and ladder, customer account, sequences, simulated inbox promise, promises, disputes, calls, scoped customer portal/payment claim, claims queue, fictional bank-credit confirmation/Paid, forecast drill-down, reports, imports/simulated connectors, settings and closing dashboard. Narration distinguishes a customer claim from verified money, explicitly calls the reconciliation credit fictional, and states that the demo sends no real messages and performs no payment processing or money movement. This is coverage of the demonstrated current features, not a claim that unfinished original production requirements have been delivered.

## All delivered recordings

The older `docs/recordings/landing-scroll.mp4` (17.04 seconds) and `paid-moment.mp4` (14.16 seconds), plus their WebM companions, now also have the same permanent branding rail and clear explanatory audio. The landing narration follows hero → features/FAQ → sample-workspace CTA. The Paid clip explains the visible credit review from 3.2 seconds, confirmation from 9.2 seconds, and verified/Paid result from 11.3 seconds. `docs/recordings/branding-script.json` and `docs/recordings/short-narration-timing.json` contain exact text and cue bounds. All generated speech fits without trimming endings or speeding these short explanations.

Unbranded editing masters are preserved only in the ignored `docs/recordings/raw/branding/originals/` archive. Historical local product-video download names also resolve to branded copies. These masters are provenance/intermediates, not delivered unwatermarked alternatives.

## Reproduction and safety

`record-product-tour.mjs` captures real interactions and `render-product-tour.mjs` assembles the original captioned pictures. Do not rerun recording merely to update attribution: it intentionally creates simulated replies, claims and fictional bank credits in the shared managed database. No capture flow was rerun for this branding change.

Generate narration WAVs using `narration-script.json` and the documented voice/locale, then run `scripts/narrate-product-tour.py`. It uses the preserved original silent master when present and exact sample-count padding. `scripts/caption-product-tour.py <transcription.json>` rebuilds measured-time verbatim captions. For the short films, generate WAVs named in `../branding-script.json`, then run `scripts/narrate-short-recordings.py`.

Run `python3 scripts/brand-recordings.py` last. It always starts from archived unbranded masters, making repeated branding idempotent. When intentionally replacing captures/narration with newly produced masters, refresh the corresponding ignored archive first; otherwise the prior archived master is correctly reused. Upload a new immutable MP4/poster key after any media change and update both configuration and asset manifest.

## Scoped verification

TypeScript, design lint, the production build and 31 unit tests pass. Four focused Playwright tests pass for route-wide developer credit, exact developer/WhatsApp destinations, readable 360px footer with 44px targets, fixed-phone-navigation clearance, footer/section accessibility scans, immediate hero adjacency, manifested branded source, unmuted decoded audio, 42 loaded caption cues, chapter seeking and phone reflow. A watermark contrast issue and redundant WhatsApp accessible-label mismatch were found and fixed during this loop.

The actual managed Preview player was verified without fixture interception: the new `016d7218` asset loaded at 1600×1080, duration 157.64, playback advanced, decoded audio bytes were positive, mute was false and media error null. A real gateway download matched the final uploaded bytes exactly. All three audio-aware video reviews found clear speech, complete phrase endings and correspondence with the displayed actions; the full tour review checked all seventeen scenes. These are scoped tool-assisted checks, not human voice-actor review, blanket WCAG certification or closure of original production-readiness gates.

Evidence: `docs/test-results/branding-playwright.*`, `branding-managed-preview.json`, and `branding-{tour,landing,paid}-audio-review.md`. Attribution implementation and safe source-header exceptions are documented in `docs/ATTRIBUTION.md` and `SOURCE_ATTRIBUTION.json`.

Auto-publish remains off. This is a saved Preview update until a new publication is explicitly authorized and confirmed.
