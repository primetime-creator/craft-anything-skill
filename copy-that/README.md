# Copy That ✅

**"Copy that."** — Say it, then get the site, cloned inside and out, then remade as *yours*.

Copy That is an original, agent-agnostic skill that clones a complete website —
every page, every stylesheet — then restyles it into the user's own site: their
colors, their name, their words. The blueprint method, the five-phase protocol,
and every word here were written from scratch for this project.

**Built for any agent — not just the expensive one.** Most skills quietly assume a
big model will improvise well. Copy That assumes the opposite: every step is an
exact command with an expected output, every decision is one bounded JSON file,
and all state lives on disk so even a small model on a cheap plan — or a phone —
does the same job, the same way.

## The five phases

1. **INVENTORY** — the agent crawls the whole site itself: raw HTML of every page (up to 25), every linked stylesheet, full asset manifest
2. **BLUEPRINT** — the whole site as one JSON file: page map, exact design tokens from the downloaded CSS, shared components, breakpoints
3. **REBUILD** — clean multi-page static site built from the blueprint only: one shared `styles.css`, one HTML file per original path
4. **COMPARE** — per-page checklist verdicts, approximations named
5. **REBRAND** — the clone becomes yours: retheme via CSS variables in one edit, swap the name and logo, reword section by section — the bones stay

## Run it on Mistral in 60 seconds

1. Create an API key: [console.mistral.ai](https://console.mistral.ai) → **API Keys** → **Create new key**
2. Set it in your terminal:
   ```bash
   export MISTRAL_API_KEY="your-key-here"
   ```
3. Install and run from the project folder:
   ```bash
   pip install -r examples/mistral/requirements.txt
   python examples/mistral/main.py
   ```

That call — system prompt + user message — is the entire product surface. Wrap it
in a web page or a phone app and you have the hosted version.

## Install as an agent skill

```bash
# From a checkout of the repo — installs into every known host
bash copy-that/any-agent/install.sh

# Or copy the folder into one host's skills directory
cp -r copy-that ~/.claude/skills/copy-that
```

Then: *"Copy that — clone novatron.example completely, then rebrand it as my site."*

## What's in the box

| Path | What it is |
|---|---|
| `SKILL.md` | The skill: 5 phases, small-agent contract, resume-from-files |
| `any-agent/` | Host-agnostic wrapper: install into any host (Qoder, Claude Code, OpenCode, Codex, Cursor), mode detection, step ledger, resume |
| `engine/` | The five phases as zero-dependency TypeScript: `runCopyThat(siteUrl, brand?)` → files, no shell, no agent |
| `prompt/rebuild.system.md` | The same skill as a system prompt for any chat API or phone app |
| `examples/mistral/main.py` | Minimal runnable Mistral call (`mistral-small-latest`) |
| `ROADMAP.md` | Skill → hosted web app → phone app → paid tiers |

## The rules

- Clone only sites the user owns or has permission to clone — phase 1, not a footnote
- Structure, layout, styling: cloned in full. Third-party text, images, logos: placeholders until rebranded
- No login walls, paywalls, or DRM — public pages only
- Output stays dependency-free, build-free, and hand-editable
