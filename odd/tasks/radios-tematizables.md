# Radios tematizables

## Objetivo

Que un tema personalizado pueda cambiar **todos** los radios del design system, y que
ese tema se arme desde el editor del demo en vez de a mano en CSS.

## Problema (medido, no leído)

Pisando toda la familia `--kapi-radius-*` a `999px` sobre `.kapi` en Chromium real
(demo en `:5174`, override en vivo, selectores inyectados para no depender de abrir
cada overlay):

| selector | base | con tema pill | ¿sigue el tema? | tamaño |
|---|---|---|---|---|
| `.kapi-personhead__avatar` | 15px | 15px | **NO** | 50×50 |
| `.kapi-modal` | 20px | 20px | **NO** | 760 ancho |
| `.kapi-toast` | 13px | 13px | **NO** | auto |
| `.kapi-loading` | 18px | 18px | **NO** | auto |
| `.kapi-fab-main` | 18px | 18px | **NO** | 56×56 |
| `.kapi-fab-act__btn` | 15px | 15px | **NO** | 46×46 |
| `.kapi-inputbox` (control) | 8px (`--sm`) / 10px (base) | **999px** | sí | — |

El control prueba que el override llega: el problema son los valores crudos, no el
mecanismo del tema.

Y el editor de temas del demo (`demo/views/ThemeEditor.tsx`, ruta `config/apariencia`)
hoy edita **9 colores y la tipografía**, nada más. El tipo público lo dice explícito:
`KapiCustomTheme = { base, colors }`, y el comentario de `themeDeriveLogic.ts:10`
aclara que sombras, z-index, **radios**, espaciado y tipografía vienen del tema base.

## Por qué NO es "tokenizar seis valores"

La escala existente es `6,7,8,9,10,11,12,14,16,999` (`packages/tokens/tokens.css:96-107`).
**Ninguno** de los valores crudos (13, 15, 18, 20) está en ella. Son dos problemas:

1. **Superficies flotantes** — modal 20, split modal 20, loading 18, toast 13. Cajas de
   tamaño variable que deberían seguir el sistema. Que hoy sean cuatro valores distintos
   es un accidente, no un diseño.
2. **Squircles geométricos** — avatar 15px sobre 50px, fab 18 sobre 56, fab-act 15 sobre
   46. Son el 30–33% del lado de un control de tamaño fijo: una **forma**, no un paso de
   escala. Mapearlos a un token de longitud les rompe la geometría.

## Decisión: dos tokens, no seis

- **`--kapi-radius-surface: 18px`** para las cuatro superficies flotantes. Unifica la
  inconsistencia 20/20/18/13 en un solo valor, y un tema la pisa de una.
- **`--kapi-radius-squircle: 32%`** para los tres controles cuadrados. En **porcentaje**,
  así escala con el control (32% de 56 = 18, de 46 = 15, de 50 = 16) y un tema pill lo
  pone en `50%` y los vuelve círculos.

Cambio visual asumido, de una sola vez: toast 13 → 18 (el más visible), modal y split
modal 20 → 18, loading 18 → 18 (cero), avatar 15 → 16, fab 18 → 18 (cero), fab-act
15 → 15 (cero). **Se mide cada baseline antes de aceptarla.**

### Fuera de alcance, con su razón

- `kapi.css:2949` `.kapi-wz__step::before` 2px — es el cap de una barra conectora de
  2.5px de alto. Hairline crudo a propósito (convención del repo).
- Las barras de 2/3/4px y los contornos de foco de `KapiOffcanvas.css`, `KapiTable.css`,
  `navigation.css` y `KapiAnnotation.css` — misma razón.
- `0` y `50%` — no son radios de escala.

## Alcance autorizado

`packages/tokens` (token nuevo + espejo + README), `packages/ui/src` (CSS y contrato de
tema), `packages/ui/demo` (editor), baselines visuales y CHANGELOG. Nada de `@kapiuara/access`.

## Modo TDD

**Resuelto: off.** Fuente: no hay configuración de TDD en el repo ni elección explícita
del usuario; la convención es el gate funcional. Runner: `CI=true pnpm check` (typecheck
+ lint + format:check + vitest en los tres paquetes) y `CI=true pnpm --filter
@kapiuara/ui test:visual` (Docker, imagen fijada).

## Tareas

- [x] **T1 · `--kapi-radius-surface: 18px`** — token nuevo, y las cuatro superficies
      apuntando a él: `.kapi-modal`, `.kapi-toast`, `.kapi-loading` y
      `.kapi-splitmodal__aside` (el panel principal del split **es** `.kapi-modal`, así que
      el aside era el hermano correcto). Ruta: delegada. Commit `a126684`.
      Medido: los cuatro dan **18px** sin tema y **999px** con el tema pill.
      Visto en el navegador: modal 18px sobre 760×268 y toast 18px sobre 260×56,
      comparado a 2x contra el 13px anterior — el toast no queda alargado.
- [x] **T2 · `--kapi-radius-squircle: 32%`** — token nuevo en porcentaje, y los tres
      cuadrados apuntando a él. Ruta: delegada. Commit `a126684`.
      Medido: avatar 32% sobre 50×50 (16.0px), FAB 32% sobre 56×56 (17.9px), acción del
      FAB 32% sobre 46×46 (14.7px); con el tema a `50%` dan 25, 28 y 23px. Los tres son
      cuadrados de lado fijo, así que el porcentaje da esquina circular, no elíptica.
- [x] **T3 · `KapiTable --card-radius`** — `KapiTable.css:236` ahora apunta a
      `var(--kapi-radius-xl)`. Ruta: inline (un archivo, una línea, ya entendido).
      Commit `d5c82f7`. Medido en Chromium (`data/personas-card`): `--card-radius`
      resuelve a **14px** sin tema personalizado — idéntico al literal anterior, cero
      cambio visual — y a **999px** al llevar `--kapi-radius-xl` a 999px, confirmando
      que las filas card siguen la escala.
- [x] **T4 · espejo y conteo** — espejo regenerado con `gen`; README de **145 a 147**,
      el **83** sin moverse. Ruta: delegada (fue con T1/T2). Commit `a126684`.
      De paso: el README decía que el conteo lo verifica `src/tokens.test.ts`. Es falso
      —ese archivo no lo menciona— y las regex están en `scripts/tokensSync.test.mjs:63-64`.
      Corregido en el mismo commit.
### Derivación de la escala, corregida por medición (2026-10-29)

El primer diseño tenía **una** perilla `control` que escalaba los 9 pasos por su ratio
contra `md`. Renderizado sobre `pantallas/tramites` con `control: 999px`, la tabla se
convirtió en **un círculo gigante que recortaba el contenido**: `--kapi-radius-xl` (14px)
y `--kapi-radius` (16px) no los usan controles, los usan **tarjetas y contenedores**.

El gate visual **no lo habría detectado**: `test:visual` dio 218 verdes y cero baselines
movidas, porque modales y toasts están cerrados en las capturas. Salió de mirar el PNG.

La escala son **dos tiers**, no uno:

| tier | pasos | ancla |
|---|---|---|
| control | `xs` 0.6, `inner` 0.7, `sm` 0.8, `ctl-sm` 0.9, `md` 1.0, `group` 1.1 | `md` = 10px |
| superficie | `lg` 12/18, `xl` 14/18, `--kapi-radius` 16/18, `--kapi-radius-surface` 1.0 | `surface` = 18px |

Con `control: 999px` + `surface: 18px` sale el look de digesto, verificado en imagen:
input, botones, badges y checkboxes pill, y la tabla modesta. Es además lo que hace
digesto (`defaultRadius: md` = 8px en tarjetas, pill sólo en controles).

- [x] **T5 · radios en el contrato de tema** — `KapiCustomTheme.radii?` + tipo
      `KapiThemeRadii`, módulo nuevo `themeRadiiLogic.ts` (espejo de `themeColorsLogic.ts`),
      `radii`/`setRadii` en `useKapiThemeState`, persistencia en la clave **nueva**
      `kapi:radii` (así `kapi:customTheme` conserva su forma y no hace falta migración).
      Ruta: delegada. Commit `c010b1d`, 349 líneas.
      Medido con clics reales: con `control: Pastilla`, `.kapi-btn` 10 → **999px** y
      `--kapi-radius-xl` **se queda en 14px** (el bug del círculo no reaparece); con
      `squircle: Círculo`, `.kapi-fab-main` en **50%**; tras recargar, `--kapi-radius-md`
      sigue en 999px desde `localStorage`.
- [x] **T6 · radios en el editor del demo** — tarjeta «Radios del tema» con un
      `KapiSegmented` por perilla (presets, no campo libre: el tema se arma en dos clics y
      no se puede escribir un valor incoherente). Export/import anidan bajo `radii`, y un
      JSON viejo sin esa clave sigue siendo válido. Ruta: delegada. Commit `27b9ad0`,
      341 líneas.
      Verificado: la tarjeta existe y renderiza a **y=939** en un scroller cuya captura
      mide 800 de alto, o sea **abajo del fold** — por eso `test:visual` no mueve su
      baseline. Las dos cosas confirmadas por separado, que es la diferencia entre «no
      cambió» y «no está».
- [x] **T7 · baselines y CHANGELOG** — `test:visual` corrido dos veces dentro de la
      imagen fijada: **218 passed, cero baselines movidas** las dos veces. Eso NO es la
      prueba de que nada cambió: modales y toasts están cerrados en las capturas y la
      tarjeta nueva del editor quedó bajo el fold. Lo que sí se verificó fue abriendo cada
      overlay y mirando el PNG. Entrada de CHANGELOG escrita, con el cambio de valor de
      toast, modal y avatar declarado como ruptura visual. Ruta: inline.

## Criterios de aceptación

1. `CI=true pnpm check` verde en los tres paquetes.
2. Con un tema pill aplicado, los 6 selectores de la tabla de arriba responden —
      medido en Chromium, misma sonda que el diagnóstico.
3. `test:visual` verde, y cada baseline movida con su medición registrada acá.
4. El editor del demo arma un tema redondeado sin tocar CSS a mano, y el JSON
      exportado se puede volver a importar.

## Entrega

`delivery_strategy: ask-on-risk`. Forecast: ~450 líneas autoradas, sobre el presupuesto
de ~400. División natural si hace falta, cada mitad entregable sola:

- **PR A** — T1, T2, T3, T4, T7: los radios se vuelven tematizables desde CSS.
- **PR B** — T5, T6: el tema personalizado y su editor los exponen.

## Progreso

Las siete tareas cerradas (2026-10-29). Rama `feat/radios-tematizables` desde `main` en
`7b41ae1`, cinco commits:

| commit | qué | líneas |
|---|---|---|
| `d5c82f7` | `--card-radius` de `KapiTable` sale del token | 3 |
| `a126684` | los dos tokens de radio y sus siete reglas | 28 |
| `e9e9f29` | este documento | 162 |
| `c010b1d` | T5 · los radios en el contrato de tema | 349 |
| `27b9ad0` | T6 · el editor arma los radios con presets | 341 |

Gate: **tokens 3/25, access 5/40, ui 242/2545** (la base era ui 241/2483), prettier limpio
en los tres. `test:visual`: 218 passed.

### Corrección de un dato de `CLAUDE.md`

Decía «los 361 tipos públicos son 350 con prefijo `Kapi`». Contados desde
`PUBLIC_TYPE_NAMES`: son **370 = 359 `Kapi` + 11 `Use…`**. Venía con una deriva de 9
porque el gate fija los **nombres**, no el número de la prosa. Corregido, y anotado ahí
mismo que ese número no está gateado.

## Entrega: pendiente de decisión

883 líneas autoradas, sobre el presupuesto de ~400. El corte en tres sale limpio y cada
slice queda bajo presupuesto, pero la cadena es **secuencial**: el contrato no compila sin
los tokens, y el editor no compila sin el contrato.

| slice | commits | líneas |
|---|---|---|
| A · tokens + documento | `d5c82f7`, `a126684`, `e9e9f29` | 193 |
| B · contrato de tema | `c010b1d` | 349 |
| C · editor del demo | `27b9ad0` | 341 |

## Próximo paso

Elegir entre un PR único con `size:exception` o la cadena de tres, y abrirlo.
