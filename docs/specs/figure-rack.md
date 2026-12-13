---
status: in-progress # draft | approved | in-progress | done | superseded
updated: 2026-12-13
phase: 2
---

# Figure rack

## Goal

The three picture frames above the sofa make way for a black wall rack of one row of four open cubbies, so Asher can judge where his action figures and props will live. The cubbies are empty for now.

## User stories

- As Asher, I can see the rack on the south wall above the sofa in the Overview and the photo Views, at its real size, so I can judge how it sits over the sofa.

## Invariants

- The rack hangs flush on the south wall face, centred on the sofa's long side (the same spot for both sofas), its bottom edge 5 ft up (top 6 ft): above a seated head leaning back against the wall (about 4½ ft) and with the figures near standing eye level. It stays below the Beam and clear of every south wall Fitting.
- Four equal open cubbies in one row, in a rack 4 × 1 ft overall (the owner's 1 ft per cubby, boards included) and 8 in deep. With ¾ in boards each opening is about 11 in wide × 10½ in tall.
- Every part of the rack lies within its Item box; no part's faces share a plane.
- No Item leaves the Room, enters the Door swing or intersects another Item.
- Draw calls in the Overview stay under 100.

## Out of scope

Action figures and props in the cubbies; lights in or behind the rack; moving the rack; real pictures (the frames are gone); the wall air conditioner in the window corner above (its own change).

## Data model

No one-way door, no new dependency, nothing saved.

- **Catalog:** the Picture frame type is replaced by a **Figure rack** type, 4 × 1 ft × 8 in, typical (placeholder) until the owner names a product.
- **Wall décor:** one Figure rack Item, facing north, in place of the three frames.
- **Rack design:** a thin back panel, outer boards round all four sides and three dividers inside, each board about ¾ in thick (typical); boards drawn within the 4 × 1 ft box, making equal openings. Black, from the look file (the frame black).
- `GLOSSARY.md` "Wall décor" and `docs/room-spec.md` wall décor section already name the rack (done in the grill).

## Testing seams

Unit (Vitest):

- `wallDecorItems` for both sofas: one Figure rack of the Catalog size facing north, no frames; flush on the south wall, bottom 5 ft up and above the sofa's top, centred on the sofa; below the Beam and clear of south wall Fittings.
- The rack's parts: all within the Item box; a thin back on the Wall, boards out to the front face, four equal openings in one row (top and bottom boards, two sides, three dividers); no overlapping boards.
- Existing starter-arrangement checks (inside Room, no intersections, Door swing) still pass for both sofas.

E2E: `window.__ASHERA__.items` has one `figure-rack` Item (size, centre, facing; same spot with `?sofa=l`) and no `frame` Items; no console errors; Overview draw calls < 100.

Visual: every View's baseline re-made once via the `update-snapshots` workflow.

## Done when

All must pass:

- [ ] `npm run verify` prints ALL GREEN
- [x] Unit tests above pass for the compact and L-shaped sofa
- [x] `window.__ASHERA__.items` shows one `figure-rack` (4 × 1 ft × 8 in, bottom at 5 ft) and no `frame` (e2e)
- [x] Overview draw calls < 100 (e2e)
- [x] No new Room measurements, so no new "Measured values" rows (stated in the log entry)
- [ ] Owner said "looks good" on before/after screenshots of every View
- [x] docs updated (`room-spec.md` and `GLOSSARY.md` done in the grill, `wall-decor.md` notes the frames were replaced), `docs/log.md` entry added

## Slices

1. **Tracer and only slice: the rack replaces the frames.** One small change through Catalog, wall décor, rack parts and tests; splitting it would leave the wall empty or double-hung in between. — _you'll see: in the Window View and the Top-down plan (the Overview cuts the south wall away, as it did the frames), a black row of four open cubbies over the sofa where the three frames were._

## Open questions

- "1 ft each" is read as the rack being 4 × 1 ft overall, so each opening is about 11 in wide × 10½ in tall inside its ¾ in boards (not quite square). If you meant a full 1 ft clear inside each cubby, the rack grows to about 4⅓ × 1⅛ ft.
- Board thickness (¾ in) and depth (8 in) are typical until you pick a rack.
