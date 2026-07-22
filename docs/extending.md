# Extending Think-In-HTML

There are three clean extension points. Each stays in its lane, so you rarely need
to touch more than one:

1. **Add a tool adapter** — support a new AI coding tool. One thin file.
2. **Add a mode** — support a new *kind* of input (code, thinking, text, …).
3. **Add a block type** — give the AI a new teaching primitive.

---

## 1. Add a tool adapter

An adapter only tells a host tool *where to find the instructions*. All logic lives in
`core/`, so adapters are declarative and thin. See
[`adapters/README.md`](../adapters/README.md) for the full walkthrough. In short:

1. Create `adapters/<tool>/` with a reference copy of the adapter.
2. The adapter instructs the tool to:
   - read `core/instructions/FREEFORM.md` and `core/instructions/mode-<mode>.md` and follow them,
   - write a complete self-contained `output.html`,
   - run `node core/build/check-html.mjs output.html` and fix any reported error.
3. Add detection for the tool to the `cmdInit` function in
   [`bin/cli.mjs`](../bin/cli.mjs).
4. Open a PR.

---

## 2. Add a mode

A mode is guidance for approaching a new input type. The renderer and schema are
mode-agnostic — a mode is purely instructional.

1. Add the mode name to the `meta.mode` enum in
   [`core/schema/analysis.schema.json`](../core/schema/analysis.schema.json).
2. Write `core/instructions/mode-<name>.md` following the shape of the existing
   `mode-code.md` — how to read this input type, what to emphasize, which blocks
   tend to fit.
3. If the CLI's `instructions` command hard-codes the mode list, add the new mode
   there in [`bin/cli.mjs`](../bin/cli.mjs).
4. Optionally mention the mode in the README modes table.

No renderer changes are needed — modes reuse the same blocks.

---

## 3. Add a block type

Blocks are the teaching primitives the AI composes. Adding one touches three files
in `core/`:

1. **Schema** — add the type to the `blocks.items.properties.type` enum in
   [`core/schema/analysis.schema.json`](../core/schema/analysis.schema.json), and
   add any new fields it needs (with `description` tags noting which block they
   belong to, matching the existing style).
2. **Renderer** — add a `R.<type>` function in
   [`core/template/app.js`](../core/template/app.js). The renderers live in the
   `R` object (see `R.hook`, `R.analogy`, … around line 107). The dispatcher in
   `render()` looks up `R[b.type]` for each block, so registering the function is
   all the wiring required.

   > **Security requirement:** the analysis JSON contains untrusted source code
   > and prose. Escape everything you inject into the DOM — use the existing
   > escaping helper / `textContent`, never `innerHTML` with raw analysis data. A
   > snippet containing `<script>` or `onerror=` must never execute when the
   > artifact is opened. This is launch-blocking.
3. **Styles** — add any block-specific CSS to
   [`core/template/styles.css`](../core/template/styles.css), reusing the design
   tokens (CSS custom properties) at the top rather than hardcoding colors, so the
   block themes correctly across all skins.
4. **Instructions** — document the new block in the block table in
   [`core/instructions/ANALYZE.md`](../core/instructions/ANALYZE.md) so the AI
   knows when and how to use it.

### Test your change

Build a sample and open it — the build validates against the schema and the shell
should render with no console errors:

```bash
node core/build/inline.mjs examples/how-think-in-html-works.analysis.json -o /tmp/test.html
```

Then open `/tmp/test.html` in a browser and confirm your block renders in both the
Beginner and Technical audience states, and across skins.
