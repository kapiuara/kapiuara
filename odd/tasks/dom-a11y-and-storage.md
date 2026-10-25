# Feature: DOM + a11y tests and namespaced storage (batch 1 of the full roadmap)

## Objective

Give `@kapiuara/ui` a DOM-level safety net (render, focus, ARIA, axe) before the larger refactors, and fix the storage-key collision between Suave apps on the same origin.

## Problem / why

- Only pure logic is tested; nothing covers rendering, focus return, ARIA wiring, portals or the ref contract. Review follow-ups pending: clear button path, `KapiuaraTableFilter` markup, `KapiuaraContextSlot` breakpoint wiring, toast `animationend`, `KapiuaraOfflineBanner` timers.
- localStorage keys are unprefixed (`v2_theme`, `v2_accent`, `v2_font`, `v2_motion`, `v2_tour_seen` in `useKapiuaraTheme.ts:24-27`, `tourLogic.ts:18`): two Suave apps on one origin share and overwrite each other's preferences.

## Scope / constraints

- Branch `test/dom-a11y-and-storage` from `main` (`c350e8d`).
- Test deps are devDependencies only (`@testing-library/react`, `@testing-library/user-event`, an axe runner such as `vitest-axe`/`axe-core`). Zero runtime deps.
- Storage change must migrate existing values (read legacy key once, write new key, remove legacy) so users keep their theme.

## Tasks

- [x] T1. Test infra — testing-library + user-event + axe matcher wired in vitest (jsdom already configured); a `renderSuave` helper that mounts inside `.kapiuara-suave`; CLAUDE.md "Flujo de trabajo" mentions DOM tests.
- [x] T2. DOM tests for the review follow-ups — KapiuaraInput clear, KapiuaraTableFilter, KapiuaraContextSlot breakpoint, toast exit (`animationend`), KapiuaraOfflineBanner (forceOffline / restored timer), KapiuaraInputGroup ids inside KapiuaraField.
- [x] T3. DOM + axe tests for core interactive components — KapiuaraButton, KapiuaraInput (+field), KapiuaraSelect (keyboard, aria-expanded/activedescendant), KapiuaraModal/KapiuaraOffcanvas (focus in, Escape, focus return), KapiuaraTabs, KapiuaraTable (sort, selection), KapiuaraMenuButton. Fix any real defect found (or record it for the a11y batch if it is large).
- [x] T4. Namespaced storage — configurable namespace (default `kapiuara`) → keys `kapiuara:theme`, `kapiuara:accent`, `kapiuara:font`, `kapiuara:motion`, `kapiuara:tour-seen`; `usePersistentState` keys namespaced the same way; one-time migration from `v2_*`; consumers can set their own namespace (e.g. a prop on the theme state/provider) so two apps on one origin don't collide. Tests RED→GREEN.

## Acceptance criteria

- `pnpm check` and `pnpm build` green from repo root.
- New DOM tests run in the normal `pnpm test`; axe reports no violations on the tested components (or each exception is justified in the test).
- Legacy `v2_*` values migrate on first read.

## Routes

All tasks delegated to one writer, sequential, one commit per task.

## Delivery

One PR from this branch. Merge is the user's call.

## Progress / evidence

- Branch created from `c350e8d`.
- T1 (delegated writer): devDeps `@testing-library/react@16.3.3`, `@testing-library/dom@10.4.2`, `@testing-library/user-event@14.6.7` (14.6.8 < 2 semanas), `@testing-library/jest-dom@7.0.1`, `axe-core@4.13.0` (4.14.0 justo 14 días; vitest-axe 0.1.0 sin mantener → matcher propio `toHaveNoViolations` en `src/test/axe.ts`). `vitest.setup.ts` (polyfills → matchers → cleanup), polyfills jsdom en `src/test/polyfills.ts` (dialog showModal/close + Escape→cancel, matchMedia controlable `setMediaMatches`, ResizeObserver, IntersectionObserver, scrollIntoView, AnimationEvent), `renderSuave` (+ `withTheme`). 6 tests de infra. `pnpm check` (ui): 808 tests verdes. Commit `a426bf1`.
- T2 (delegated writer): 27 tests DOM nuevos en 6 archivos (+2 de regresión en `KapiuaraSelect.test.tsx`) (`KapiuaraInput`, `KapiuaraTableFilter`, `KapiuaraInputGroup`, `KapiuaraContextSlot`, `KapiuaraToastContainer`, `KapiuaraOfflineBanner` `.test.tsx`). Shim `globalThis.jest` en `vitest.setup.ts`: sin él testing-library no detecta los fake timers de vitest y `user.*` se cuelga. **Defecto real** encontrado: en `KapiuaraSelect` el click con mouse en una opción no elegía nada (el mousedown del menú portaleado burbujea por el árbol de React hasta el wrapper y cierra el menú antes del click). RED: 2 tests en `KapiuaraSelect.test.tsx` (y el de columna de `KapiuaraTableFilter`) fallan; reproducido también en Chrome headless contra el demo buildeado (valor sin cambiar). GREEN: el wrapper ignora mousedowns que vienen del menú; Chrome headless elige "Ing. en Sistemas". Fix `d67d87b`. `pnpm check` (ui): 837 tests verdes. Commit `35633ac`.
- T3 (delegated writer): 41 tests DOM + axe nuevos (`KapiuaraButton` 5, `KapiuaraInput` +5 label/help/status, `KapiuaraSelect` +6 teclado/ARIA, `KapiuaraModal` 6, `KapiuaraOffcanvas` 4, `KapiuaraTabs` 5, `KapiuaraTable` 6, `KapiuaraMenuButton` 6) + 2 `it.todo`. Sin violaciones de axe (reglas apagadas sólo por jsdom: `color-contrast`, `region`). No apareció ningún defecto chico nuevo más allá del de T2 (el click con mouse de KapiuaraSelect). Gaps diferidos al batch de a11y (`it.todo`): KapiuaraTabs sin `tabpanel`/`aria-controls`; checkboxes de fila de KapiuaraTable todos con el mismo nombre ("Seleccionar fila"). KapiuaraButton no tiene prop `loading`: se testea el patrón `disabled` + `aria-busy`. `pnpm check` (ui): 880 verdes + 2 todo. Commit `095adab`.
- T4 (delegated writer): `hooks/storageLogic.ts` (`storageKey`, `migrateLegacy`, `readWithLegacy`, `defaultStorage`; todo con try/catch). Tema: `kapiuara:theme|accent|font|motion` (`themeStorageKeys(ns)`, constantes `THEME_KEY`… mantienen el nombre; no eran públicas), `useKapiuaraThemeState({ namespace })` y `KapiuaraShell storageNamespace`; migra `v2_*` en la primera lectura (la toma el primer namespace que la lee). Tour: `kapiuara:tour-seen` (`tourStorageKey(ns)`), las claves `*:tour-seen` heredan `v2_tour_seen`; `markSeen` ya acepta clave → sin prop nueva. `usePersistentState(key, init, { namespace })` → `ns:key`; sin namespace la clave no cambia. README con sección de namespace. RED: 14 tests fallando + `storageLogic` inexistente; GREEN: 26 tests nuevos. `pnpm check` raíz: ui 906 + 2 todo, access 23; `pnpm build` raíz exit 0.

## Next step

Native review / PR (user decision). Follow-up fuera de la superficie: excluir `src/test` en `tsconfig.build.json` (hoy `pnpm build` emite `dist/test/*.d.ts`).

## Review and closing (parent)

- `400a150` (parent, inline): `src/test` excluded from `tsconfig.build.json` (no `dist/test`), `TOUR_STORAGE_KEY`/`tourStorageKey` exported from feedback barrel.
- Native review (1 lens, reliability, consent granted) over `main..400a150`: **approved**, acknowledged (lineage `review-1dacee55367076bc`).
- Advisory WARNING fixed: changing `namespace` at runtime wrote the old namespace's values into the new keys. Fix: re-read on namespace change (reset-on-prop pattern). RED `expected 'dark' to be 'light'` → GREEN; root `pnpm check` exit 0 (ui 907 + 2 todo, access 23).
- Deferred to the a11y batch: `KapiuaraTabs` tabpanel/aria-controls; `KapiuaraTable` row checkboxes all named "Seleccionar fila".
- Known behavior: legacy `v2_*` keys were origin-wide; the first app that reads them migrates and deletes them.
