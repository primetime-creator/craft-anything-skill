import type { Blueprint, SiteFile } from "./types.ts";

export function compare(bp: Blueprint, files: SiteFile[]): string {
  const lines: string[] = [
    "# Compare",
    "",
    `Source: ${bp.source} — mode: ${bp.mode}`,
    "",
  ];

  for (const page of bp.pages) {
    const path = page.path === "/" ? "index.html" : page.path.replace(/^\//, "") + "/index.html";
    const built = files.find((f) => f.path === path);
    const verdict = built ? "rebuilt" : "MISSING";
    lines.push(`- ${page.path} — ${verdict}: ${page.regions.length} region(s), title "${page.title}"`);
  }

  lines.push(
    "",
    "## Approximations (named)",
    `- Third-party assets (${bp.assets.placeholder.length}) became labeled placeholders; owned assets (${bp.assets.keep.length}) re-link by absolute URL only when used`,
    "- Body copy under headings is placeholder text until Phase 5 rewords it",
    "- Region layouts are inferred stacks/rows, not pixel-matched",
    bp.responsive.breakpoints.length > 0
      ? `- Breakpoints recorded: ${bp.responsive.breakpoints.join(", ")} — media queries not reproduced per-rule`
      : "- No breakpoints found in source CSS"
  );

  return lines.join("\n") + "\n";
}
