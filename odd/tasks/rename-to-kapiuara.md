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

- [x] **T1 — Renombre mecánico `capy` → `kapiuara`.** HECHO (commit `5b14384`). `pnpm rename-brand kapiuara`
      (lógica en `packages/ui/scripts/renameBrand.mjs`, testeada). Después
      `pnpm install` + `pnpm -r format` + `CI=true pnpm check`.
      Ruta: inline (una invocación de script testeado + gate).
- [x] **T2 — Revisión a mano de los textos que hablan del nombre.** HECHO (commit `5b14384`). El script
      reemplaza las tres capitalizaciones en todo archivo versionado, así que
      destruye las menciones *históricas* a `capy` en `BRANDING.md` y `CLAUDE.md`,
      que existen justamente para explicar por qué se dejó ese nombre. Hay que
      restaurarlas a mano.
      Ruta: inline (2 archivos de documentación, ya entendidos).
- [x] **T3 — Baja del nombre "Suave".** HECHO: identificadores en `fd5da17`, prosa en el commit de cierre. Clase raíz, nombre del CSS, helper de
      tests, hook de raíz y documentación.
      Ruta: writer delegado (toca varios archivos no triviales, incluidos scripts
      de build que referencian el nombre del CSS por ruta).
- [x] **T4 — Regresión visual.** HECHO. Las baselines dependen de la clase raíz, así que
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

### T1 — renombre mecánico (commit `5b14384`)

16.377 reemplazos en 502 archivos, 207 archivos renombrados. Gate verde:
**198 archivos de test, 2014 tests**, eslint sin salida, prettier y typecheck limpios.
`CI=true pnpm build` y `build:demo` verdes.

**Dos cosas que el renombre dejó al descubierto, y valen más que el renombre:**

1. **Un `@ts-expect-error` frágil al reflow.** `KapiuaraSelect.types.test.tsx` tenía el
   directivo sobre un JSX que entraba en una línea con el nombre viejo. `kapiuara` es 4
   caracteres más largo, prettier partió la línea en cuatro, y el directivo quedó
   cubriendo una línea sin error (`TS2578: Unused '@ts-expect-error' directive`) mientras
   el error real se escapaba de su alcance (`TS2322` en la prop `loadOptions`). Esto es
   exactamente lo que avisa `CLAUDE.md` con "otro largo de nombre reacomoda líneas".
   Arreglo: el directivo va pegado a la prop que falla, no al elemento. **Verificado por
   mutación:** quitándolo, `tsc` vuelve a fallar con el `TS2322` que el test quiere atrapar.

2. **El script corrompe substrings.** `renameBrand` no respeta límites de palabra, así que
   convirtió `capybara` en `kapiuarabara` y **rompió las URLs de las fuentes** de
   `BRANDING.md` (`wiktionary.com/wiki/capybara`, `wikipedia.org/wiki/Capybara`).
   `THIRD_PARTY` en `renameBrand.mjs` solo cubre `Capy.ai` y `HappyCapy`. Restaurado a
   mano y documentado en `CLAUDE.md`: después de renombrar, buscar la marca nueva pegada
   a otras letras.

### T2 — textos históricos (commit `5b14384`)

El script reescribió las menciones *históricas* a `capy` en `BRANDING.md` y `CLAUDE.md`,
que existen justamente para explicar por qué se descartó ese nombre, y las dejó diciendo
cosas falsas ("`kapiuara` no sirve como marca definitiva: choca con Capy.ai"). Restauradas
a mano. El test repo-wide de capitalización solo vigila la marca **actual**, así que
escribir `capy` como historia no lo pone en rojo (verificado: 7 tests verdes).

### T3 — identificadores de "Suave" (commit `fd5da17`)

1181 reemplazos en 161 archivos. Gate verde y build verde.

**La API pública NO cambia:** las entradas siguen siendo `@kapiuara/ui/styles.css` y
`/styles.layered.css`; solo cambia el nombre del archivo emitido en `dist`.
**Sí es breaking la clase raíz:** `.kapiuara-suave` → `.kapiuara`.

**Dos cosas que un reemplazo por patrón no agarra y rompieron el build:**

1. **Renombrar el símbolo no renombra el archivo.** `renderSuave` → `renderKapiuara`
   reescribió 193 rutas de import, pero el archivo seguía siendo `renderSuave.tsx`:
   `TS2307: Cannot find module '../../test/renderKapiuara'` en todos los tests.
2. **`vite.config.ts` tenía `cssFileName: "suave"` como palabra suelta**, sin extensión,
   así que ningún patrón con `suave.css` la encontraba. Vite seguía emitiendo
   `dist/suave.css` y `layer-css.mjs` fallaba con `ENOENT` buscando `dist/kapiuara.css`.
   El build pasa recién con eso corregido.

### Bloqueo de entrega (no de código)

El repo se transfirió a `kapiuara/kapiuara` y el remote local ya apunta ahí, pero
**no se puede pushear con el PAT actual**: un PAT fine-grained está acotado a un único
propietario de recursos y este se emitió para la cuenta personal, así que es ciego a la
organización. Evidencia: `GET /orgs/kapiuara` → 403, `GET /user/orgs` → lista vacía,
`git ls-remote` → `403 Write access to repository not granted`. Hace falta un token nuevo
con la organización como *resource owner*, o que el push lo haga una sesión con acceso.

### T3 — prosa de "Suave" (writer delegado)

52 sitios en 53 archivos. Ruta: writer delegado, porque reescribir 83 menciones en
comentarios y JSDoc pide criterio frase por frase, no un patrón.

**Dos juicios del writer que valen registrar:**

- **No tocó las 12 líneas donde `suave` es el adjetivo español** ("fondo suave", "scroll
  suave", "sombra suave", "filas suaves"). Correcto: no son la marca. Un reemplazo global
  las habría destruido.
- **Avisó de tres frases que quedaban huérfanas** y tenía razón: `(valores exactos de
  Suave)` → `(valores exactos)` pierde el referente. Restaurado como `(valores exactos del
  diseño portado)`, que es lo que nombra el encabezado del archivo ("Portado tal cual de
  ucugestionfront").

`renameBrand.test.mjs`: el fixture pasó de `.${lower}-suave{` a `.${lower}{`. Sigue
probando lo mismo —dos apariciones de la marca en selector + token, `count` 5— y la forma
"marca + sufijo" la cubre `--${lower}-primary`. 7 tests verdes.

Queda a propósito `.v2-suave` en `odd-colors-badge-card.md`: nombra una clase anterior al
renombre y la frase dice justamente eso.

### T4 — regresión visual

**39 de 67 baselines cambiaron, y el motivo no era un bug.** Las diferencias eran del 1–2%
de los píxeles, no del 100%: los estilos se aplicaban bien. La causa es que **el demo
renderiza el nombre de la marca como texto** (24 menciones solo en `TypographyDemo`,
`KapiuaraTable` y compañía), y `kapiuara` es cuatro caracteres más largo que `capy`, así
que todo lo que lo muestre reflowea.

Regeneradas con `test:visual:update` **dentro de la imagen fijada**
(`mcr.microsoft.com/playwright:v1.63.0-noble` vía `visual/run.sh`), nunca con un Playwright
local. Verificación en limpio: **67 passed**.

### Verificación final (spot check del parent, no reportada por el writer)

- `CI=true pnpm check` → **198 archivos de test, 2014 tests**, eslint sin salida, prettier
  y typecheck limpios.
- `CI=true pnpm build` → verde, `"use client" verificado en dist (204 módulos)`.
- `CI=true pnpm --filter @kapiuara/ui build:demo` → verde.
- `CI=true pnpm --filter @kapiuara/ui test:visual` → **67 passed**.
