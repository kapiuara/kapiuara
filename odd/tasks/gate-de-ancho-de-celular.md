# Gate de ancho de celular, y el rail que ese gate encuentra

## Objetivo

Que el pipeline mire la librería a ancho de teléfono, y arreglar el primer defecto que eso
destapa: el rail compacto desborda a scroll horizontal y corta una etiqueta a la mitad.

## Problema (medido, no supuesto)

### 1. Ningún gate del pipeline mira un teléfono

```
packages/ui/playwright.config.ts:45   viewport: { width: 1280, height: 800 }
```

Ningún `*.spec.ts` de `visual/` cambia el viewport. O sea que **las 232 pruebas** —216 capturas
más el gate de contraste de `a11y.spec.ts`— corren siempre a 1280×800.

Los tests DOM no cubren el hueco: usan `setMediaMatches`, pero **jsdom no aplica CSS**. Pueden
probar una rama de JavaScript que mira `matchMedia`; nunca un layout.

**Resultado: 232 pruebas en verde y ninguna renderizó jamás la librería en un teléfono.**

Importa porque lo que viene es migrar autogestión *responsive*: lo único sin ninguna prueba es
justo lo responsive.

### 2. El rail compacto desborda, medido en Chromium

Ruta `#/pantallas/tramites`, viewport 375×667 y 390×844:

| | |
|---|---|
| Ítems del rail | 11 |
| Visibles | **7** |
| `scrollWidth` / `clientWidth` del rail | 596 / 220 |
| `overflow-x` computado | `auto` |

A 760px entran los 11. El 4º ítem queda **cortado a la mitad de la etiqueta** («Es…» de
Estructura), pegado al grupo Configuración/Cuenta, sin ninguna señal de que haya más contenido.

La causa está en el CSS del rail, dentro de `@media (max-width: 768px)`:

```css
.kapi-rail--compact .kapi-rail__item { flex: 1 0 44px; }
```

Ese `0` del medio es `flex-shrink: 0`: los ítems nunca se comprimen, desbordan, y el navegador
los manda a scroll horizontal.

## Por qué el scroll horizontal no es una opción válida acá

No es preferencia estética. Una barra inferior de celular que scrollea horizontal:

- **No tiene affordance.** En un contenedor de 220px el borde del scroll no se ve; el usuario no
  sabe que hay más. Lo que ve es una etiqueta cortada, que se lee como un bug de render.
- **Contradice la plataforma.** Ni iOS ni Material scrollean la barra inferior: muestran 3–5
  destinos fijos y mandan el resto a un «más». El usuario trae esa expectativa puesta.

## Alcance autorizado

- `packages/ui/visual/`: spec nuevo de ancho de celular (capturas, gate de axe y aserciones de
  desborde) y sus baselines; `playwright.config.ts` si hace falta.
- `packages/ui/src/components/navigation/`: el rail pasa a mostrar hasta N ítems y un «más»;
  su lógica de desborde como módulo puro con tests.
- Docs: `CHANGELOG.md`, README del paquete y `CLAUDE.md` (flujo de trabajo: qué cubre el gate
  nuevo y qué no).

Fuera de alcance a propósito:

- Virtualizar tablas y gráficos (los otros dos huecos reales para migrar gestión). Van aparte.
- Capturas de celular de las 216 rutas: el gate arranca por un subconjunto curado, por costo de
  CI (ver abajo).
- Tema oscuro en celular: el gate de contraste ya cubre los dos temas a 1280.

## Decisiones (el porqué)

- **El gate no es "más baselines".** Una captura sólo prueba «no cambió». La aserción de
  desborde prueba «está bien», es determinista y no tiene baseline que mantener. Las capturas de
  celular van sobre un subconjunto; la aserción de desborde sobre todo lo que entre.
- **La aserción de página NO alcanza para este bug, y por eso hay dos.** El rail tiene
  `overflow-x: auto`, así que scrollea *por dentro* y el documento **no** desborda: un
  `scrollWidth <= clientWidth` del documento pasaría en verde con el bug puesto. Hace falta la
  aserción dirigida sobre el propio rail.
- **La lógica del desborde va a un módulo puro.** jsdom no aplica CSS: un test DOM no puede
  probar el layout. Lo que sí se puede probar es «con 11 ítems y techo 4, cuáles quedan visibles
  y cuáles van al menú». Eso es una función, y es la convención del repo.
- **Un solo PR con dos commits, no dos PRs.** El commit del gate deja la aserción del rail en
  ROJO a propósito; si eso se mergea solo, `main` queda rojo. El orden gate→arreglo se conserva
  en el historial, pero entra junto.

## TDD

- Modo efectivo: **off** (ningún archivo de configuración del proyecto declara TDD; la
  convención del repo es test junto al código, no RED primero).
- Runner: `CI=true pnpm check` (vitest) y `CI=true pnpm --filter @kapiuara/ui test:visual`
  (Playwright dentro de la imagen fijada).
- Aun así, la tarea T2 **sí** tiene RED observado: la aserción de T1 falla con el rail actual.
  Se registra la evidencia abajo.

## Entrega

- Forecast: ~440 líneas autoradas (spec ~150, rail + lógica + tests ~250, docs ~40).
- Estrategia: `single-pr` con `size:exception`. Marginalmente sobre las 400, y la alternativa
  (dos PRs) pondría el gate en rojo sobre `main`. El motivo va en el cuerpo del PR.
- Presupuesto de CI: quedan **~190 minutos** de Actions hasta el 1 de noviembre (~17 corridas).
  El subconjunto de capturas de celular se elige por costo, no por gusto.

## Tareas

- [x] **T1 · Gate de ancho de celular.** Spec nuevo a 390×844: sin desborde horizontal del
  documento, aserción dirigida de que el rail no desborda su propia caja, captura de página
  completa y axe, sobre las 13 pantallas de ejemplo más la cáscara. Ruta: **inline** (3 archivos
  nuevos en `visual/`, ninguno preexistente modificado; no se cruzó el umbral de delegación).
- [ ] **T2 · El rail muestra hasta N y un «más».** Lógica pura con tests + componente + CSS.
  La aserción de T1 pasa a verde. Ruta: delegada (componente + lógica + tests + CSS).
- [ ] **T3 · Docs.** CHANGELOG, README y `CLAUDE.md` (qué cubre el gate nuevo, qué no, y por qué
  el subconjunto). Ruta: inline.

## Progreso

Rama `feat/gate-de-ancho-de-celular` desde `0f7c4c5`.

### T1 · hecho

Archivos: `visual/mobile.spec.ts`, `visual/mobileRoutes.ts`, `visual/mobileRoutes.test.ts`.

**Corrección a la causa que se había anotado arriba.** La regla que manda en el demo NO es la de
`--compact` (44px): el rail del demo no lleva `variant`, así que es `labeled`, y la que aplica es
`src/styles/shell.css:150` → `.kapi-rail__item { flex: 1 0 64px; min-width: 64px; }`. El
diagnóstico (`flex-shrink: 0` → desborde → scroll horizontal) no cambia; el archivo a tocar sí.

**Medición real (Chromium, 390×844, dev server):** la zona que scrollea mide 235px y contiene 9
ítems de 64px = 596px. **Enteros: 3 de 9.** A 375px la zona baja a 220px, mismos 3 enteros. A
430px entran 4.

**RED observado, y el dato que justifica el diseño del gate:**

| aserción | rutas en rojo |
|---|---|
| el documento desborda | **0 de 14** |
| el rail desborda | **14 de 14** |

La aserción genérica de documento pasa en verde en las 14 rutas **con el bug puesto**, porque el
rail absorbe el desborde en su propio `overflow-x: auto`. Sin la aserción dirigida, el gate de
celular no habría encontrado nada. Queda escrito en el spec para que nadie la "simplifique".

Verificado: `tsc --noEmit` limpio, eslint limpio, prettier aplicado, y `mobileRoutes.test.ts`
4/4 en verde. Las baselines todavía NO se generaron: se generan después de T2, porque hoy
fotografiarían el bug.

### T2 · siguiente

El rail muestra hasta N ítems y un «más». Cuando pase, la aserción dirigida de T1 se pone en
verde sola.
