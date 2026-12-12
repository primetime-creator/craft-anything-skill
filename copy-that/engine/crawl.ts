import type { Inventory } from "./types.ts";

export const PAGE_CAP = 25;

const CSS_RE = /<link[^>]+href="([^"]+\.css[^"]*)"/gi;
const HREF_RE = /<a[^>]+href="([^"]+)"/gi;
const ASSET_RE = /(?:src|href)="([^"]+\.(?:png|jpe?g|svg|webp|woff2?|mp4|ico))"/gi;

function normalize(path: string): string {
  try {
    const u = new URL(path);
    return u.origin + u.pathname.replace(/\/$/, "") || "/";
  } catch {
    return path;
  }
}

function toPath(url: string): string {
  try {
    const u = new URL(url);
    const p = u.pathname;
    return p === "" || p === "/" ? "/" : p.replace(/\/$/, "");
  } catch {
    return url;
  }
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`fetch ${url} -> HTTP ${res.status}`);
  }
  return res.text();
}

export async function crawl(baseUrl: string): Promise<Inventory> {
  const base = new URL(baseUrl);
  const origin = base.origin;
  const seen = new Set<string>();
  const queue: string[] = [normalize(baseUrl)];
  const pages: Inventory["pages"] = [];
  const css = new Map<string, string>();

  while (queue.length > 0 && pages.length < PAGE_CAP) {
    const url = queue.shift() as string;
    if (seen.has(url)) continue;
    seen.add(url);

    const html = await fetchText(url);
    pages.push({ path: toPath(url), html });

    for (const m of html.matchAll(CSS_RE)) {
      const cssUrl = new URL(m[1], url).toString();
      if (!css.has(cssUrl)) {
        css.set(cssUrl, await fetchText(cssUrl));
      }
    }

    for (const m of html.matchAll(HREF_RE)) {
      if (/^(mailto:|javascript:|tel:|data:|#)/i.test(m[1])) continue;
      try {
        const next = new URL(m[1], url);
        if (next.origin !== origin) continue;
        if (next.hash) next.hash = "";
        if (!/\.(png|jpe?g|svg|webp|woff2?|mp4|ico|css|js)$/i.test(next.pathname)) {
          queue.push(normalize(next.toString()));
        }
      } catch {
        continue;
      }
    }
  }

  const assetUrls = new Set<string>();
  for (const p of pages) {
    for (const m of p.html.matchAll(ASSET_RE)) {
      try {
        assetUrls.add(new URL(m[1], new URL(origin + p.path).toString()).toString());
      } catch {
        continue;
      }
    }
  }

  const assets = [...assetUrls];
  return {
    base: base.toString(),
    origin,
    pages,
    css: [...css].map(([url, text]) => ({ url, text })),
    assetUrls: assets,
  };
}
