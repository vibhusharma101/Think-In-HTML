# Contributing to Think-In-HTML

Thanks for your interest! Think-In-HTML is a small, dependency-free engine, and
its architecture is designed so most contributions touch exactly one place.

## The mental model

```
target input → AI reads core/instructions/ → analysis.json (schema-validated)
            → HTML shell renders it → one self-contained output.html
```

The AI only ever emits **structured JSON**. A pre-built, tested renderer turns that
JSON into the interactive page. This separation is the whole point: it keeps output
consistent and lets you extend one layer without breaking the others.

- `core/schema/` — the contract between the AI and the renderer.
- `core/template/` — the renderer (`shell.html`, `app.js`, `styles.css`).
- `core/instructions/` — portable, tool-neutral guidance the AI reads.
- `core/build/inline.mjs` — the zero-dep Node inliner.
- `adapters/` — thin per-tool configs.

## Setup

There is nothing to install. You need [Node.js](https://nodejs.org) ≥ 18. Clone the
repo and you're ready:

```bash
git clone https://github.com/vibhusharma101/Think-In-HTML.git
cd Think-In-HTML
node core/build/inline.mjs examples/how-think-in-html-works.analysis.json -o /tmp/test.html
```

Open `/tmp/test.html` in a browser to confirm the engine works.

## The three ways to contribute

Most changes are one of these — see [`docs/extending.md`](docs/extending.md) for the
step-by-step:

1. **Add a tool adapter** — support a new AI coding tool. One thin file plus
   detection in `bin/cli.mjs`.
2. **Add a mode** — support a new kind of input. A `mode-*.md` file plus a schema
   enum entry. No renderer changes.
3. **Add a block type** — a new teaching primitive. Schema enum + a `R.<type>`
   renderer in `app.js` + styles + instructions.

For anything else (bug fixes, docs, examples), a normal PR is welcome.

## Ground rules

These come straight from the design and are non-negotiable:

- **The renderer escapes all injected content.** The analysis JSON contains
  untrusted source code and prose. Never use `innerHTML` with raw analysis data —
  use the existing escaping helper / `textContent`. A file containing `<script>` or
  `onerror=` must not execute when the artifact is opened or shared.
- **No runtime dependencies.** The core renderer and `inline.mjs` use only the
  browser and the Node stdlib. Do not add an npm dependency to the engine; anything
  heavier (e.g. a diagram lib) must be vendored as a committed, opt-in asset.
- **Output stays self-contained.** The final `.html` must have zero external
  references — it has to work offline, dragged straight into a browser.
- **Teacher voice.** Content the AI produces (and any examples you add) explains
  things to a smart beginner. No unexplained jargon — add a `glossary` term instead.
- **Use the design tokens.** Style with the CSS custom properties at the top of
  `styles.css` so new work themes correctly across all skins; don't hardcode colors.

## Testing a change

Run the smoke test — it validates every `examples/*.analysis.json`, confirms each
builds into a self-contained HTML with no external references, and checks the
validator rejects bad input:

```bash
npm test
```

Then verify visually — this part is manual but quick:

1. **Build** a sample: `node core/build/inline.mjs <analysis.json> -o /tmp/test.html`.
   The build validates against the schema and prints the exact failing path on error.
2. **Open** the result in a browser and confirm no console errors.
3. **Toggle** the audience (Beginner ↔ Technical) and switch skins — your change
   should hold up in every state.
4. If you added a block or mode, add or update a sample under `examples/` so the
   new capability is demonstrated — `npm test` will then cover it.

## Adding an example to the gallery

Curated samples live in `examples/` (working artifacts in the repo root are
gitignored). To add one:

1. Put both the built `<name>.html` and its `<name>.analysis.json` in `examples/`.
2. Add a card for it in [`examples/index.html`](examples/index.html).
3. Only commit artifacts for **code you own or are allowed to share** — the HTML
   embeds the source.

## Pull requests

- Keep PRs focused — one adapter, one mode, one block, or one fix.
- Match the surrounding code style (the codebase favors small, dependency-free,
  readable code).
- Describe what you changed and how you verified it.
