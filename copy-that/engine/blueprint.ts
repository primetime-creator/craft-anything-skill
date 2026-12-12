import type { Blueprint, BlueprintPage, ComponentShape, Inventory, Tokens } from "./types.ts";

function extractTokens(css: string): Tokens {
  const tokens: Tokens = {
    colors: {},
    type: {},
    space: {},
    radius: {},
    shadows: {},
  };
  const root = css.match(/:root\s*\{([^}]*)\}/);
  const body = root ? root[1] : css;

  for (const m of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = m;
    const v = value.trim();
    if (/(color|bg|background|accent|brand|primary|secondary|border)/.test(name)) {
      tokens.colors[name] = v;
    } else if (/(font|text|line-height|letter)/.test(name)) {
      tokens.type[name] = v;
    } else if (/(space|gap|margin|padding)/.test(name)) {
      tokens.space[name] = v;
    } else if (/radius/.test(name)) {
      tokens.radius[name] = v;
    } else if (/shadow/.test(name)) {
      tokens.shadows[name] = v;
    }
  }

  if (Object.keys(tokens.colors).length === 0) {
    const freq = new Map<string, number>();
    for (const m of css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      freq.set(m[0].toLowerCase(), (freq.get(m[0].toLowerCase()) ?? 0) + 1);
    }
    const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    top.forEach(([hex], i) => {
      tokens.colors[`color-${i + 1}`] = hex;
    });
  }

  const font = css.match(/font-family\s*:\s*([^;}{]+)/);
  if (font) tokens.type["font-body"] = font[1].trim();

  const shadow = body.match(/--[\w-]*shadow[\w-]*\s*:\s*([^;]+);/);
  if (shadow) tokens.shadows["shadow-card"] = shadow[1].trim();

  return tokens;
}

const COMPONENT_PATTERNS: [RegExp, string][] = [
  [/\bnav(?:igation)?\b/i, "nav"],
  [/\b(?:hero|banner|masthead)\b/i, "hero"],
  [/\bcard\b/i, "card"],
  [/\b(?:btn|button)\b/i, "button"],
  [/\bform\b/i, "form"],
  [/\bfooter\b/i, "footer"],
  [/\bheader\b/i, "header"],
  [/\b(?:grid|gallery)\b/i, "grid"],
];

function detectComponents(inventory: Inventory): ComponentShape[] {
  const classText = inventory.pages.map((p) => p.html).join(" ") + " " + inventory.css.map((c) => c.text).join(" ");
  const found: ComponentShape[] = [];
  for (const [re, name] of COMPONENT_PATTERNS) {
    if (re.test(classText)) {
      const states = ["hover", "focus", "active"].filter(
        (s) => new RegExp(`\\.${name}[\\w-]*:?${s}`, "i").test(classText) || new RegExp(`${s}:${s}?.*${name}`, "i").test(classText)
      );
      found.push({
        name,
        "used-on": inventory.pages.filter((p) => re.test(p.html)).map((p) => p.path),
        states,
      });
    }
  }
  return found;
}

function parsePage(path: string, html: string): BlueprintPage {
  const title = (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? path).trim();
  const regions: BlueprintPage["regions"] = [];

  const navLinks = [...html.matchAll(/<nav[\s\S]*?<\/nav>/gi)]
    .flatMap((nav) => [...nav[0].matchAll(/<a[^>]*>([^<]{1,60})<\/a>/gi)].map((a) => a[1].trim()))
    .filter(Boolean);
  if (navLinks.length > 0) {
    regions.push({ name: "nav", layout: "row", children: [...new Set(navLinks)].slice(0, 10) });
  }

  const h1 = html.match(/<h1[^>]*>([\s\S]{1,200}?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, "").trim();
  if (h1) {
    regions.push({ name: "hero", layout: "stack", children: [h1] });
  }

  for (const m of html.matchAll(/<h2[^>]*>([\s\S]{1,200}?)<\/h2>/gi)) {
    const text = m[1].replace(/<[^>]+>/g, "").trim();
    if (text) regions.push({ name: text.slice(0, 40), layout: "stack", children: [text] });
  }

  if (/<footer[\s>]/i.test(html)) {
    regions.push({ name: "footer", layout: "stack", children: [] });
  }

  return { path, title, regions };
}

export function buildBlueprint(inventory: Inventory): Blueprint {
  const allCss = inventory.css.map((c) => c.text).join("\n");
  const breakpoints = [
    ...new Set(
      [...allCss.matchAll(/@media[^{]*?\((?:min|max)-width\s*:\s*([^)]+)\)/g)].map((m) => m[1].trim())
    ),
  ].slice(0, 6);

  const interactions: string[] = [];
  const joined = inventory.pages.map((p) => p.html).join(" ");
  if (/<form[\s>]/i.test(joined)) interactions.push("forms");
  if (/<button[\s>]/i.test(joined)) interactions.push("buttons");
  if (/<details[\s>]|accordion/i.test(joined)) interactions.push("accordions");
  if (/<video[\s>]/i.test(joined)) interactions.push("video");

  const origin = inventory.origin;
  const assets = {
    keep: inventory.assetUrls.filter((u) => u.startsWith(origin)),
    placeholder: inventory.assetUrls.filter((u) => !u.startsWith(origin)),
  };

  return {
    source: inventory.base,
    mode: "full",
    pages: inventory.pages.map((p) => parsePage(p.path, p.html)),
    tokens: extractTokens(allCss),
    components: detectComponents(inventory),
    responsive: { breakpoints, changes: [] },
    interactions,
    assets,
  };
}
