import type { Blueprint, Brand, SiteFile } from "./types.ts";

export function rebrand(bp: Blueprint, files: SiteFile[], brand: Brand): SiteFile[] {
  const oldTitle = (bp.pages[0]?.title ?? "").trim();
  let sourceHost = "";
  try {
    sourceHost = new URL(bp.source).host;
  } catch {
    sourceHost = bp.source;
  }

  return files.map((f) => {
    let content = f.content;

    if (f.path === "styles.css") {
      const overrides: [RegExp, string][] = [
        [/(--color-accent\s*:\s*)[^;]+;/, `$1${brand.colors.accent};`],
        [/(--color-bg\s*:\s*)[^;]+;/, `$1${brand.colors.bg};`],
        [/(--color-text\s*:\s*)[^;]+;/, `$1${brand.colors.text};`],
        [/(--font-body\s*:\s*)[^;]+;/, `$1${brand.font};`],
      ];
      let replaced = 0;
      for (const [re, out] of overrides) {
        if (re.test(content)) {
          content = content.replace(re, out);
          replaced += 1;
        }
      }
      if (replaced < 4) {
        content = content.replace(
          /:root\s*\{/,
          `:root {\n  --color-accent: ${brand.colors.accent};\n  --color-bg: ${brand.colors.bg};\n  --color-text: ${brand.colors.text};\n  --font-body: ${brand.font};`
        );
      }
    }

    if (f.path.endsWith(".html")) {
      content = content
        .replaceAll(escapeRe(sourceHost), brand.name)
        .replace(/<title>([\s\S]*?)<\/title>/, `<title>${escapeHtml(brand.name)} — ${escapeHtml(brand.tagline)}</title>`);
      if (brand.logo) {
        content = content.replace(/<nav class="nav">/, `<nav class="nav" data-logo="${escapeHtml(brand.logo)}">`);
      }
      for (const [section, text] of Object.entries(brand.copy)) {
        const id = section.toLowerCase().replace(/\s+/g, "-");
        const sectionRe = new RegExp(`(<section class="section" id="${id}">[\\s\\S]*?<p class="copy-placeholder">)([\\s\\S]*?)(</p>)`, "i");
        content = content.replace(sectionRe, `$1${escapeHtml(text)}$3`);
      }
      content = content.replace(/<h1>[\s\S]*?<\/h1>/, `<h1>${escapeHtml(brand.name)}</h1>`);
      content = content.replace(/Hero copy — reword in Phase 5/, escapeHtml(brand.tagline));
      if (oldTitle) content = content.replaceAll(escapeRe(oldTitle), `${brand.name} — ${brand.tagline}`);
    }

    return { path: f.path, content };
  });
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
