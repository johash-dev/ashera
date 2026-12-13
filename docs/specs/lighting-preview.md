---
status: done # draft | approved | in-progress | done | superseded
updated: 2026-12-13
phase: 3
---

# Lighting preview

## Goal

Asher can see nine planned lights in the Twin (LED strips, a lamp, spots and a dimmer on the ceiling light) and switch and dim each one from a Lights panel, to try the room's lighting before buying anything.

## User stories

- As Asher, I can see an amber glow under the TV stand, behind the monitor, behind the pegboard and behind the sofa, so I can judge the accent look.
- As Asher, I can see a neutral white glow behind the TV, a warm glow over the Beams, a warm lamp in the window corner and warm light grazing the Slat panel.
- As Asher, I can turn any of these on or off and dim it, and dim the ceiling light, from a Lights panel.

## Invariants

- Every light hangs from what holds it in the real room: a strip moves with its Item (TV stand, TV, monitor, pegboard, sofa) or its Wall or Beam. Lengths and spots come from the Item's Catalog size or `room.config.ts`, never typed in twice.
- Lights are light-rig entries (`docs/r3f.md` "Lighting and look"); the panel only changes the rig.
- A strip is hidden as the real one would be (under, behind or on top of what holds it): only its glow shows, never a bare strip facing the camera.
- Nothing lights a screen from the front.
- Every View stays under 100 draw calls; few real-time lights (`docs/r3f.md`), glow faked with emissive surfaces where it reads the same.

## Out of scope

- Real devices and control (Phase 4), saving the panel's settings, scenes (Gaming, Movie…), colour pickers, buying lists.
- Changes to any Item's shape or place, apart from the new window-corner lamp.

## Data model

- The light rig gains two kinds of light: a **strip** (a line of light with a length and the way its glow faces) and a **lamp** (a small round source). Each new light has a fixed id: `tv-stand-glow`, `tv-backlight`, `monitor-glow`, `pegboard-halo`, `beam-uplight`, `window-lamp`, `slat-wash`, `sofa-glow`; the ceiling light keeps `ceiling-light`.
- Colours: amber accents (`LOOK.accentAmber`), neutral white behind the TV (6500 K), warm white for the Beams, lamp and Slat panel (2700 K).
- Catalog gains a floor lamp Item (typical size, `placeholder`).
- No one-way door: nothing is saved, no new dependency.

## Testing seams

- Unit: each new light's position and length from its holder (inside the Room, attached to its Item, Wall or Beam; moves when the holder's size changes); the rig's default has all nine on; `updateLight` dims and switches them.
- e2e: `window.__ASHERA__.lights` lists every id above; switching each from the panel changes the picture; the ceiling dimmer at 20 % darkens it; draw calls under 100 in every View.
- Visual baselines for every View (via the `update-snapshots` workflow).

## Done when

All must pass:

- [x] `npm run verify` prints ALL GREEN (CI, #59)
- [x] `window.__ASHERA__.lights` has the eight new ids plus `ceiling-light`, all on by default, with the colours above
- [x] The Lights panel turns each of them on and off and dims it; e2e checks each one changes the picture
- [x] Every View under 100 draw calls (`window.__ASHERA__.drawCalls`)
- [x] No new real-world measurements (every strip offset and the lamp's size are chosen for the look, marked so in code); every new real-world dimension has a row in `docs/room-spec.md` "Measured values" (checked by `src/room/measurements.test.ts`)
- [x] Owner said "looks good" on before/after screenshots of every affected View
- [x] docs updated (`docs/r3f.md`, GLOSSARY: strip, lamp, Lights panel), `docs/log.md` entry added

## Slices

1. Tracer bullet: the strip light, the amber glow under the TV stand, and the Lights panel with its switch and dimmer — _you'll see: an amber glow on the floor and Slat panel under the TV stand in the overview, and a Lights panel that turns it off and dims it_
2. Screens: neutral white glow behind the TV, the ceiling light's dimmer in the panel — _you'll see: the Slat panel glowing white round the TV in the overview and entrance Views; the ceiling dims from the panel_
3. Desk wall: amber glow behind the monitor and a halo round the pegboard — _you'll see: amber light on the east wall behind the monitor and round the pegboard in the right View_
4. Sofa wall: amber glow behind the sofa, warm floor lamp in the window corner — _you'll see: the south wall and its frames lit amber behind the sofa, and a lamp glowing by the window, in the left and window Views_
5. Ceiling and Slat panel: warm light over the Beams and warm light grazing the Slat panel — _you'll see: a soft warm band on the ceiling over the Beams and the slats' ribs picked out in every View_

## Open questions

- Socket spots and Beam depth are placeholders in `room.config.ts`; the lights follow them, so measuring them later moves the lights with them.
- Exact amber shade: starts at about 2000 K (`#ffa040`); the owner can ask for a deeper or lighter amber on any Approval card.
- The floor lamp's look (typical slim lamp, about 5 ft): no product chosen yet.

## Outcome

- Shipped as one PR (#59) instead of five: slices 2–5 were built in parallel and combined, because the move from real-time lights to glow cards (CI could not render strips' `rectAreaLight`s or the lamp's `pointLight` under SwiftShader) touched every slice. Step 1's own PR (#58) was closed in its favour.
