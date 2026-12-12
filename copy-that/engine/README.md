# Copy That — engine

The five-phase skill as **real code**: no shell, no agent required. Any model —
or no model — runs the same job the same way. Zero dependencies; uses the
platform's own `fetch`.

| File | Phase |
|---|---|
| `crawl.ts` | INVENTORY — crawls same-domain pages (cap 25), every linked stylesheet, asset manifest; one fetch per resource |
| `blueprint.ts` | BLUEPRINT — design tokens from CSS `:root` variables (frequency fallback), page regions from headings/nav, component shapes, breakpoints, interactions, owned vs third-party assets |
| `rebuild.ts` | REBUILD — `styles.css` (every token a CSS variable in `:root`), one HTML file per original path, `script.js` only when interactions exist |
| `compare.ts` | COMPARE — per-page verdicts, every approximation named |
| `rebrand.ts` | REBRAND — swaps the four `:root` brand values in place, replaces title/name/tagline, rewords sections from `brand.copy` |
| `index.ts` | `runCopyThat(siteUrl, brand?)` — the whole pipeline in one call |

## Use it

```ts
import { runCopyThat } from "./engine/index.ts";

const { files } = await runCopyThat("https://yoursite.example/", {
  name: "Nova Labs",
  tagline: "Build faster",
  logo: "N",
  colors: { accent: "#7c3aed", bg: "#faf5ff", text: "#1e1b4b" },
  font: '"Poppins", sans-serif',
  copy: { features: "Your replacement copy." },
});

for (const f of files) {
  // write f.path / f.content to disk, serve, or zip for download
}
```

Omit `brand` to get the clone only, and apply Phase 5 later — `rebrand(blueprint, files, brand)` is standalone, so a visual editor can call it on every change.

## The rules, in code

- **Ownership gate**: assets on the target's own origin go to `assets.keep`; everything else to `assets.placeholder`, rendered as labeled placeholders — never copied
- **No walls**: only public pages are fetched; the crawl never follows auth flows
- **Honesty**: `compare.md` names every approximation instead of hiding it

## Run it anywhere

```sh
node --experimental-strip-types your-script.mjs   # Node 22+
```

In a bundler (Vite, Next, Lovable), import `index.ts` directly — no config.
