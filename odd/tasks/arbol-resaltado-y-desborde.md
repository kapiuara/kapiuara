# Árbol: el resaltado sangrado, y el desborde del panel de la wiki

## Objetivo

Que el resaltado del nodo seleccionado de `KapiTree` se vea igual a cualquier profundidad, y que el
árbol de `wiki-ucu` deje de recortarse cuando el panel se arrastra a su ancho mínimo.

## Problema

Reportado desde el uso real (`wiki-ucu/demo-kapiuara`), con capturas. Tres síntomas, **dos causas
distintas y una decisión de producto**; se midieron en el navegador con Playwright contra el dev
server, no se dedujeron del CSS.

### 1. El resaltado «se estira» — es de la librería

`.kapi-tree__row` sangra con `padding-inline-start` y `.kapi-tree__item--selected > .kapi-tree__row`
pinta el fondo sobre la fila entera. Como la sangría es padding, **el hueco de la sangría queda
adentro del resaltado**, y crece con la profundidad:

| nivel | sangría | hueco vacío coloreado | ancho útil |
| ----- | ------- | --------------------- | ---------- |
| 1     | 0px     | 30px                  | 210px      |
| 3     | 36px    | 66px                  | 174px      |
| 5     | 72px    | 102px                 | 138px      |
| 6     | 90px    | **120px**             | 120px      |

(Medido con el panel en 258px y el árbol en 240px; la fila mide 240px en **todos** los niveles.)

A nivel 6 la mitad del resaltado es hueco. El diagnóstico fino no es el ancho: la fila tiene
`border-radius` y, al enfocarse, un `outline` de 2px. O sea el resaltado tiene **forma de chip**
—redondeado, con borde— y **geometría de banda** —ancho completo—. Un chip abraza su contenido; una
banda no lleva radio ni borde. Mezclar las dos lecturas es lo que se ve mal, y por eso empeora con
la profundidad: cuanto más hondo, más lejos queda el borde izquierdo del chip de lo que el chip
supuestamente contiene.

### 2. El activo se recorta contra el borde del panel — es del demo

`KapiContextSlot` es `resizable` y su piso es `DEFAULT_CTXPANEL_MIN_WIDTH = 200`. El demo le pone al
árbol `min-width: 15rem` = **240px**. Medido arrastrando `.kapi-ctxslot__resize` al mínimo: panel
200, árbol 240, **desborde de 54px**, y el panel tiene `overflow-x: hidden`, así que corta el fondo
y la esquina redondeada del activo justo en el filo. No es un bug de la librería: son dos pisos que
no se hablan, y el del contenido es más alto que el del contenedor.

### 3. El panel plegado queda vacío — decisión de producto, fuera de alcance

La librería ya ofrece `collapsedMode="mini"` (tira de íconos con tooltip); el demo usa `"hidden"`.
Cambiar la prop no alcanza: `Arbol.tsx` decide **a propósito** no ponerle ícono a ningún nodo
(«el árbol ya distingue carpeta de hoja con el chevron»), así que `mini` no tendría qué dibujar.
Qué va en el plegado —íconos por sección raíz, iniciales, otra cosa— es una decisión que no toma
esta tarea.

## Por qué así y no de otra forma

Se evaluaron dos salidas coherentes y son **opuestas**:

- **Banda a ancho completo**: sacarle el radio y el borde al seleccionado. Conserva el área
  clickeable y el ancho del texto. Se descartó porque el radio ya estaba puesto en la fila: el
  diseño original ya había elegido chip, y lo que faltaba era que la geometría lo acompañara.
- **Chip que arranca donde arranca el contenido** (elegida). El resaltado queda idéntico en todos
  los niveles, sólo corrido. El costo es que a nivel 6 el chip mide 150px en vez de 240 y el texto
  ellipsiza antes — que es precisamente lo que ya comunica la jerarquía.

**El área de click NO se toca.** Sangrar con `margin` en vez de `padding` habría resuelto el visual
en una línea, pero achica el destino: el repo gatea WCAG 2.5.8 midiendo geometría desde la 0.21.0, y
un árbol hondo en un panel angosto es justo donde el destino ya es más chico. Así que la sangría
sigue siendo `padding` —la fila entera se puede apretar— y lo que se corre es **sólo el pintado**,
con un pseudo-elemento.

## Alcance autorizado

- `packages/ui/src/components/navigation/navigation.css`
- `packages/ui/CHANGELOG.md`, `packages/ui/package.json`
- baselines de `packages/ui/visual/__screenshots__/` que mueva el cambio
- `wiki-ucu/demo-kapiuara/src/estilos.css` (repo aparte)

Fuera de alcance: el contenido del panel plegado (ver 3), y cualquier otro componente.

## Tareas

- [x] **T1** — El resaltado arranca en el contenido, con el área de click entera.
      Ruta: inline (un archivo, cambio ya diseñado). Checks: `pnpm --filter @kapiuara/ui check`.
- [x] **T2** — Regenerar las baselines que mueva, **adentro de la imagen de Docker**, y medir cada
      PNG movido antes de aceptarlo (un cambio real da miles de píxeles; un flake, un puñado).
      Checks: `sh visual/run.sh`.
- [x] **T3** — CHANGELOG y versión.
- [x] **T4** — El piso del panel de la wiki deja de contradecir el piso del árbol.
      Repo aparte, commit aparte.
- [x] **T5** — El panel de contexto scrollea su contenido, con el encabezado pegajoso.
      Ruta: inline (`kapi.css`). Checks: `pnpm check` + `sh visual/run.sh`.
- [x] **T6** — Una sola fuente por carga en la wiki, sin cambio a mitad de camino.
      Repo aparte, commit aparte.

## Criterios de aceptación

1. El hueco coloreado a la izquierda del contenido es **el mismo en todos los niveles** (medido en
   el navegador, no a ojo).
2. El rectángulo clickeable de la fila sigue siendo de ancho completo a todos los niveles.
3. El anillo de foco sigue el contorno del chip, no el de la fila.
4. `pnpm check` verde y la suite visual verde con las baselines nuevas.
5. En la wiki, con el panel en su ancho mínimo, el árbol no desborda ni se recorta.

## Evidencia

### T1 — el resaltado arranca en el contenido

Medido con Playwright sobre el demo de la librería (`#/estructura/arbol`, 1280×900), leyendo el
pseudo-elemento con `getComputedStyle(fila, "::before")`. Ojo: `--kapi-tree-indent` **no** se puede
leer con `getPropertyValue` —una custom property con `calc()` devuelve el `calc` sin resolver— así
que se mide `left`/`width` del pseudo, que sí vienen en px.

| nivel | fila x / ancho | chip left / ancho | hueco dentro del chip |
| ----- | -------------- | ----------------- | --------------------- |
| 1     | 394 / 420      | 0 / 420           | 30px                  |
| 2     | 394 / 420      | 18 / 402          | 30px                  |
| 3     | 394 / 420      | 36 / 384          | 30px                  |

- Criterio 1: el hueco es **30px en los tres niveles** (antes 30 / 48 / 66). ✅
- Criterio 2: la fila mide **420px en los tres**, o sea el área de click no se tocó. ✅
- Criterio 3: sobre el nodo seleccionado y enfocado por teclado, la fila queda con
  `outline: ninguno` y `background: rgba(0,0,0,0)`, y el chip con `outline: 2px rgb(108,79,223)`
  (`--kapi-primary`) y el fondo `primary-soft`. El anillo sigue al chip. ✅

### T2 — baselines

`sh visual/run.sh` (imagen fijada `mcr.microsoft.com/playwright:v1.63.0-noble`): **450 de 451** en
la primera corrida, con un solo fallo, `light-estructura-arbol.png`.

Medido antes de aceptarlo, que es la regla de este repo: **1175 píxeles distintos, delta mediano 21
y delta máximo 21** —o sea uniforme, no ruido de antialiasing— en un **bbox de 44×32**, que es una
fila y sus 44px de la izquierda. Un flake da un puñado de píxeles sueltos con delta menor a 4; esto
es un bloque sólido del tamaño exacto del canal de sangría que dejó de pintarse.

Movió **una sola** baseline y no dos: el `-p2` de la misma ruta es la segunda pantalla, donde no hay
nodo seleccionado a la vista, y la ruta no está en el subconjunto oscuro.

Después de `test:visual:update`, las dos pasadas en verde: **451 y 451**. `visual/.fingerprint`
resellada.

### T3 — versión

`0.22.0` → `0.23.0`, con su entrada de CHANGELOG. Es un cambio visible en cualquier árbol de más de
un nivel, así que va en minor y se dice en el CHANGELOG que lo que cambia es el ancho del
resaltado, no la API.

### Gate final

`CI=true pnpm check` en los tres paquetes, **exit 0**: tokens 31, access 50, ui **5343** tests.

### T4 — el panel de la wiki deja de recortar

Medido arrastrando `.kapi-ctxslot__resize` al mínimo, en `wiki-ucu/demo-kapiuara`:

|                           | antes                 | después             |
| ------------------------- | --------------------- | ------------------- |
| ancho del panel al mínimo | 200px                 | 240px               |
| ancho del árbol           | 240px                 | 212px               |
| desborde                  | **+54px (recortado)** | **−14px (holgura)** |

El arreglo no fue sacarle el piso al árbol y listo: el piso se **movió al panel** (`minWidth={240}`
en `KapiContextSlot`), que es quien manda el ancho. Así se conserva la intención original —que el
árbol no se lea en una columna miserable— sin que dos pisos se contradigan.


### T5 — el panel de contexto scrollea

El defecto: un contenido más alto que el panel quedaba **inalcanzable**. `KapiContextSlot` recorta
con `overflow: hidden` —lo necesita para el separador de resize y para el plegado— y nadie en la
cadena scrolleaba.

| ruta medida                | contenido  | panel | recortado             |
| -------------------------- | ---------- | ----- | --------------------- |
| árbol de la wiki           | 10.328px   | 748px | **9.641px — el 93 %** |
| catálogo, `estructura/shell` | 1.006px  | 800px | 206px                 |

Ninguna baseline lo iba a ver: las capturas de ruta fotografían `main.kapi-content`, que es
**hermano** del panel.

**Dos intentos fallidos antes del bueno, los dos cazados por baselines y no por razonamiento.**
En un contenedor que scrollea, `top: 0` se mide desde el borde **interno del padding**, no desde
el borde de la caja, y sticky acota en las dos direcciones.

| intento                                       | qué pasó                                                      |
| --------------------------------------------- | ------------------------------------------------------------- |
| 1. mover `padding-block-start` del panel al head | rompe todo panel **sin** head: se queda sin separación arriba |
| 2. devolver el padding y subir el head con margen negativo | sticky lo devuelve abajo; el título se encima con lo que sigue |
| 3. `position: sticky; top: 0` y nada más      | correcto: el head ya estaba donde se fija                     |

La franja de padding que queda sobre el head fijado la tapa una sombra sin desenfoque del color
del panel, que pinta hacia arriba sin ocupar lugar en el layout.

Baselines: las tres del shell se movieron ~16.300px con mediana 35, y es **antialiasing puro** —un
contenedor de scroll se promueve a capa compuesta y Chromium rasteriza el texto distinto. Verificado
comparando las imágenes desenfocadas: con `GaussianBlur(2)` el delta máximo cae de 81 a 12. Un
movimiento real no baja así; el del intento 2 se quedaba en 149.

### T6 — una sola fuente por carga

`@fontsource-variable/roboto` declara sus nueve caras con `font-display: swap`. Medido demorando la
descarga 2,5s: **no hay salto de layout** —alto del h1, alto del párrafo, posición y alto del
documento quedan idénticos— pero el ancho del texto en línea pasa de 692 a 612px. No se mueve nada
de lugar; cambian las letras.

Se declaran a mano las dos caras que el navegador realmente pide (`latin` y `symbols`) con
`font-display: optional`. Verificado con la misma medición: 692 antes y después.

### Gate final (T5 + T6)

- `CI=true pnpm check` → **5.424 tests verdes** (31 tokens + 50 access + 5.343 ui), exit 0.
- `sh visual/run.sh` → **451 verdes**, tres PNG movidos y medidos, sello regenerado.

## T7 — El visor de diagramas se comía sus propios controles

`KapiViewport` es un flex con `overflow: hidden` y no tenía alto propio, así que se estiraba hasta
el alto del contenido y entonces no recortaba nada: el contenido desbordaba al contenedor y los
controles de zoom —`position: absolute` contra el marco— quedaban fuera de la vista.

Medido sobre el «Circuito completo» real de la wiki:

| | antes | después |
|---|---|---|
| contenedor | 416px | 416px |
| marco `.kapi-viewport` | **1136px** | 414px |
| botones de zoom (y) | 2276 | 1554 |
| fin del recorte (y) | 1613 | 1613 |
| controles visibles | no (663px abajo) | sí |

Arreglo: `block-size: 100%` en `.kapi-viewport`. Un `100%` sobre un padre de alto automático vuelve
a resolver `auto`, así que no cambia nada para quien ya le daba el alto al marco.

Verificado con mouse real: arrastre `translate(0,0)` → `translate(0,-150px)`; «Acercar» → `scale(1.25)`.

## T8 — «Label in Name» (WCAG 2.5.3): 11 nodos en tres componentes

axe 4.14 sacó `label-content-name-mismatch` de experimental y el gate empezó a correrla.

**La trampa compartida: axe compara el TEXTO DEL DOM, no el layout.** Dos textos separados por un
`gap` de CSS están pegados en el DOM.

| componente | texto visible | nombre accesible |
|---|---|---|
| `KapiFilterChips` | `Aprobados7` | `Aprobados, 7` |
| `KapiSteps` | `IniciadoEvaluación de entradas` | `Iniciado (Completado) Evaluación…` |
| `KapiTree` | `TecnologíaTecnología de SistemasTecnología Civil` | `Tecnología` |

Cómo se midió: `axe.setup(document)` y después `axe.commons.text.visibleVirtual(vn, false)` contra
`accessibleTextVirtual(vn)`. El `false` es la clave — es el texto para quien VE, que incluye lo
`aria-hidden` (se ve igual) y excluye lo recortado a 1px.

Arreglos:

1. **Chips y pasos:** un nodo de texto de sólo espacios entre las partes. No mueve el layout —
   dentro de un contenedor flex no se renderiza como ítem— y verificado: cero baselines movidas.
2. **Pasos, orden:** el estado oculto pasó al final del nombre. En el medio partía el texto visible
   en dos, así que dejaba de ser sub-cadena.
3. **Pasos, número:** entró al nombre. **Esto invierte una decisión previa** que lo excluía a
   propósito, y el motivo del cambio es que aquella razón ya no aplica: se excluía para que no se
   anunciara `2En revisión(En curso)`, y el problema de ahí era la concatenación sin separador, no
   el dígito. Con los espacios lee `2 En revisión (En curso)`. Y tiene que estar: el número se ve.
4. **Árbol, estructura:** el `role="treeitem"` pasó del `<li>` al `div` de la fila; el grupo de
   hijos quedó como hermano dentro del mismo `<li role="none">`.

Por qué (4) es seguro acá y no lo sería en cualquier árbol: la jerarquía no se deduce del anidado,
la declaran `aria-level`, `aria-setsize` y `aria-posinset` en cada nodo. La prueba está en el propio
modo virtual, que ya dibujaba la lista entera PLANA, sin un solo `role="group"`. Verificado además
contra axe con las dos estructuras en aislamiento: la anidada da la violación, la hermana no da
ninguna —tampoco `aria-required-parent`—. Y el CSS no se tocó: todas las reglas son
`.kapi-tree__item > .kapi-tree__row`, y el div intermedio conserva esa relación de hijo directo.
Medido: 451 pruebas visuales verdes, cero baselines movidas.

Resultado: las tres rutas en 0 violaciones, medido en Chromium real.
