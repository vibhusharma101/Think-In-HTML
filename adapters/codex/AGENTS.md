# Codex Adapter

This is the reference copy of the Codex agent instructions.

## How it works

Codex reads `AGENTS.md` in your project root. The Think-In-HTML instructions tell the agent how to analyze code and produce interactive explainers.

## Installation

Recommended — clone the repo and let the CLI wire the adapter (no npm package needed):

```bash
git clone https://github.com/vibhusharma101/Think-In-HTML.git
node Think-In-HTML/bin/cli.mjs init
```

Or the curl one-liner (no manual clone step):

```bash
curl -fsSL https://raw.githubusercontent.com/vibhusharma101/Think-In-HTML/main/install.sh | bash
```

Either copies the engine into `think-in-html/core/` in your project and appends the section
below to `AGENTS.md`. To do it by hand instead, add this (adjusting the `core/` paths to
wherever you placed the engine):

---

### Think-In-HTML

When asked to generate an interactive HTML lesson:

1. Read `core/instructions/ANALYZE.md` and `core/instructions/mode-code.md` (or
   `mode-thinking.md` / `mode-text.md`) and follow them — the analysis guide and
   input-type guidance.
2. Think like a teacher and compose teaching blocks; write valid JSON to `analysis.json`
   conforming to `core/schema/analysis.schema.json`.
3. Run `node core/build/inline.mjs analysis.json -o output.html`.

Rules:
- Teacher voice — explain like the reader has never seen the code before
- `technical` fields are optional
- Never include raw HTML in text fields
- Quiz questions test understanding, not trivia

## Usage

In Codex, ask:
- "Run think-in-html on src/auth/"
- "Generate an interactive explainer for this module"
