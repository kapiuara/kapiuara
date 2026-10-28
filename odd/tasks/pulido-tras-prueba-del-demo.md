# Pulido tras la prueba del demo

## Objetivo

Cerrar los hallazgos de la ronda de prueba manual del demo posterior a publicar
`@kapiuara/ui@0.8.0`. Nueve arreglos: cuatro del demo, dos de CSS del sistema, dos de
componentes y uno de API pública.

## Problema

Al recorrer el demo aparecieron once reportes. La investigación (cuatro agentes de lectura
más tres mediciones en Chromium real) separó los que son bugs de los que no:

- **No son bugs, y quedan fuera:**
  - `fill` funciona. Medido en 1280×800: el fondo del marco y el del footer coinciden
    (785,8px los dos), hueco de 0,0px, y el cuerpo scrollea por dentro (922px de
    contenido en 447 de alto). Lo que no convence es el **ejemplo**, que usa un marco de
    520px fijo y por eso no demuestra el título "llena el alto disponible". Entra como T5,
    pero como arreglo del demo, no del componente.
  - La animación del modal anima sólo `opacity` y `transform: scale()`, sin `width`,
    `height`, `top`, `left` ni `backdrop-filter` en todo `src`. Es la animación barata. El
    lag que se reportó no puede venir de ahí, así que no se toca sin medir con el
    Performance panel. Queda **diferido**, no descartado.

- **Diferidos a una segunda tanda, por decisión del usuario:** resize de
  `KapiContextSlot` y selección asíncrona por condición.

## Alcance autorizado

Las nueve tareas de abajo. Nada más. En particular **no** se toca `KapiModal`,
`KapiContextSlot` ni el tipo de `selectionPresets`.

## Modo TDD

No hay configuración de TDD en el repo, y que existan tests no lo activa (regla del
protocolo ODD). Modo resuelto: **apagado**, con verificación funcional ordinaria. Runner:
`CI=true pnpm check` desde la raíz. Los tests se escriben junto al comportamiento, que es
la convención del repo.

## Checks aplicables

- `CI=true pnpm check` (typecheck + lint + format + vitest en los tres paquetes).
- `CI=true pnpm --filter @kapiuara/ui test:visual` en las tareas que mueven píxeles
  (T1, T2, T5, T6 y posiblemente T3, T7, T9), dentro de la imagen Docker fijada. Toda
  baseline que se mueva se **mide antes de aceptarla**: cambio real son miles de píxeles
  con mediana alta; un flake es un puñado con delta menor a 4.

## Entrega

Estrategia: `ask-on-risk`. Forecast de líneas autoradas: ~320 (incluye tests). Por encima
del presupuesto de ~400 habría que encadenar; por ahora entra en cuatro PR temáticos a
`main`, que es lo que el repo viene haciendo:

- **PR A** — T1 a T6 (cosmética: CSS del sistema y demo).
- **PR B** — T7 (header que reserva el alto).
- **PR C** — T8 (cierre animado del compañero del offcanvas).
- **PR D** — T9 (paginación: primera y última).

## Tareas

### T1 — La barra de acciones masivas ocupa cuatro filas

- [x] **Ruta:** `#/data/tabla-masivas`, con la cabecera tildada.
- **Medido:** la barra mide 150px de alto y los hijos de `.kapi-bulk-bar__actions` caen en
  cuatro `top` distintos (261,8 / 309,8 / 349,8 / 353,8). El `KapiSelect` mide **472px**.
- **Causa:** `.kapisel { width: 100% }` dentro de `.kapi-bulk-bar__actions`, que es
  `display:flex; flex-wrap:wrap`. El select se lleva el ancho entero y empuja al resto a
  filas propias.
- **Arreglo:** regla en `KapiBulkBar.css` que le dé ancho propio al select dentro de la
  barra. Va en el CSS de la barra y no en el del select, porque el `width:100%` del select
  es correcto en un formulario; lo que es específico es la barra.
- **Ruta de implementación:** delegada (va junto con el resto de la cosmética).
- **Check:** visual en `tabla-masivas` (la baseline se mueve).

### T2 — Flecha huérfana en modo tarjetas

- [x] **Ruta:** `#/data/tabla-tools`, por debajo de 600px de ancho.
- **Causa:** el botón expansor de `renderSubComponent` es `position:absolute` dentro de un
  `td` `relative`, pero el bloque de tarjetas fuerza las celdas a `position:static
  !important`. El botón pierde su ancla y queda flotando. Es el mismo problema que ya
  documenta y resuelve el comentario de `kapi-cbcol--presets` en ese archivo.
- **Arreglo:** dentro del `@container kapi-table (max-width: 599px)`, devolver el botón al
  flujo.
- **Check:** visual si alguna captura cubre el modo angosto.

### T3 — El stepper numérico queda escalonado

- [x] **Ruta:** `#/inputs/campos`, pestaña "Rangos y más".
- **Causa:** la fila usa `kapi-gal__row--top` (`align-items: flex-start`) y mezcla steppers
  con label y sin label. `KapiNumberStepper` devuelve el grupo pelado si no hay `label` ni
  `help`, y lo envuelve en `KapiField` si los hay, así que los que tienen label arrancan
  más abajo. **El componente no tiene bug.**
- **Arreglo:** darle `label` a todos en el demo, que además es el uso real en un
  formulario. No se inventa un "label vacío" en el componente.

### T4 — El label "Buscar alumno" no alinea con el segmentado

- [x] **Ruta:** `#/data/tabla-tools`, tarjeta "Filtro desde la UI de la pantalla".
- **Causa:** `KapiTableFilter` con `label` ya se envuelve en `KapiField`; el segmentado de
  al lado no lleva label, y el contenedor alinea por abajo. El label queda flotando sobre
  un solo control.
- **Arreglo:** emparejarlos en el demo. **El componente no tiene bug.**

### T5 — El ejemplo de `fill` no demuestra lo que dice

- [x] **Ruta:** `#/data/table-fill`.
- **Medido:** el componente llena su marco con hueco de 0,0px. El marco del ejemplo es
  `height: 520px` fijo, así que nunca llega al fondo de la ventana y el título engaña.
- **Arreglo:** que el marco del ejemplo tome el alto disponible, y que el texto diga
  explícitamente que `fill` necesita un padre con alto definido (que es la condición real).
- **Check:** visual (la baseline se mueve).

### T6 — Fechas en ISO a la vista del usuario

- [x] **Ruta:** `#/inputs/busqueda-facetada`, vista de operadores. Un chip dice
  `Fecha menor o igual que: 2026-10-24`.
- **Causa:** los tres lugares son del **demo** (`FacetedSearchDemo.tsx`). La faceta `date`
  emite `yyyy-mm-dd` a propósito y el consumidor arma el texto del chip; el componente no
  lo transforma, y hace bien.
- **Decisión:** lo visible va en `dd/mm/aaaa`; lo que viajaría al backend sigue en ISO. Se
  arregla en el demo, que es donde está el defecto, sin ensanchar la API del provider.
- **Dos trampas confirmadas, y las dos tienen que quedar en el código:**
  1. `formatDate` con locale `"es"` da `12 mar 2026`, **no** `12/03/2026`. Para el formato
     numérico hay que pedir las opciones explícitas.
  2. Un string `yyyy-mm-dd` se parsea como **UTC**. En un huso negativo como el nuestro eso
     **corre la fecha un día para atrás**. Hay que construir la fecha en local antes de
     formatear.
- **Arreglo:** un helper puro con su test que cubra las dos trampas, y usarlo en los tres
  lugares.
- **Check:** `pnpm check` (test nuevo del helper) + visual.

### T7 — El header colapsable tironea el scroll

- [x] **Ruta:** `#/pantallas/docente`. **Cerrada**, con una causa más de las dos previstas: ver abajo.
- **Medido en cuatro viewports (900/760/700/640):** el header pasa de **100px a 53px**, o
  sea **47px menos**, siempre. Y la prueba del síntoma: al pedir `scrollTop = 80` el
  scroller queda en **66**; al pedir `120`, queda en **87**; al pedir `50`, queda en `53`.
  Dos o tres posiciones recortadas por barrido, en todos los viewports.
- **Causa:** colapsar saca 47px **del flujo del documento**. El rango de scroll se achica,
  el navegador recorta la posición, y ese tirón es el salto. El umbral es único
  (`IntersectionObserver` sobre un centinela de 1px), sin banda muerta.
- **Por qué la histéresis NO alcanza:** con el rango de scroll corto, recortar deja la
  posición cerca de cero, así que nunca llega a cruzar el segundo umbral. Mover el umbral
  cambia *dónde* ocurre el tirón, no lo elimina.
- **Arreglo:** **reservar el alto**, para que colapsar no cambie el largo del documento.
  Eso ataca la causa y no el síntoma.
- **Ojo al medir:** el selector `[class*="pageheader"]` matchea el **centinela de 1px** y
  da un delta de 0 en falso. Hay que usar `.kapi-pageheader` exacto.
- **Check:** `pnpm check` + medición en Chromium real repitiendo el barrido: la condición
  de aceptación es **cero posiciones recortadas**. jsdom no sirve acá: no hace layout.
- **TERCERA CAUSA, no prevista en el diagnóstico: el *scroll anchoring* de Chromium.** Con
  el espaciador puesto y la transición de tamaño sacada, seguían quedando 1, 0, 1 y 1
  recortes. El navegador estaba usando al propio `<header>` como ancla de scroll: al
  expandirse (+47px) empujaba el scroller de 50 a 97, ahí el header volvía a colapsar y el
  scroll caía a 50, en bucle. El `scrollHeight` quedaba fijo, o sea que el espaciador **sí**
  estaba cumpliendo su parte. Se resuelve con `overflow-anchor: none` en el header y en el
  espaciador. **Las tres mitades son necesarias; ninguna sola alcanza.**

### T8 — El compañero del offcanvas cierra de golpe

- [x] **Ruta:** `#/overlays/dialogos`, pestaña "Offcanvas avanzado", tarjeta desglose. **Cerrada.**
  Medido: el nodo pasa de vivir 4 ms al cerrar (o sea, nada) a **331 ms**, con la opacidad
  bajando 1.00 → 0.00; en angosto usa el keyframe vertical; con movimiento reducido se
  desmonta en 12 ms sin quedar esperando un `animationend` que no llega.
- **Causa:** el compañero se renderiza por condición, así que al pasar `companion.open` a
  `false` se desmonta en el mismo render, sin pasar por ningún estado de salida. El
  mecanismo que espera a la animación (`maxTransitionMs`) sólo mide el panel **principal**,
  y no existe un keyframe de salida para el compañero.
- **Arreglo:** mantenerlo montado mientras sale (hay precedente en el repo: el modal ya usa
  un hook de presencia para esto), keyframes de salida, y desmontar en el `animationend`
  con red de seguridad por timer derivada del CSS, que es la regla del sistema de
  movimiento. Cubrir `prefers-reduced-motion` y `data-motion="reduced"`.
- **Check:** `pnpm check` + prueba manual de que cierra animado.

### T9 — Paginación sin "primera" ni "última"

- [x] **Ruta:** `#/data/paginacion` y el footer de la tabla.
- **Hallazgo lateral:** el footer está **duplicado**, una vez en el componente de
  paginación y otra inline en la tabla, cada uno con sus propias labels. Sumar dos botones
  obliga a tocar los dos lugares.
- **Arreglo:** los dos botones con doble flecha, **visibles por defecto** (decisión del
  dueño del design system) con `showEdges={false}` para apagarlos; el footer se extrajo a
  `KapiPaginationFooter` (interno), compartido por paginador y tabla. Mueve las baselines
  de las rutas con footer y va en el CHANGELOG bajo «Cambiado». Labels nuevas por el
  registro, como manda la convención.
- **API pública:** sí. Prop y labels nuevas, más entrada en el CHANGELOG. Es un minor.
- **Check:** `pnpm check` (incluye el gate de superficie pública) + visual de la ruta de
  paginación con la prop encendida en el demo.

## Progreso

**Las nueve cerradas y verificadas.** Gate verde (241 archivos / 2483 tests, venía de
238/2463) y regresión visual en 218 verdes, gate de accesibilidad incluido.

Cuatro baselines se movieron, todas medidas antes de aceptarlas:

| captura | píxeles | mediana | por qué |
| --- | --- | --- | --- |
| `light-data-paginacion` | 173140 | 13 | los botones nuevos |
| `light-data-table-fill` | 380872 | 10 | el marco toma el alto disponible |
| `light-inputs-busqueda-facetada` | 6733 | 90 | las fechas pasan a `dd/mm/aaaa` |
| `light-pantallas-tramites` | 428 | 65 | el pie pasa de `< 1/4 >` a `<< < 1/4 > >>` |

**Una regresión la encontraron las capturas y no los tests:** la primera versión del T7
reservaba el alto con un `<div>` espaciador, y un hijo más suma un hueco entero en cualquier
contenedor con `gap` aunque mida 0. Todo el contenido de las pantallas bajó 14px y el rango de
scroll creció de 829 a 842. La reserva pasó a ser un **margen del propio header**, y las
capturas movidas bajaron de 6 a 4.

## Próximo paso

Abrir el PR. Después, la segunda tanda: resize de `KapiContextSlot`, selección asíncrona, y
medir el modal con el Performance panel.

## Evidencia

`CI=true pnpm check` verde: tokens 25 tests, access 40, ui **239 archivos / 2466 tests**.

Las seis se verificaron **midiendo el DOM en Chromium**, no leyendo el código. Dos de ellas no
estaban resueltas en la primera pasada y se corrigieron después de medir:

| Tarea | Antes | Después |
| --- | --- | --- |
| T1 barra masiva | 150px de alto, **4 filas**, select de 472px | **62px, 1 fila**, select de 220px |
| T2 flecha huérfana | botón `absolute`, celda de alto 0, fuera del viewport | `static`, celda de 32px, en x=94 |
| T3 stepper | escalonado según tuviera label | los **5 arrancan en el mismo top** (657px) |
| T4 label del filtro | label flotando sobre un solo control | segmentado y barra en la misma línea |
| T5 `fill` | marco de 520px fijo | marco de **574px**, footer al ras del fondo, sin scroll espurio |
| T6 fechas | **20** fechas ISO a la vista | **0**; se ven `01/01/2026`, `08/02/2026`… |

Dos correcciones sobre la primera pasada, las dos encontradas midiendo:

1. **T1 no estaba arreglada.** Acotar el ancho del select bajó la barra de 150px a 102px pero
   seguía en **tres filas**: el bloque de acciones se dimensionaba por su contenido
   (shrink-to-fit) y medía 472px cuando necesitaba 486, con 687px libres al lado. Lo que lo
   resuelve es `flex: 1 1 auto` + `min-width: 0` en `.kapi-bulk-bar__actions`.
2. **T6 estaba incompleta.** Los tres chips quedaron bien, pero la **columna "Fecha" de la
   tabla** seguía mostrando ISO: son las 20 fechas que medí. Es el mismo defecto, y el pedido
   era "todas las fechas visibles".

Además se dio vuelta una dependencia: el helper compartido `demo/views/isoDate.ts` importaba
`fmtDate` desde `demo/views/mock/tramites.ts`. Formatear una fecha no es un dato de ejemplo, así
que el formateador vive ahora en `isoDate.ts` y **el mock lo importa de ahí**, no al revés.

Pendiente de esta entrega: `test:visual` (mueve baselines de `tabla-masivas`, `table-fill`,
`busqueda-facetada` y probablemente `inputs/campos` y `tabla-tools`).
