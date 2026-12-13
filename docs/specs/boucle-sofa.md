---
status: in-progress # draft | approved | in-progress | done | superseded
updated: 2026-12-13
phase: 2
---

# Bouclé sofa

## Goal

The sofa comes back as three armless black bouclé seats in a row, built like the seat in the owner's photo (shared in chat 2026-12-13): plump, fully rounded rolls, no arms, no legs. It goes in the old sofa's spot on the south wall, so Asher can judge the room from where he will sit.

## User stories

- As Asher, I can see the sofa I'm buying in its place, facing the TV, with the rug in front and the frames above.
- As the Owner, I can put a render beside the photo and see that it's the same sofa, not a generic one.

## Invariants

- The sofa stands on the floor against the south wall, starting in the window corner, facing north (the TV).
- Every sofa part lies within its Item box.
- No Item leaves the Room, enters the Door swing or intersects another Item. The rug is a Floor covering, so the sofa may stand on it.
- The rug and picture frames keep their spots. The frames stay centred 2¾ ft from the window wall; the sofa's centre is about 1 in further east, too little to see.
- Draw calls in the Overview stay under 100.

## Out of scope

Arms, loose cushions or pillows, other sofa shapes (L-shaped, compact), a sofa switch in the Header, moving the sofa, real fabric photos.

## Data model

No one-way door, no new dependency, nothing saved.

- **Sofa** Item in the Catalog: 5.7 × 2.5 × 3 ft (width × height × depth), facing north, its west end in the window corner, its back against the south wall. These are furniture sizes, not Room measurements, so there are no "Measured values" rows. They are estimated and marked `placeholder`.
- **Seat**: three in a row, each 1.9 ft wide with a thin, deeper seam between seats. Each seat has:
  - a **back roll**, full width, about 0.8 ft deep, 2.5 ft high, with a fully round top (like a pillow standing up);
  - a **seat roll** in front of it, full width, top about 1.5 ft up, with a fully round front edge that curves down into the base (like the photo);
  - a flat base sitting straight on the floor, slightly set in so it reads as shadow, with no legs.
- **Plump shape**: today's shapes round their edges by at most a quarter of the thinnest side in two steps. That is why the last channelled sofa (PR #46) looked boxy. The rolls get their own pillow shape that rounds up to half the thinnest side, in enough steps to read as round. Other Items do not change.
- **Colour**: near-black bouclé in the look file (`LOOK.sofa`), one material, so the whole sofa is one draw call.
- **Bouclé surface** (slice 2): a small, code-made bumpy texture so light catches the bobbles. No image file.

## Testing seams

Unit (Vitest):

- `sofaBoxes`: three seats of equal width; every part within the Item box; back rolls taller than seat rolls; the seat top about 1.5 ft and the back top about 2.5 ft.
- The pillow shape: its round is half the thinnest side (not capped at a quarter); its size equals the box it fills.
- Starter arrangement: the sofa against the south wall from the window corner, facing north; inside the Room; outside the Door swing; touching no Item except the rug. Rug and frame positions unchanged.

E2E: `window.__ASHERA__.items` contains the sofa with this position, size and facing; no console errors; Overview draw calls < 100.

Visual: every View's baseline re-made via the `update-snapshots` workflow, once per slice.

Likeness: the sofa rendered from the photo's angle (front-left, slightly above), set beside the photo, on the Approval card.

## Done when

All must pass:

- [ ] `npm run verify` prints ALL GREEN
- [ ] The unit tests above pass: three equal seats, parts within the box, rolls fully round, placement, no overlaps except the rug
- [ ] `window.__ASHERA__.items` shows the sofa at 5.7 × 2.5 × 3 ft, west end in the window corner, against the south wall, facing north
- [ ] Rug and frame positions unchanged (unit tests)
- [ ] Overview draw calls < 100 (e2e)
- [ ] No new Room measurements, so no new "Measured values" rows (stated in the log entry)
- [ ] The photo-angle render beside the owner's photo is on the Approval card, and every trait matches: no arms, no legs, plump round back rolls, seat rolls rounded at the front, black bouclé
- [ ] Owner said "looks good" on before/after screenshots of every View
- [ ] Docs updated (`room-spec.md` and `GLOSSARY.md`, done during the grill), `docs/log.md` entry added

## Slices

1. **Tracer: the sofa in place, in shape.** Catalog Item, placement, the pillow shape, three seats of back and seat rolls, flat near-black colour, tests. — _you'll see: in the Overview and the Left View, three plump black seats along the door wall under the frames, facing the TV, side by side with your photo._
2. **Bouclé surface.** The bumpy fabric texture on the sofa only. — _you'll see: up close in the Left View, the sofa's fabric catching light as tiny bobbles instead of looking smooth._

## Open questions

- Please save the sofa photo into `docs/reference/photos/` (for example `sofa.jpg`). I can't save a picture from the chat, and the side-by-side check needs the file.
- Back height, seat height and depth are estimates from the photo. Measure the real sofa when it arrives: back height, seat height, depth, one seat's width.
- If the bobbly texture from slice 2 shows little at room scale, we can drop it and keep the flat colour.
