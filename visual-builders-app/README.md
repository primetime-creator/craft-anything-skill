# Visual Builders 🔮

Paste a URL for a site you own → the app scans it (pages, styles, structure) and
rebuilds it as clean, hand-editable code. The Copy That skill, grown into a
working product.

Two engines ship today, same protocol, one picker:

| Engine | Model | For |
|---|---|---|
| **Visual Builders Max** | `mistral-large-latest` | precise, full-fidelity rebuilds |
| **Visual Builders Mini** | `mistral-small-latest` | fast, cheap, any device |

More builders plug into the same protocol later — each is just a model name in
`server.js`.

## Run it (no dependencies, no npm install)

```bash
node server.js
```

Open `http://localhost:8787`. You need Node 18+ and a Mistral API key
([console.mistral.ai](https://console.mistral.ai) → API Keys). The key is typed
into the page, sent only to Mistral through this server, and never stored or
logged.

## Deploying (Lovable or any host)

The app is two halves by design:

- **Interface** — `index.html`, `app.css`, `app.js`: pure static files, no build
  step. Any static host serves them as-is.
- **Server** — `server.js`: one Node file, no dependencies. Any host that runs
  Node runs it (`node server.js`, honors the `PORT` env var).

In Lovable: import these files, then point the front-end's `/api/*` calls at
wherever the server runs. If Lovable's preview can't run Node servers, deploy
`server.js` to any Node host (Render, Railway, Fly, a VPS) and set the API base
URL — the front-end calls relative `/api/...`, so a one-line proxy or a rewrite
rule is enough.

## The rules (same as the skill)

- Rebuild only sites you own or have permission to rebuild — the checkbox is phase 1
- Structure, layout, styling: rebuilt in full; third-party logos/images: placeholders
- Keys never stored server-side; fetching honors timeouts and size caps
