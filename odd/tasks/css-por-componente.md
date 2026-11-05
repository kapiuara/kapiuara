Objective: opt-in per-component CSS so an app downloads only the styles of the components it imports; `styles.css` and the default behavior stay byte-identical. Plus written, test-enforced rules for where CSS lives.
Branch: feat/css-por-componente · Delivery: single PR · Runner: vitest (`pnpm check`), build check, gestion before/after (bytes + screenshots).

## Specs

- S1 (L1, L2): "dale fiajte eso" — per-component CSS: the build emits `dist/css/base.css` (tokens, reset, motion gate, primitives, shared base) and one CSS file per co-located stylesheet, each processed by the same Vite pipeline as `kapi.css`. Each dist module imports its own CSS through the package subpath import `#kapi-css/*`, which resolves to the real file only under the `kapi-css` condition and to an empty file by default.
- S2: opt-in, no change by default: an app without the condition gets exactly the same JS behavior and the same CSS bytes as today; `styles.css` and `styles.layered.css` do not change.
- S3 (L3): "de paso deifni reglas" — written rules (CLAUDE.md, README) on where CSS lives and why, each enforced by a test or a build check: co-located CSS has no `@import`/`url()`; every co-located file is imported by a module; every dist module with CSS carries its import and the file exists; the base has a size ceiling (new component styles go co-located, not in `kapi.css`).
- S4: evidence in gestion: CSS size with and without the condition, and pixel-identical screenshots of the same states in both modes.

## Tasks

- T1 S1 S2 inline — `vite.css.config.ts` + `scripts/cssModules.mjs` (pure, tested; tests written together with the module, no separate RED) + `scripts/srcCss.mjs` + `scripts/css-modules.mjs` (post-build, fails on a missing piece); package.json `imports` + `./base.css` export + build — done (commit 2).
- T2 S3 inline — rule tests `src/styles/cssRules.test.ts` (RED observed: 6 real misses) + fixes (checkbox states → `inputs/checkControl.css`; imports in KapiCalendar/Grid, KapiAlert, KapiShell, KapiPageHeader, KapiTable) — done (commit 1); CLAUDE.md + README + CHANGELOG — done (commit 2).
- T3 S4 inline — done: see L4–L6.

## Log

- L1 (2026-11-05) "dale fiajte eso" (answer to: «Lo que queda es el CSS por componente … como una entrada nueva y opcional, sin tocar `styles.css`.»)
- L2 Measured potential (esbuild-minified gz): all lib CSS 29.2 KB; base only 9.7 KB; base + the 18 co-located files gestion uses 19.3 KB → about −10 KB (−34%) for gestion.
- L3 (2026-11-05) "de paso deifni reglas"
- L4 Design correction: the base cannot travel with the barrel (a re-export-only barrel is dropped with its imports; first opt-in build had no tokens). Base is an explicit export `@kapiuara/ui/base.css`.
- L5 Evidence (gestion, Vite build): default mode CSS byte-identical to main before the checkbox move (sha 20e37fd9…), JS identical except the sourcemap comment; after the move, main vs branch default 30/30 identical screenshots. Opt-in: 33.92 → 24.03 KB gz (Vite figure), 30/30 identical screenshots default vs opt-in (desktop 1366 + mobile 390; page, selects, page size, row menu, columns, header menu, modal, empty state, hover, focus, dark ×3). One focus state differed once and also differed A-vs-A: capture noise.
- L6 esbuild includes every sheet reachable through the barrel even when it drops the JS: opt-in saves nothing there (documented). Gate 3214 green; visual 350/350. S2 deviation (accepted as a fix): styles.css moves the checkbox block (3 rules) earlier.
