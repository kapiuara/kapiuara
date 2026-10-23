# Renombre de marca: `capy` → `kapiuara`, y baja del nombre "Suave"

**Objetivo:** adoptar la marca definitiva en todo el código y retirar el nombre
clave "Suave" del design system, que pasa a identificarse solo como
`@kapiuara/ui` (subdominio `ui.kapiuara.com`).

**Autorizado por Nico** el 2026-10-23: "te dije muchas veces que hay que
renombrarlo" + "Suave no se debe llamar, es ui, o sea ui.kapiuara, es simple".

**Rama:** `feat/rename-kapiuara` (desde `main` en `82bb52b`).

**Infra ya resuelta por el usuario:** organización `kapiuara` creada en GitHub y
repo transferido a `kapiuara/kapiuara`.

**TDD:** off (design system; el gate es `CI=true pnpm check`). Runner: vitest.

**Estrategia de entrega:** PR único con `size:exception`. Un renombre de marca es
atómico: no se puede partir en slices que compilen por separado, porque el scope
`@capy/*` y la clase raíz CSS aparecen en todos los paquetes a la vez. El dry-run
midió **16.377 reemplazos en 502 archivos y 207 archivos renombrados**, muy por
encima del presupuesto de ~400 líneas, y no hay corte cohesivo posible.

## Tareas

- [ ] **T1 — Renombre mecánico `capy` → `kapiuara`.** `pnpm rename-brand kapiuara`
      (lógica en `packages/ui/scripts/renameBrand.mjs`, testeada). Después
      `pnpm install` + `pnpm -r format` + `CI=true pnpm check`.
      Ruta: inline (una invocación de script testeado + gate).
- [ ] **T2 — Revisión a mano de los textos que hablan del nombre.** El script
      reemplaza las tres capitalizaciones en todo archivo versionado, así que
      destruye las menciones *históricas* a `capy` en `BRANDING.md` y `CLAUDE.md`,
      que existen justamente para explicar por qué se dejó ese nombre. Hay que
      restaurarlas a mano.
      Ruta: inline (2 archivos de documentación, ya entendidos).
- [ ] **T3 — Baja del nombre "Suave".** Clase raíz, nombre del CSS, helper de
      tests, hook de raíz y documentación.
      Ruta: writer delegado (toca varios archivos no triviales, incluidos scripts
      de build que referencian el nombre del CSS por ruta).
- [ ] **T4 — Regresión visual.** Las baselines dependen de la clase raíz, así que
      cambian con T3. Regenerar **solo dentro de la imagen fijada** de Playwright
      (`visual/run.sh`), nunca con un Playwright local, y commitear los PNG junto
      al cambio que mueve los píxeles.

## Límites declarados

- El renombre **cambia las claves de `localStorage`** (`capy:theme`, `capy:motion`
  → `kapiuara:*`): los usuarios pierden el tema y la preferencia de movimiento una
  vez. Es una consecuencia aceptada, documentada en `CLAUDE.md`.
- Los nombres de terceros (`Capy.ai`, `HappyCapy`) **no** se tocan: el script los
  preserva y los tests lo verifican.

## Evidencia

- (por tarea)
