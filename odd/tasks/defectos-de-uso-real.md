# Defectos que destapó usar la librería de verdad

Objetivo: arreglar los tres defectos de `@kapiuara/ui` que salieron al construir pantallas reales en
`ucugestion-v3`. Rama: `fix/defectos-de-uso-real`, sobre `main`.
Entrega: `stacked-to-main`. Runner: `pnpm check` y `pnpm --filter @kapiuara/ui test:visual`.

## Specs

S1. Colisión de `.kapi-filterchip`: la clase tiene DOS dueños.
`styles/kapi.css:1184` la declara como control de filtro (fondo de card, borde de 1.5px,
`--kapi-radius-ctl-sm`, peso 700) y la usan `KapiDropdown` (su disparador),
`KapiTable` (los botones de su barra) y `demo/views/screens/PersonasListView.tsx:228` (su
buscador). `components/navigation/KapiFilterChips.css:8` la REDECLARA entera como píldora
(transparente, 1px, `--kapi-radius-pill`, peso 600) y le gana por orden del bundle.
Medido en el dist publicado de 0.10.0: pos 29094 `background: var(--kapi-card)` / `1.5px`, pos
178986 `background: 0 0` / `1px`.
Alcance: renombrar la PÍLDORA, no la base — el componente ya tiene su espacio de nombres
`kapi-filterchips`, y la base la usan tres lugares contra uno. Clases afectadas:
`kapi-filterchip`, `--sm`, `--primary`, `--danger`, `--warning`, `--success`, `__count`.
Criterio: los tres consumidores de la base recuperan su aspecto; ninguna clase `kapi-*` queda
declarada con propiedades de base en dos archivos distintos; una guarda lo impide a futuro.

S2. `KapiDropdown` acepta `label` y dibuja el rótulo DENTRO de su chip
(`KapiDropdown.tsx:123`: `{label && <span className="kapi-dropdown__label">{label}:</span>}`).
`KapiDatePicker` y `KapiDateRangePicker` no tienen `label` ni `icon`.
Consecuencia medida: una fila de filtros que mezcle los tres no puede quedar alineada sin que el
consumidor se reimplemente el chip a mano, que es lo que hubo que hacer en
`ucugestion-v3/src/views/reportes/partes.tsx`.
Criterio: los dos pickers aceptan `label` e `icon` y los dibujan como `KapiDropdown`; una fila con
dropdown y picker queda a la misma altura y línea base, afirmado por el gate visual.

S3. `KapiDateRangePicker` no puede expresar una punta abierta. Su propio contrato dice: «Sólo
emite rangos completos o vacío: si se cierra con sólo el inicio elegido, vuelve al último rango.»
Se impone en tres lugares: `KapiDateRangePicker.tsx:172` (`pickDay` sólo confirma con
`isCompleteRange`), `dateRangeLogic.ts:69` (`parseRangeText` exige exactamente dos partes
parseables) y el restaurado al cerrar.
Alcance (REVISADO, ver L13): las dos puntas son independientes SIEMPRE, sin prop. Exigir las dos
es validación de la app.
Criterio: los cuatro estados (sólo desde, sólo hasta, ambas, ninguna) se alcanzan por calendario y
por teclado sin encender nada; cerrar con un borrador a medias sigue restaurando el último rango.

## Lo que NO entra

- Abrir las puntas del lado de la API (`ucugestionapi`): es otro repo y otra decisión. El usuario
  lo dejó fuera del foco explícitamente.
- Los dos defectos que eran NUESTROS y ya se arreglaron en `ucugestion-v3`: el vacío que no crecía
  y dejaba subir el pie de paginación, y la prop `card` en una tabla que ya estaba dentro de un
  `PanelCard`.

## Tasks

| ID  | Specs | Ruta     | Estado    | Evidencia |
| --- | ----- | -------- | --------- | --------- |
| T1  | S1    | delegada | pendiente |           |
| T2  | S2    | delegada | pendiente |           |
| T3  | S3    | delegada | pendiente |           |

## Log

L1 — Pedido del usuario, verbatim (2026-11-01):
«cuadn obo hy reusltoado la paigaico ny deams fiajte que deja de estar abajo y queda arriba adema
fiajte lso ifltos qeuida raro ahi dodne estam como eque el de peridoo no coicnde con los otors no
te parece?»
«adeas l ode perido en si n ose si la libeiria sorpotaepro al idea es fialtra por fecha desde
soalemntne o fecha ahsta solemten o fehcas desde y a hasta ambas y aca parece que solo peudo dese
y ahsta»
«aca tien como doblre card o al emnso doble sombra eso se peude configriar o sacar? xq qeuda asi? y
el de arriba no esta iugal solo apso con ese de Títulos de Plan 2024»

L2 — Decisión de alcance, verbatim (2026-11-01): «la idea era probar la libreira si esto es erro de
lbireri si dale hacelo lo de la api y tal es u ncambio epr estmoqasprobnado libreira ahroa».
O sea: lo que sea defecto de librería se arregla en la librería; la API queda fuera del foco.

L3 — De las cuatro cosas que el usuario marcó, DOS eran nuestras y se arreglaron en la app, no acá.
Vale anotarlo para no buscar en la librería un defecto que no tiene: el pie de paginación subía
porque nuestro CSS le daba `flex: 1` al vacío mirando NUESTRA clase `scr__empty`, que sólo lleva el
vacío por omisión; las pantallas que pasan su propio `KapiEmpty` quedaban sin crecer. Y la doble
sombra era la prop `card` de `KapiTable` —documentada: «envuelve la tabla (y su paginación) en una
card»— sobre una tabla que ya vivía dentro de un `PanelCard`. Era la única tabla del proyecto que
la pasaba, lo que explica que el usuario viera el defecto en un solo bloque.

L4 — S1 es el más grave de los tres porque rompe la demo de la propia librería: el buscador de
`PersonasListView` espera el aspecto de control y hoy se dibuja como píldora transparente. Trece
versiones publicadas con eso.

L5 — Sobre el riesgo de S1: renombrar la píldora es un cambio ROMPEDOR para quien estilara
`.kapi-filterchip` esperando la píldora, porque esa regla ya está publicada en 0.10.0. Se acepta
porque 0.11.0 todavía no salió y porque la alternativa —renombrar la base— rompe a tres
consumidores en vez de uno.

L6 — T1 hecho. La píldora pasa a `kapi-filterpill` y la base queda sola en `styles/kapi.css`. Lo
que vale más que el renombre es la guarda, `src/styles/cssOwnership.test.ts`, y su criterio: NO
alcanza con que dos archivos declaren la misma clase —eso es el patrón documentado del repo y da
131 casos—, sino que los dos fijen la misma FAMILIA de propiedades de identidad (`display`,
`background`, `border`, `border-radius`, `padding`, `font-*`) en posición de base incondicional.
Con ese filo, 131 bajan a 1, que era el defecto real; barrido el repo entero (64 archivos CSS,
645 clases con base) no había ninguna otra, así que el test pasa sin lista de excepciones.

Tres cosas que la guarda tuvo que resolver y conviene no reaprender: shorthand y longhand se
agrupan en familia (si no, `background` en un archivo y `background-color` en otro se escapan); el
corte de comas tiene que ser de primer nivel, porque partir `:is(.kapi-input, .kapi-btn)` con un
split crudo inventa tres colisiones inexistentes; y la pertenencia se mira sobre los SELECTORES
parseados y no sobre el texto del archivo, porque los encabezados de este repo nombran la clase
justamente para explicar por qué ya no está ahí.

Y lleva un canario propio (`OWNERS.size > 300` más dos anclas, una base anidada bajo `.kapi {` y
otra a nivel raíz): si el scanner se rompe, el gate tiene que ponerse en rojo, no pasar en falso.

L7 — `touch.css` lleva ahora las DOS clases en la lista de objetivos táctiles. Antes eran la misma,
así que una sola entrada habría dejado a la píldora sin sus 44px en el gate de celular, que corre
con `hasTouch: true`.

L8 — Las baselines visuales se van a mover y NO se tocaron todavía: los tres consumidores recuperan
el aspecto de control, así que cambian `data/tabla`, `data/tabla-tools`, `pantallas/tramites`,
`pantallas/personas`, `campos/inputs` y la de dropdown en `overlays`. La píldora no cambia un
píxel: la base no le aportaba ninguna propiedad que ella no redeclarara.

L9 — T2 hecho, y la solución es mejor que el parche que la motivó. Con `label` o `icon`, el campo
del picker pasa a llevar **la misma clase** `kapi-filterchip` que el disparador de `KapiDropdown`,
no una copia de sus declaraciones. Por eso la fila queda alineada por construcción: es literalmente
el mismo control, no un parecido que se desincroniza en el próximo cambio de token. El rótulo es un
`<label htmlFor>` real, así que además etiqueta el campo —clic enfoca— y lo nombra cuando no hay
`aria-label` ni `KapiField`.

Depende de T1: la clase base recién sirve para esto desde que la píldora dejó de redeclararla.
Encadenado sin planearlo, y es la confirmación de que T1 era el defecto de fondo.

La trampa de `kapi-dp__*` se esquivó con un modificador propio: todo lo nuevo es clase nueva o está
scopeado bajo `.kapi-dp--chip`, que sólo emiten los dos pickers. `KapiCalendar` y `KapiCalendarGrid`
no se tocaron, y dos tests lo sostienen: uno congela la lista de selectores de `KapiDatePicker.css`
que sí alcanzan al calendario compartido (las cuatro que ya existían) y otro monta `KapiCalendar` y
verifica que no dibuja nada del chip.

El ancho del campo va por el atributo nativo `size`, derivado del placeholder. No es un detalle: el
chip se achica al contenido, así que `width: 100%` no tiene contra qué resolver y el input se queda
en los 20 caracteres por omisión del HTML.

L10 — T3 hecho, con `openEnded` opt-in. El teclado es el canal sin ambigüedad (`10/03/2026 –` es
sólo desde) y el calendario suma DOS botones al pie, no uno: un primer click no dice si ese día es
el inicio o el fin, así que con un solo botón «sólo hasta» quedaba inalcanzable por calendario.

Dos decisiones que vale tener escritas. Una: con un `hasta` abierto vigente, el click en un día
completa el `desde` en vez de empezar de cero — sin eso, abrir el calendario sobre un «sólo hasta»
perdía en silencio la punta ya elegida. Otra: cerrar con un borrador a medias SIGUE restaurando el
último rango, incluso encendido. Era el tercer punto donde se imponía el límite, pero ahí el
restaurado es correcto: si cerrar confirmara, los botones del pie no significarían nada.

Los tests que ya existían no se movieron en ningún momento, que era el criterio de S3.

L11 — T2+T3 dan 761 líneas de autor en 11 archivos, sobre el presupuesto de 400. El corte cohesivo
es por spec, pero `KapiDateRangePicker.tsx`, su test y `InputsDemo.tsx` llevan las dos cosas
entrelazadas, así que el split lo hace el autor del cambio y no el padre: partir hunks ajenos a mano
es como se produce un commit intermedio que no compila. Cada mitad tiene que quedar verde sola.

L12 — Lo de la API sigue pendiente y fuera de foco, y conviene no perderlo de vista: la librería ya
puede expresar «sólo desde», pero `reportes.service.ts` interpola siempre las dos puntas y
`extraerPeriodos` sólo acumula si vienen las dos. Hasta que eso cambie, el filtro de período de los
reportes no puede aprovechar `openEnded`.

L13 — Corrección del usuario, verbatim (2026-11-01): «claro si eso lo quiero. el range de desde
soalente o hasta asoalente o ambos es oqeu qneceisto en si y no repdende de uan vista sino qeu es
algo que debe tener el compoetne». Y después: «hacel ode la mejor forma psoible ais queda esalcalbe
buien oy estnadar».

S3 se rehace: `openEnded` SALE y la punta abierta pasa a ser el comportamiento. Se pudo hacer limpio
porque esa prop nunca se publicó —la última en npm es `0.10.0` y entró por #141, sin release—, así
que sacarla no rompe a nadie. Lo que sí cambia para quien venga de `0.10.0` es el comportamiento por
omisión, y va al CHANGELOG como incompatible.

Tres razones, y la tercera es la que decidió:

1. El tipo ya prometía cuatro estados. `KapiDateRange` siempre fue `{ from: Date | null; to: Date |
null }`. Un componente que produce dos de los cuatro que declara obliga a cada consumidor a
   escribir código defensivo para estados «imposibles».
2. Lo que hacía para sostener esa promesa era el defecto, no la regla: descartaba en silencio la
   fecha ya elegida. Detrás de un flag, ese comportamiento hostil quedaba de default.
3. En esta librería los controles NO validan. Se verificó en `KapiField`: `required` pone el
   asterisco y `aria-required`, `status="err"` pinta la ayuda y pone `aria-invalid`; ninguno de los
   dos impide nada. La app decide. `KapiDateRangePicker` era el único control que imponía su regla
   por la fuerza, y eso es lo que lo volvía la excepción.

Lo que NO cambió, a propósito: cerrar con un borrador a medias sigue restaurando el último rango.
Ahí la persona no dijo cuál punta dejaba abierta, y los dos botones del pie son los que dan ese
significado.

L14 — Evidencia. ROJO observado con 4 tests de lógica, uno por función (`formatRange`,
`parseRangeText`, `maskRangeInput`, `pickRangeDay`). Apareció un QUINTO que no estaba previsto: un
test original de `formatRange` afirmaba que una punta sola se dibuja SIN separador, indistinguible
de un rango a medio llenar. Era comportamiento publicado y se cambió a conciencia, con el porqué
escrito al lado.

Verde: 264 archivos, 3006 tests. Son 3 MENOS que antes y es correcto: salieron los cuatro tests del
camino apagado y entró uno nuevo. Ese camino ya no existe.
