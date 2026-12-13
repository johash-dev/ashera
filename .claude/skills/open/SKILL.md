---
name: open
description: Start the app and show it in the desktop app's browser pane, then offer where to continue work. Use when the owner says "open", "run the project", "show me the room", "start the app", "let me see it", or starts a session wanting to look before choosing what to do.
---

# Open

The owner looks at the room first, then picks where to go next. Keep it quick: no code terms, no list of what you read.

1. Start the app with the browser tool `preview_start` `{ name: "dev" }` (from `.claude/launch.json`). Never start it with a shell command.
   - "Port 5173 is already in use": the app is often already running (another session or terminal). If `http://localhost:5173/` has the title `ASHERA`, open it with `preview_start` `{ url: "http://localhost:5173" }`. Otherwise use `{ name: "dev-5174" }`.
   - Working in a worktree (`.claude/worktrees/…`)? A server on 5173 is probably the main folder's, not yours: use `dev-5174` so the owner sees this branch.
2. If the pane is hidden, bring it forward (`mcp__ccd_view__show_pane`, pane "preview").
3. Check it really drew: `read_console_messages` with `onlyErrors`, then one `screenshot`. On a blank page or errors, say so in one line and offer `/diagnose` instead of step 4.
4. Gather where work stands, the same sources as `/next`: spec statuses in `docs/specs/`, the last 3 `docs/log.md` entries, `gh pr list --state open`, `git status`.
5. Reply in one line ("The room is open in the browser pane.") and ask one question, "Where do you want to continue?", with up to 4 choices, the most likely first:
   - an open PR waiting for the owner → "Approve <PR title>"
   - an unfinished slice → "Next slice of <spec>"
   - a draft spec → "Approve the <spec> spec"
   - always offer "Something new" (→ `/grill`)
6. On their pick, run the matching skill (`/ship`, `/spec`, `/grill`). Leave the app running; the owner switches Views with the buttons in the page.
