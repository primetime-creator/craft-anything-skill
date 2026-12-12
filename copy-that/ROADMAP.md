# Copy That — Roadmap

## Phase 1 — Skill (this repo)
- `SKILL.md` for any agent host, `prompt/rebuild.system.md` for any chat API
- Mistral example proving the small-model path end to end
- `any-agent/` wrapper: installs into any host, detects the host's real
  capabilities (shell+curl / fetch tool / rendered text), and runs the phases
  one step per turn off a file-based ledger, so a small agent on a phone or a
  cheap plan resumes exactly where it stopped
- `engine/`: the phases as zero-dependency TypeScript — crawl, blueprint,
  rebuild, compare, rebrand run in code with no agent at all, callable from any
  app (Lovable, web, phone) via one `runCopyThat(siteUrl, brand?)` call

## Phase 2 — Hosted web app
- Paste a saved page, watch the four phases run, download the files
- Thin backend proxying to `mistral-small-latest`; API keys server-side only
- Blueprint validated as JSON before rebuild — garbage in, caught early

## Phase 2.5 — Visual editor
- After the clone, the user taps the rebuilt page in a browser: click a section to
  change its text, pick colors from a palette that writes to the `:root`
  variables, drag to reorder regions — the blueprint JSON is the editor's save
  format, so REBRAND stays a one-edit change
- This is what makes the phone app real: no code visible unless asked

## Phase 3 — Phone app
- Share-sheet flow: save page in browser → share into the app → files back
- Same API, same system prompt; the phase-per-turn protocol keeps it inside
  small-model limits on mobile data
- Ship on Google Play (one-time dev fee), App Store after

## Phase 4 — Revenue
- Free tier: a few remakes a day, single page
- Paid tier: more remakes, multi-page projects, project export, priority model
- One-off "packs" instead of a hard subscription
- API tier for developers embedding Copy That in their own tools
- Positioning line: **"Copy that — remakes any site you own, on any model, from a
  phone. Built on Mistral."**

## Guardrails (built in, not bolted on)
- Ownership check is phase 1 of the skill itself, not a terms-of-service footnote
- Placeholders replace all third-party content by default
- No fetching behind logins; no DRM circumvention; ever
