---
status: in-progress # draft | approved | in-progress | done | superseded
updated: 2026-12-13
phase: 2
---

# TV console

## Goal

The TV stand in the Twin looks like the console Asher bought (photo shared in chat 2026-12-13), and the TV stands at its west (left) end so the gaming chair does not block the view from the sofa. Size and place do not change.

## User stories

- As Asher, I can see my real console on the TV wall and judge the TV at its left end from the sofa and the photo Views.
- As Asher, I can see the raised grey top free for props or lights later.

## Invariants

- The TV stand keeps its Catalog size (8 × 1.5 × 1 ft), hangs 6 in above the floor and is centred on the TV wall. Its front does not move, so the desk and rug stay where they are.
- Every part of the stand lies within its Item box.
- No Item leaves the Room, enters the Door swing or intersects another Item, except Items resting on or standing inside the TV stand (like the rug as a Floor covering).
- Draw calls in the Overview stay under 100.

## Out of scope

Props or lights on the raised grey top; the green glow under the stand (still a lighting-slice item); the console sliding longer or shorter; moving the stand.

## Data model

No one-way door, no new dependency, nothing saved.

- **TV stand design** (proportions estimated from the photo, scaled to 8 ft; furniture sizes, not Room measurements, so no "Measured values" rows):
  - Near-black **cabinet** from the west end, about 5.8 ft long, its top about 1¼ in below the stand's top; three equal flat, handle-less fronts with thin seams.
  - Mid-grey **sleeve** at the east end: a top slab about 3.5 ft long and 1 in thick (the stand's top, overlapping the cabinet), a closed east end panel, and a bottom slab about 1 in thick running about 5.6 ft from the east end under the cabinet.
  - **Open shelf** between the cabinet's east side and the end panel, about 2.1 ft wide.
  - Colours from the photo: cabinet near-black, sleeve mid-grey (look file).
- **Starter arrangement:** the TV's west edge 3 in in from the stand's west end, resting on the cabinet top; soundbar centred in front of the TV on the cabinet top; PS5 upright inside the open shelf, centred in it.
- The intersection check lets Items rest on or stand inside the TV stand, the way it already lets Items stand on a Floor covering.

## Testing seams

Unit (Vitest):

- Stand parts (`standBoxes`): every part within the Item box; cabinet top below the sleeve top; three fronts of equal width; the open shelf's clear height and width fit the PS5.
- `tvWallItems(room, tvSize)` for 55 and 65: TV west edge 3 in from the stand's west end and resting on the cabinet top; soundbar centred on the TV; PS5 inside the open shelf touching no stand part; stand size, height and front unchanged.
- Existing starter-arrangement checks (inside Room, no intersections, Door swing) still pass for both TV sizes.

E2E: `window.__ASHERA__.items` shows the new TV, soundbar and PS5 positions; no console errors; Overview draw calls < 100.

Visual: every View's baseline re-made once via the `update-snapshots` workflow.

## Done when

All must pass:

- [ ] `npm run verify` prints ALL GREEN (each check passes on its own; the full run is blocked locally by another session's worktree, see the log)
- [x] Unit tests above pass: stand parts within its box, three fronts, open shelf fits the PS5
- [x] TV west edge 3 in from the stand's west end for 55″ and 65″, soundbar centred on it, PS5 inside the open shelf (unit tests and `window.__ASHERA__.items`)
- [x] Stand size, hang height and front unchanged; desk and rug positions unchanged (unit tests)
- [x] Overview draw calls < 100 (e2e)
- [x] No new Room measurements, so no new "Measured values" rows (stated in the log entry)
- [ ] Owner said "looks good" on before/after screenshots of every View, plus the Overview at 65″
- [x] docs updated (`room-spec.md` TV wall section, done in the grill), `docs/log.md` entry added

## Slices

1. **Tracer and only slice: the new console with the TV on the left.** New stand shape and colours, TV and soundbar moved to the west end, PS5 into the open shelf. One slice because the centred TV would stand on the raised top and the PS5 would collide with the moved TV. — _you'll see: in the Overview and the Entrance View, the dark three-front cabinet with the grey raised end on the right, the TV at the left end and the PS5 in the open shelf._

## Open questions

- With the 65″ TV at the left end, its screen's right end reaches over the start of the raised grey top by about half a foot (estimated); its feet stand on the cabinet, so it sits level. The 55″ clears it.
- 3 in from the end for the TV is a guess; say if it should sit flush or further in.
- Part proportions are from the photo; measure the cabinet length, grey top length and shelf opening when convenient.
