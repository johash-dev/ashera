---
status: approved # draft | approved | in-progress | done | superseded
updated: 2026-12-13
phase: 2
---

# Air conditioner

## Goal

Asher sees the wall-mounted split air conditioner (its indoor unit) high in the window corner of the Door wall, at a typical size until the real model is known, so the Room looks complete and nothing is ever placed where the unit hangs. The owner decided the place and look in chat on 2026-12-13; approved there.

## User stories

- As Asher, I see a white air conditioner high on the south wall, in its west (window) corner, above the window end of the sofa, from every View that shows that wall.
- As the Owner, I change the unit's size or position in one place (`room.config.ts`) and the Twin and every check follow.

## Invariants

- All sizes in feet (ADR 0001). The unit's size and position live only in `room.config.ts`, flagged `placeholder: true` until the real model is known.
- The unit is part of the Room, fixed in place like a Fitting, not a movable Item.
- `validateRoom` checks it: positive size, within its Wall, above the floor, below the Wall's Beam, clear of the Wall's Openings.
- No Item of the starter arrangement intersects it, for both sofas and both TV sizes.
- Cutaway hides it with its Wall.
- Draw calls stay under the e2e budget (< 100) in every View.

## Out of scope

Airflow, on/off state, the outdoor unit, pipes, the remote control, device control (a one-way door that needs an ADR), the real model's shape.

## Data model

`Room.airConditioner` in the `room` module: `wall`, `offset` (from the Wall's start corner to the unit's near end, like an Opening), `bottom` (height of its underside), `size` (along the Wall × up × out from the Wall) and `placeholder`. Not persisted, no new dependency, so no one-way door and no ADR.

Placeholder values: 3 ft wide × 1 ft tall × 8 in deep, on the south wall, its west end 6 in from the window wall's interior face and its top 6 in below the Beam underside (9 ft), so it spans 7½–8½ ft.

## Testing seams

- Unit: `validateRoom` rejects a unit that is not positive, runs past its Wall, rises into the Beam or sits in an Opening; `airConditionerBox` places it in the corner; `clearOfAirConditioner` (editor) for every starter-arrangement Item; the scene's `airConditionerBoxes` (body, front panel, air outlet, status light) sit on the Wall face inside the unit's box.
- E2E: `window.__ASHERA__.airConditioner` reports the unit's box and that every Item is clear of it; draw-call budget.
- Visual: baselines of the Views that show the south wall.

## Done when

All must pass:

- [x] `npm run verify` prints ALL GREEN
- [x] The unit is drawn on the south wall in the window corner, 7½–8½ ft up, 6 in from the window wall
- [x] `validateRoom` checks it and no starter-arrangement Item intersects it (unit tests and e2e)
- [x] Its size is listed as unmeasured in `docs/room-spec.md`, with how to measure it
- [ ] Owner said "looks good" on the screenshots of the Views that show it
- [x] docs updated, `docs/log.md` entry added

## Slices

1. The placeholder unit in the Room, checked and drawn — _you'll see: in the Window View, a white AC unit high in the corner above the sofa's window end._

## Open questions

- The real model (size, shape, colour) — replaces the placeholder when the owner names it.
