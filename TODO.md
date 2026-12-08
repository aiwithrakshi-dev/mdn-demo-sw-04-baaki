## 17. Final acceptance checklist

Verify on the deployed app, tick in `docs/ACCEPTANCE.md`, and fix any failure before reporting completion.

- [ ] All seven demo accounts sign in; wrong passwords fail clearly; a sixth wrong attempt locks the account for 15 minutes.
- [ ] A new business completes onboarding, imports the sample file or runs a simulated sync, and turns on the default sequence.
- [ ] Every route loads without console errors in light and dark at 360 px and 1440 px.
- [ ] Outstanding, aging, DSO and CEI match hand-calculated values for the seeded data (documented in the test report).
- [ ] The ladder runs on schedule, obeys every Section 9.3 rule and pauses for promises and disputes, with reasons shown for every skip.
- [ ] Replies in English, Kannada-English and Hinglish create the right claim, promise, dispute or response.
- [ ] The portal shows only that customer's data, shows payment details as text only, and its "I've paid", promise and dispute actions appear in the app at once.
- [ ] Reconciliation matches the seeded statement as Section 8 describes, allocates oldest first, handles part payments and excess, and plays the Paid moment.
- [ ] Broken promises trigger the next firmer step and a task; kept promises are marked automatically.
- [ ] Risk factors and forecast drill-downs are explained in words; cross-organisation and cross-customer isolation hold (tests prove it).
- [ ] `lint:design`, the style guide and visual regression pass.
- [ ] Motion respects reduced motion and runs at 60 fps; 3D appears only in the three allowed places, lazy-loaded, with the poster fallback working without WebGL.
- [ ] Performance budgets and Lighthouse targets are met; all tests pass; `docs/AUDIT_REPORT.md` has no open Critical, High or Medium findings; axe shows zero serious or critical violations.
- [ ] The repository contains no Supabase, payment or third-party database code or dependency.

---

## Product video addition
- [x] A complete real screen-recorded product tour appears immediately after the hero, with poster, captions, native playback controls and accurate chapter seeking, and no autoplay.

## Spoken product explanation
- [x] The existing real screen recording includes synchronized explanatory narration rather than remaining silent; captions and seven seek chapters are retained, both “No audio” labels are replaced, and playback remains user-initiated with sound enabled by default. Verified by decoded audio, 42 loaded caption cues, exact chapter seeking and non-intercepted managed Preview playback; see docs/PRODUCT_VIDEO.md.

## Design Nexus credit, contact and recording watermarks
- [x] Every app route carries the developer attribution “Design and developed by https://www.mydesignnexus.in/”, the mydesignnexus brand, and Contact us on WhatsApp at +91 8861 241984; links work on user action without sending anything automatically.
- [x] First-party code carries non-executing developer attribution where its format permits comments; generated/dependency files and migration integrity are preserved and covered by an attribution manifest.
- [x] All delivered recorded videos carry a readable mydesignnexus watermark and developer credit/contact, with clear explanatory speech matching the displayed feature/actions. The full walkthrough preserves captions and chapter navigation; audio/visual timing is checked before delivery.
