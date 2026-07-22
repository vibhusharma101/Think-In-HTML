# Claude Code Adapter

This is the reference copy of the Claude Code skill. The **working version** lives at `.claude/commands/think-in-html.md`.

## How it works

Claude Code loads skills from `.claude/commands/` in your project root. When a user types `/think-in-html`, Claude Code reads the skill file and follows its instructions.

## Installation

No npm package — clone the repo and let the CLI wire the adapter automatically:

```bash
git clone https://github.com/vibhusharma101/Think-In-HTML.git
node Think-In-HTML/bin/cli.mjs init
```

Or the curl one-liner (no manual clone step):

```bash
curl -fsSL https://raw.githubusercontent.com/vibhusharma101/Think-In-HTML/main/install.sh | bash
```

Either copies the engine into `think-in-html/core/` in your project and writes
`.claude/commands/think-in-html.md` pointing at it directly via `node` — nothing to install
globally.

## Usage

```
/think-in-html path/to/file.js
/think-in-html src/auth/ --mode code
/think-in-html thinking-log.txt --mode thinking
```
