# Work log

Append-only, newest at the bottom. One entry per feature, bug fix, decision or refactor.
Format: `## [YYYY-MM-DD] feature|bug|fix|decision|refactor|docs|chore | title`, then 1–4 bullets (what, why, links). `npm run docs-check` enforces the header.
Recent entries: `grep "^## \[" docs/log.md | tail -5`

## [2026-11-21] decision | Concept agreed

- One room, one user (Asher), PC only; stylized dark look; Asher moves furniture himself.
- Phases: empty-room twin → furniture editor → look & lighting → smart devices (later). See docs/concept.md.

## [2026-11-21] docs | Room measured

- 9 × 10 ft, 9.5 ft ceiling, beams on north/west/south walls dropping 0.5 ft. Doorway, window and beam depth are placeholders. See docs/room-spec.md.

## [2026-11-21] feature | Workflow harness bootstrapped

- Vite + React + R3F skeleton with module boundaries; room config + `validateRoom` with tests.
- `npm run verify`, husky pre-commit, Playwright e2e + Linux visual baselines in CI.
- CLAUDE.md, glossary, standards, ADRs 0001–0003, Claude Code hooks/skills/reviewer agent.

## [2026-11-21] bug | CI `npm ci` failed: lock file missing Linux-only optional deps

- npm on Windows omitted `yaml` and rolldown's wasm-binding deps (`@emnapi/core`, `@emnapi/runtime`) from package-lock.json; `npm ci` on Linux rejects the lock.
- Fix: refreshed the lock and pinned both `@emnapi/*` packages (2.0.0-beta.2) as devDependencies so every OS records them. Remove once npm/rolldown fix optional-dep locking.

## [2026-11-21] bug | @visual snapshots passed after the whole scene changed

- Symptom: on `feat/empty-room-twin-1` the solid-wall room matched the old wireframe baselines; CI passed and update-snapshots said "Baselines unchanged."
- Cause: Playwright's default per-pixel `threshold` (0.2) treats ASHERA's dark colours as equal (15% of pixels really differ, 0.26% counted). Bare `--update-snapshots` (=changed) then kept the stale baselines.
- Fix: `threshold: 0.02` in `playwright.config.ts` (measurements in docs/testing.md); update-snapshots uses `--update-snapshots=all`.
- Test: `e2e/visual-threshold.spec.ts` — "visual comparison catches a dark-on-dark change".

## [2026-11-21] decision | Wall compass names re-assigned

- TV wall (faced on entering) is now **north**; Window wall **west**; Door wall **south**; the wall the open Door rests against **east**. These are real compass directions (owner confirmed), so no ADR. Previously TV = east, Window = north, Door = west.
- Footprint becomes 10 ft west–east × 9 ft south–north; Beams on west/south/east; no Beam on the north (TV) wall. GLOSSARY.md and room-spec.md updated; `room.config.ts`, its tests and ADR 0001's example still use the old names (to change in the Phase 1 spec).

## [2026-11-21] decision | Phase 1 empty-room twin grilled

- Cutaway (walls/ceiling facing an outside camera hidden); Door fixed open against the east wall with its swing arc on the floor; View buttons in the Header (`?view=` kept for tests).
- Walls 0.5 ft thick (placeholder), growing outward; faint 4 × 2 ft floor-tile lines; window = frame + dark glass, no curtains; wall fittings drawn as flat plates at photo-estimated placeholder positions.
- Photo Views judged by eye against docs/reference/photos; e2e checks camera positions only. Out of scope: Items, Door interaction, scene clicking, distances, lighting previews.

## [2026-11-21] feature | Empty-room twin slice 1: walls from data

- `room.config.ts` uses the real compass names (TV = north, Window = west, Door = south), 10 × 9 ft; `walls.thickness` added (0.5 ft placeholder, grows outward); ADR 0001 example fixed.
- Scene builds floor, ceiling, Walls cut around their Openings (`wallPieces`) and Beams from config; `PlaceholderRoom` removed. Cutaway (`hiddenSurfaces`) re-runs whenever the camera moves; a Wall's Beam hides with it.
- `__ASHERA__` gains `pieces`, `beams`, `hidden`. Top View camera raised from 24 to 30 ft so the thick Walls fit the frame.

## [2026-11-21] decision | Doorway, window, wall and skirting measurements grilled

- Measured: Doorway 7′ 2″ × 3′ 1″ inside its ~1″ frame (frame drawn as part of the Wall, so the Door swing radius becomes 3′ 1″); window 5′ 9″ wide × 5′ 6″ tall; Walls 6″ (0.5 ft) thick.
- Placeholders: skirting depth ⅝″ (0.05 ft; height stays 0.3 ft); Door leaf thickness 1½″ (0.125 ft); window sill 3.5 ft (top meets the Beam underside at 9 ft) and centred on the west Wall.
- Recorded in docs/room-spec.md; `room.config.ts` changes in the next slice.

## [2026-11-21] feature | Empty-room twin slice 2: skirting and Door

- Measured doorway (3′ 1″ × 7′ 2″), window (5′ 9″ × 5′ 6″, centred, offset 1.625) and 6″ Walls now in `room.config.ts`; `skirtingHeight` became `skirting { height, depth, placeholder }`; `Door` gained `thickness` and `placeholder`; `validateRoom` rejects non-positive skirting depth/height and Door thickness.
- `skirtingRuns` (room) breaks Skirting wherever an Opening reaches below its top (the doorway, not the window); the scene draws it inside each Wall's group so Cutaway hides it with its Wall. `doorSwing` gives the hinge, 3′ 1″ radius and quarter-circle arc; the Door leaf is fixed open 90° flat against the east Wall with a faint arc on the floor. `wallFrame` moved out of `roomBoxes.ts` so both share it.
- `__ASHERA__.door.openAngleDeg` added. Skirting and leaf use plain placeholder colours until the dark look (slice 4).
- Review follow-ups (known simplifications): the open leaf is drawn through the 0.05 ft Skirting on the east Wall, not offset from it; the leaf is not Cutaway with its Wall, so from outside it shows as the clearance zone. Skirting boxes overlap in corner squares; mitre them when real materials arrive (slice 4).

## [2026-11-21] feature | Empty-room twin slice 3: Fittings

- `Room.fittings` added: `{ id, kind, surface: WallId | 'ceiling', centre: [u, v], size: [w, h], placeholder }`. On a Wall `u` runs along it from its start corner and `v` is height above the floor; on the ceiling, distances from the west and north Walls.
- Five Fittings, all placeholders estimated from the photos (no measurements yet): north double socket and data plate, south switch plate and double socket, 2 × 2 ft ceiling light centred. Values in docs/room-spec.md.
- `validateRoom` rejects a Fitting outside its surface (past a Wall's end, above its clear height, or off the ceiling). `fittingPlate` (scene) places each as a flat plane 0.01 ft off its surface, facing into the Room; it is drawn in its Wall's group, or in a new ceiling group, so Cutaway hides it with its surface.
- `__ASHERA__.fittings` (count) added. Plates share one plain placeholder colour; the ceiling light becomes emissive in slice 4.

## [2026-11-21] fix | Slice 3 review fixes: Fitting validation and drawn count

- `validateRoom` also rejects a Fitting that overlaps an Opening on its Wall, has a non-positive size, or repeats another Fitting's id (the id is the plate's React key).
- `__ASHERA__.fittings` now counts the plate meshes mounted in the scene (reported on the first frame) instead of `room.fittings.length`, so the e2e check fails if no plates render.
- Noticed, not fixed: the doorway height in `room.config.ts` is `43 / 12` (3.58 ft) although its comment and room-spec say 7′ 2″ (`86 / 12`), so the doorway and Door leaf are drawn half height (from slice 2). Also still open from review: a plate low on a Wall can sit inside the Skirting, and a ceiling plate over a Beam is hidden by it; current config is clear of both.

## [2026-11-22] bug | Doorway, header and Door leaf drawn at half height

- Symptom: in `?view=overview` the doorway, the Wall header above it and the Door leaf were about half the expected height.
- Cause: `doorway.height` in `room.config.ts` was `43 / 12` (3.58 ft) although the comment and `docs/room-spec.md` say 7′ 2″ = 86 in; slice 2 (PR #4) converted 43 in, not 86 in, and the tests pinned the wrong value.
- Fix: `height: 86 / 12`; pinned values in `geometry.test.ts`, `wallPieces.test.ts`, `roomBoxes.test.ts` corrected (header 2.3333 ft tall, Door leaf 7.1667 ft tall). `validateRoom(ASHERS_ROOM)` still empty (test: "has the measured doorway (3′ 1″ × 7′ 2″) and window (5′ 9″ × 5′ 6″)").
- @visual baselines need regenerating via the `update-snapshots` workflow.

## [2026-11-22] decision | Harness slice 1: owner approves intent and the look, the agent merges

- Retro of 9 sessions + research (Karpathy, Pocock, Huntley, Anthropic, Willison, Beck): the owner was pulled in for merges, snapshot runs, CI re-runs, review-fix choices and "what's next?". ADR 0004 limits owner asks to intent, the look, one-way doors, real-world facts and gate changes.
- New `/ship` (slice end to end, Approval card, merge on "looks good") and `/next`; `/implement` and `/review` stop asking engineering questions.
- Enforced: `approval.mjs` records the owner's "looks good"; `git-guard.mjs` allows a PR merge only in auto mode (GitHub waits for checks), never bypassing protection, and only with a fresh approval; `git pull` on main must be fast-forward only. Hook tests in `.claude/hooks/hooks.test.mjs`.
- Settings: routine git/gh commands allowed; edits to workflows, `verify`, Playwright config, hooks and settings prompt (gate changes).
- Tracer: PR #6 (doorway fix) merged through the gate on the owner's "looks good" — one owner reply, no GitHub clicks.

## [2026-11-22] decision | Harness slice 3: correctness the owner can't eyeball

- `docs/room-spec.md` gets a "Measured values" table (config path, value as measured); `src/room/measurements.test.ts` converts each and checks `room.config.ts`. With the doorway at `43 / 12` it fails on `openings.doorway.height = 7′ 2″` — the bug that passed tests and two reviews.
- `reviewer` runs `verify --fast`, re-derives every number in the diff (unit conversions included) and starts with a verdict line.
- `/ship` compares the after-screenshot with the matching reference photo before the Approval card; the Stop hook also lints changed script and code files.

## [2026-11-22] chore | Harness slice 4: plain-language discussion and hygiene

- `/grill`: plain words with terms explained inline, a recommended answer per question, restate room facts from the photos before asking, settle engineering choices without asking, then go straight to `/spec`. `/spec` and the template: "you'll see" per slice, measured-values row in Done when, `/ship` starts on approval. `/diagnose` writes its own brief from a one-sentence report.
- git-guard judges each part of a chained command on the branch it runs on (no more "push to main" for `--base main`, or "merge to main" after `git switch feat/x`). Tests added.
- `docs/log.md` merges with `merge=union`; `docs-check` enforces log headers (`feature|bug|fix|decision|refactor|docs|chore`).
- Not done: Vite `strictPort: false` — the preview tool needs a fixed port, so the second launch entry (5174) stays the answer to parallel chats.

## [2026-11-22] decision | Harness slice 2: baselines and CI with no owner clicks

- `update-snapshots` now uploads a `baselines` artifact instead of committing as the bot; the agent downloads, commits and pushes it, so CI runs on the PR normally (the bot commit on PR #6 left it with no checks).
- New integrity check, first step of CI `verify`: fails on added `.only`/`.skip`, fewer test cases, or a touched gate file, unless the owner adds the `gate-change` label (git-guard blocks the agent from adding it). Tests: `scripts/integrity-check.test.mjs`.
- `scripts/screenshots.mjs` saves every View for the owner's Approval card; PR evidence is GitHub's image diff of the changed baselines, no PNGs committed elsewhere.

## [2026-11-22] feature | Empty-room twin slice 4: dark look

- One accent colour for the whole app: the Header's violet `#7c5cff` (`--accent`), used in the scene for the faint floor-tile joints. All scene colours live in `src/scene/look.ts`.
- Lighting: the ceiling light is a soft-white glowing panel plus a point light just below it (drawn outside the ceiling group, so Cutaway never switches it off); dim ambient and key lights only fill the shadows.
- Window: four frame bars and one dark pane (`windowBoxes`), centred in the Wall; new `windowFrame` in config (placeholder). Floor-tile joints from `floorTileLines` (`floorTile` in config, placeholder), drawn as one line set.
- `__ASHERA__.drawCalls` (previous frame's `renderer.info.render.calls`): 19 in `overview`; e2e asserts < 100.
- Noticed: the frame's top and left bars hide inside the Wall reveal from `overview`; they show head-on in the slice 5 window View. "No console errors in any View" is only checked for `overview` until slice 5 adds the other Views.

## [2026-11-22] feature | Empty-room twin slice 5: Views

- Photo Views `entrance`, `window`, `left`, `right` at eye height (5 ft), fov 65°, standpoints estimated from `docs/reference/photos` (owner confirms on the Approval card). View buttons in the Header; `CameraRig` moves camera and orbit target on a View change.
- Canvas now `frameloop="demand"` (docs/r3f.md): with full-screen photo Views and six parallel e2e workers on software WebGL, continuous rendering starved the CPU and e2e timed out (even the non-WebGL swatch test took 41 s). Draw calls are now read after each rendered frame (`addAfterEffect`).
- Look tweaks seen in the photo Views: the ceiling light's cast light moved below the Beams; window glass rougher (the light's reflection read as a moon).
- Photos are portrait, the app landscape: each View matches the photo's height and aim, but shows more to the sides.
- Owner asked on the Approval card for the Door leaf in brown wood like the photo: `LOOK.doorWood` `#7a4a28` (plain colour, no grain), moved from a local constant in `Doors.tsx` into `look.ts` with the other scene colours.

## [2026-11-22] decision | Empty-room twin spec done

- Slice 5 merged (#12) after the owner's "looks good" on the Approval card, which compared the four photo Views side by side with `docs/reference/photos`; the Door leaf became brown wood on the owner's request.
- All Done-when items checked. Per ADR 0004 the owner's approval and the before/after screenshots live on the chat Approval cards, not in the PRs.
- Still open (spec "Open questions"): placeholder measurements (window sill and position, skirting depth, Door thickness, Fitting positions) and the photo standpoints, which are estimates.

## [2026-11-22] decision | TV wall spec approved

- Phase 2 starts with the props, not the controls: the owner wants the furniture pieces built first and moving them left to a later phase. The first feature is the TV wall (`docs/specs/tv-wall.md`, 4 slices), based on the owner's sketch and a mood picture shared in chat.
- Agreed: a floating black stand (8 × 1.5 × 1 ft, hung 6 in off the floor), the TV on its own feet on the stand (the owner chose this over wall-mounting twice, although the picture shows the TV on the wall), a top-bar 55″/65″ switch, the PS5 upright on the left, a soundbar, and a Slat panel over the whole TV wall with cut-outs for its Fittings. The controller, the plant and the green under-glow come later.
- No new Room measurements. TV, PS5, soundbar and slat sizes are typical sizes until the owner names product models.

## [2026-11-22] feature | TV wall slice 1: the TV stand

- The `editor` module is live: `CATALOG` with the TV stand (8 × 1.5 × 1 ft, two doors, from the owner's sketch) and `tvWallItems(room)`, the starter arrangement — the stand centred on the TV wall, its back against the Wall, underside 0.5 ft and top 2 ft above the floor.
- Drawn as a near-black body with two door fronts a shade lighter (`standBoxes`, colours in `look.ts`); the first, all-black version hid the doors in every View. `__ASHERA__.items` lists type, size and centre of each Item drawn.
- No new Room measurements, so no new "Measured values" rows. The low TV socket is hidden behind the stand, as the spec expected.
- Door-swing and Item-to-Item checks come in slice 2, with the second Item (the TV); the stand stands about 4.9 ft clear of the Door swing.

## [2026-11-22] feature | TV wall slice 2: TV and the size switch

- Catalog gains the 55″ and 65″ TVs (typical panels 48.4 × 27.9 in and 57.0 × 32.7 in, 2 in deep, on 3 in legs; placeholders). `tvWallItems(room, tvSize)` stands the TV on the stand top, centred, its back 3 in in front of the stand's back so the front stays free for the soundbar.
- Header button "TV 55″/65″" and `?tv=55|65` pick the size (default 55, not remembered after a reload); `__ASHERA__.tvSize` reports it. New @visual baseline `overview-tv65.png`.
- Rules now checked for both sizes: every Item inside the Room, no two intersecting (`itemsIntersect`, touching allowed), none in the Door swing (`clearOfDoorSwing`, conservative: the whole circle the leaf's end can reach). `wallFrame` and `doorSwing` moved from `scene` to `room` so the editor can use them; behaviour unchanged.
- Look: dark glossy screen inside a faintly lit edge (`LOOK.tvScreen`, `LOOK.tvEdge`); the first, unlit edge vanished against the Wall. On the Approval card the owner asked why the feet were blocks and chose two thin legs slanting outward (35°, / \ from the front) over a central pedestal.
- With 65″ the screen top is at 4.98 ft and the data plate (centred at 5 ft) shows only its top half above the TV — the spec's open question, now visible.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-22] feature | TV wall slice 3: PS5 and soundbar

- Catalog gains the PS5 (slim, upright: 3.8 in wide × 14.1 in high × 8.5 in deep) and a soundbar (2.5 ft × 2.6 in × 4 in), both placeholders. On the stand: the PS5's west side 1 ft in from the stand's west end, centred front to back; the soundbar centred under the TV, front flush with the stand's front.
- The soundbar (2.6 in tall) stays below the screen, which starts 3 in above the stand on its legs. New unit test: everything on the stand stays within its top (the reviewer's slice 2 note).
- Look: PS5 white side panels around a black core; soundbar near-black with a slightly lighter front grille, lightened once after it vanished in the entrance View.
- All four TV-wall Items are now listed in `__ASHERA__.items`, with the inside-Room, no-overlap and Door-swing checks run for both TV sizes.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-22] feature | TV wall slice 4: Slat panel

- `SLAT_PANEL` in the Catalog (1 in slats, ½ in gaps, ¾ in deep overall: ¼ in felt backing plus ½ in slats; ½ in clearance round each Fitting; placeholder). `slatPanelSlats` / `slatPanelBacking` give 80 slat columns centred corner to corner on the TV wall, floor to ceiling, each broken around the cut-outs from `slatPanelCutouts` (one per TV-wall Fitting).
- Drawn as two instanced meshes (`SlatPanel.tsx`): black slats a shade lighter than the felt so the ribs read. Draw calls: 33 in `overview`, 38 in `entrance` (budget < 100).
- Every Item now stands off the panel face: the stand's back moved ¾ in forward (centre z −4 → −3.9375; the e2e expectation changed with it). The TV, PS5 and soundbar move with the stand.
- The data plate shows through its cut-out, set back ¾ in behind the slat faces. Under the east and west Beams the slats stop at the Beam underside (9 ft).
- Review found Cutaway left the panel standing when the north Wall hid (camera north of the Room); `RoomShell` now takes `wallContents`, drawn inside each Wall's group, and the panel is the north Wall's. Checked by orbiting behind the TV wall; no automated test for it.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-22] decision | TV wall spec done

- Slice 4 merged (#18) after the owner's "looks good"; all four slices (#15–#18) went through Approval cards with before/after screenshots of every View plus `overview` at 65″. All Done-when items checked.
- Changes the owner asked for on the cards: angled TV legs instead of blocks (slice 2).
- Still open (spec "Open questions"): product models for the TV, PS5, soundbar and Slat panel (all typical sizes); the data plate half hidden behind the 65″ TV; whether the Skirting peeks through the slat gaps at floor level.

## [2026-11-22] decision | Roadmap for the rest of the Room

- Grill with the owner: seven features after the TV wall, in order — desk and sofa, wall décor, surround sound, moving furniture and Layouts, lighting preview, smart devices and control, shopping and labour list (docs/concept.md "Roadmap").
- Desk on the east wall between the TV stand and the Door swing; sofa on the south wall from the window corner, switchable between a compact 2–3 seater and an L-shape; low, slim-armed, charcoal fabric; gaming chair and dark rug; fixed in place for now (docs/room-spec.md "Planned items").
- The sound system must be controllable from ASHERA, including the surround mode; hardware is chosen in the surround sound feature with that in mind.
- No new Room measurements. Desk height, monitor and tower sizes are typical until measured.

## [2026-11-23] feature | Desk and sofa slice 1: the desk

- Items gain a Facing; `itemBox` turns an Item into its box along the Room axes, and the no-overlap and Door-swing rules now use it (moved from `tvWall.ts` to `items.ts`). TV-wall Items face south.
- Catalog gains Asher's computer desk (4 × 2 ft from the owner, top 30 in high: typical, placeholder). `starterArrangement` = TV wall + `deskItems`: the desk against the east wall, facing west, its north end level with the TV stand's front, about 0.9 ft clear of the Door swing.
- Drawn as a top on four square legs (`deskBoxes`); the first, darker top vanished against the floor in the top-down View, so it is a shade lighter than the floor. `__ASHERA__.items` now reports each Item's facing.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-23] feature | Desk and sofa slice 2: desk setup and gaming chair

- Catalog gains the monitor (27″), PC tower, keyboard, mouse and gaming chair (all typical sizes, placeholders). `deskItems` now places them: monitor centred at the back against the wall, keyboard 3 in from the desk's front, mouse just south of it (Asher sits facing east, so his right is south), PC tower at the south end, chair centred on the desk facing east with its front touching the desk's front.
- Unit tests: every desk-top Item rests on and within the desk top; the chair stands on the floor at the desk. The existing inside-Room, no-overlap and Door-swing checks run over all of them for both TV sizes. `__ASHERA__.items` lists them.
- Drawn from simple boxes (`itemBoxes.ts` places parts in each Item's own frame, so facing is handled in one helper): monitor on a foot and neck, tower with a lighter front panel, keyboard with a key block, mouse, chair with a base, column, seat, tall backrest and armrests. Look: near-black gear, a chair a shade lighter than the floor; no accent colour.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-23] feature | Desk and sofa slice 3: compact sofa

- Catalog gains the compact sofa (5½ × 2½ × 3 ft, typical, placeholder). `sofaItems` places it against the south wall, west end on the window wall face, facing north; it ends about 1½ ft short of the Door swing's reach and its top (2½ ft) is below the 3½ ft window sill. Unit tests check each of these; the inside-Room, no-overlap and Door-swing checks run over it for both TV sizes. `__ASHERA__.items` lists it.
- Drawn from a base, a low back, two slim arms and two seat cushions (`sofaBoxes`); charcoal frame with slightly lighter cushions.
- Owner on the slice 2 card: the chair looks fine for now; its position and look will be revisited when Layouts arrive (feature 4).
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-23] feature | Desk and sofa slice 4: L-shaped sofa and the sofa switch

- Sofa choice (`compact` or `l`) is app state like the TV size: a Header button ("Sofa: compact / L-shaped"), `?sofa=compact|l` (`sofaFromSearch`), and `window.__ASHERA__.sofa`. `starterArrangement` takes it.
- The L-shaped sofa is two Items: the long side (5½ × 2½ × 3 ft, same spot as the compact sofa) and a short side on the window wall face facing east, touching the long side's front. Spec correction: the short side is 2 ft along the wall × 3 ft deep (the spec table said 3 × 2); that is what makes the 5 ft up the window wall overall (3 + 2) and matches "3 ft deep" in docs/room-spec.md. Unit tests: both sofas × both TV sizes stay inside the Room, clear of each other and the Door swing; every sofa piece is below the window sill.
- Drawn with one `sofaBoxes` for all three pieces: arms only at the free ends (the L's two sides join at the corner), one cushion on the narrow short side. Draw calls with the L: 47–74 across the Views (budget < 100).
- New `overview-sofa-l` visual baseline (spec: one extra baseline at `?sofa=l`).
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-23] feature | Desk and sofa slice 5: rug

- Catalog gains the rug (5 ft west–east × ½ in × 3½ ft, dark, typical, placeholder). `rugItems` puts its east edge level with the desk's front (so the gaming chair stands on it), centred north–south between the TV stand's front and the compact sofa's front; the same spot for both sofas, so the L's short side stands on its edge.
- Rule: a rug is a floor covering, so `itemsIntersect` never counts it as overlapping anything (new glossary term); the inside-Room and Door-swing checks still apply to it. Unit tests for its size, spot, and those checks.
- Drawn as one flat box, a shade lighter than the floor with a faint violet cast so its edge reads. Draw calls 48–75 across the Views with either sofa (budget < 100).
- Spec reading: "east edge at the chair" taken as the chair standing on the rug (east edge level with the desk front); if Asher wants the rug clear of the chair, it is one line in `rug.ts`.
- All five slices of the spec are in; the spec is marked done once the owner approves (Done-when ticked except the owner's "looks good"; the Slat panel check is a visual compare on the Approval card) this slice.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-23] decision | Desk and sofa spec done

- Slice 5 merged (#24) after the owner's "looks good"; all five slices (#20–#24) went through Approval cards with before/after screenshots of every View, plus `overview` with the L-shaped sofa. All Done-when items checked.
- Changes the owner asked for on the cards: none. On slice 2 the owner noted the gaming chair's position and look will be revisited when Layouts arrive (roadmap feature 4).
- Spec correction made in slice 4: the L-shaped sofa's short side is 2 × 2½ × 3 ft (2 ft along the window wall, 3 ft deep).
- Still open: product sizes for the desk, monitor, tower, chair, sofas and rug (all typical); the L's corner has no back along the window wall; whether the chair should stand on the rug.

## [2026-11-23] feature | Wall décor slice 1: pegboard

- Spec `wall-decor` written and approved after a grill: pegboard with headphones and shelf above the desk, three frames above the sofa, typical sizes, dark placeholder art.
- Catalog gains the pegboard (4 ft × 2 ft × 1 in, typical, placeholder). `wallDecorItems` hangs it on the east wall face, facing west, centred on the desk, bottom edge 4½ ft up (above the monitor's top, below the Beam). Unit tests for its size, place, height and Door swing; the starter arrangement's inside-Room, below-Beam, no-overlap and Door-swing checks run over it for every TV size and sofa. `__ASHERA__.items` lists it; an e2e checks its spot.
- Drawn as one flat black box. In the overview the open Door leaf hides most of it; it shows clearly in the right-from-entrance and entrance Views.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-23] feature | Wall décor slice 2: headphones and shelf on the pegboard

- Catalog gains the headphones (7 × 8 × 3½ in, hung on a hook) and a small pegboard shelf (12 × 1 × 4 in), both typical placeholders. `wallDecorItems` stands them on the pegboard's front face: headphones in its north third (Asher's left as he sits), top ½ ft below the board's top; shelf in its south third at the board's mid-height. Unit tests: right Catalog size, on the board's face and within its outline, which third each sits in, shelf at mid-height; the starter arrangement's checks run over them for every TV size and sofa.
- Drawn from simple boxes: headphones as a band, two cups and a hook; the shelf as one board. Near-black, lighter than the board so they read.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-23] feature | Wall décor slice 3: three picture frames

- Catalog gains the picture frame (1 ft × 1½ ft × 1 in, typical placeholder). `wallDecorItems` hangs three on the south wall, facing north, backs on the wall face, bottom edge 4 ft up (above the sofa's 2½ ft top), 6 in apart, the middle one centred on the sofa's long side; the same spot for both sofas. Unit tests per sofa: Catalog size, wall face, height, spacing, centred on the sofa, below the Beam, clear of both south-wall Fittings. An e2e checks the spot and that `?sofa=l` leaves the frames unchanged.
- Drawn as a black body with dark art inset in front and a thin accent-violet line across the art (placeholder art); three boxes per frame. Draw calls stay under the budget in every View.
- All three slices are in; the spec is marked done once the owner approves (Done-when ticked except the owner's "looks good"; the Slat panel check is a visual compare on the Approval card) this slice.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-23] decision | Wall décor spec done

- Slice 3 merged (#28) after the owner's "looks good"; all three slices (#26–#28) went through Approval cards with before/after screenshots. All Done-when items checked.
- Changes the owner asked for on the cards: none.
- Still open: real sizes for the pegboard, headphones, shelf and frames (typical until measured); the pegboard's holes are not drawn; real pictures for the frames (later feature).

## [2026-11-23] feature | Object detail slice 1: desk setup

- Spec `object-detail` written and approved after a grill: a look-only pass over every existing Item, one group per slice; no sizes, spots or Catalog entries change.
- Desk gains an apron under the top front and back and a low stretcher at each end. Monitor gains a housing and neck behind the panel, a wider foot and a small accent status light. PC tower stands on two feet with a lighter front panel, five air-vent slots, a glowing accent strip and a dark glass side on its north face. Keyboard is a low body with five rows of keys and gaps between rows. Mouse has a shell, hump, two buttons and a glowing scroll wheel. Gaming chair has a five-star base on casters, seat bolsters, a backrest with headrest, side wings and two dim accent stripes, and two armrests.
- Parts of an Item that share a material are merged into one mesh (`mergedBoxes.ts`), so the desk setup now costs 16 draw calls instead of 23 despite far more parts. Every part lies within its Item's size box (unit tests); the old keyboard keys and tower front panel stood slightly outside it and now sit inside.
- Looked at against the reference photos: none show the desk setup, so no comparison was possible; the owner corrects the look on the Approval card.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-24] feature | Object detail slice 2: TV wall

- TV stand gains a top slab, doors set into its front and a handle bar on each door's inner edge. TV is now a thin panel with a housing behind its middle, a status light in the bottom edge and the same slanted legs. PS5 stands on a base plate with a glowing strip down its front. Soundbar gets a status light in its end edge.
- Doors, handles, screen, grille and lights are now set into each Item's own box instead of standing a hair outside it, so every drawn part lies within its Item's size box (unit-tested). Sizes and spots unchanged.
- Parts sharing a material are merged into one mesh each (as in slice 1). Draw calls: 62 in the entrance close-up; every View stays under the budget (< 100).
- The spec's "doors and shelves" became doors, a top slab and handles: the stand's front is two doors, so there is nothing to show of shelves behind them. The owner can ask for open shelves.
- The Slat panel is already slats on a felt backing in one instanced draw, so it was left as is; the glow under the TV stand stays with the later lighting feature.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-25] feature | Object detail slice 3: sofa and rug

- Sofas (the compact one and both L pieces) stand on four small feet, have a slimmer back frame with a back cushion in front of it behind each seat cushion, and keep the slim arms and seat cushions. The L's corner is unchanged (arms only at the free ends). Rug gains a darker border, a field inside it and a dim violet accent line round the border's middle; the top layers are a hair above the base so nothing shares a face.
- Everything stays inside each Item's size box (unit tests for the sofa with every arm arrangement, and for the rug). Sizes and spots unchanged.
- Parts sharing a material are merged: each sofa piece is now 2 draw calls (frame, cushions) instead of 6 for the compact sofa (base, back, two arms, two cushions) and fewer for the L's pieces, the rug 3 instead of 1. Draw calls 72–81 in the overview and top-down with the compact sofa, 74 with the L; budget < 100.
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-25] feature | Object detail slice 4: wall décor

- Pegboard gains a lighter frame round its edge, standing a little proud of the board. Headphones gain arms joining the band to each cup, an ear pad on each cup's inner face and a pad under the headband. The shelf gets a lip along its front and a rail along its back. Each picture frame gets a mat between the black frame and the art, so the art sits in a border; the accent line stays.
- Everything stays inside each Item's size box and no parts overlap (unit tests, including that the pegboard's frame never overlaps its board and that each frame layer starts where the one behind ends). Sizes and spots unchanged. The headphones and shelf now hang 0.3 in off the board's recessed face, which is not visible at room scale.
- Parts sharing a material are merged: pegboard 2 draw calls, shelf 1, headphones 2, each frame 4 (it was 3). Draw calls 57 in the right-from-entrance close-up; the e2e budget check (< 100) passes in every View.
- The pegboard's holes are still not drawn (out of scope in the spec). With this slice every group of the object-detail spec is in; the spec is marked done once the owner approves (Done-when ticked except the owner's "looks good"; the Slat panel check is a visual compare on the Approval card).
- No new Room measurements, so no new "Measured values" rows.

## [2026-11-25] decision | Object detail spec done

- Slice 4 merged (#34) after the owner's "looks good"; all four slices (#31–#34) went through Approval cards with before/after screenshots. All Done-when items checked; the object-detail pass is complete before Surround sound.
- Changes the owner asked for on the cards: none. Differences from the spec: the TV stand has doors and handles but no shelves, and the Slat panel was left as it is.
- Still open: the pegboard's holes are not drawn; all sizes remain typical until measured; no reference photos exist for the desk, sofa, rug or décor detail.

## [2026-11-25] feature | Real colours slice 1: the light room

- Walls, ceiling and Beams are now white; the east (PC) Wall is mid grey, picked by a small pure function (`wallColour`, unit-tested). Floor is white with faint grey tile joints instead of violet; skirting stays dark wood (now `#3a2616`, a dark brown, instead of the old blue-grey). The ceiling light and ambient light are brighter so white reads white; no surface clips to pure white in any View (pixel scan of the screenshots).
- Colours and light values only: no geometry, size, Catalog or Slat panel change, no new meshes (draw calls still under the budget). Desk, TV and sofa colours are slice 2.
- No new Room measurements, so no new "Measured values" rows.
- Still open: the owner judges the greys and whites on the Approval card; visual baselines refresh via the `update-snapshots` workflow.

## [2026-11-25] feature | Real colours slice 2: black furniture and charcoal sofa

- Desk top is now near-black (`#0d0d10`) on black legs; the TV is full black with its edge glow set to 0 (unit-tested); the sofa is charcoal grey (`#3a3d46`) with seat cushions one shade lighter, in both the compact and the L-shaped form. All values are in the look file only.
- No other Item was re-tuned: on the screenshots the stand, pegboard, frames, rug, chair and PC gear read fine against the light room.
- Colours only: no geometry, size or Catalog change; no new Room measurements, so no new "Measured values" rows. The Slat panel's colours are untouched in the diff (the look file's slat values did not change).
- With this slice every Done-when item is in; the spec is marked done once the owner approves (Done-when ticked except the owner's "looks good"; the Slat panel check is a visual compare on the Approval card).
- Noticed, not fixed: untracked `.agents/` and `.claude/skills/threejs-*` files (from another session) fail Prettier in a local `npm run verify`; they are not part of this change.

## [2026-11-25] decision | Diorama look pass drafted (spec only)

- Four read-only reviews (lighting, materials, post-processing and camera, geometry) found: no environment light, no shadows or corner darkening, sharp box edges, flat colours, untuned tone curve. Drafted `docs/specs/photoreal-pass.md`.
- Owner then set the target: not photoreal, but a subtle game-engine diorama look like three isometric references, with every light live so the Twin can mirror real light changes later. Spec rewritten around a data-driven light rig and "no baked light"; concept.md's "Not photoreal" stays true.
- No code changed; nothing rendered or measured. Open: which lights first, post-processing library ADR, backdrop colour, lens, draw-call gate.

## [2026-11-25] decision | Diorama look spec reordered: Room and props first

- Owner: light placements are decided later; the Room and its props still need work. Checked the dev server (Overview, Entrance): black furniture merges into the black Slat panel wall, edges are sharp boxes, no trim or depth, Overview is small with the open door in the way.
- `docs/specs/photoreal-pass.md` now starts with rounded edges, redone props, room details and black-on-black separation (slices 1 to 4); the light rig, shadows, glow and finish pass follow (slices 5 to 8). Spec only; no code changed.

## [2026-11-25] feature | Diorama look slice 1: rounded edges and merged room shell

- `mergeBoxes` now rounds every box edge (default 0.04 ft, never more than a quarter of the box's thinnest side; `radius: 0` keeps a box sharp). Every Item part and the room shell pick it up; sizes, footprints and the Catalog are unchanged.
- The room shell draws each Wall's skirting, Beam, window frames and glass as merged meshes (`WallMeshes`) instead of one mesh per piece. Wall pieces stay sharp so the seams around Openings do not show. The shared `MergedBoxes` component moved out of Items into its own file.
- Draw calls in the Overview are 68 (gate: under 100); not compared with before.
- Noticed, not fixed: the untracked `.agents/` and `.claude/skills/threejs-*` files fail Prettier and docs-check in a local `npm run verify`; the run was done with them moved aside.

## [2026-12-03] feature | Diorama look slice 2: props with real shapes

- The box merger now also draws cylinders, ellipsoids and arches next to rounded boxes (`mergeBoxes`; `cylinderIn`, `ellipsoidIn` and `archIn` fit one to an Item part's box). Still one mesh per material, so draw calls are unchanged.
- Chair: round column and ball casters, softly rounded seat, back, headrest and wings. Headphones: a curved headband and round cups and ear pads (the flat band and arms boxes became one `arch` box). Keyboard: 75 single keys instead of five long rows. Mouse: egg-shaped hump. Sofa: puffy cushions and arms (larger edge round). Monitor: round foot.
- Sizes, footprints and the Catalog are unchanged; every part still lies within its Item box (unit-tested). Colours untouched.
- Not changed: the rug edge (its layers are only about 0.06 in thick, so the slice 1 round already softens it) and the TV stand and TV (already doors, handles and slanted legs). Say if either should change.
- No new Room measurements, so no new "Measured values" rows.
- Noticed, not fixed: untracked `.agents/` and `.claude/skills/threejs-*` files still fail Prettier in a local `npm run verify`; lint, typecheck, docs-check, unit and e2e were run on their own and pass.

## [2026-12-05] feature | Diorama look slice 3: room details

- Window: a sill ledge inside the Room, one vertical middle bar (count set by `windowFrame.mullions`) and a see-through pale-blue pane instead of the dark opaque one. Doorway: trim boards up the far side and across the head (the side board in the corner is left out). Door: a metal handle bar on the visible face of the leaf. Skirting: a thin cap strip along its top edge.
- New sizes live in `room.config.ts` as placeholders (`skirting.cap`, `windowFrame.sill`, `windowFrame.mullions`, `doorFrame`, `doors[].handle`) and are checked by `validateRoom`; listed as unmeasured in `room-spec.md`. All new boxes are pure functions in `roomBoxes.ts` with unit tests; trim joins the existing merged meshes (door trim and skirting cap share the skirting material), the handle is one extra draw call.
- Not done from the spec's list: socket, switch and data plate depth, a vent, and ceiling beam edges (slice 1 already rounded them). No photo shows a vent, so none was invented. Say if the plates should get depth.
- Noticed, not fixed: untracked `.agents/` and `.claude/skills/threejs-*` still fail Prettier in a local `npm run verify`; each check was run on its own instead.

## [2026-12-05] feature | Diorama look slice 4: black-on-black separation and framing

- Overview now looks from the south-west (was south-east) with a 30° lens (was 45°) and sits closer, so the Room fills more of the frame and the open Door lies against the far east Wall instead of covering the desk. Cutaway there now hides the south and west Walls (was east and south); the window wall is no longer shown in the Overview, the photo Views still show it. Owner chose the narrower lens.
- A faint cool directional rim light from behind the TV wall (`RIM_LIGHT_*` in the look file, placed from the Room's size) catches the tops and rounded edges of black furniture against the dark Slat panel. The floor dims smoothly towards the Walls (`floorShade`, per-vertex colour, unit-tested); it depends only on the Room, not on any light.
- Not done: darkening where Walls meet each other and the ceiling (would need vertex colours through the merged Wall boxes); the rim light is a fixed scene light, not yet part of the light rig (slice 5). Draw calls unchanged in count.
- Updated tests that named the Overview's hidden Walls (unit and e2e): they now expect south and west.
- Noticed, not fixed: the untracked `.agents/` and `.claude/skills/threejs-*` files still fail Prettier in a local `npm run verify`; each check was run on its own.

## [2026-12-05] feature | Diorama look slice 5: light rig and tone

- New `lightRig.ts`: every light is plain data (kind, position, colour, intensity, on/off) with pure `defaultLightRig` and `updateLight`, unit-tested. The scene draws its lights from it (`Lights`), and the ceiling panel's glow follows the same light, so switching it off darkens both the light and the glow. The rim light from slice 4 is now a rig light too. No device, network or saved state.
- The ceiling light is a soft rectangular area light the size of its Fitting, replacing the point light. The panel colour is warmer (`#fff0dc`). Ambient dropped from 0.6 to 0.25, the key light from 0.5 to 0.15; a faint code-made environment of three light cards (no image file) is added at 0.35 strength; the tone curve is Neutral (was the default film curve). AgX was not tried.
- Dev-only `window.__ASHERA__.setLight(id, change)` and `lights`; an e2e test switches the ceiling light off and on and checks the picture changes and returns.
- Draw calls in the Overview are still 68. Values were tuned by eye in the Overview, Entrance and Window; the floor still reads bright with the light off (key light and environment), so a light's effect is clearest on the walls.
- Not done: environment bake is not awaited before the ready flag (the first frame draws it); the light cards are fixed, not part of the rig; the shared panel material follows the first panel light only (there is one).
- Noticed, not fixed: untracked `.agents/` and `.claude/skills/threejs-*` still fail Prettier in a local `npm run verify`; each check was run on its own.

## [2026-12-05] feature | Diorama look slice 6: grounding

- Soft shadows from the key light: one 1024 shadow map sized from the Room (`keyShadow`, unit-tested), cast only by Items, received by Items, floor and Walls, and redrawn only when the Items or the light rig change. The key light moved above and south of the Room (placed from the Room's size) and is now 0.15 strength as before.
- Contact shadows: soft dark patches under every Item that stands on the floor or rug (`contactPatches`, unit-tested; from footprints only, so not baked light), one extra mesh. Floating or raised Items (TV stand, desk gear, wall decor) get none.
- Corner darkening: the floor shade now multiplies the fade of both Walls, so a corner is darker than a Wall (was equal). The floor-shade test's old expectation ("a corner no more than a Wall") was changed to match this, on purpose.
- Draw calls in the Overview are 70 (gate: under 100; was 68). Walls and ceiling do not cast, so shadows work in every View.
- Not done: Wall-to-Wall and Wall-to-ceiling corner darkening (needs vertex colours in the merged Wall boxes); shadows from the ceiling panel light (area lights cannot cast in three.js); no test that the shadow map redraws (checked by eye only). The floor still reads very bright, which limits how visible the shadows are.
- Noticed, not fixed: untracked `.agents/` and `.claude/skills/threejs-*` still fail Prettier in a local `npm run verify`; each check was run on its own.

## [2026-12-13] feature | Sofa removed

- Owner asked to remove the sofa completely (after rejecting a channel-tufted redesign, PR #46, closed). Both sofas, the Header sofa switch and `?sofa=` are gone.
- The rug and the picture frames keep their exact spots: the rug still centres on a line 3 ft off the south wall, the frames 2¾ ft east of the window wall.

## [2026-12-13] feature | TV console: the stand redrawn as Asher's bought console

- Owner shared a photo of the console he bought. Grill: same size and place as before (8 × 1.5 × 1 ft, hung 6 in off the floor, centred), only the design changes; TV at the west (left) end so the gaming chair does not block the view from the sofa. Spec `docs/specs/tv-console.md`, one slice.
- The stand is now a near-black cabinet (5.8 ft from the west end, top 1¼ in below the stand's top) with three flat handle-less fronts, a set-back plinth under its west end, and a mid-grey sleeve at the east end: top slab (3.5 ft), end panel and bottom slab (5.6 ft) around an open shelf (`TV_STAND` in the Catalog; proportions estimated from the photo, `placeholder`). The old two doors and handles are gone.
- TV: west edge 3 in from the stand's west end, standing on the cabinet top (1¼ in lower than before). Soundbar centred in front of it. PS5 upright, centred in the open shelf (owner's default, not objected to).
- Items within the TV stand's footprint rest on or stand in it, so they no longer count as intersecting it (`itemsIntersect`; an Item reaching past its footprint still does).
- With the 65″ TV its feet stand on the cabinet; only the screen's east end reaches over the grey top, above it.
- Desk and rug unchanged (the stand's front did not move). No new Room measurements, so no new "Measured values" rows. Overview draw calls 70 (unchanged).
- Noticed, not fixed: a local `npm run verify` fails at lint because another session's worktree (`.claude/worktrees/wall-rack`) gives ESLint two candidate project roots, and untracked `.agents/` and `.claude/skills/threejs-*` fail Prettier; each check was run on the project's own folders instead.

## [2026-12-13] decision | Likeness rule for real objects

- The owner said Items keep coming out generic rather than like the real thing. New rule (CLAUDE.md "Likeness", wired into `/implement` steps 3 and 7): before building an Item modelled on a real object, list its 4–6 signature traits and rough measurements from the owner's photo and have the owner confirm them; before showing it, render it from the photo's angle beside the photo and adjust until every trait matches. The side-by-side image goes on the Approval card.
- Considered and not adopted: a generic "no plain shapes, always detailed textures or ready-made models" rule. It clashes with the stylised look and doesn't fix proportions, which is where likeness comes from. Ready-made models stay a case-by-case one-way door.

## [2026-12-13] decision | `/open`: see the room, then pick where to continue

- New `/open` skill: opens the app in the desktop app's browser pane (reusing it if it is already running), checks it drew without errors, then asks the owner where to continue: an open PR, the next slice, a draft spec, or something new.

## [2026-12-13] feature | Bouclé sofa, modelled in Blender

- Owner shared a photo of an armless channelled bouclé seat. Grill: three seats of about 1.9 ft (5.7 ft in all, 3 ft deep) in the old sofa's spot on the south wall from the window corner, facing the TV; one roll per seat; no arms or legs; black bouclé. Spec `docs/specs/boucle-sofa.md`.
- Two code-built versions (plain rounded rolls, then stuffed cushions with a bouclé bump) both read as "rounded boxes making up a similar shape" to the owner. Owner then directed: model 3D objects in Blender from here on. New ADR 0005 (assets and pipeline are a one-way door).
- Sofa: `scripts/blender/sofa.py` builds three seats (the photo's side profile with large rounded corners, extruded, sides rounded, seat tops sunk a little, 1.2 cm seams) and writes `public/models/sofa.glb` (about 300 KB, one mesh, one material, metres, on the floor, facing north). Run through the Blender MCP.
- App: `models.ts` loads and parses it (three's `GLTFLoader`, no new dependency, no CDN); `useModels` loads before the scene starts; `Items` places it from the Item's position and facing. Bouclé bump (`boucle.ts`) is laid on the material in the app. The code-built sofa (`sofaBoxes`, `cushion.ts`, the pillow shape) is removed. Still one material, one draw call.
- Unit test parses the real GLB: size equals the Catalog sofa within an inch, stands on the floor centred, faces north.
- Rug and frames unchanged. No new Room measurements, so no new "Measured values" rows. The sofa's sizes are estimates from the photo.
- Not done: a side-by-side with the photo file (the photo is only in the chat, not in `docs/reference/photos/`). The Blender preview and in-app renders are on the Approval card for comparison by eye.
- Noticed, not fixed: the Blender scene's default cube is hidden from render (preview only); the scene is unsaved.

## [2026-12-13] feature | Fuji 55″ TV, modelled in Blender; the 65″ option removed

- Owner: replace the TV with the Fuji 55″ 4K UHD Google Smart TV; "55 is the final decision", so the 55″/65″ switch is gone (Header button, `?tv=`, `TvSize`, the 65″ Item and its baseline).
- First pass (a flat slab on bar feet) was "not accurate". Second pass works from the retailer's product photo of the 55FU-SG19 (stopnshop.lk), measured at about 11.3 px per inch: 48.4 × 28.2 in panel, 0.44 in frame at the sides and top, 0.6 in chin, a small half-round sensor bump under the middle of the chin, feet 2.5 in tall near the ends, a thin panel with a thicker sloped housing on the lower back.
- Third pass, after "the stands are still wrong": the owner's angled photo shows the feet plainly, each an upside-down V of two flat legs from a block under the panel, one sloping forward and one back. Both legs splay outward 25°, so from the front they line up as the single outward lean in the product photo. 9.6 in deep overall (the feet set it). No side or back photo of this model was found online, so the back housing is typical for this class of TV, not measured.
- The feet reach 4.5 in past the screen, so the soundbar now stands between them: `itemsIntersect` treats an Item between the TV's feet, wholly in front of its screen, as clear of the TV (`TV_FEET` in the Catalog).
- `scripts/blender/tv.py` builds it and writes `public/models/tv.glb` (one mesh, one material, ADR 0005). A glossy screen material exists only for Blender previews. `models.ts` loads both models; `Items` places the TV like the sofa. The code-built TV (`tvBoxes`) is removed. The Catalog TV is no longer a placeholder.
- TV set back 1.2 in from the stand's back (was 3 in) so its feet stay on the stand. Soundbar, PS5 and stand unmoved.
- Model test parses the real GLB: size equals the Catalog size, stands on the floor centred, screen faces north.
- Not done: screen and frame share one material in the app, so in the dark room the glossy screen and matte frame read the same. Visual baselines need the `update-snapshots` workflow (the picture changed); local visual comparisons are skipped.

## [2026-12-13] feature | Real PS5, modelled in Blender

- Owner asked to replace the box PS5 with a real one, built in Blender like the sofa. No photo of the owner's own console; the owner pointed at a Sketchfab PS5 page and said "capture from this". Looked at it only (three screenshots in the browser pane, nothing downloaded) and the owner confirmed the traits in plain words: original disc edition, upright on a small black oval stand, two white curved covers swelling from their rims, black core with a violet glow at the back edge, a thin disc slot low on the front edge, a PlayStation mark near the top of one cover.
- Size: the Catalog PS5 changes from the slim's 3.8 × 14.1 × 8.5 in to the original's 4.1 × 15.35 × 10.2 in (104 × 390 × 260 mm, stand included). It still fits the TV stand's open shelf with 0.65 in to spare under the top slab (the TV wall unit test checks this).
- `scripts/blender/ps5.py` builds it (covers from a rounded-rectangle grid with the swell, solidified; core; stand; slot; "PS" letters) and writes `public/models/ps5.glb` (about 300 KB, one mesh, metres, on the floor, facing north). Run through the Blender MCP.
- One mesh, one material, but three colours, so the colours live in the model as vertex colours and the app's PS5 material just turns `vertexColors` on (ADR 0005 said "material is made in the app"; this is the same idea, the model carries only plain colours). `Items` now draws the sofa and the PS5 through one `ModelMesh`. The code-built `ps5Boxes` and its test, and the `ps5Side`/`ps5Core` look colours, are removed.
- Unit test parses the real GLB: vertex colours present, size equals the Catalog PS5 within an inch, stands on the floor centred.
- Not done: no View shows the PS5 well (it sits in the shelf behind the chair), so the owner's check was a temporary close-up camera, not committed. The logo is the letters "PS" in Blender's default font, not the real mark. Not tested: the model's facing (front towards +z when the Item faces south) beyond looking at the render.

## [2026-12-13] feature | Gaming chair: all-black Razer Iskur, modelled in Blender

- Owner: the box-built chair looked floating and generic; asked for a full-black Razer gaming chair modelled in Blender. A research subagent gathered the Iskur's look and Razer's published Iskur V2 sizes (seat 530 mm wide, 450 mm deep, backrest 855 mm, base 690 mm across, 60 mm casters); no owner photo was shared.
- Signature traits modelled: racing-bucket seat with raised side bolsters, tall backrest with wide shoulder wings, built-in lumbar bulge, strap-on head cushion, 4D armrests, black five-star base on casters. One black leather material (`LOOK.chairLeather`).
- `scripts/blender/gaming_chair.py` writes `public/models/gaming-chair.glb` (about 370 KB, over the ADR's ~300 KB aim). The Catalog chair is now 26.8 × 52.3 × 27.4 in (its model's size); same spot at the desk, now standing on its casters on the floor and rug.
- Removed the old box-built chair (`chairBoxes` and its tests, three chair colours incl. the violet stripes). `models.ts` now loads and parses the chair model too; a unit test checks the chair GLB's size, footing and facing.
- Not done: no side-by-side with a photo of the real chair (none shared; sizes are the V2's, the original Iskur's are unverified), no Razer logo or stitching, chair does not swivel; visual snapshot baselines not updated yet.

## [2026-12-13] fix | Gaming chair GLB gets texture coordinates, so CI can render the room

- Merging the TV, PS5 and chair: CI's visual baselines could not be generated with the chair in the room. Linux CI (SwiftShader) drew no frame for 30 s; TV-only and TV + PS5 branches passed, and turning shadows off did not help. Drawing the chair with the sofa's shape, or giving the chair blank texture coordinates, both passed.
- Cause, found by experiment: the chair GLB was the only large model without texture coordinates (`TEXCOORD_0`). Blank UVs stored at glTF (0, 1) still froze CI; the same UVs at (0, 0) render normally. Nothing in the app reads the chair's UVs, so why SwiftShader cares is not known. `scripts/blender/gaming_chair.py` now adds an all-(0, 0) UV layer before export; the shape is byte-identical (positions, normals, indices), the file grows from 374 KB to 457 KB.
- Unit test: the chair model has texture coordinates.
- Noticed, not fixed: the TV GLB has no texture coordinates either; it is small (about 2,100 vertices) and renders fine in CI.

## [2026-12-13] chore | Signature-trait tests for the TV, PS5 and chair models

- The box-built TV, PS5 and chair went with their geometry tests (a net drop of 11 test cases). Owner could not add the `gate-change` label, and asked to get `main` up to date.
- Replaced them with checks on the real GLBs of the traits the sessions modelled: the TV's 48.4 in panel, two feet near its ends shaped as an upside-down V reaching about 4.5 in in front, panel held up on them; the PS5's white covers on both sides, black core, black stand under raised covers, glow at its back edge (so it faces north, which was only checked by eye before), the PS mark near the top of a cover; the chair being one mesh, its base about 0.7 m across and armrests on both sides.

## [2026-12-13] feature | Public site at johash-dev.github.io/ashera; phones and tablets supported

- Owner: make ASHERA work on phones and tablets and host it at johash-dev.github.io/ashera. Grilled: phones get the same features and the same look as the PC (no reduced quality, even on slow phones); View buttons move to a bottom row on phones; the public site updates on every approved merge. ADR 0006 records it; concept.md and CLAUDE.md no longer say "PC browser only". Spec: phones-and-public-site.
- GitHub Pages switched on for the repository (publish from a workflow), with the owner's OK.
- Slice 1: `.github/workflows/pages.yml` builds with `--base=/ashera/` on every push to `main` and publishes; `scripts/pages-check.mjs` (unit-tested) fails the publish if a script, style or model would load from outside `/ashera/`. Confirmed it fails for a build without the base.
- Noticed: on Windows Git Bash, `--base=/ashera/` is rewritten to a Windows path unless `MSYS_NO_PATHCONV=1` is set; the workflow runs on Linux, so it is unaffected.

## [2026-12-13] chore | No more `gate-change` label: protected changes go on the Approval card

- Owner: the label blocked every PR that touched a check (it held up the public-site PR), and they want as few clicks as possible. Agreed: drop the label, list the changes instead; keep "looks good" per slice.
- `scripts/integrity-check.mjs` no longer fails; it lists protected changes (skipped/focused tests, fewer tests, touched gate files) as warnings on the PR. The ship skill puts them on the Approval card under "Protected changes". CI no longer re-runs on label changes. ADR 0004, CLAUDE.md and testing.md updated.
- Left alone: git-guard still blocks the agent from adding a `gate-change` label (now unused), and the "looks good" merge guard; both are safety hooks on the agent's own actions, which the agent doesn't loosen.

## [2026-12-13] fix | PS5 rebuilt to look like the real console

- Owner: the Blender PS5 did not look like a PS5. A research subagent gathered Sony's size (390 × 104 × 260 mm) and the parts, but found no blueprints, so the shape was measured from three photos on Wikimedia Commons (front: "PlayStation 5 and DualSense with transparent background"; sides: "Immagine Playstation 5", "Black and white Playstation 5 base edition with controller"), the front one pixel by pixel.
- What was wrong: flat rounded plates with a thin black slab between them. The real covers are thin, flat along the depth and bowed along the height (full width at the flared top, pinched to about 80 mm just above the middle, about 98 mm at the bottom), and wrap round the front as a white band that widens towards the bottom. The black body is wide (68 mm), its top sweeps down to the front.
- `scripts/blender/ps5.py` now builds each part on its own (covers from the measured width and band tables, body, side vents, ports and power button, light lines, stand, the P-and-S mark) and writes `public/models/ps5.glb` (380 KB). Disc slot 125 mm long in the right cover's band (a disc is 120 mm). Covers now start 18 mm up, on a lower stand.
- Six review rounds: every part rendered alone, then the whole beside each photo from the photo's angle, then in the app's own renderer; fixes between rounds (cover depth bug where the band was narrower than its corner, body height, vents through the top, slot placement, logo shape).
- Signature-trait tests rewritten for the new traits (pinch, wide body with front bands, stand under covers starting above 0.6 in instead of 1 in, lights and ports on the front instead of a glow at the back).
- Not done: no photo of the owner's own console. Stand is a 104 × 124 mm disc to stay within the Catalog width; the real one looks a little wider. The power button's spot is from one photo; no eject button, rear ports or rear vents. No View shows the PS5 clearly (it sits behind the chair), so it was checked in close-ups only.

## [2026-12-13] feature | Lighting preview, slice 1: amber glow under the TV stand and a Lights panel

- Spec: lighting-preview (slice 1, tracer bullet). The light rig gains a **strip** light; `tvStandGlow` places the amber (`LOOK.accentAmber`, `#ffa040`) `tv-stand-glow` under the floating stand from the stand Item's real position and size, hidden so only its glow shows on the floor and the Slat panel.
- Each light now has a `maxIntensity` (what 100 % means) and an optional `label`. A new Lights panel (button bottom-right, works on phones) lists every labelled light with an on/off switch and a dimmer, through the existing `setLight` path; later slices only add lights. The rig's state moved from `SceneCanvas` to a `useLightRig` hook so the panel and the scene share it.
- Drawn as one emissive bar plus one `rectAreaLight`: one more draw call and one more real-time light.
- Not done in this slice: the other eight lights, ceiling dimmer, visual baselines (via the `update-snapshots` workflow). The Header does not yet fit a phone's width (View buttons run off the right edge); not touched here.

## [2026-12-13] feature | TV backlight and a dimmable ceiling light

- A neutral white (6500 K) bias light sits behind the TV panel and glows back onto the Slat panel round the TV's edges; placed from the TV Item, so it follows the TV. It never lights the screen. A strip light can now have an optional glow width (`spread`).
- The ceiling light is named "Ceiling light", so the Lights panel has its switch and dimmer; it still starts at 100 %. Slice 2 of docs/specs/lighting-preview.md.

## [2026-12-13] feature | Lighting preview, slice 3: amber glow behind the monitor and a halo round the pegboard

- Spec: lighting-preview (slice 3, the desk wall). Two more amber (`LOOK.accentAmber`) strips in the light rig, `monitor-glow` ("Monitor glow") and `pegboard-halo` ("Pegboard halo"), each placed from its Item with `itemFrame` (`monitorGlow(monitor)`, `pegboardHalo(pegboard)`): hidden inside the Item near its back, level with its middle, as wide as it, facing the east Wall. Nothing lights the monitor's screen or the pegboard's front; they appear in the Lights panel by themselves.
- A strip gains optional `spread` (glow width across it, ft) and `halo` (how far a soft glow on the Wall reaches past its ends). A strip with a `halo` also paints a glow card on the Wall behind it: a plane just off the Wall, as big as the Item plus 0.4 ft all round, in the strip's colour with an alpha map fading to nothing at its edges (made in code, no image), opacity following the on/dim state, so the halo fades out like a real LED strip. Its area light keeps only a small share (0.06) for the spill; area lights this close to a Wall otherwise give a crisp, projector-like patch. Brightness and card strength are chosen for the look, not measured. The pegboard stands flush against the Wall and its board is only 0.7 in deep, so the strip sits 0.3 in in front of the Wall to stay inside it.
- Checked in the Right, Overview and Entrance Views: a soft amber frame on the east Wall round the pegboard and above the monitor, no bare bar shows.
- Not done: the monitor sits behind the chair in most Views, so its glow mostly reads as the lower half of the pegboard's halo.

## [2026-12-13] feature | Lighting preview, slice 4: amber glow behind the sofa and a floor lamp in the window corner

- Spec: lighting-preview (slice 4). `sofa-glow`: an amber strip (`LOOK.accentAmber`) hidden inside the top of the sofa's back, running along all three seats (placed by `sofaGlow(sofa)` from the sofa Item's frame) and leaning up into the south wall, so the wall and the picture frames catch a warm wash.
- `window-lamp`: a new light kind `lamp` (one shadowless point light inside a drum shade that glows softly) in warm white (`LOOK.warmWhite`, 2700 K), and a new Catalog Item, the floor lamp (about 5 ft, typical size, `placeholder`; code-built base and pole), placed on the floor in the window corner just north of the sofa's west end (`lampItems`). The Item rules (inside the Room, no overlap, Door swing) hold for it.
- Costs: 3 more draw calls (base and pole, shade) and 2 more real-time lights (one area light, one point light).
- Not done: visual baselines (via the `update-snapshots` workflow); the lamp's look is a plain placeholder, no product chosen; the amber wash fades before the top of the frames on a bright white wall; the other slices' lights.

## [2026-12-13] feature | Lighting preview, slice 5: warm light over the Beams and grazing the Slat panel

- Spec: lighting-preview (slice 5). Two warm white (`LOOK.warmWhite`, `#ffb46b`, 2700 K) lights in the rig, both in the Lights panel with no panel code: `beam-uplight` ("Beam uplight") and `slat-wash` ("Slat wash").
- `beamUplight(room)` is one light with one line per Beam, placed from `room.config.ts` (the Beams' walls, drop and depth), hidden just inside each Beam's inner face under the ceiling and facing up, so a soft warm band shows on the ceiling beside it. `slatWash(room)` hides a strip at the ceiling line inside the north Slat panel's depth, facing down, so the ribs catch grazing light. Both stop short of the Beams' ends.
- `StripLight` gained two optional things (other strips unchanged): `segments` (more lines sharing the one switch and dimmer) and `lightOnly` per line (no glowing bar). A first try drew the bars; Cutaway hides the near Walls' Beams but not the bars, which showed as bare orange lines across the overview, so these two draw only their light.
- Four more real-time lights (three Beams, one wash); busiest View 72 draw calls (top-down). The ceiling band only shows where the ceiling is drawn (not in the overview or top-down Views, where Cutaway or the camera hides it); the slat wash shows in every View that shows the TV wall.
- Not done: visual baselines (via the `update-snapshots` workflow); intensities are chosen by eye, not measured; the Beam depth is still a placeholder.

## [2026-12-13] fix | Strips paint their glow instead of casting area lights

- Cause: a real-time `rectAreaLight` per strip made CI's SwiftShader render (and phones) too slow: frames missed Playwright's 5 s polls and the light-switch tests failed.
- Fix: strips cast no real-time light; each line carries `glow` cards (placement data in `lightRig.ts`) that `Lights` paints on the floor, Walls, Slat panel and ceiling. `spread`, `halo` and the spill light are gone; strip `intensity` is now glow opacity (0 to 1). Cutaway hides wall/ceiling cards with their surface.
- Also: the dark square round the floor lamp was its contact shadow, sized from the lamp Item's wide shade footprint; the lamp now has none.

## [2026-12-13] fix | The window lamp paints its light too, so CI can render the room

- After the strips' area lights were replaced by glow cards, CI's `update-snapshots` run still could not settle the entrance and window Views. Two CI probes on throwaway branches: without the lamp's `pointLight` every View settled; without the glow cards (lamp light kept) it still failed. So the lamp's point light was the cost.
- The lamp now casts no real-time light: a warm pool card on the floor round its foot (cut off at the Walls) and a fainter wash on its nearest Wall, plus the glowing shade. `glowCards(light)` lists any light's cards; the unit tests check every card of the rig (lamp included) lies on its surface inside the Room. The Beam uplight's ceiling band adds light instead of tinting (it looked brown).
- Not done: the lamp's pool is fainter than the old point light's; judged on the Approval card.

## [2026-12-13] decision | Lighting preview done

- Merged as #59 after the owner's "looks good" on before/after screenshots of every View and the Lights panel. Spec `lighting-preview` set to done.
- Process notes: slices 2–5 were built by four Sonnet sub agents in separate worktrees at once. Two lessons: a pre-commit run inside a linked worktree (or after `git commit -a`) leaks git's own environment into `.claude/hooks/hooks.test.mjs`, which then fails and can flip `core.bare` in the shared config — commit from the main checkout with `git add` + `git commit`; and parallel agents cannot run e2e locally because Playwright reuses whatever server is on port 5173.
- Still open: brightness tuned by eye; no real phone tried; the lamp shade reads as a ring from the top-down View.

## [2026-12-14] decision | Natural light: baked in Blender, lamp dropped, furniture fixed

- Owner found the lighting preview unnatural (painted glows, nothing catches the light, lamp standing alone in front of the window). Agreed: tune the look and bake the light in Blender, one light map per light so all eight lights plus the ceiling keep their own switch and dimmer ([ADR 0007](adr/0007-baked-light.md)).
- Floor lamp removed. Furniture stays in the real arrangement; moving furniture (roadmap 4) on hold. Look goal now real-looking light, stylized objects. Night only.

## [2026-12-14] feature | Natural light, slice 1: the ceiling light baked in Blender

- Spec: natural-light (slice 1, tracer bullet), ADR 0007. `npm run bake-light` exports the scene from the app, bakes the ceiling light in Blender (Cycles, direct and bounced light) into one 2048² light-map atlas and writes `public/light/light-map-0.png` (1.8 MB) and `src/scene/bakeRecord.json`. The app lays out the same atlas (`lightmapAtlas`, 5,595 charts, about ½ in per texel) and adds each baked light's map by its dimmer, so the ceiling dimmer and switch still work. Bake takes about 2½ min on this PC.
- Removed what the bake replaces: the key light and its shadow map, the ambient fill, the rim light, the ceiling panel's area light, contact shadows and the floor's painted shading. The Slat panel is drawn as merged boxes (instanced meshes cannot hold baked light); screens are left out of the bake.
- Fix on the way: the Door handle's geometry was rebuilt on every light change, which dropped its baked light; it is now built once per Room.
- Review fixes: the stale check compares a fingerprint of the whole atlas layout; light maps have no mipmaps; the test handle's `ready` now waits for the first frame drawn with the baked light (CI screenshots had caught the room half-lit).
- Checks: a unit test fails when the Room, an Item or a baked light moves without baking again (tried by moving the lamp an inch); one checks the images stay within 4 MB; an e2e test checks the app's atlas fingerprint (every corner's place) matches the baked one; one checks dimming the ceiling to 20 % darkens the picture.
- Not done: faint lines where two wall pieces meet, a little grain on the walls; the strips and lamp still paint their glow (slices 2–3); brightness (`BAKED_LIGHT_EXPOSURE` 1.8) chosen by eye.
