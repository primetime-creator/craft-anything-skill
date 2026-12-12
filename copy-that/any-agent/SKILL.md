---
name: copy-that-any-agent
description: >
  Run Copy That from inside ANY AI host (Qoder, Claude Code, OpenCode, Codex,
  Cursor, ...) and on ANY model — including small ones on cheap plans and
  phone-sized sessions. Detects what the host can actually do (shell + curl,
  a URL-fetch tool, or rendered text only), picks the matching Copy That mode,
  then drives the five phases one exact step per turn with a file-based
  progress ledger any fresh session resumes. Use when the user wants to clone
  and rebrand a site they own and the copy-that skill is not already loaded.
metadata:
  version: "1"
  source-skill: ../SKILL.md
---

# Copy That, any agent

A thin, host-agnostic wrapper around the **copy-that** skill in this folder's
parent. It adds no cloning logic. The parent `SKILL.md` stays authoritative for
every phase; this wrapper only does three things:

1. **Installs** the copy-that skill into any host's skill directory
2. **Detects** what the host can do and picks the mode (full / fetch / structural)
3. **Keeps a step ledger** on disk so a small agent — or a fresh session of one —
   resumes exactly where the last one stopped

Small agents are the point. One step per turn, every artifact on disk, nothing
held in memory between turns. A big model can batch steps; the ledger never
skips one either way.

## 0. Install (once per machine)

Copy the whole `copy-that/` folder into the host's skill directory:

| Host | Skill directory |
|---|---|
| Claude Code | `~/.claude/skills/copy-that` |
| Qoder | `~/.qoder/skills/copy-that` |
| OpenCode | `~/.agents/skills/copy-that` |
| Codex | `~/.codex/skills/copy-that` |
| Cursor | `~/.cursor/skills/copy-that` |

One-command install from a checkout of this repo:

- macOS / Linux: `bash copy-that/any-agent/install.sh`
- Windows: `powershell -ExecutionPolicy Bypass -File copy-that\any-agent\install.ps1`

Then restart / reconnect the host so it loads the skill.

## 1. Pick the profile

Read `profiles.json` next to this file. Find the host by id; its capabilities
are a starting guess, not the truth. On an unknown host — or to confirm — probe:

- **shell**: run `echo ok` → expect output `ok`
- **curl**: run `curl -s -o /dev/null -w "%{http_code}" https://example.com` → expect `200`
- **URL-fetch tool**: a tool that fetches a URL is in your tool list
- **neither**: you can only read text the user pastes or the host renders

Pick the mode:

| Probed capabilities | Mode |
|---|---|
| shell + curl | `full` |
| URL-fetch tool, no shell | `fetch` |
| neither (rendered text only) | `structural` |

Say the mode out loud before Phase 1. In `structural` mode label every later
artifact as styling-inferred, per the parent skill's honesty rule.

## 2. The step ledger

Work in one fresh folder. After every step, update `progress.json` in it:

```json
{
  "site": "",
  "mode": "full | fetch | structural",
  "phase": "INVENTORY | BLUEPRINT | REBUILD | COMPARE | REBRAND",
  "next": "1.2",
  "steps": { "1.1": "done", "1.2": "started" },
  "artifacts": { "pages.txt": true, "raw/index.html": true }
}
```

Rules:

- One step per turn on a small model; a big model may batch, but still writes
  the ledger after each step, not at the end of a phase.
- A step is `done` only when its expected artifact exists and is non-empty.
  Mark `started` before doing the work, `done` after.
- A fresh session reads `progress.json` and the parent `SKILL.md`, then resumes
  at the first step not marked `done`. No memory required.

## 3. The steps

Every step: **run → expect this → write the ledger → next.** Steps marked with
a section name defer to the parent `SKILL.md` for the details; the parent wins
on any difference.

**Phase 1 — INVENTORY** (parent: Phase 1)

| # | Run | Expect |
|---|---|---|
| 1.1 | `mkdir -p raw` ; write the site URL into `pages.txt` | `pages.txt` exists |
| 1.2 | `curl -L -s -o raw/index.html "<url>"` | `raw/index.html` non-empty |
| 1.3 | grep stylesheet hrefs → `css.txt` | `css.txt` exists |
| 1.4 | `curl` each stylesheet to `raw/` | one file per `css.txt` line |
| 1.5 | grep same-domain links → append to `pages.txt`; repeat until it stops growing (cap 25) | `pages.txt` stable |
| 1.6 | write `inventory.md` (pages, CSS, asset manifest) | `inventory.md` exists → phase `BLUEPRINT` |

`fetch` mode: the URL-fetch tool replaces every `curl`; the greps become
read-and-extract from the fetched text. `structural` mode: fetch the rendered
page, skip stylesheets, record `mode: structural`.

**Phase 2 — BLUEPRINT** (parent: Phase 2)

| # | Run | Expect |
|---|---|---|
| 2.1 | write `blueprint.json` in the parent's exact schema | file exists |
| 2.2 | validate: `python3 -m json.tool blueprint.json > /dev/null` or `jq empty blueprint.json` | exit 0 → phase `REBUILD` |

No `python3`/`jq`? Read the file back and confirm it parses as you read it —
then mark 2.2 `done (manual check)`.

Small model, long site: one `pages` entry per turn, appending to the same
`blueprint.json`. The file is the deliverable — the user reviews it before any
code.

**Phase 3 — REBUILD** (parent: Phase 3; from `blueprint.json` only, never `raw/`)

| # | Run | Expect |
|---|---|---|
| 3.1 | write `styles.css` — every token a CSS variable in `:root` | file exists |
| 3.2 | one HTML file per page, original paths (one step per page) | every `blueprint.pages` path has a file |
| 3.3 | write `script.js` — only if `interactions` is non-empty | file exists or step skipped |
| 3.4 | re-link `assets.keep` by absolute URL; labeled placeholders for `assets.placeholder` | no broken local refs → phase `COMPARE` |

**Phase 4 — COMPARE** (parent: Phase 4)

| # | Run | Expect |
|---|---|---|
| 4.1 | write `compare.md` — one-line verdict per page, every approximation named | file exists → phase `REBRAND` |

**Phase 5 — REBRAND** (parent: Phase 5)

| # | Run | Expect |
|---|---|---|
| 5.1 | get `brand.json` from the user (their name, colors, words, logo) | file exists |
| 5.2 | retheme: change CSS variables in `:root` only | `styles.css` updated |
| 5.3 | rebrand: swap name, logo mark, tagline, titles across pages | no source-brand strings left |
| 5.4 | reword: replace copy section by section | `brand.json.copy` sections all replaced |
| 5.5 | re-run the Phase 4 checklist on the rebranded site | `compare.md` updated → done |

## 4. The one rule

Clone only sites the user owns or has permission to clone. Structure, layout
and styling clone in full; third-party copy, images, logos and marks become
labeled placeholders until Phase 5 replaces them. No login walls, paywalls or
DRM — public pages only, one fetch per resource. If a step cannot run, say
which step failed and stop — never approximate and move on.
