# Copy That — any agent

A thin, host-agnostic wrapper that runs the **copy-that** skill inside any AI
host — Qoder, Claude Code, OpenCode, Codex, Cursor — on any model, including
small ones on cheap plans and phone-sized sessions. Same job, same five phases,
same exact result: the wrapper carries the plumbing so the model doesn't have to.

The cloning expertise stays in [`copy-that/SKILL.md`](../SKILL.md), which is
authoritative. This folder adds only:

| Path | What it is |
|---|---|
| `SKILL.md` | The wrapper skill: capability detection, mode pick, step ledger, resume |
| `profiles.json` | Known hosts' skill dirs and starting capability guesses |
| `install.sh` / `install.ps1` | One-command install of copy-that into every host skill dir |

## How it works

1. **Install** — `bash copy-that/any-agent/install.sh` (or the `.ps1` on Windows)
   copies the skill into every known host's skill directory. Nothing else is
   installed or modified.
2. **Detect** — the agent probes what its host can actually do: shell + curl, a
   URL-fetch tool, or rendered text only, then picks the mode:
   - `full` — shell + curl: every command in the parent skill runs as written
   - `fetch` — no shell: the host's URL-fetch tool replaces curl
   - `structural` — rendered text only: structure-correct, styling-inferred,
     labeled so in every artifact
3. **Run one step per turn** — every step is an exact command with an expected
   artifact, and `progress.json` records it. A small model does one step per
   turn; a big model may batch but still writes the ledger per step.
4. **Resume anywhere** — all state lives in files. Kill the session mid-clone,
   open a fresh one (same agent or a different one), and it continues at the
   first unfinished step.

## Use it

Install, restart your host, then:

*"Copy that — clone novatron.example completely, then rebrand it as my site."*

On a phone or chat-only model with no skills directory, paste
[`copy-that/prompt/rebuild.system.md`](../prompt/rebuild.system.md) as the
system prompt instead — same skill, no install step.
