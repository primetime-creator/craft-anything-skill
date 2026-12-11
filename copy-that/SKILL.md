---
name: copy-that
description: >
  Clones a complete website the user owns (or has permission to remake) — every
  page, every stylesheet, inside and out — then restyles it into the user's own
  site. Written to run identically on ANY agent, big or small: every step is an
  exact command with an expected output, so a small model on a cheap plan does
  the same job as a big one. Use when the user says "copy that", "clone my
  site", or wants a site remade and rebranded as their own.
---

# Copy That

Clone a complete website, then make it yours. Any agent can run this — the skill
carries the expertise so the model doesn't have to.

## The small-agent contract

No step may require improvisation. Every step below is: **run this exact command →
expect this exact output → write this exact file → go to this step.** If a tool is
missing, say which step failed and stop — never approximate and move on. All state
lives in files, so any agent (or a fresh session of the same agent) can resume at
any step by reading the files.

## The one rule

Clone only sites the user owns or has permission to clone. Structure, layout, and
styling are cloned in full. Copy, images, logos, and brand marks carry over only if
the user owns them; otherwise they become labeled placeholders until Phase 5
replaces them with the user's own.

## Phase 1 — INVENTORY (the crawl)

Work in a fresh folder. Run, from that folder:

```sh
PAGE_LIST="pages.txt"
echo "https://USER-SITE.example/" > "$PAGE_LIST"

# 1. Entry page raw HTML
curl -L -s -o raw/index.html "https://USER-SITE.example/"

# 2. Every stylesheet linked from a fetched page
grep -Eo 'href="[^"]+\.css[^"]*"' raw/*.html | sed 's/.*href="//;s/"//' | sort -u > css.txt
while read -r c; do curl -L -s -o "raw/$(basename "$c")" "$c"; done < css.txt

# 3. Same-domain links, breadth-first, up to 25 pages
grep -Eo 'href="https?://USER-SITE\.example[^"#]*"' raw/*.html \
  | sed 's/.*href="//;s/"//' | sort -u >> "$PAGE_LIST"
```

Repeat fetches until `pages.txt` stops growing (or 25 pages — ask the user before
deeper). Then write `inventory.md`: the page list, the CSS list, and an asset
manifest (`grep -Eo '(src|href)="[^"]+\.(png|jpe?g|svg|webp|woff2?|mp4|ico)"'`).

**Stop conditions:** login walls, paywalls, or DRM → mark those routes out of
scope in `inventory.md`. Never get past an auth wall. One fetch per resource.

**If the agent has no shell/curl:** use the host's URL-fetch tool for the same
steps. If it can only read rendered text, say "structural mode" out loud and
continue — the clone will be structure-correct, styling-inferred, and must be
labeled so in every later file.

## Phase 2 — BLUEPRINT

Write `blueprint.json` — the whole site as data. Fill `tokens` ONLY from values
found in the downloaded CSS (grep them out; do not guess):

```json
{
  "source": "",
  "mode": "full | structural",
  "pages": [ { "path": "/", "title": "", "regions": [{ "name": "", "layout": "", "children": [] }] } ],
  "tokens": { "colors": {}, "type": {}, "space": {}, "radius": {}, "shadows": {} },
  "components": [ { "name": "", "used-on": [], "states": [] } ],
  "responsive": { "breakpoints": [], "changes": [] },
  "interactions": [],
  "assets": { "keep": [], "placeholder": [] }
}
```

Small model with a long site? Write one `pages` entry per turn, appending to the
same file. The file is the deliverable — the user reviews it before any code.

## Phase 3 — REBUILD

From `blueprint.json` only — never re-open `raw/` while writing code.

1. `styles.css` — every `tokens` value becomes a CSS variable in `:root`; one rule
   block per component
2. One HTML file per page, mirroring original paths (`/pricing` → `pricing/index.html`)
3. Shared components: identical markup on every page
4. `script.js` — one per site, vanilla, only blueprint-listed interactions
5. Assets from `assets.keep` re-linked by absolute URL; `assets.placeholder` get
   labeled placeholder blocks

No frameworks, no build step, no dependencies. One file per turn on small models.

## Phase 4 — COMPARE

Per page, biggest-first: region order → spacing → type scale → colors → mobile →
interactive states. Write `compare.md` with a one-line verdict per page and every
approximation named. In structural mode the style rows are automatically
"approximation — inferred theme."

## Phase 5 — MAKE IT YOURS

This is the point of the clone: the site stops being a copy and becomes the
user's. Ask for — or read from a `brand.json` the user supplies:

```json
{ "name": "", "tagline": "", "colors": { "accent": "", "bg": "", "text": "" },
  "font": "", "copy": { "which section": "replacement text" }, "logo": "" }
```

Apply it in this order:

1. **Retheme** — change CSS variables in `:root` only. The whole site restyles in
   one edit; that is why the tokens exist.
2. **Rebrand** — swap name, logo mark, tagline, titles across pages.
3. **Reword** — replace copy section by section with the user's text.
4. **Keep the bones** — layout and interactions stay; the user is redecorating,
   not re-architecting, unless they ask.

Verify with Phase 4's checklist once more, rebranded.

## Builder-made sites

Sites made with visual builders (Wix, Squarespace, Webflow, Framer, Elementor,
Divi) ship machine-generated markup: deeply nested divs, hash-based utility
classes, styles split across many bundles. Cloning them needs one extra rule in
each phase:

- **INVENTORY** — expect many CSS bundles and asset URLs on CDNs; crawl them all,
  but keep the 25-page cap for pages (assets don't count against it)
- **BLUEPRINT** — extract design tokens and component *shapes* from the computed
  values, never from class names; name components by what they do (hero, card,
  nav), not by the builder's generated names
- **REBUILD** — the output is always the same clean hand-editable structure,
  regardless of how tangled the source was; never reproduce the builder's
  generated class soup

If the builder's markup is too obfuscated to extract tokens reliably, say so and
drop to structural mode rather than inventing values.

## Resuming

Every phase writes files before moving on. A new agent session reads
`inventory.md` → `blueprint.json` → `compare.md` and continues at the first
missing artifact. No memory required.
