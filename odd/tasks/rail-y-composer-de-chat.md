# Rail que no avisa que hay más, y composer de chat con forma de formulario

## Objetivo

Dos bugs encontrados al revisar la familia de chat en el demo. No son de la familia de chat: uno
es de `KapiRail` y el otro del contrato tipográfico del textarea. Se arreglan juntos porque los dos
salieron de la misma sesión de revisión y ninguno llega a 400 líneas.

## Problema

**1. `KapiRail` recorta ítems sin ninguna pista.** `.kapi-rail__scroll` (`kapi.css:285`) tiene
`overflow-y: auto` con `scrollbar-width: none`. Scrollea, pero nada en la pantalla dice que hay más.
El demo tiene 13 grupos; a 1280×800 entran nueve y el décimo aparece **cortado al medio y sin
etiqueta**. Referencia, Chat y Pantallas quedan abajo del corte, inalcanzables salvo que al usuario
se le ocurra scrollear una columna que no parece scrolleable.

Evidencia: captura de `#/pantallas/chat` a 1280×800 — el ícono de Referencia queda partido entre
Hooks/Utilidades y Configuración, y los dos grupos siguientes no se ven.

No es un problema del demo. Cualquier consumidor con suficientes secciones, o con una pantalla
baja, pierde navegación en silencio. El demo sólo es el primero que lo tiene.

**2. El composer de chat tiene forma de campo de formulario, no de barra de chat.** Hereda de
`textarea.kapi-input` (`kapi.css:1623`) un `min-height: 64px`, y de `.kapi-input` (`kapi.css:1582`)
un `font: 600 13px`. Resultado: con una sola línea escrita, el campo mide 64px con el texto pegado
arriba, y ese texto se ve **más pesado que el mensaje en el que se va a convertir**.

La referencia correcta no es WhatsApp: es la burbuja de al lado. `.kapi-bubble` usa
`font-size: var(--kapi-fs-body)` (13.5px), `line-height: 1.45` y no declara peso, así que hereda el
400 de la raíz. Lo que escribís tiene que verse como lo que mandás.

**Matiz sobre la deuda T8 que se cerró recién.** Ahí se borró `.kapi-textarea { min-height: 76px }`
argumentando que los 64px "son los que todo el sistema viene mostrando". Eso sigue siendo cierto y
el borrado sigue estando bien: nadie vio nunca esos 76px. Pero los 64px **sí molestan acá**, y no
porque estén mal en general: están mal para una barra de chat, que es un control de una línea que
crece. El arreglo no es cambiar el 64 global, es que el composer de chat declare su propia altura.

## Alcance autorizado

- `packages/ui/src/components/layout/KapiRail.tsx` + su CSS: pista visual de scroll.
- `packages/ui/src/components/chat/chat.css`: altura y tipografía del campo del composer.
- `packages/ui/src/hooks/rightClick.ts`, `useGlobalRightClick.ts` y `useDragScroll.ts`: que el
  arrastre respete los ejes que el autor dejó cerrados.
- Tests, CHANGELOG y baselines visuales de lo anterior.

**Fuera de alcance:** no se toca `.kapi-input` ni `textarea.kapi-input` global, no se toca
`KapiCommentComposer` (es una caja de comentario de dos filas, otra cosa), no se reduce la cantidad
de grupos del demo (eso taparía el bug en vez de arreglarlo) y no se toca la altura de la pantalla
de chat del demo, que es un tercer tema.

## Tareas

- [x] **T1 — `KapiRail` avisa que hay más.** Usar `useScrollEdges({ axis: "y" })`, que ya existe,
      sobre `.kapi-rail__scroll`, y pintar un degradé arriba y/o abajo según `edges.start` /
      `edges.end` con el token `--kapi-edge-shade`, que ya existe y ya trae override oscuro. El
      degradé es decorativo: `aria-hidden`, sin interceptar el puntero. Sin tokens nuevos.
      Checks: `CI=true pnpm --filter @kapiuara/ui check`, test de `KapiRail` que cubra los dos
      bordes, axe sin violaciones, y una baseline nueva o actualizada.
- [x] **T2 — el campo del composer es una barra de una línea.** En `chat.css`, con selector de
      tipo (`textarea.kapi-chatcomposer__input`, **nunca** la clase sola): `min-height` a
      `var(--kapi-ctl-h)` (40px), `font-size: var(--kapi-fs-body)`, `line-height: 1.45` y peso
      normal, igual que la burbuja. El `padding: var(--kapi-space-5)` heredado ya centra una línea
      en 40px (10 + 19.6 + 10).
      Checks: `CI=true pnpm check`, baselines del grupo `chat` y de `pantallas/chat`.
- [x] **T3 — el arrastre con botón derecho no mueve un eje que el autor cerró.** Reportado por el
      usuario: manteniendo el derecho y arrastrando, el rail se corre en horizontal, aunque no
      tiene ni debería tener scroll en X.
      Causa: `findScrollableAncestor` (`hooks/rightClick.ts`) evalúa bien los dos ejes por separado
      pero **devuelve sólo el elemento y tira el resultado por eje**; después `useGlobalRightClick`
      y `useDragScroll` escriben `scrollLeft` **y** `scrollTop` sin preguntar. El rail califica por
      Y y se lleva la X de arrastre.
      Lo contraintuitivo, y por eso vale un comentario en el código: **`overflow-x: hidden` no
      impide el scroll programático.** Sigue siendo contenedor de scroll en ese eje; sólo recorta y
      le saca la barra al usuario. Un píxel de desborde alcanza para que `scrollLeft` lo mueva.
      Arreglo: un helper puro que reporte los ejes, y que los dos hooks muevan sólo los habilitados.
      Checks: `CI=true pnpm check` con los cuatro casos del helper cubiertos (sólo Y, sólo X, los
      dos, ninguno) y `KapiTable` —que usa `useDragScroll` con los dos ejes legítimos— sin cambios.

- [x] **T4 — el composer es una sola superficie.** Sumada a pedido del usuario. Las acciones y el
      texto van dentro de un `__field` con borde, radio, fondo y `:focus-within`; el botón de
      enviar queda afuera. `err` y `disabled` se mueven a la superficie con `:has()`.
- [x] **T5 — `KapiFacetChip` acepta `value`.** API pública, autorizada aparte. El texto lo arma
      `facetChipText` (puro) y también alimenta el `removeLabel`.
- [x] **T6 — los botones fantasma del composer no se levantan en hover.** Regla de especificidad
      0,5,0 que apaga `transform` y `box-shadow`, fijada por `composerGhostHover.test.ts`.
- [x] **T7 — el catálogo del demo pasa de 13 a 10 grupos** para que el rail entre a 800px de alto.
- [x] **T8 — el id del grupo "Estructura" deja de ser `navigation`.**

## Por qué el selector lleva el tipo

Es la misma trampa que costó la deuda T8 y está documentada en el CHANGELOG `0.6.0`:
`textarea.kapi-input` es (0,2,1) y le gana a cualquier clase suelta (0,2,0), y `textareaClasses`
envuelve a `inputClasses`, así que el elemento **siempre** lleva `kapi-input`. Una regla escrita
`.kapi-chatcomposer__input { min-height: … }` no haría absolutamente nada y el bug seguiría ahí,
con el agravante de que el código diría que está arreglado.

## Criterios de aceptación

- `CI=true pnpm check` verde en los tres paquetes, sin que baje el conteo de tests.
- `pnpm --filter @kapiuara/ui test:visual` verde **dentro de la imagen fijada**, con las baselines
  nuevas commiteadas, y el gate de a11y (`visual/a11y.spec.ts`) sin violaciones en los dos temas.
- A 1280×800, los 13 grupos del rail son alcanzables y se ve que hay más.
- Arrastrar con el derecho sobre el rail no lo corre en horizontal.
- Con una línea escrita, el campo del composer mide una línea y su texto pesa igual que la burbuja.

## TDD

Modo resuelto: **off** (el repo no tiene TDD configurado; se corren los checks funcionales de
siempre). Runner: `vitest` vía `pnpm --filter @kapiuara/ui test`.

## Entrega

Estrategia: `single-pr`. Las tres tareas juntas no llegan a 400 líneas autorizadas, así que van en un
PR con un commit de unidad de trabajo por tarea.

## Progreso

**T1 — hecha, y rehecha.** El primer intento (`2d400f4`) resolvió el aviso con implementación propia:
dos spans sticky con `::before` de 24px pintando `--kapi-edge-shade`, más `railShadeClasses`,
`z-index`, `pointer-events` y un parche móvil en `shell.css`. Funcionaba, pero en claro casi no se
veía, y la causa era estructural: `--kapi-edge-shade` es `rgba(20,16,40,0.06)` y en el rail ese 6%
de tinta cae sobre **espacio en blanco** entre ítems, no sobre contenido como en la tabla.

Rehecha en `626eb05` sobre el motor que ya existía y no habíamos visto: `.kapi-fade-y`
(`kapi.css:487`), manejado por `data-edge-start` / `data-edge-end`, los mismos atributos que
`useScrollEdges` ya produce, y que usa `KapiScrollArea`. **No es un degradé encima: es un
`mask-image`**, así que desvanece el contenido mismo y lee igual sobre cualquier fondo y en los dos
temas, sin depender de ningún token de opacidad. Se fue todo lo de arriba: menos código y mejor
resultado. En móvil rota a `kapi-fade-x` con `SHELL_MOBILE_QUERY`, porque ahí la zona scrollea en X.

Dos cosas reportadas y no tapadas: el anillo de foco se **atenúa** (no se recorta) dentro de la
franja del fade, igual que en `KapiScrollArea`; si molesta, el arreglo sería revelar el ítem
enfocado con `reveal` de `useScrollEdges`, y es una decisión del usuario. Y el escritor analizó esos
riesgos leyendo CSS, no renderizados: el aspecto lo verificó el orquestador en Chromium.

**T2 — hecha** (`64ecf24`). La cuenta de los 40px no cerraba: `box-sizing` es `border-box` y
`.kapi-input` lleva 1.5px de borde, así que una línea medía 42.6px. El `padding-block` pasó a
`calc((var(--kapi-ctl-h) - 3px - 1.45 * var(--kapi-fs-body)) / 2)`.

**T3 — hecha** (`b26819d`). La causa se confirmó: `findScrollableAncestor` evaluaba bien los dos
ejes y **tiraba el resultado**, y los dos hooks escribían `scrollLeft` y `scrollTop` sin mirar.
Ahora `scrollableAxes(el)` reporta los ejes y cada hook mueve sólo los habilitados. Queda escrito en
el código lo contraintuitivo: **`overflow-x: hidden` no impide el scroll programático**.

**T4 — sumada después, a pedido del usuario** (`40c7916`). `KapiComposer` dibujaba sus partes como
cajas sueltas y se leía como barra de herramientas. Ahora es **una sola superficie**
(`__field`) con las acciones y el texto adentro y el botón de enviar afuera, como WhatsApp.
Descartado `KapiInputGroup`: su propio JSDoc no lista `KapiTextarea`, junta controles con
separadores y todos a la misma altura fija. El concepto correcto era `.kapi-inputbox`, pero no se
puede reusar tal cual porque declara `height: var(--kapi-ctl-h)` y `align-items: center`, y un campo
que crece necesita `min-height` y `flex-end`; eso quedó comentado en la regla.
El escritor avisó de algo que no estaba en el encargo y habría roto: los estados `err` y `disabled`
se perdían al sacarle la caja al textarea, así que los movió a la superficie con `:has()`.

**Arreglo lateral** (`251b227`): en la sección async del demo de búsqueda facetada, los chips se
armaban con `label: c.label` (el nombre de la faceta), así que elegir dos carreras dejaba dos chips
idénticos que decían "Carrera". El `value` que el demo pasaba no existe en `KapiFacetChip`. La `key`
tenía el mismo problema. Queda abierta una propuesta de API: sumarle `value?: string` al tipo para
que la forma correcta sea la fácil.

## T5–T8 — cerradas después

**T5 — `value` en `KapiFacetChip`** (`5c97d77`). Autorizada por el usuario. El tipo suma
`value?: string | undefined` y el texto lo arma `facetChipText` (puro, en `facetedSearchLogic.ts`),
que se usa para el chip **y** para el `removeLabel`, así el nombre accesible nunca queda genérico.
Un `value` vacío o sólo espacios cuenta como ausente. El demo async ya no arma dos chips que digan
"Carrera".

**T6 — hover de los fantasma del composer** (`f984eb2`). La regla nueva
`.kapi-chatcomposer__side .kapi-btn--icon:hover:not(:active):not(:disabled)` (especificidad 0,5,0)
le gana a la de `.kapi-btn` (0,4,0) y apaga `transform` y `box-shadow`: adentro de una superficie
compartida un botón no se levanta. Lo fija `composerGhostHover.test.ts`, que lee el CSS del disco.

**T7 — el catálogo pasa de 13 a 10 grupos** (`4548fe2`). Es la opción recomendada en el pendiente de
abajo, autorizada por el usuario. Referencia → Fundamentos, Feedback → Overlays, Layout → Navegación
(etiquetada "Estructura"). 29 rutas cambiaron de prefijo.

**T8 — el id del grupo deja de mentir** (`763f972`). El grupo etiquetado "Estructura" conservaba el
id `navigation`; pasó a `estructura` en `demo/catalog.tsx` y `visual/catalog.spec.ts`.

## Evidencia verificada por el orquestador

- `CI=true pnpm check`: verde. `ui` 221 archivos / 2209 tests, `access` 40, `tokens` 25.
- `test:visual:update` en la imagen fijada: **216 pasados**, `a11y.spec.ts` incluido (57,2s).
- Una corrida anterior falló 4 de 216, y se leyó el error en vez de suponerlo: eran
  `Test timeout … exceeded` en `page.goto`, no violaciones de axe, y las cuatro rutas eran de las
  **no** renombradas. La corrida tardó 2,5m contra 43s: carga de la máquina. `run.sh` restauró las
  baselines sin tocarlas y se reintentó sin cambiar código.
- Las baselines se verificaron por hash, no por confianza: de los 27 renombrados, **25 son
  byte-idénticos** al original y sólo cambian de nombre. Los 2 que sí cambian
  (`estructura-acordeon`, `estructura-responsive`) más los 3 modificados (`light-shell`,
  `dark-shell`, `light-pantallas-portal`) son exactamente las cinco capturas donde aparece el rail.
  `git` los registra como 25 R + 2 A/D + 3 M.
- `light-shell.png` inspeccionada a mano: los 10 grupos entran, con margen, sin fade y sin recorte.
  Era el reclamo original del usuario.
- Antes del reagrupado se habían movido 7 baselines, y las tres inesperadas se midieron en vez de
  asumirlas: diferencia máxima 37–61 sobre 255 con mediana 18–36, en bandas de texto. Si el texto se
  hubiera **movido**, la máxima sería ~200+ (tinta sobre fondo blanco). Es antialiasing: el
  `mask-image` nuevo promueve el rail a capa compuesta y cambia el rasterizado. Con
  `maxDiffPixels: 0` y `threshold: 0.005`, cualquier cambio de composición reescribe baselines.

## Pendiente, decisión del usuario

- **Búsqueda libre por campo elegido.** Hoy la búsqueda libre pega contra un campo fijo. La
  recomendación es que el campo sea *una faceta más*, no un selector aparte: misma forma, misma
  lógica de quitar, misma lectura.
- **Operadores opcionales por tipo de dato.** El `advancedFilter` de `ucugestionfront` es el mismo
  modelo que la búsqueda facetada con el operador fijo en `eq`: lista plana de
  `{field, operator, value, type}`, AND entre campos y OR dentro de uno. Un solo componente con
  operadores opcionales los cubre a los dos. Dato aparte: ese filtro avanzado hoy está roto en modo
  standalone (`ReferenceError` en `setLocalState`/`filterData`, y descarta el valor `0` por un
  chequeo de verdad).
- **Configuración con todos los colores personalizables**, al estilo de los temas de Chrome, para
  levantar otro sistema con otra identidad sobre el mismo design system. Anotado, sin implementar.
- **Anillo de foco dentro del fade del rail.** Se atenúa (no se recorta), igual que en
  `KapiScrollArea`. Si molesta, el arreglo es revelar el ítem enfocado con `reveal` de
  `useScrollEdges`.
