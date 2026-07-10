# Think-In-HTML

A tool-agnostic engine that turns code, AI thinking transcripts, or text into self-contained interactive HTML explainers.

There are two generation modes. **Freeform is the default.**

### Freeform mode (default) — the AI authors the whole page on the fly

```
target input → AI reads core/instructions/FREEFORM.md → writes a bespoke output.html → check-html.mjs validates self-containment
```

The AI designs and builds a complete, unique, interactive HTML explainer per subject —
its own layout, visual system, and an interactive model of the subject's core mechanic.
No two outputs look alike. The only hard invariant is that the file is a single
self-contained artifact that works offline.

- `core/instructions/FREEFORM.md` — the rubric: "make the core mechanic tangible", the
  variety mandate, and the hard self-contained safety constraints.
- `core/build/check-html.mjs` — zero-dep validator that rejects any external resource
  load (external `<script>/<link>/<img>`, `@import`, remote `url()`), requires the CSP
  meta and a doctype. This is the gate that replaces schema validation for freeform.
- `examples/*.freeform.html` — worked references at the intended quality bar (e.g.
  `novus-pricing-desk.freeform.html`).

### Blocks mode (`--blocks`) — legacy templated engine

```
target → AI reads core/instructions/ANALYZE.md → analysis.json (schema-validated) → HTML shell renders it → one output.html
```

- `core/template/` — the tested HTML+CSS+JS renderer (shell.html, app.js, styles.css)
- `core/schema/analysis.schema.json` — the contract between block JSON and the renderer
- `core/build/inline.mjs` — zero-dep script that inlines everything into one .html
- Supports an AI-authored `design` theme (ANALYZE.md → Step 3) plus 4 preset skins.

`adapters/` — thin per-tool configs (Claude Code, Cursor, Codex, etc.).

## Commands

- `/think-in-html <target>` — freeform bespoke explainer (default)
- `/think-in-html <target> --blocks` — legacy templated explainer

## Build / validate

No dependencies to install.

```
node core/build/check-html.mjs output.html        # freeform: verify self-contained
node core/build/inline.mjs analysis.json -o output.html   # blocks: build from JSON
```

## Key rules

- **Freeform is the default and should look different every time.** The interactive
  centerpiece must reflect the source's real logic (real constants/thresholds/states),
  not decoration.
- Output must be a single self-contained `.html` with no external dependencies, and must
  pass `check-html.mjs`. Include the CSP `<meta>`; use system fonts + inline SVG/`data:` URIs.
- Escape anything echoed verbatim from the source (textContent / HTML-escape) — never
  build DOM from an unescaped source string. No inline `on*=` handlers, no `eval`.
- **Blocks mode only:** the LLM emits schema JSON (never raw HTML) and the tested shell
  renders it; `plain` is teacher voice, `technical` is optional and falls back to `plain`.
