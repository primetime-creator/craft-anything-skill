import type { Blueprint, SiteFile } from "./types.ts";

function varBlock(tokens: Blueprint["tokens"], overrides: Record<string, string> = {}): string {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(tokens.colors)) lines.push(`  --color-${k.replace(/^(color|bg|background)-?/i, "")}: ${v};`);
  for (const [k, v] of Object.entries(tokens.type)) lines.push(`  --${k}: ${v};`);
  for (const [k, v] of Object.entries(tokens.space)) lines.push(`  --${k}: ${v};`);
  for (const [k, v] of Object.entries(tokens.radius)) lines.push(`  --${k}: ${v};`);
  for (const [k, v] of Object.entries(tokens.shadows)) lines.push(`  --${k}: ${v};`);
  const overrideLines = Object.entries(overrides).map(([k, v]) => `  ${k}: ${v};`);
  return [":root {", ...lines, ...overrideLines, "}"].join("\n");
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function pageHtml(page: Blueprint["pages"][number], source: string, nav: string[]): string {
  const regions = page.regions
    .map((r) => {
      const items = r.children.map((c) => {
        if (r.name === "nav") return `      <li><a href="#">${escapeHtml(c)}</a></li>`;
        return `    <p class="copy-placeholder">${escapeHtml(c)}</p>`;
      });
      if (r.name === "footer") {
        return `  <footer class="footer">\n    <p class="copy-placeholder">Footer — rebrand in Phase 5</p>\n  </footer>`;
      }
      if (r.name === "nav") {
        return `  <nav class="nav">\n    <ul>\n${items.join("\n")}\n    </ul>\n  </nav>`;
      }
      if (r.name === "hero") {
        return `  <section class="hero">\n    <h1>${escapeHtml(r.children[0] ?? "")}</h1>\n    <p class="copy-placeholder">Hero copy — reword in Phase 5</p>\n  </section>`;
      }
      return `  <section class="section" id="${escapeHtml(r.name.toLowerCase().replace(/\s+/g, "-"))}">\n    <h2>${escapeHtml(r.name)}</h2>\n${items.join("\n")}\n  </section>`;
    })
    .join("\n");

  const hasNav = page.regions.some((r) => r.name === "nav");
  const fallbackNav = hasNav
    ? ""
    : `\n  <nav class="nav">\n    <ul>\n${nav.map((n) => `      <li><a href="#">${escapeHtml(n)}</a></li>`).join("\n")}\n    </ul>\n  </nav>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(page.title)}</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
${fallbackNav}${regions}
  <!-- Rebuilt from ${source} — structure per blueprint.json; images and third-party assets are labeled placeholders -->
</body>
</html>
`;
}

function stylesCss(bp: Blueprint): string {
  const bpLines = bp.responsive.breakpoints.map((b) => `/* breakpoint: ${b} */`).join("\n");
  const componentBlocks = bp.components
    .map((c) => {
      const states = c.states.map((s) => `.${c.name}:${s} { opacity: 0.85; }`).join("\n");
      return `.${c.name} {\n  /* component shape: ${c.name} (used on ${c["used-on"].join(", ") || "shared"}) */\n}\n${states}`.trim();
    })
    .join("\n\n");

  return `${varBlock(bp.tokens)}

* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  background: var(--color-bg, #fff);
  color: var(--color-text, #111);
  font-family: var(--font-body, system-ui, sans-serif);
}

.nav ul { display: flex; gap: var(--space-md, 1rem); list-style: none; padding: var(--space-md, 1rem); }
.hero { padding: var(--space-xl, 4rem) var(--space-md, 1rem); text-align: center; }
.section { padding: var(--space-lg, 2rem) var(--space-md, 1rem); }
.footer { padding: var(--space-lg, 2rem); text-align: center; }
.copy-placeholder { color: var(--color-text-muted, #777); font-style: italic; }

${bpLines}

${componentBlocks}
`;
}

function scriptJs(bp: Blueprint): string | null {
  if (bp.interactions.length === 0) return null;
  const handlers: string[] = [];
  if (bp.interactions.includes("accordions")) {
    handlers.push(`document.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", () => {}));`);
  }
  if (bp.interactions.includes("forms")) {
    handlers.push(
      `document.querySelectorAll("form").forEach((f) => f.addEventListener("submit", (e) => { e.preventDefault(); new FormData(f); }));`
    );
  }
  return handlers.length > 0 ? handlers.join("\n") + "\n" : null;
}

export function rebuild(bp: Blueprint): SiteFile[] {
  const files: SiteFile[] = [{ path: "styles.css", content: stylesCss(bp) }];

  const navLinks = bp.pages.find((p) => p.regions.some((r) => r.name === "nav"))?.regions.find((r) => r.name === "nav")?.children ?? [];

  for (const page of bp.pages) {
    const path = page.path === "/" ? "index.html" : page.path.replace(/^\//, "") + "/index.html";
    files.push({ path, content: pageHtml(page, bp.source, navLinks) });
  }

  const script = scriptJs(bp);
  if (script) files.push({ path: "script.js", content: script });

  return files;
}
