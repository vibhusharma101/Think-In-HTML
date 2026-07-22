# Tool Adapters

This folder contains **reference copies** and installation guides for each supported AI coding tool. The working versions live in the tool-specific locations (`.claude/commands/`, `.cursor/rules/`, etc.).

## Supported tools

| Tool | Working location | Reference |
|------|-----------------|-----------|
| Claude Code | `.claude/commands/think-in-html.md` | [claude-code/](claude-code/) |
| Cursor | `.cursor/rules/think-in-html.mdc` | [cursor/](cursor/) |
| Codex | Appended to `AGENTS.md` | [codex/](codex/) |

## Automatic installation

No npm package — clone the repo (requires Node.js ≥ 18) and let the CLI auto-detect your
tools and write the adapter:

```bash
git clone https://github.com/vibhusharma101/Think-In-HTML.git
node Think-In-HTML/bin/cli.mjs init
```

Or the curl one-liner, which does the same thing without a manual clone step — copies the
engine + adapter into your project:

```bash
curl -fsSL https://raw.githubusercontent.com/vibhusharma101/Think-In-HTML/main/install.sh | bash
```

## Adding a new tool

To support a new AI coding tool:

1. Create a folder under `adapters/` with the tool name
2. Write an adapter that tells the tool to:
   - Read `core/instructions/FREEFORM.md` and `core/instructions/mode-<mode>.md` and follow them
   - Write a complete self-contained `output.html`, then run `node core/build/check-html.mjs output.html` and fix any reported error
3. Add detection for the tool to the `cmdInit` function in `bin/cli.mjs`
4. Open a PR

The adapter is always thin — it only tells the tool *where to find the instructions*. All logic lives in `core/`.
