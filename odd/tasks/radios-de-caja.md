# Radios de caja: sacar la casilla y el textarea del tier de controles

## Objetivo

Que un tema pueda poner los controles en pastilla **sin** volver círculo a la casilla ni lozenge al
textarea. Hoy la perilla `control` arrastra los seis pasos del tier, y eso es demasiado: una casilla
y un textarea son cajas, no controles con forma de píldora.

## Problema (medido, no supuesto)

Aplicando el tema de digesto (`{ control: "999px", surface: "18px", squircle: "50%" }`) sobre el
build de producción del demo, en Chromium:

- **La casilla se vuelve un círculo.** `--kapi-radius-xs` = 0.6 × 999 = **599,4px** sobre una caja de
  19px. Una casilla sin marcar y un radio sin marcar quedan idénticos. En `pantallas/tramites` son
  **11 casillas**: una tabla de selección múltiple que se lee como «elegí una».
- **El textarea se vuelve una pastilla.** Caja de 184×81 con `border-radius: 999px` → esquinas de
  40px comiéndose el área de texto.

Y no se puede arreglar desde afuera: `KapiShell` aplica `{ ...style, ...rootStyle }`, y al fijar
`control` el `rootStyle` **ya emite** `--kapi-radius-xs`, así que un override por el `style` del
Shell pierde. Sólo lo pisa un `!important` del host.

El tema de digesto es la evidencia de que esto no es un capricho: su tema de Mantine pone en
pastilla Button, ActionIcon, TextInput, Select, SegmentedControl, Pagination, Badge y Chip, y deja
**Checkbox y Textarea** en el `defaultRadius: 'md'` de 8px.

## Por qué

Un tema de marca que quiere controles en pastilla no está pidiendo casillas circulares. La afordancia
de la casilla (cuadrada = varias) contra la del radio (redondo = una) es información, no decoración.

## Alcance autorizado

- `@kapiuara/tokens`: un token nuevo, `--kapi-radius-box`, con su README y su espejo regenerado.
- `@kapiuara/ui`: la casilla y el textarea pasan a ese token; el tier de controles pierde
  `--kapi-radius-xs`; `KapiThemeRadii` suma la perilla `box`; el editor de temas del demo suma su
  control; README y CHANGELOG.
- El demo: los dos `demo-switch` (`railToggle`, `panelRightToggle`) pasan a `KapiCheckbox`.

Fuera de alcance: cambiar valores por defecto (nada se mueve un píxel sin tema), tocar
`--kapi-radius-pill`, y que `brandTheme` pueda fijar radios.

## Criterios de aceptación

1. Sin tema, **cero cambios visuales**: casilla 6px, textarea 10px, y el resto igual.
2. Con `{ control: "999px" }` y `box` sin fijar: casilla **6px**, textarea **10px**, el resto en
   pastilla. Medido en Chromium, no deducido.
3. Con `{ box: "999px" }`: casilla y textarea redondas (la perilla hace lo que dice).
4. Una perilla inválida o sin fijar no emite nada y su tier queda en el tema base.
5. `pnpm check` verde y `test:visual` sin baselines movidas (nada cambia sin tema).

## Checks aplicables

TDD: **apagado** (no hay configuración de TDD en el repo; se corren los checks funcionales de
siempre). Runner: `CI=true pnpm check` desde la raíz, y `CI=true pnpm --filter @kapiuara/ui
test:visual` para la regresión visual y el gate de accesibilidad.

## Tareas

- [x] T1 — `--kapi-radius-box` en `packages/tokens/tokens.css` (10px, sin override oscuro), README de
      tokens al día (147 → 148) y espejo regenerado con `pnpm --filter @kapiuara/tokens gen`.
- [x] T2 — `kapi.css`: la casilla sigue en `--kapi-radius-xs`; `textarea.kapi-input` pasa a
      `--kapi-radius-box`. Verificar que le gana a `.kapi-input--sm/--lg` por especificidad.
- [x] T3 — `themeDeriveLogic.ts`: `--kapi-radius-xs` sale de `CONTROL_RADII` y nace `BOX_RADII`
      (`--kapi-radius-xs` 0.6, `--kapi-radius-box` 1), con la perilla `box` en `KapiThemeRadii`.
- [x] T4 — `themeRadiiLogic.ts` y `useKapiTheme.ts`: la perilla nueva en las claves, el sanitizado y
      lo que se guarda en `kapi:radii`.
- [x] T5 — Editor de temas del demo: la tarjeta «Radios del tema» suma el control de cajas, y el
      JSON que exporta/importa lo incluye.
- [x] T6 — Demo: `railToggle` y `panelRightToggle` pasan a `KapiCheckbox`.
- [x] T7 — Tests: la lógica pura de los dos tiers nuevos, y el gate de superficie pública si hace
      falta.
- [x] T8 — README de `@kapiuara/ui` (la sección «Radios del tema») y CHANGELOG.
- [x] T9 — Verificación en Chromium de los tres criterios de arriba, `pnpm check` y `test:visual`.

## Evidencia

- T1: `58a2324`; tokens 25 tests verdes, README 147 -> 148 (luego 149), espejo regenerado (+3 lineas).
- T2: `textarea.kapi-input` declara `border-radius: var(--kapi-radius-box)`; no hay `@layer` ni wrapper en `kapi.css`, asi que (0,1,1) le gana a `.kapi-input--sm/--lg` (0,1,0). La casilla sigue en `--kapi-radius-xs`.
- T3/T4/T7: `BOX_RADII` + perilla `box` (`themeDeriveLogic.ts`, `themeRadiiLogic.ts`); `useKapiTheme.ts` no necesito cambios (usa sanitize/merge). Tests de derivacion, sanitizado, merge y combinacion de tiers. `publicApi.test.ts` sin cambios (ningun export con valor nuevo).
- T5: control «Cajas» (presets 0/6/10/16/999px) en `themeEditorLogic.ts` y `ThemeEditor.tsx`; export/import `radii.box`; tests de logica y de componente.
- T6: `railToggle` y `panelRightToggle` -> `KapiCheckbox`; `.demo-switch` borrada (clase y regla).
- T8: README «Radios del tema» y CHANGELOG «Sin publicar» (0.9.0 ya esta taggeada).
- `CI=true pnpm check` verde: tokens 3 archivos/25 tests, access 5/40, ui 242/2579.
- Correccion de diseno (coordinador): `--kapi-radius-xs` vuelve a `CONTROL_RADII` (15 de sus 16 usos son chrome generico); la casilla usa el token propio `--kapi-radius-check` (6px) en `BOX_RADII` junto a `--kapi-radius-box`. Tokens 147 -> 149. CHANGELOG bajo «No publicado». `PersonaDetailView` migrado a `KapiCheckbox` (`.kapi-mrow` es grid de 24px, sin ajuste de layout; se borro `.scr-modal__check`).
- `CI=true pnpm check` verde (exit 0): tokens 3/25, access 5/40, ui 242/2579.
- T9 — medido en Chromium sobre el build de producción del demo, con el tema guardado en
  `kapi:radii` (los tres criterios, `border-radius` computado):

  | tema | casilla | radio | textarea | input | `.kapi-code` |
  |---|---|---|---|---|---|
  | sin tema | **6px** | 999px | **10px** | 10px | 6px |
  | `control: 999px` (digesto) | **6px** | 999px | **10px** | 999px | 599,4px |
  | `box: 999px` | 599,4px | 999px | 999px | 10px | 6px |

  La fila 1 prueba el criterio 1 (nada se mueve sin tema), la 2 el criterio 2 (la casilla y el
  textarea sobreviven a los controles en pastilla) y la 3 el criterio 3 (la perilla hace lo que
  dice). La columna `.kapi-code` es el contraejemplo que motivó la corrección: sigue a `control`,
  no a `box`.
- T9 — `.kapi-mrow` del modal de materias medido con y sin tema: fila 716×61 y etiqueta 24×19 en
  los dos casos, grid `24px 287px 249px 90px` intacto. La migración a `KapiCheckbox` no deformó la
  fila.
- T9 — `CI=true pnpm check` verde: tokens 3/25, access 5/40, ui **242/2579**, prettier limpio.
- T9 — `test:visual`: **219 passed, 2 failed** la primera vez, y las dos son `shell.png` (claro y
  oscuro), la única captura que muestra el panel. Medido antes de aceptarlas: **4933 y 5118
  píxeles**, mediana de delta 95 y 104, bbox (106,727)–(332,800) — el rincón exacto donde vivían
  los dos `demo-switch`. Es el cambio buscado (el checkbox nativo del SO pasa a ser el del design
  system, 13px → 19px, con la tipografía del sistema). Regeneradas dentro de la imagen fijada:
  **221 passed**.

## Estrategia de entrega

`ask-on-risk`. Forecast: ~250 líneas autoradas, bajo el presupuesto de 400, así que un solo PR.
