#!/usr/bin/env node

// Think-In-HTML CLI
//   think-in-html instructions [mode] [--blocks]   print the generation instructions
//   think-in-html check <output.html>              verify a freeform output is self-contained
//   think-in-html build <analysis.json> [-o file]   build HTML from analysis JSON (--blocks mode)
//   think-in-html init                              wire the AI adapter into the current project
//   think-in-html --help | --version
//
// Zero npm dependencies — Node stdlib only.

import { readFileSync, writeFileSync, existsSync, mkdirSync, appendFileSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { inlineToFile } from '../core/build/inline.mjs';
import { checkSelfContained } from '../core/build/check-html.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = resolve(__dirname, '..');
const CORE = resolve(PKG_ROOT, 'core');

function version() {
  try {
    return JSON.parse(readFileSync(resolve(PKG_ROOT, 'package.json'), 'utf-8')).version;
  } catch { return '0.0.0'; }
}

const HELP = `Think-In-HTML — turn code, thinking, or text into one bespoke interactive HTML lesson

Usage:
  think-in-html instructions [code|thinking|text] [--blocks]  Print generation instructions
  think-in-html check <output.html>                            Verify a file is self-contained
  think-in-html build <analysis.json> [-o output.html]         Build HTML from JSON (--blocks mode)
  think-in-html init                                            Wire the AI adapter into this project
  think-in-html --help                                          Show this help
  think-in-html --version                                       Show the version

Typical flow — Freeform (default): the AI authors a complete, bespoke HTML page.
  1. think-in-html instructions code     # AI reads FREEFORM.md + input-type guidance
  2. (AI writes a self-contained output.html directly)
  3. think-in-html check output.html     # verify it's self-contained; fix + re-check on error

Legacy flow — Blocks (schema-validated teaching blocks + preset skins):
  1. think-in-html instructions code --blocks
  2. (AI writes analysis.json)
  3. think-in-html build analysis.json -o output.html
`;

// ── build ──
function cmdBuild(args) {
  if (!args.length) { console.error('Usage: think-in-html build <analysis.json> [-o output.html]'); process.exit(1); }
  const analysisPath = args[0];
  const oi = args.indexOf('-o');
  const outputPath = oi !== -1 ? args[oi + 1] : 'output.html';
  if (!outputPath) { console.error('Usage: think-in-html build <analysis.json> [-o output.html]'); process.exit(1); }
  try {
    const out = inlineToFile(analysisPath, outputPath);
    console.log(`Generated: ${out}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

// ── instructions ──
function cmdInstructions(args) {
  const useBlocks = args.includes('--blocks');
  const positional = args.filter(a => a !== '--blocks');
  const mode = (positional[0] || 'code').toLowerCase();
  const modes = ['code', 'thinking', 'text'];
  if (modes.indexOf(mode) === -1) {
    console.error(`Unknown mode "${mode}". Use one of: ${modes.join(', ')}`);
    process.exit(1);
  }
  const modeDoc = readFileSync(resolve(CORE, 'instructions', `mode-${mode}.md`), 'utf-8');

  if (useBlocks) {
    const analyze = readFileSync(resolve(CORE, 'instructions', 'ANALYZE.md'), 'utf-8');
    const schema = readFileSync(resolve(CORE, 'schema', 'analysis.schema.json'), 'utf-8');
    process.stdout.write(
      analyze + '\n\n---\n\n' + modeDoc +
      '\n\n---\n\n## Schema (core/schema/analysis.schema.json)\n\n```json\n' + schema + '\n```\n'
    );
    return;
  }

  // Default: freeform — the AI authors the whole page. mode-*.md still gives
  // input-type guidance (what to look for in code vs. a thinking transcript vs. text).
  const freeform = readFileSync(resolve(CORE, 'instructions', 'FREEFORM.md'), 'utf-8');
  process.stdout.write(
    freeform + `\n\n---\n\n## Input-type guidance (${mode})\n\n` + modeDoc + '\n'
  );
}

// ── check ──
function cmdCheck(args) {
  if (!args.length) { console.error('Usage: think-in-html check <output.html>'); process.exit(1); }
  const file = args[0];
  let html;
  try {
    html = readFileSync(resolve(file), 'utf-8');
  } catch (e) {
    console.error(`Cannot read ${file}: ${e.message}`);
    process.exit(1);
  }
  const { ok, errors, warnings } = checkSelfContained(html);
  warnings.forEach(w => console.warn(`  ! ${w}`));
  if (ok) {
    console.log(`✓ ${file} is self-contained (${Math.round(html.length / 1024)} KB).`);
    process.exit(0);
  }
  console.error(`✗ ${file} is NOT self-contained:`);
  errors.forEach(e => console.error(`  - ${e}`));
  process.exit(1);
}

// ── init ──
const CLAUDE_ADAPTER = `# /think-in-html

Generate a bespoke, interactive HTML explainer from code, an AI thinking transcript, or
text — a different design and a different working interactive model every time. The
output is one self-contained \`.html\` file.

## Arguments
$ARGUMENTS — target file/folder to explain. Optional \`--mode code|thinking|text\` (default
code). Optional \`--blocks\` to use the legacy templated engine instead.

## Default flow — Freeform (author the whole page)
1. Run \`npx think-in-html instructions <mode>\` and follow \`FREEFORM.md\` exactly: read the
   target's real logic, pick the one mechanic to make tangible, choose a bespoke design
   from the domain, and write a complete self-contained \`output.html\` (inline CSS/JS, the
   CSP meta tag, no external resources).
2. Verify: \`npx think-in-html check output.html\`. Fix any reported error and re-check.
3. Tell the user where the file is and what the interactive centerpiece lets them do.

## Legacy flow — Blocks (\`--blocks\`)
1. Run \`npx think-in-html instructions <mode> --blocks\` and follow it exactly.
2. Compose an ordered list of teaching blocks; write valid JSON to \`analysis.json\`
   (schemaVersion 2).
3. Run \`npx think-in-html build analysis.json -o output.html\`.
4. Tell the user where the output is, and that they can switch skins in the top-right.
`;

const CURSOR_ADAPTER = `---
description: Generate a bespoke interactive HTML explainer from code, thinking, or text — a different design and interactive model every time. Use when asked to explain code visually or create an interactive walkthrough.
alwaysApply: false
---

# Think-In-HTML

Default — Freeform (author the whole page):
1. Run \`npx think-in-html instructions code\` (or \`thinking\` / \`text\`) and follow
   \`FREEFORM.md\`: real logic, one tangible mechanic, a bespoke design, one self-contained
   \`output.html\`.
2. Verify with \`npx think-in-html check output.html\`; fix and re-check on error.
3. Tell the user where the output is.

Legacy — Blocks (\`--blocks\`, only if asked for the templated engine):
1. Run \`npx think-in-html instructions code --blocks\` and follow it.
2. Compose teaching blocks; write valid JSON to \`analysis.json\`.
3. Run \`npx think-in-html build analysis.json -o output.html\`.
`;

const CODEX_ADAPTER = `
### Think-In-HTML

Default — Freeform (author the whole page, a different design + interactive model
every time):
1. Run \`npx think-in-html instructions code\` (or \`thinking\` / \`text\`) and follow
   \`FREEFORM.md\`.
2. Write one self-contained \`output.html\` with the real subject's logic driving an
   interactive centerpiece.
3. Verify with \`npx think-in-html check output.html\`; fix and re-check on error.

Legacy — Blocks (\`--blocks\`, only if asked for the templated engine):
1. Run \`npx think-in-html instructions code --blocks\` and follow it.
2. Compose teaching blocks and write valid JSON to \`analysis.json\`.
3. Run \`npx think-in-html build analysis.json -o output.html\`.
`;

function writeFileSafe(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, 'utf-8');
}

function cmdInit() {
  const cwd = process.cwd();
  let installed = false;
  console.log(`Wiring Think-In-HTML into: ${cwd}\n`);

  if (existsSync(join(cwd, '.claude'))) {
    writeFileSafe(join(cwd, '.claude', 'commands', 'think-in-html.md'), CLAUDE_ADAPTER);
    console.log('  ✓ Claude Code: .claude/commands/think-in-html.md');
    installed = true;
  }
  if (existsSync(join(cwd, '.cursor'))) {
    writeFileSafe(join(cwd, '.cursor', 'rules', 'think-in-html.mdc'), CURSOR_ADAPTER);
    console.log('  ✓ Cursor: .cursor/rules/think-in-html.mdc');
    installed = true;
  }
  if (existsSync(join(cwd, 'AGENTS.md'))) {
    appendFileSync(join(cwd, 'AGENTS.md'), CODEX_ADAPTER, 'utf-8');
    console.log('  ✓ Codex: appended to AGENTS.md');
    installed = true;
  }
  if (!installed) {
    writeFileSafe(join(cwd, '.claude', 'commands', 'think-in-html.md'), CLAUDE_ADAPTER);
    console.log('  ✓ Claude Code (default): .claude/commands/think-in-html.md');
    console.log('  (No tool detected — installed the Claude Code adapter by default)');
  }

  console.log('\nDone! Ask your AI tool to "use think-in-html to explain <file>".');
  console.log('The adapter runs `npx think-in-html` under the hood — no files copied into your repo.');
}

// ── router ──
const argv = process.argv.slice(2);
const cmd = argv[0];

if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') {
  process.stdout.write(HELP);
} else if (cmd === '--version' || cmd === '-v') {
  console.log(version());
} else if (cmd === 'build') {
  cmdBuild(argv.slice(1));
} else if (cmd === 'check') {
  cmdCheck(argv.slice(1));
} else if (cmd === 'init') {
  cmdInit();
} else if (cmd === 'instructions') {
  cmdInstructions(argv.slice(1));
} else {
  console.error(`Unknown command: ${cmd}\n`);
  process.stdout.write(HELP);
  process.exit(1);
}
