#!/usr/bin/env node
"use strict";

/*
 * Visual Builders — zero-dependency Node server.
 * Serves the UI and provides two endpoints:
 *   GET  /api/scan?url=...   fetches the page HTML and its linked stylesheets
 *   POST /api/build          sends the scan to Mistral, returns blueprint + files
 *
 * The Mistral API key travels per-request in the X-Api-Key header from the
 * browser. It is forwarded to api.mistral.ai only — never stored or logged.
 *
 * Run:   node server.js          (Node 18+; no npm install needed)
 * Open:  http://localhost:8787
 */

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 8787;
const ROOT = __dirname;
const MISTRAL_API = "https://api.mistral.ai/v1/chat/completions";
const MAX_CSS = 3;
const MAX_CSS_BYTES = 40000;
const MAX_HTML_BYTES = 80000;

const SYSTEM_PROMPT = `You are Visual Builders. You rebuild a website the user owns as clean, hand-editable code.

Rules you never break:
- The user has confirmed ownership. Still, rebuild structure, layout, and styling only; never reproduce logos, images, or third-party brand assets (use labeled placeholders).
- Output plain HTML and CSS only. No frameworks, no build step, no dependencies.
- Never invent page content: work only from the provided HTML and CSS.

You answer in two steps. In step one (blueprint) you output JSON only:
{"regions":[{"name":"","order":0,"layout":"","children":[]}],"tokens":{"colors":{},"type":{},"space":{},"radius":{}},"components":[{"name":"","states":[]}],"responsive":{"breakpoints":[],"changes":[]},"placeholders":[]}
Every token value must come from the provided CSS; if none is available, mark "mode":"structural" and infer, noting it.

In step two (rebuild) you output JSON only:
{"files":{"index.html":"...","styles.css":"..."}}
Every style value must come from the blueprint tokens, written as CSS variables in :root. Semantic HTML, visible focus states, mobile layout written explicitly. No text outside the JSON.`;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function send(res, code, body, type) {
  res.writeHead(code, {
    "Content-Type": type || "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 2_000_000) reject(new Error("Request too large"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

async function fetchWithTimeout(url, ms) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    return await fetch(url, {
      signal: ac.signal,
      redirect: "follow",
      headers: { "User-Agent": "VisualBuilders/1.0 (+site-clone with owner permission)" },
    });
  } finally {
    clearTimeout(t);
  }
}

async function mistral(apiKey, model, messages, maxTokens) {
  const r = await fetchWithTimeout(MISTRAL_API, 120000);
  void r;
  const resp = await fetch(MISTRAL_API, {
    method: "POST",
    signal: AbortSignal.timeout ? AbortSignal.timeout(120000) : undefined,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + apiKey,
    },
    body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: maxTokens || 4096 }),
  });
  const text = await resp.text();
  if (!resp.ok) throw new Error("Mistral API " + resp.status + ": " + text.slice(0, 300));
  const json = JSON.parse(text);
  const content = json.choices && json.choices[0] && json.choices[0].message
    ? json.choices[0].message.content
    : "";
  return String(content).replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
}

function parseJson(text) {
  const start = Math.min(
    ...["{", "["].map((c) => text.indexOf(c)).filter((i) => i >= 0)
  );
  if (!Number.isFinite(start)) throw new Error("Model returned no JSON");
  return JSON.parse(text.slice(start));
}

function absolute(base, href) {
  try {
    return new URL(href, base).href;
  } catch {
    return null;
  }
}

async function handleScan(url) {
  const page = await fetchWithTimeout(url, 20000);
  if (!page.ok) throw new Error("Could not fetch " + url + " (HTTP " + page.status + ")");
  const html = (await page.text()).slice(0, MAX_HTML_BYTES);

  const cssLinks = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*>/gi)]
    .map((m) => (m[0].match(/href=["']([^"']+)["']/) || [])[1])
    .filter(Boolean)
    .map((h) => absolute(url, h))
    .filter((u) => u && u.startsWith("http"))
    .slice(0, MAX_CSS);

  const css = [];
  for (const link of cssLinks) {
    try {
      const r = await fetchWithTimeout(link, 15000);
      if (r.ok) css.push({ url: link, text: (await r.text()).slice(0, MAX_CSS_BYTES) });
    } catch {
      css.push({ url: link, text: "/* fetch failed */" });
    }
  }
  return { url, html, css };
}

async function handleBuild(body) {
  const apiKey = (body.apiKey || "").trim();
  const model = body.model === "mistral-large-latest" ? "mistral-large-latest" : "mistral-small-latest";
  if (!apiKey) throw new Error("Missing Mistral API key");
  if (!body.html) throw new Error("Nothing scanned yet");

  const cssText = (body.css || [])
    .map((c) => "/* " + c.url + " */\n" + c.text)
    .join("\n\n")
    .slice(0, MAX_CSS_BYTES * MAX_CSS);

  const user = "Rebuild this page I own.\nURL: " + body.url +
    "\n\nHTML:\n" + body.html +
    "\n\nCSS:\n" + (cssText || "(none found — structural mode, infer the theme and say so)");

  const blueprint = parseJson(
    await mistral(apiKey, model, [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: user + "\n\nSTEP ONE — output the blueprint JSON only." },
    ])
  );

  const files = parseJson(
    await mistral(apiKey, model, [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: user + "\n\nBlueprint:\n" + JSON.stringify(blueprint) +
        "\n\nSTEP TWO — output the files JSON only. Build from the blueprint only." },
    ], 8192)
  );

  return { blueprint, files };
}

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://localhost");

    if (u.pathname === "/api/scan" && req.method === "GET") {
      const target = u.searchParams.get("url");
      if (!target || !/^https?:\/\//.test(target)) throw new Error("Invalid URL");
      return send(res, 200, JSON.stringify(await handleScan(target)));
    }

    if (u.pathname === "/api/build" && req.method === "POST") {
      const body = JSON.parse((await readBody(req)) || "{}");
      body.apiKey = req.headers["x-api-key"] || "";
      return send(res, 200, JSON.stringify(await handleBuild(body)));
    }

    let file = path.join(ROOT, u.pathname === "/" ? "index.html" : u.pathname);
    if (!file.startsWith(ROOT)) throw Object.assign(new Error("forbidden"), { code: 403 });
    const data = fs.readFileSync(file);
    return send(res, 200, data, MIME[path.extname(file)] || "application/octet-stream");
  } catch (err) {
    const code = err.code === "ENOENT" ? 404 : err.code === 403 ? 403 : 502;
    if (req.url.startsWith("/api/")) return send(res, code, JSON.stringify({ error: String(err.message || err) }));
    return send(res, code, "Not found", "text/plain");
  }
});

server.listen(PORT, () => console.log("Visual Builders running → http://localhost:" + PORT));
