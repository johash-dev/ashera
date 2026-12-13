---
status: in-progress
updated: 2026-12-13
phase: 2
---

# Phones and public site

## Goal

Asher can open ASHERA at johash-dev.github.io/ashera on any PC, phone or tablet, and look around the Twin by touch exactly as he does with a mouse. Decisions: [ADR 0006](../adr/0006-public-site-and-phones.md).

## User stories

- As Asher, I can open the public link on my phone and see the Twin, so that I can show and check the Room away from the PC.
- As Asher, I can drag to turn, pinch to zoom and slide with two fingers, and tap a View button, so that the phone does everything the PC does.
- As the Owner, every approved merge reaches the public site by itself, so that I never publish by hand.

## Invariants

- Same Twin, same look on every device: no phone-only quality reduction.
- The PC layout (Header at the top, View buttons beside the brand) does not change.
- Every asset (models, scripts) loads under the `/ashera/` sub-path and at `/` in dev.

## Out of scope

- Reduced-quality mode for slow phones (revisit only if Asher reports stutter).
- Installing as a phone app, offline use, a custom domain.
- Phone-specific gestures beyond the standard orbit/pinch/pan.

## Data model

No change. No new dependency; the publish step uses GitHub's own Pages actions.

## Testing seams

- Unit: none new (no new pure logic).
- Build check: the production build run with the `/ashera/` base has every script, style and model URL starting with `/ashera/`.
- E2E (phone-sized viewport, 390 × 844, touch on): app boots with no console errors; every View button is inside the screen, in a row below the Twin's vertical middle; tapping each one changes `window.__ASHERA__.view` to that View; the scene canvas takes the whole screen.
- E2E (PC viewport, existing): unchanged and still passing.
- Visual: existing PC baselines unchanged by slice 2; new phone-sized baselines for overview and top.

## Done when

All must pass:

- [ ] `npm run verify` prints ALL GREEN
- [ ] A merge to `main` runs the publish workflow, and https://johash-dev.github.io/ashera/ returns the app (HTTP 200) and the room renders (checked in the browser pane at PC and phone size)
- [ ] The publish build's script, style and model URLs all start with `/ashera/`
- [ ] Phone-size e2e: all View buttons visible on screen, at the bottom; tapping each sets `window.__ASHERA__.view`; no console errors
- [ ] PC visual baselines unchanged by the layout slice
- [ ] Owner said "looks good" on before/after screenshots of every View at PC size and of overview and top at phone size
- [ ] docs updated (`docs/architecture.md` hosting note), `docs/log.md` entry added

## Slices

1. **Public site (tracer bullet)** — publish workflow on every merge to `main`, build under `/ashera/`, Pages switched on for the repository. Needs the owner's `gate-change` label (new workflow file). — _you'll see: the room at johash-dev.github.io/ashera on your PC and phone; on the phone you can already turn and zoom with your fingers, but the buttons at the top are cramped._
2. **Phone layout** — on narrow screens the View buttons move to a sideways-sliding row along the bottom; brand stays at the top; the page doesn't scroll or zoom when you touch the Twin. — _you'll see: on a phone, the camera-spot buttons in a row along the bottom, reachable with a thumb; the PC looks exactly as before._

## Open questions

- None.
