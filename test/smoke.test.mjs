#!/usr/bin/env node

// Think-In-HTML smoke test — zero dependencies, Node stdlib only.
//
// Verifies that:
//   1. every committed examples/*.analysis.json validates and has sound meta,
//   2. each one builds into a genuinely self-contained HTML (no external refs,
//      no leftover template placeholders),
//   3. an invalid analysis is rejected (the validator actually guards).
//
// Run with:  npm test   (or:  node test/smoke.test.mjs)

import { readFileSync, readdirSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { buildHtml, validateAnalysis, KNOWN_BLOCKS } from '../core/build/inline.mjs';
import { checkSelfContained } from '../core/build/check-html.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const EXAMPLES = join(ROOT, 'examples');

const VALID_MODES = ['code', 'thinking', 'text'];
const VALID_SKINS = ['aurora', 'storybook', 'blueprint', 'terminal'];

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    console.log(`  ✗ ${name}\n      ${e.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

// ── 1 + 2: every example validates, has sound meta, and builds self-contained ──
const analysisFiles = readdirSync(EXAMPLES).filter(f => f.endsWith('.analysis.json'));
assert(analysisFiles.length > 0, 'no examples/*.analysis.json found to test');

console.log(`Examples (${analysisFiles.length}):`);
for (const file of analysisFiles) {
  const analysis = JSON.parse(readFileSync(join(EXAMPLES, file), 'utf-8'));

  check(`${file} — schema valid`, () => {
    validateAnalysis(analysis); // structural: schemaVersion, blocks, known types

    const m = analysis.meta || {};
    for (const key of ['title', 'mode', 'source', 'generatedAt']) {
      assert(typeof m[key] === 'string' && m[key].length > 0, `meta.${key} missing or empty`);
    }
    assert(VALID_MODES.includes(m.mode), `meta.mode "${m.mode}" not in ${VALID_MODES.join('|')}`);
    if (m.skin !== undefined) {
      assert(VALID_SKINS.includes(m.skin), `meta.skin "${m.skin}" not in ${VALID_SKINS.join('|')}`);
    }
  });

  check(`${file} — builds self-contained HTML`, () => {
    const html = buildHtml(analysis);

    // Placeholders must all be substituted.
    for (const token of ['{{STYLES}}', '{{APP_JS}}', '{{ANALYSIS_JSON}}']) {
      assert(!html.includes(token), `unsubstituted placeholder ${token} left in output`);
    }
    // No external network dependencies — the artifact must work offline.
    const external = html.match(/(?:src|href)\s*=\s*["']https?:\/\/[^"']+/gi) || [];
    // Attribution links in the footer are intentional and safe (they're <a href>,
    // not resource loads); allow github.com links, reject everything else.
    const badRefs = external.filter(ref => !/github\.com/i.test(ref));
    assert(badRefs.length === 0, `external resource reference(s) found: ${badRefs.join(', ')}`);
    assert(!/<link\s+[^>]*rel=["']?stylesheet/i.test(html), 'external stylesheet <link> found');
  });
}

// ── 2b: at least one example exercises a bespoke `design` theme, and it stays self-contained ──
check('a bespoke design theme builds self-contained', () => {
  const withDesign = analysisFiles
    .map(f => JSON.parse(readFileSync(join(EXAMPLES, f), 'utf-8')))
    .find(a => a.design && typeof a.design === 'object');
  assert(withDesign, 'no example carries a `design` theme to exercise the feature');
  assert(withDesign.design.vars && typeof withDesign.design.vars === 'object', 'design.vars should be an object');

  const html = buildHtml(withDesign);
  for (const token of ['{{STYLES}}', '{{APP_JS}}', '{{ANALYSIS_JSON}}']) {
    assert(!html.includes(token), `unsubstituted placeholder ${token} left in output`);
  }
  const external = (html.match(/(?:src|href)\s*=\s*["']https?:\/\/[^"']+/gi) || [])
    .filter(ref => !/github\.com/i.test(ref));
  assert(external.length === 0, `design theme introduced external reference(s): ${external.join(', ')}`);
});

// ── 2c: malformed `design` shapes are rejected ──
check('rejects non-object design', () => {
  let threw = false;
  try { validateAnalysis({ schemaVersion: 2, meta: {}, blocks: [{ type: 'hook' }], design: 'nope' }); }
  catch { threw = true; }
  assert(threw, 'accepted a string design');
});
check('rejects non-string design.css', () => {
  let threw = false;
  try { validateAnalysis({ schemaVersion: 2, meta: {}, blocks: [{ type: 'hook' }], design: { css: 42 } }); }
  catch { threw = true; }
  assert(threw, 'accepted a numeric design.css');
});

// ── 2d: freeform mode — every committed examples/*.freeform.html is self-contained ──
const freeformFiles = readdirSync(EXAMPLES).filter(f => f.endsWith('.freeform.html'));
if (freeformFiles.length > 0) {
  console.log(`Freeform examples (${freeformFiles.length}):`);
  for (const file of freeformFiles) {
    check(`${file} — self-contained`, () => {
      const html = readFileSync(join(EXAMPLES, file), 'utf-8');
      const { ok, errors } = checkSelfContained(html);
      assert(ok, `not self-contained: ${errors.join('; ')}`);
    });
  }
}

// ── 2e: the self-contained checker actually rejects external references ──
console.log('Freeform validator guards:');
check('accepts a minimal self-contained doc', () => {
  const html = '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'"></head><body><style>.a{color:red}</style><script>1;</script></body></html>';
  assert(checkSelfContained(html).ok, 'rejected a valid self-contained doc');
});
check('rejects external <script src>', () => {
  const html = '<!doctype html><html><body><script src="https://cdn.example.com/x.js"></script></body></html>';
  assert(!checkSelfContained(html).ok, 'accepted an external script');
});
check('rejects external stylesheet <link>', () => {
  const html = '<!doctype html><html><head><link rel="stylesheet" href="https://cdn.example.com/x.css"></head></html>';
  assert(!checkSelfContained(html).ok, 'accepted an external stylesheet');
});
check('rejects remote CSS url()', () => {
  const html = '<!doctype html><html><head><style>.a{background:url(https://evil.test/x.png)}</style></head></html>';
  assert(!checkSelfContained(html).ok, 'accepted a remote CSS url()');
});
check('allows an <a href> hyperlink (navigation, not a resource load)', () => {
  const html = '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'"></head><body><a href="https://github.com/x">link</a></body></html>';
  assert(checkSelfContained(html).ok, 'wrongly rejected an <a href> hyperlink');
});

// ── 3: negative test — the validator must reject bad input ──
console.log('Validator guards:');
check('rejects wrong schemaVersion', () => {
  let threw = false;
  try { validateAnalysis({ schemaVersion: 1, meta: {}, blocks: [{ type: 'hook' }] }); }
  catch { threw = true; }
  assert(threw, 'accepted schemaVersion 1');
});
check('rejects unknown block type', () => {
  let threw = false;
  try { validateAnalysis({ schemaVersion: 2, meta: {}, blocks: [{ type: 'not-a-real-block' }] }); }
  catch { threw = true; }
  assert(threw, 'accepted an unknown block type');
});
check('rejects empty blocks', () => {
  let threw = false;
  try { validateAnalysis({ schemaVersion: 2, meta: {}, blocks: [] }); }
  catch { threw = true; }
  assert(threw, 'accepted empty blocks array');
});
check('KNOWN_BLOCKS is non-empty', () => {
  assert(Array.isArray(KNOWN_BLOCKS) && KNOWN_BLOCKS.length > 0, 'KNOWN_BLOCKS empty');
});

// ── Summary ──
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
