# Gate de ancho de celular, y el rail que ese gate encuentra

## Objetivo

Que el pipeline mire la librería a ancho de teléfono, y arreglar el primer defecto que eso
destapa: el rail compacto desborda a scroll horizontal y corta una etiqueta a la mitad.

## Problema (medido, no supuesto)

### 1. Ningún gate del pipeline mira un teléfono

```
packages/ui/playwright.config.ts:45   viewport: { width: 1280, height: 800 }
```

Ningún `*.spec.ts` de `visual/` cambia el viewport. O sea que **toda la suite visual** —las 81
baselines de captura más el gate de contraste de `a11y.spec.ts`, que recorre todas las rutas en
los dos temas— corre siempre a 1280×800.

Los tests DOM no cubren el hueco: usan `setMediaMatches`, pero **jsdom no aplica CSS**. Pueden
probar una rama de JavaScript que mira `matchMedia`; nunca un layout.

**Resultado: toda la suite visual en verde y ninguna de sus pruebas renderizó jamás la librería
en un teléfono.**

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
- [x] **T2 · El rail muestra hasta N y un «más».** Lógica pura con tests + componente + CSS.
  Ruta: **delegada** a un writer (disparador de escritura: 12 archivos no triviales).
- [x] **T3 · Docs.** CHANGELOG, README y `CLAUDE.md`. Ruta: inline.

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

### T2 · hecho (writer delegado) + tres correcciones del coordinador

Lógica pura nueva en `railLogic.ts` (`railOverflowCounts`, `splitRailOverflow`,
`railOverflowState`, internas: no amplían el barril), el hook de medición
`useRailOverflow.ts`, el «Más» en `KapiRail.tsx` con `KapiMenuButton drop="up"`, el ancho de
ítem en `var(--kapi-tap)` en `shell.css` y `KapiRail.css`, y `KapiMenuItem.current` para marcar
el activo en cualquier menú.

Medición después, en Chromium (`#/pantallas/tramites`):

| ancho | antes: enteros | después: visibles | «Más» |
|---|---|---|---|
| 320 | — | 2 | sí |
| 375 | 3 de 9 | 3 | sí |
| 390 | 3 de 9 | 4 | sí |
| 430 | 4 de 9 | 5 | sí |
| 767 | 9 de 9 | 9 | no |

**Tres cosas que el spot check del coordinador encontró y el writer no:**

1. **`scrollWidth` era la medida equivocada, y el gate medía eso.** A 600px, con los 9 ítems
   entrando bien, la zona daba `scrollWidth` 468 contra `clientWidth` 465: tres píxeles de
   desborde inexistentes. La causa son los anchos fraccionarios del flex (9 celdas de 49.89px) y
   `scrollWidth`, que es un entero redondeado para arriba. El writer vio 1px a 375 y 430 y lo
   atribuyó a redondeo sin aislarlo; a 600px eso se vuelve 3 y rompe la tolerancia de ±1.
   **El gate ahora asevera el hecho que ve el usuario: ningún ítem queda cortado** (geometría de
   cajas, inmune al redondeo). El documento se sigue midiendo con `scrollWidth`, que ahí sí
   sirve: un desborde de página real da decenas de píxeles, no uno.
2. **Faltaba barrer anchos.** El bug no vivía en 390px: vivía en todo el rango bajo 768px, y la
   cantidad que entra cambia con cada ancho. El gate suma un barrido (320, 360, 375, 430, 600,
   767) sobre una sola ruta, sin captura ni axe, que cuesta un `goto` por ancho.
3. **El «Más» activo era sólo una clase CSS.** `kapi-rail__more--on` mueve la píldora, que es
   información visual. Un lector de pantalla oía «Más, botón» sin enterarse de que el activo
   estaba adentro. Ahora el nombre accesible lo dice (`Más · sección actual: X`), **empezando por
   el texto visible** para cumplir el «Label in Name» de WCAG 2.5.3 y no romper el comando de
   voz. `railOverflowState` devuelve el ítem en vez de un booleano porque hace falta su etiqueta.

**Un defecto más, que el gate encontró solo:** `heading-order` en `pantallas/digesto`, **sólo a
390px**. Los tres `h2` de los filtros (Fecha, Vigencia, Emitida por) se ocultan cuando el panel
se colapsa, así que el árbol quedaba H1 → H3. Arreglado en `BuscadorView.tsx` con un
`h2.kapi-sr-only` «Resultados» que además nombra la región (antes era un `aria-label`). Cuesta
0 píxeles y axe quedó verde a los dos anchos.

**Un falso positivo descartado:** `aria-prohibited-attr` en `pantallas/personas` aparecía con mi
arnés de medición pero NO con el gate: es el skeleton de carga
(`<div class="scr__skeleton" aria-busy aria-label>`, un `div` sin rol no puede llevar
`aria-label`) y los dos gates esperan `READY_TEXT`, que es posterior. Es un defecto real del
**estado de carga**, invisible para el pipeline porque ambos gates esperan a que pase. Queda
anotado para `a11yStates.spec.ts`; fuera de alcance acá.

### Verificación

- `CI=true pnpm check`: verde antes de mi cambio de a11y; relanzado después.
- `railLogic.test.ts`: 19/19. `KapiRail.test.tsx`: 26/26. `publicApi.test.ts`: sin cambios.
- Baselines del gate de celular: pendientes, se generan dentro de la imagen fijada.

### Decisiones abiertas que quedan anotadas (no bloquean)

- Un escondido con `href` navega con `window.location.assign` / `window.open`: pierde el
  click del medio y el ctrl+click, y `window.open` puede caer en el bloqueador de popups.
  `KapiMenuItem` no soporta `href`; ampliarlo es un trabajo aparte.
- El punto de aviso del «Más» es un `dot`, no un contador: el detalle va en la etiqueta del ítem
  dentro del menú.
- Si no cabe ni un ítem más el «Más» (bajo ~100px de ancho) la zona desborda. Se acepta.
