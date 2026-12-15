# props-docs

Objective: every exported component of `@kapiuara/ui` has a props table (name, type, required, default, description) visible in the demo, generated from the TypeScript source so it never drifts. Branch `feat/props-docs`, single PR, runner vitest (`pnpm --filter @kapiuara/ui test`).

## Specs

- S1 User request (verbatim, from the pending list): "Documentación de props por componente: por ahora hay que leer el demo y el JSDoc." The fix is a generated props reference, not hand-written tables.
- S2 Extraction from the TS source with the `typescript` devDependency already in the repo (no new dependency): for each exported `Kapiuara*` component, its props type resolved (including `Omit<HTMLAttributes…>` intersections reduced to the component's own props; native passthrough summarized in one line, not every DOM attribute), each prop's type text, optional/required, `@default` or destructuring default, JSDoc description, `@deprecated`.
- S3 Pure extraction logic in `scripts/propsDoc.mjs` (or `.ts` if the tooling allows), tested with vitest against small in-memory fixtures; the demo consumes it through a Vite virtual module at dev/build time, so nothing generated is committed.
- S4 Demo: a "Referencia de props" view in the catalog with a component picker (search) and the props table, deep-linkable by hash; the existing demo pages are unchanged except an optional link to the reference.
- S5 Docs: README section pointing to the reference and explaining that JSDoc on props is the source; CLAUDE.md convention: every public prop carries a JSDoc line (`@default` when the default is not obvious from destructuring).
- S6 `pnpm check`, `pnpm build`, `pnpm --filter @kapiuara/ui build:demo` green from the repo root.

## Tasks

- [x] T1 extractor + tests (S2, S3) — route: delegated writer (parallel with visual-regression)
- [x] T2 demo reference view + virtual module (S4)
- [x] T3 docs (S5) and checks (S6)

## Log

- L1 (2026-10-21) User: "hace toodo essto" over the pending list: "Comparación de capturas en el CI (Playwright) … Documentación de props por componente: por ahora hay que leer el demo y el JSDoc. … Pendientes chicos de KapiuaraTree".
- L2 (2026-10-21) T1: RED observed first (`scripts/propsDoc.test.mjs` failing: module missing, then 7/7 failing on empty output and 2 on new assertions for function-type unions and context exclusion); GREEN 7/7. `scripts/propsDoc.mjs` uses the TypeScript compiler API: exported `Kapiuara*` values with call signatures (React contexts excluded), props merged across union members and overload signatures, native props (declared under node_modules) summarized as `{ count, sources }` with the element-specific interface first. Finding: TypeScript does not attach JSDoc to members of a single-line type literal, so fixtures use multi-line literals. Real source: 94 components extracted in ~2.7 s.
- L3 (2026-10-21) T2: `scripts/vitePropsDoc.mjs` serves `virtual:kapiuara-props-doc` (typed by `scripts/vitePropsDoc.d.mts` and `demo/propsDoc.d.ts`); new catalog group "Referencia" → "Referencia de props" (`#/referencia/props/<Componente>`), lazy-loaded (`PropsReferenceDemo` chunk 152 kB, main chunk +2 kB; the >500 kB warning on the main chunk already existed). Picker is a searchable `KapiuaraSelect` grouped by folder; table: Prop, Tipo, Requerida, Por defecto, Descripción, plus the native passthrough line. Checked: typecheck green, eslint no new warnings, `build:demo` built in ~1.4 s, headless Chrome on `vite preview` renders `#/referencia/props/KapiuaraSelect` with its table. Existing demo pages unchanged.
- L4 (2026-10-21) T3: README section "Referencia de props" + convention line, CHANGELOG entry, CLAUDE.md convention (JSDoc on every public prop, `@default` when not obvious, multi-line types). Modest JSDoc added where the reference showed gaps: `KapiuaraRootProps` (`className`/`style`/`id`, used by many portaled components), `KapiuaraSelect` (base props + component description) and `KapiuaraTable` (14 props); no behavior changes. Checks from the repo root: `pnpm check` exit 0 (ui 151 files / 1487 tests, access 40 tests; 3 pre-existing lint warnings), `pnpm build` exit 0, `pnpm --filter @kapiuara/ui build:demo` exit 0 (built in ~2.7 s, `PropsReferenceDemo` chunk 156 kB). Remaining undocumented props (e.g. `children`, `ref`, several `labels`) show "Sin descripción (falta JSDoc)" in the view as a visible backlog.
