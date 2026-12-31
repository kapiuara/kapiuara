# Changelog — @kapiuara/ui

## 2.79.3 — 2026-12-31

### Arreglado

- **Un campo en el menú ⋯ de `KapiPageHeader` y `KapiFilterBar`:** tocar un select, un interruptor o un campo de texto
  cerraba el menú, y no se podía elegir nada. Ahora sólo lo cierra usar una acción (un botón o un enlace), Escape o
  tocar afuera.
- **Pie de `KapiModal` y `KapiSplitModal` en el celular:** los botones que no entran bajan de renglón. Antes el primero
  se salía por el borde de la pantalla.

## 2.79.2 — 2026-12-30

### Arreglado

- **`KapiPageHeader` con un botón o un avatar junto al título (`chip`) en el celular:** el título queda a la misma altura
  que en las demás cabeceras. El alto táctil del botón lo bajaba hasta 7px.

## 2.79.1 — 2026-12-29

### Arreglado

- **`KapiPageHeader` en una pila (`KapiStack fill`) con contenido largo:** la cabecera se comprimía a mitad del achique y
  el contenido saltaba, hasta 53px en el celular con acciones. Su marca de 1px también se comprimía y subía el título.
- **La altura del título no depende de la tipografía:** se mide desde la mayúscula de la letra en uso (`text-box`; en un
  navegador sin esa propiedad queda como antes, con hasta 3px de diferencia entre letras).
- **`responsive={false}` en el celular:** el título queda a la misma altura que en las demás cabeceras (bajaba 8px).
- **`KapiAppFrame scrollKey` con `KapiCardList positionKey`:** si el marco sube mientras la lista sigue montada (una ruta
  que carga aparte), la posición guardada se conserva.

## 2.79.0 — 2026-12-29

### Agregado

- **`KapiCardList`:** lista de tarjetas que carga de a partes, con «Cargar más» o al llegar al final (`autoLoad`, con un
  tope de páginas seguidas en `autoLoadLimit`). Anuncia cuántas llegaron, lleva el foco a la primera nueva, conserva las
  tarjetas ante un error o una recarga (`stale`) y, con `positionKey`, al volver de una ficha queda donde estaba.
  Textos: clave `cardList`. Partes: `root`, `item`, `more`, `count`.

### Arreglado

- **`stale` en `KapiTable` y `KapiGrid`:** las filas y las tarjetas pierden color en vez de opacidad. Transparentes, los
  textos grises y las etiquetas quedaban por debajo del contraste mínimo de lectura. `KapiGrid` suma arriba la barra fina
  de progreso que ya tenía la tabla.

## 2.78.0 — 2026-12-29

### Cambiado

- **`KapiPageHeader`: el título siempre a la misma altura.** Con o sin `back`, `actions`, `subtitle`, `chip` o `sticky`,
  dentro o fuera de un `KapiStack` y con cualquier `surface`, el primer renglón arranca en el mismo lugar, sea cual sea el
  tamaño de su letra: 28 px hasta la mayúscula en computadora y 23 en el celular, con el relleno de siempre del marco. Antes iba de 22 a 109 px del borde según la pantalla.
  - En el celular las acciones van **debajo** del título; antes iban arriba.
  - Dentro de `KapiAppFrame` y `KapiShell` la cabecera ya no suma relleno arriba al del marco, tampoco sin
    `surface="inset"` ni en el celular. Variable nueva para quien quiera más aire: `--kapi-pageheader-pad-top`. Si la
    cabecera vive en una caja propia sin relleno, ponle relleno a la caja o usa esa variable.
  - La flecha de volver queda centrada con el primer renglón del título; quedaba entre 4 y 11 px más abajo.
  - Con `sticky`, la marca que detecta el desplazamiento ya no suma una separación arriba.

### Arreglado

- **`KapiField` con `width` o `minWidth` de nombre (`"md"`) dentro de `actions` de `KapiPageHeader`:** se pasaba del borde
  derecho; ahora la fila le reserva todo su ancho.

## 2.77.0 — 2026-12-29

### Agregado

- **Esqueletos de cada pieza:** `KapiStat loading` (queda el rótulo), `KapiDescriptionList loading` (quedan las etiquetas),
  `KapiPagination loading` y `KapiFormSkeleton`, que dibuja una etiqueta y un control por campo (`fields`, `cols`).
  `KapiSkeleton inline` ocupa el lugar de un texto sin cambiar el alto del renglón.
- **`KapiGrid stale`:** mientras llega una versión nueva, las tarjetas quedan, atenuadas, y la grilla se marca `aria-busy`.
  Lo mismo que `stale` en `KapiTable`.
- **`KapiTree`:** `renderIcon` pone un ícono antes del nombre, y cada nodo acepta `count` (se lee después del nombre) y
  `separatorBefore`. Partes nuevas para `classNames`: `icon` y `count`.

### Cambiado

- **`KapiSelect multiple` con `variant="chip"`:** es un filtro de una sola línea. Con varios valores muestra el primero y
  cuántos más («Medicina +2») en vez de una caja por valor, que hacía crecer la fila y cortaba los nombres. Se sacan desde
  el menú. `renderValue` sigue ganando y el campo común no cambia. Parte nueva: `more`.

### Arreglado

- **Movimiento reducido:** los esqueletos quedan quietos; antes el brillo seguía, más lento.
- **`KapiTable` cargando:** el pie ya no dice «0–0 de 0» antes de conocer el total, la última página dibuja sólo las filas
  que le quedan, y las filas en gris miden lo mismo que las de verdad.

## 2.76.3 — 2026-12-29

### Arreglado

- **`KapiTabs overflow="scroll"` con la tipografía lenta:** si la fuente terminaba de bajar después de dibujar las pestañas,
  la tira quedaba corrida unos píxeles porque la activa se había acomodado con otros anchos. Ahora se vuelve a acomodar al
  cargar la fuente, salvo que la persona ya haya movido la tira o elegido otra pestaña.

## 2.76.2 — 2026-12-29

### Arreglado

- **La página ya no se desplaza hacia un vacío debajo de una tabla:** con `KapiTable fill` dentro de `KapiAppFrame` y enlaces
  externos en las filas, el texto para lectores de pantalla de las filas de más abajo se salía de la tabla y le daba scroll
  a la página entera. Ahora la tabla lo recorta. Se corrigió igual en todos los contenedores con scroll de la librería
  (modal, panel lateral, listas, árbol virtualizado, tabla dinámica, menús y demás), y una prueba lo exige para los nuevos.
  Si una app posicionaba algo con `position: absolute` dentro de uno de ellos sin un contenedor propio, ahora se ubica
  respecto del contenedor con scroll.

## 2.76.1 — 2026-12-29

### Arreglado

- **`KapiNav singleOpen` ya no deja oculto el enlace actual:** si la persona abría otro grupo y después el activo cambiaba a
  otro enlace del grupo cerrado (con el buscador o con «atrás» del navegador), ese grupo no se reabría. Ahora, cada vez que
  cambia el activo queda abierto sólo su grupo; si el activo no está en ninguno, se cierran todos.

## 2.76.0 — 2026-12-29

### Agregado

- **Buscador en el panel de navegación:** `<KapiNavPanel searchable>` pone un campo fijo arriba de la lista que busca en
  **todo** el árbol, no sólo en el área abierta. Los resultados dicen dónde vive cada uno, primero los del área actual.
  Enter va al primero y Escape vacía la búsqueda; en el celular, elegir uno cierra el cajón. `KapiNavNode.keywords` suma
  otras palabras (siglas, sinónimos) y los textos van en la clave `navPanel` del idioma. Es opcional: sin `searchable` el
  panel queda como estaba.
- **`KapiNav singleOpen`:** en la forma agrupada con `collapsible`, un solo grupo abierto a la vez. Abrir uno cierra el otro
  sin que la cabecera tocada se mueva de lugar, y cuando el activo pasa a otro grupo queda abierto sólo ése. Buscando se
  ven todas las coincidencias. Sirve controlado y sin controlar.
- **`KapiContextSlot tools`:** una fila fija entre la cabecera y la lista, para un buscador o un selector que no se tiene que
  ir al scrollear.

### Arreglado

- **`KapiNavPanel` muestra el ítem actual:** al entrar por un enlace a una página del final del menú, la lista arrancaba
  arriba y no se veía dónde estabas. Ahora el panel se corre hasta el ítem; la página no se mueve.
- **Contraste:** en el tema oscuro el rojo de peligro es un punto más claro (`#f1708f`), porque sobre las filas alternadas de
  una tabla no llegaba al mínimo legible; y las filas de una tabla con `stale` se atenúan menos (al 80%, antes 70%).
- **En el celular los ítems del panel se tocan en 44px de alto**, igual que los títulos de sus grupos.

## 2.75.2 — 2026-12-28

### Arreglado

- **Lo que se abre con animación ya no queda mal medido:** un componente que se montaba adentro de un modal o un panel mientras
  entraba se medía 4% más chico y quedaba así. Se veía en la tabla (borde derecho difuminado aunque no hubiera nada más a la
  derecha), en el fondo de la opción activa de pestañas, segmentos y menús (corrido y angosto) y en `KapiMasonry` (tarjetas
  encimadas). También miden sin la escala `useElementSize`, `KapiFilterBar`, `KapiPageHeader` y las columnas de la tabla.

## 2.75.1 — 2026-12-28

### Arreglado

- **Chips de campo de la tabla dinámica y del selector de columnas:** en el celular, el nombre y la «×» se tocan en 44px de
  alto; el borde del chip los dejaba en 42.

## 2.75.0 — 2026-12-28

### Agregado

- **`KapiRangeSlider`:** deslizador de dos pulgares para un rango «desde–hasta» (`value={[20, 60]}`). Se toca cualquier punto
  de la pista y va el pulgar más cercano; no se cruzan. `step={10}` lo mueve de 10 en 10, `marks` muestra los números,
  `onChangeEnd` avisa al soltar (el momento de consultar la API) y con `name` viajan `name.from` y `name.to`. Con el teclado y
  el lector de pantalla son dos controles, «Desde» y «Hasta». Los textos van en la clave `rangeSlider`.

### Cambiado

- **En el celular no hay letra de menos de 12px** en rótulos de tablas, gráficos, insignias y barra inferior: los tokens
  `--kapi-fs-3xs`, `--kapi-fs-2xs` y `--kapi-fs-caption` valen 12px con el dedo o hasta 768px de ancho. En escritorio no cambia nada.
- **Más fácil de tocar en el celular:** la «×» de los campos y del select, las estrellas y caritas, el nombre de un
  archivo, los grupos del panel y los títulos que ordenan la tabla dinámica se tocan en 44px de alto. El dibujo queda igual.

### Arreglado

- El calendario entra en un celular de 360px: los siete días se salían de la tarjeta.
- `KapiInputGroup` con un campo de texto y un botón ya no estira la página en el celular.
- `KapiTag` con un texto largo dentro de una fila se recorta en vez de salirse.
- La tabla de datos de los gráficos y del mapa de calor se recorre con el teclado cuando no entra a lo ancho.
- El valor de `KapiSlider` no se parte en dos renglones.

## 2.74.0 — 2026-12-28

### Agregado

- **`KapiConditionBuilder`:** filtro avanzado por filas. Cada condición es columna, comparación y valor, unida a la anterior
  con «y» u «o»; se agregan las que hagan falta (`max` pone un tope). Las comparaciones y el control del valor salen del
  tipo de la columna: `text`, `number`, `date`, `options` o `boolean`. Las unidas con «o» forman un grupo, y abajo se lee en
  palabras qué se está filtrando (`summary={false}` lo saca). En el celular cada condición se acomoda en renglones.
- **`applyConditions` y `completeConditions`,** también en `@kapiuara/ui/logic`: la primera filtra las filas; la segunda da
  las condiciones que filtran, para contarlas en el botón que abre el armador.
- **`KapiColumnPicker` `addPlacement`:** `start` deja «Agregar columna» en su propia línea, arriba, y no se corre al agregar;
  `none` no lo dibuja. Por defecto sigue al final (`end`).
- **`KapiTree` `revealSelected`:** al montar y cuando cambia la selección, la lista se corre hasta el nodo elegido si no está a
  la vista. Mueve sólo el panel donde scrollea, nunca la página.
- **`KapiTree` `searchScope="all"`:** con una rama abierta, el buscador busca en todo el árbol. Cada coincidencia sale con su
  camino y elegirla abre la rama donde está. Sin la prop, sigue buscando en la rama abierta.

### Arreglado

- **`KapiNotificationList` `selectable`:** la casilla quedaba pegada al botón de la notificación y era fácil abrirla sin querer.
  Ahora toda su celda tilda y tiene aire hasta el botón; el texto no se mueve.

## 2.73.0 — 2026-12-28

### Agregado

- **Tarjetas más bajas en el celular.** `mobileCards="compact"` en `KapiTable` y `KapiDataTable`: dos datos por renglón
  cuando los dos entran (uno largo toma el suyo entero), la primera columna de título y sin los datos vacíos (`null`,
  `""` o una raya; el `0` se muestra). `mobileCards` a secas sigue igual.
- **Cada columna dice su lugar en la tarjeta**, sin cambiar la tabla ancha: `card: "title" | "half" | "full" | "hidden"`
  y `cardOrder` (menor va antes). Tipo nuevo: `KapiTableCardSpot`.

### Arreglado

- `KapiPanelLabel` después de una lista de un panel lleva el mismo aire arriba que entre dos grupos: el título quedaba
  pegado a la lista anterior.

## 2.72.0 — 2026-12-28

### Agregado

- **`KapiTree` `opensAsBranch`:** en los nodos que digas se entra en vez de desplegarlos. El árbol muestra sólo esa rama, con su nombre de título y un botón «Volver a …». Es optativo: sin la prop, el árbol es el de siempre. Controlable con `branchId` / `defaultBranchId` / `onBranchIdChange`; `treeBranchOf(nodes, id, opensAsBranch)` da la rama donde se ve una página. Textos `back`, `backToStart` y `opensBranch`; partes `branch`, `back` y `title`.
- **`KapiTree` `branchBelow`:** entra de a una rama sólo cuando el panel mide menos de esos px; si se ensancha, vuelve al árbol completo.
- **`KapiTree` `maxIndent`:** cuántos niveles corren hacia adentro.

### Cambiado

- **`KapiTree wrap` en pantalla angosta:** un nombre de un renglón queda centrado en su fila, como en el celular.
- **`KapiTree`, sangría con tope:** después de tres niveles los nodos quedan alineados. Hasta el cuarto nivel se ve igual que antes. `maxIndent={Infinity}` lo deja sin tope.
- **`KapiTree`, nombres largos:** con `wrap` se cortan entre palabras; una fecha o una versión que no entra termina en «…» en vez de partirse. Todo nombre cortado se lee entero al pasar el mouse o enfocar el nodo.

## 2.71.1 — 2026-12-28

### Arreglado

- **Con el teclado del celular abierto, nada queda tapado.** Listas, calendarios, menús y popovers se ubican y se achican según lo que de verdad se ve (`visualViewport`), con scroll propio, y se acomodan de nuevo cuando el teclado aparece, se cierra o la página se corre. `KapiModal`, `KapiSplitModal`, `KapiOffcanvas`, `KapiCommandPalette` y el panel de `KapiFab` terminan donde empieza el teclado, con su pie a la vista. No hay que configurar nada.
- **`KapiTooltip` siempre entra en la pantalla,** también en los gráficos: si no hay lugar a los costados va arriba o abajo, se corre hacia adentro con la flecha en su lugar y, si es más largo que la pantalla, ocupa varias líneas.
- **`KapiRail` y `KapiNavRail` como barra inferior:** un `footer` que sólo informa (la versión del sistema) ya no se dibuja en el celular y los ítems usan todo el ancho. Uno con algo para tocar, como `KapiRailAccount`, se sigue viendo. Parte nueva `footer` en `classNames`.

## 2.71.0 — 2026-12-28

### Nuevo

- **`KapiSlider` `marks`:** marcas con su número bajo la pista. `step={10} marks` pone una por paso y `marks={20}`, una cada 20. Pasan por `formatValue`; si son muchas y no hay ancho, se escribe una de por medio. Partes nuevas `marks` y `mark` en `classNames`.

### Cambiado

- **Comillas comunes en los textos visibles:** «25» pasa a "25" en el aviso de fecha inválida (`KapiDatePicker`, `KapiDateRangePicker`), en los filtros de `KapiColumnPicker` y en `KapiPushNotice`. Una prueba que espere el texto anterior hay que actualizarla.

## 2.70.2 — 2026-12-28

### Arreglado

- **`KapiAppLauncher` y `KapiProductCard`, imagen que no carga:** en vez de una ficha vacía o la imagen rota se ve el ícono o la inicial (en la card, `logo` cae primero a `symbol`). Si cambia la dirección, se intenta de nuevo.

## 2.70.1 — 2026-12-28

### Arreglado

- **«Sin resultados» en `KapiNav`, `KapiActionList`, `KapiCommandPalette`, `KapiAutocomplete` y la lista de `KapiVariableText`:** la región del aviso está desde antes de buscar y sólo cambia su texto. Los lectores de pantalla podían saltearlo si aparecía ya escrito. En pantalla se ve igual.

## 2.70.0 — 2026-12-27

### Agregado

- **Parte `status`** en los `classNames` de `KapiFacetedSearch`: el aviso del menú cuando carga, falla o no hay opciones.

### Cambiado

- **`KapiSelect variant="chip"` con búsqueda** mide lo que su valor, con un mínimo para escribir. Reservaba unos 180px aunque el valor fuera «25», y en una fila de filtros entraban menos. No cambia de ancho al abrirlo ni al buscar.

### Arreglado

- **`KapiFacetedSearch`:** «Buscando…», «Sin opciones» y el error de carga se anuncian a los lectores de pantalla, y el menú ya no deja una lista vacía.
- **`KapiSelect`:** el aviso del menú está desde que se abre y sólo cambia su texto. Los lectores de pantalla podían saltearlo si aparecía ya escrito.

## 2.69.1 — 2026-12-27

### Arreglado

- **`KapiDatePicker` y `KapiDateRangePicker`:** al salir con Tab de un texto que no se acepta, el calendario se cierra y deja ver el motivo. Con un texto válido Tab sigue llevando al calendario.

## 2.69.0 — 2026-12-27

### Agregado

- **`onInvalidChange`** en los campos de fecha recibe `false, "unmounted"` si el campo se desmonta con un texto sin corregir (otra página de una tabla, «Atrás» en `KapiWizard`). Antes llegaba `false`, igual que al corregirlo.
- **Parte `reason`** en los `classNames` de `KapiDatePicker` y `KapiDateRangePicker`: el motivo que se escribe debajo de un campo sin `label`.

### Cambiado

- **Un campo de fecha sin `label`** (un chip, uno con `aria-label` o dentro de un `KapiField`) también escribe debajo por qué no aceptó lo escrito. Antes sólo se ponía rojo. Con `onInputReject` lo sigue diciendo la app.
- **`KapiTable`, una columna `flex` con `minWidth`** lo respeta siempre, no sólo al redimensionar. Antes, varias columnas con `width` la dejaban en el ancho de su palabra más larga. Si no entra, la tabla se desplaza a lo ancho.

### Arreglado

- **`KapiDatePicker` y `KapiDateRangePicker`:** al volver a un campo con error, el calendario se abre debajo del mensaje y no encima.
- **Un campo de fecha como chip** inválido se marca con el borde rojo, y en `KapiFilterBar` los demás filtros quedan a su altura.
- **`KapiSegmented`** inválido se marca con el borde rojo, como `KapiScale` y las opciones. Sólo se veía el mensaje.
- **`KapiSelect multiple`:** una sola opción de nombre largo dejaba un segundo renglón vacío en un campo angosto.
- **`KapiErrorSummary`** ya no agrega «:» a un nombre que termina en un signo («¿Desde dónde respondes?:»).

## 2.68.0 — 2026-12-27

### Cambiado

- **`KapiDatePicker` y `KapiDateRangePicker`: un texto que no se acepta ya no vuelve solo al valor anterior.** Con 08:00 guardado, escribir «25» y tocar Guardar volvía a guardar 08:00 sin que se notara. Ahora «25» queda a la vista marcado como inválido, y Escape vuelve al valor anterior. `onChange` sigue sin llamarse.
- Con un texto así, un `<form>` sin `noValidate` no se envía y `KapiWizard` no avanza: el foco va al campo.

### Agregado

- **`onInvalidChange(invalid)`** en los dos: avisa mientras haya un texto sin aceptar, para no guardar en un formulario con `noValidate` o sin `<form>`.

### Arreglado

- **Enter en esos campos enviaba el formulario con el valor anterior**, sin tomar lo recién escrito.
- `KapiDatePicker mode="datetime"` con la hora a medio escribir («14/10/2026 25») guardaba las 00:00. Ahora es un texto inválido; la fecha sola sigue valiendo.
- Pasar con Tab por una fecha guardada que está fuera de `min`/`max` ya no la marca como error.

## 2.67.1 — 2026-12-27

### Arreglado

- **`KapiDatePicker` con hora perdía la que se escribía sin el cero:** «9:30» se mostraba «93:0» y se borraba al salir. Ahora `9:30` y `930` son `09:30`, también en `datetime`.
- **`KapiDatePicker` y `KapiDateRangePicker` borraban un texto inválido** si el campo estaba vacío. Ahora queda a la vista marcado como inválido, hasta que se corrige. Con un valor anterior siguen volviendo a él.
- Reiniciar el formulario también limpia lo que se había escrito sin confirmar en esos campos.

## 2.67.0 — 2026-12-27

Cómoda en el celular sin configurar nada. Cambia cómo se ven varias pantallas angostas; ningún nombre se quita. Los ejemplos están en la demo, «En el celular».

### Cambiado

- **La letra de lo que se escribe mide 16px** en pantallas táctiles o de hasta 768px. Con menos, iOS acerca la página al tocar un campo.
- **`KapiTable mobileCards` y `KapiDataTable mobileCards`:** en tarjetas ya no hay tope de alto (`58vh`), se desplaza la página. Con `maxHeight` propio sigue igual. Con `fill`, en una tableta el área de filas mide al menos 28rem (o el 70% de la ventana); antes entraba una tarjeta.
- **`KapiDescriptionList columns`** pone menos columnas cuando cada una quedaría con menos de 12rem (`--kapi-dl-col-min`).
- **`KapiBadge`:** hasta 575px de ventana, un texto largo parte en renglones en vez de salirse. En las filas de una tabla sigue en uno.
- **`KapiFieldset` con `legend`** deja más espacio arriba dentro de un `KapiStack`.
- **`KapiWizard sticky`:** los botones llegan al borde del contenedor; en un teléfono, `navVariant="floating"` también. Un paso más alto que la pantalla empieza por el principio, no por el final.
- **`KapiTable`, varias columnas `flex`:** se reparten el ancho que sobra. Antes se lo llevaba la primera.
- **Un control con la prop `error` y sin `label`** tiene siempre su envoltorio `.kapi-field`, aunque `error` venga vacío.
- **`.kapi-prose`:** en un teléfono, una tabla ancha se desplaza sola en vez de correr la página.
- Miden 44px al tacto el botón de copiar de una celda, los botones de `KapiSegmented`, el menú de `KapiTree` y `KapiSlider`.

### Agregado

- **`KapiTable isRowExpandable`:** qué filas se expanden.
- **`KapiGrid fillLastRow`:** con `min`, la última fila ocupa todo el ancho en vez de dejar una tarjeta sola.

### Arreglado

- **`KapiFilterBar layout="grid"` seguía tirando la pantalla al abrir «Más filtros»** («Maximum update depth exceeded») cuando un rango de fechas quedaba en el borde del segundo renglón. En el panel, el rango ahora ocupa dos columnas, como en la fila.
- **`KapiAppBar`:** un trayecto corto en `nav` tocaba la búsqueda entre 769 y 1100px. Ahora cede primero la búsqueda.
- **Un campo sin `label` perdía el foco y lo escrito** cuando aparecía su `error`.
- **`KapiPageHeader sticky`, `KapiToolbar sticky` y `KapiSplit stickySide`** quedaban corridos por el relleno del contenedor y se veía texto por encima; en un `KapiStack fill`, además, se iban a mitad de camino.
- **Un doble clic en el botón que abre un modal** lo abría y lo cerraba.
- Con «reducir movimiento», los menús y ventanas flotantes aparecían un instante en la esquina de la pantalla.

## 2.66.1 — 2026-12-27

### Arreglado

- **`KapiFilterBar layout="grid"` tiraba la pantalla** («Maximum update depth exceeded») en algunos anchos de ventana: donde la grilla gana una columna, la barra de desplazamiento aparecía y desaparecía sin parar. Pasa desde la 2.29.

## 2.66.0 — 2026-12-27

Cambia cómo se ven la cabecera y las tablas en el celular. Sólo hay que tocar código si una hoja o una prueba busca el calendario dentro del campo de fecha.

### Quitado (rompe)

- El calendario de `KapiDatePicker` y `KapiDateRangePicker` ya no está dentro de `.kapi-dp`: va en un portal. Un selector `.kapi-dp .kapi-dp__pop` pasa a ser `.kapi-dp__pop`, y la clase `kapi-dp__pop--up` pasa a ser `data-side="top"`.

### Cambiado

- **`KapiPageHeader`: las acciones no cambian de lugar según el título.** Quedan arriba, a la altura de su primer renglón, y ya no al medio. Bajo 560px van arriba al final, en el renglón de `back` si lo hay, y el título abajo a todo lo ancho; antes iban debajo del título. La cabecera colapsada y `variant="hero"` siguen igual.
- **`KapiTable` en tarjetas:** la casilla de «todos», «Ordenar» y las herramientas van en un solo renglón (eran dos). El ⋯ y la casilla de cada fila comparten renglón con el primer dato.
- **`KapiFilterBar` en el celular, sin búsqueda:** el botón dice «Filtros» en vez de quedar en un ícono solo.

- **El campo de fecha tiene un ancho mínimo**, donde la fecha (o el rango) y el botón se leen enteros aun en una celda angosta.
- Al pasar con Tab a otro campo, el calendario se cierra.

### Arreglado

- **El calendario de los campos de fecha se veía cortado** dentro de una tabla con scroll, un modal o un panel. Ahora se dibuja por encima, sigue al campo al desplazar y siempre entra en la pantalla.
- **`KapiSegmented` en una `KapiFilterBar` en grilla** dejaba su fondo vacío a la derecha: ahora los botones se reparten la celda.
- `KapiWizard` y `KapiTour` llamaban a `scrollIntoView` sin comprobar que exista y rompían las pruebas con jsdom.

## 2.65.0 — 2026-12-27

Lo agregado no cambia nada de lo que existe, y la librería sigue sin dependencias.

### Agregado

- **Exportar a Excel: `exportXlsx`** en `KapiTable` y `KapiFilterTable`. Baja un `.xlsx` con las filas filtradas y ordenadas y las columnas visibles, el encabezado fijo y en negrita, y los números y las fechas como tales. Recibe `fileName`, `sheetName`, `rows` y `onError`, y el código se carga al apretar el botón. Texto `exportXlsx` de `table`.
- **`buildXlsx` y `downloadXlsx`**, para una planilla propia: varias hojas, negrita, fondo, borde, alineación, formatos (`0%`), celdas unidas y anchos. También en `@kapiuara/ui/logic`.
- **`icon`** en los filtros de `KapiFilterTable`.

## 2.64.0 — 2026-12-27

Lo agregado no cambia nada de lo que existe.

### Agregado

- **`KapiFilterTable`**: una `KapiTable` con buscador y filtros arriba, en un solo componente. Encuentra las palabras en cualquier orden y columna, saca las opciones de cada filtro de las propias filas, vuelve a la página 1 al filtrar y dice «Nada coincide con la búsqueda o los filtros» aparte de no tener datos. Con `manual` filtra el servidor: avisa con `onQueryChange`, con espera mientras se escribe. `keepRow` deja siempre a la vista una fila, y `minRows` guarda la barra en las tablas cortas. Textos en la clave `filterTable`.
- **`applyFilterTableQuery` y `filterTableOptions`**: las mismas reglas para una lista que no es una tabla, también en `@kapiuara/ui/logic`.
- **`KapiTable resetPageKey`**: con paginación de cliente y filtros propios de la app, vuelve a la página 1 cuando cambia ese texto.

## 2.63.0 — 2026-12-27

### Agregado

- **`KapiDatePicker` y `KapiDateRangePicker` con `valueType="iso"`**: `value`, `onChange`, `min` y `max` son el texto de la API (`"2026-07-31"`, `"08:30"`), sin convertir a `Date` ni de vuelta. Vacío es `""`. Sin la prop, todo sigue en `Date`. Un arreglo que mezcla los dos selectores (`[KapiDatePicker, KapiDateRangePicker]`) necesita su tipo escrito para dibujarlos. Tipos `KapiDatePickerIsoProps`, `KapiDateRangePickerIsoProps` y `KapiIsoDateRange`.
- **`parseIsoDate` y `formatIsoDate`**: la misma conversión, para usar fuera del campo. Lee el día escrito, sin correrse por el huso horario.

### Cambiado

- **Una fecha tipeada que no se acepta ahora dice por qué.** El campo volvía al valor anterior sin explicación; con `label` o `help` muestra el motivo debajo hasta que se vuelve a escribir o cambia el valor. Con `onInputReject` lo sigue resolviendo la app. Textos `inputInvalid` e `inputOutOfRange` de `calendar`.

## 2.62.0 — 2026-12-26

### Agregado

- **`KapiSelect` acepta números y booleanos** como `value` de las opciones, además de texto, y `onChange` los devuelve tal cual: ya no hace falta `String(id)` de ida y `Number(v)` de vuelta. Con opciones de texto no cambia nada, ni los tipos. Tipos `KapiSelectPrimitive` y `KapiSelectPropsOf<number>`, este último para un envoltorio de la app.

### Cambiado

- **`tokens` de una marca o de una institución** ya no fija los de estructura: capas, espacios, altos de control y anchos y altos de la cáscara. Se ignoran, con un aviso en desarrollo. Colores, letra, radios y sombras siguen igual.

## 2.61.0 — 2026-12-26

Lo agregado no cambia nada de lo que existe. Lo que se ve o se anuncia distinto sin tocar código está en «Arreglado».

### Agregado

- **`KapiToolbar sticky`**: la barra queda fija arriba de lo que scrollea, con el fondo de la página. `--kapi-toolbar-top` la baja si ya hay algo fijo encima.
- **`KapiTree searchable`**: un buscador arriba del árbol, que deja lo que coincide con sus ancestros abiertos y al borrarlo vuelve a lo que estaba abierto.
- **`KapiActionList autoFocusSearch`**: el buscador empieza con el foco, para una lista que se abre en un panel o un diálogo.
- **`KapiTimelineItem.id`**: con él, un ítem nuevo arriba no vuelve a crear los que ya estaban, que perdían el foco y lo escrito.
- **`errorIn`** en los textos de `KapiBlockEditor`.

### Arreglado

- **`KapiBlockEditor`**: un error que llega mientras se escribe en otro lado se anuncia con su bloque («Botón, bloque 2: Falta la dirección»).
- **`KapiVersionHistory`**: una versión que sale de la lista mientras se compara conserva su nombre y su texto; quedaba en «…».
- **`KapiSettingsMatrix`**: `controlProps` de una celda propia trae `aria-describedby` cuando hay algo que explicar (fila bloqueada o apagada, columna deshabilitada, guardando), igual que el interruptor.
- **`KapiNotificationBell`**: «Marcar todas como leídas» llega al alto táctil en el celular.

## 2.60.0 — 2026-12-26

Lo agregado no cambia nada de lo que existe: sin `accent`, el rail queda como estaba.

### Agregado

- **`KapiRail accent`** (también en `KapiNavRail`): el color del sistema en el rail, para reconocer en qué sistema estás cuando el marco no tiene barra superior. `"stripe"` dibuja una franja en el borde de inicio, y arriba en la barra inferior del celular; `"tonal"` tiñe el fondo y pasa el ítem activo al color de la tarjeta. Sale del `accent` de la raíz, como en `KapiAppBar`. Variables `--kapi-rail-accent`, `--kapi-rail-accent-size` y `--kapi-rail-tonal-bg`. Tipo `KapiRailAccent`.

## 2.59.0 — 2026-12-23

Lo agregado no cambia nada de lo que existe. Lo único que se ve distinto sin tocar código está en «Cambiado».

### Agregado

- **`KapiBlockEditor`**: editor de una lista de bloques (una plantilla de correo, una página). La app define los tipos (`types`: `label`, `icon`, `create`, `summary`, `render`) y dibuja los campos; el editor agrega al final o entre dos, abre, reordena, duplica y quita, con el foco y los anuncios resueltos, también si la app tarda en aplicar un cambio o lo rechaza. Quitar no pregunta: deja «Deshacer» en el lugar del bloque. Errores por bloque (`errors`), que abren y enfocan el primero nuevo; `openId`, `defaultOpenId` y `onOpenIdChange`; `max`, `createId`, `readOnly` y `disabled`. Un tipo desconocido se conserva y se muestra. Textos en la clave `blockEditor` (`DEFAULT_BLOCK_EDITOR_LABELS`). Tipos `KapiBlock`, `KapiBlockType`, `KapiBlockTypes`, `KapiBlockFields`, `KapiBlockContext`, `KapiBlockError`, `KapiBlockEditorProps`, `KapiBlockEditorLabels` y `KapiBlockEditorClassNames`.

### Cambiado

- **`KapiSplit stickySide`** mide el contenedor que scrollea (el `<main>` de `KapiAppFrame`, un panel) y toma su alto visible, en lugar del de la ventana; con la página como contenedor no cambia. Cuando otro ítem pasa a ser el actual (`aria-current` o `aria-selected`), la columna lo trae a la vista sin mover la página.

## 2.58.0 — 2026-12-23

Lo agregado no cambia nada de lo que existe. Lo único que se ve distinto sin tocar código está en «Cambiado».

### Agregado

- **`KapiVariableText`**: campo de texto, de un renglón o con `multiline`, con variables `{{nombre}}` dibujadas como fichas. Entra y sale texto plano. Se insertan desde un botón con buscador o escribiendo `{{`, agrupadas (`KapiVariable`: `name`, `label`, `group`, `example`, `required`). Marca las desconocidas con un contorno y un aviso. Es un campo nativo: deshacer, acentos, pegar y selección son los del navegador. Textos en la clave `variableText` (`DEFAULT_VARIABLE_TEXT_LABELS`). Tipos `KapiVariableTextProps`, `KapiVariableTextLabels` y `KapiVariableTextClassNames`.
- **`missingVariables`**, **`unknownVariables`** y **`fillVariables`**, también en `@kapiuara/ui/logic`: las obligatorias que faltan en un texto, las que no están en la lista, y el texto completado con los ejemplos o con valores propios.
- **`KapiMailPreview`**: vista previa de un correo con asunto y remitente, en ancho de escritorio o de celular (`device`), claro u oscuro (`scheme`), y su alternativa en texto (`text`, `format`). El HTML va en un iframe sin scripts, sin acceso a la app y sin navegación. Las imágenes remotas no se cargan hasta pedirlas (`remoteImages`). Textos en la clave `mailPreview` (`DEFAULT_MAIL_PREVIEW_LABELS`). Tipos `KapiMailPreviewProps`, `KapiMailPreviewDevice`, `KapiMailPreviewScheme`, `KapiMailPreviewFormat`, `KapiMailPreviewLabels` y `KapiMailPreviewClassNames`.
- **`KapiVersionHistory`**: historial de versiones (`KapiVersion`) con quién, cuándo, nota y la actual (`currentId`); ver una y comparar dos con `KapiDiff` (`loadText`, `renderVersion`), y restaurar con confirmación (`onRestore`), con el fallo dentro del diálogo. «Cargar más», carga, vacío y error. Textos en la clave `versionHistory` (`DEFAULT_VERSION_HISTORY_LABELS`). Tipos `KapiVersionHistoryProps`, `KapiVersionHistoryLabels` y `KapiVersionHistoryClassNames`.

### Cambiado

- Un `KapiTextarea` con `rows={1}` mide lo que un control, en lugar de 64 px.

## 2.57.0 — 2026-12-23

Todo es aditivo.

### Agregado

- **`KapiSettingsMatrix`**: matriz de preferencias, filas por canales con un interruptor en cada celda. Filas por grupo (`groups`, `groupTitleAs`) con descripción; bloqueadas con su explicación a la vista (`locked`, `lockedReason`); con interruptor general (`hasSwitch`, `enabledRows`, `defaultEnabledRows`, `onEnabledRowsChange`), y columnas que no aplican (`unavailable`). Una casilla prende o apaga una columna o un grupo entero, con estado mixto (`columnToggles`, `groupToggles`), sin tocar lo bloqueado ni lo deshabilitado. `onChange(valor, { cells })` dice qué celdas cambiaron, `saving` marca las que se están guardando y `renderCell` dibuja una celda propia con el nombre ya resuelto. En un ancho angosto cada fila se apila. Textos en la clave `settingsMatrix` (`DEFAULT_SETTINGS_MATRIX_LABELS`). Tipos `KapiSettingsMatrixProps`, `KapiSettingsMatrixRow`, `KapiSettingsMatrixColumn`, `KapiSettingsMatrixGroup`, `KapiSettingsMatrixValue`, `KapiSettingsMatrixChange`, `KapiSettingsMatrixRowChange`, `KapiSettingsMatrixCell`, `KapiSettingsMatrixCellId`, `KapiSettingsMatrixLabels`, `KapiSettingsMatrixClassNames` y `KapiSettingsMatrixTitleElement`.
- **`KapiPushNotice`**: el estado de las notificaciones push en este navegador (`status`: `off`, `on`, `blocked`, `unsupported`), con la acción de cada uno (`onActivate`, `onDeactivate`, `onRecheck`), `loading`, `error`, cómo desbloquearlas (`unblockHelp`) y una X para descartarlo (`onClose`). Recibe el estado: nunca pide el permiso. Textos en la clave `pushNotice` (`DEFAULT_PUSH_NOTICE_LABELS`). Tipos `KapiPushNoticeProps`, `KapiPushNoticeStatus`, `KapiPushNoticeLabels` y `KapiPushNoticeClassNames`.

## 2.56.0 — 2026-12-23

Todo es aditivo: una campana sin los campos ni las props nuevas dibuja el mismo HTML que en la 2.55.0.

### Agregado

- **`KapiNotificationList`**: la bandeja a página completa, con el mismo ítem que la campana. Agrupa por día (`groupByDay`, `groupTitleAs`, `now`), selección múltiple (`selectable`, `selectedIds`, `defaultSelectedIds`, `onSelectedIdsChange`; la barra `KapiBulkBar` la dibuja la app), «Cargar más» (`onLoadMore`, `hasMore`, `loadingMore`), que conserva el foco y anuncia cuántas llegaron, y los estados vacío, cargando y error con reintento (`error`, `onRetry`, `retrying`), que conserva los ítems que había. Textos en la clave `notificationList` (`DEFAULT_NOTIFICATION_LIST_LABELS`). Tipos `KapiNotificationListProps`, `KapiNotificationListLabels`, `KapiNotificationListClassNames` y `KapiNotificationListTitleElement`.
- **`KapiNotification`**, en la campana y en la bandeja: `source` (sistema de origen, con ícono o color; tipo `KapiNotificationSource`), `reason` (por qué llega, con su enlace; `KapiNotificationReason`), `actions` (acciones rápidas siempre a la vista; `KapiNotificationAction`) y `dateText` (la fecha ya escrita por la app, en lugar de la relativa).
- **`KapiNotificationBell tabs`**: pestañas «Todas» y «Sin leer», controladas (`tab`, `onTabChange`) o no (`defaultTab`); tipo `KapiNotificationTab`. **`onPreferences`** suma «Preferencias» al pie, junto a «Ver todas». Textos nuevos en `notificationBell`: `preferences`, `reasonLink`, `tabs`, `tabAll`, `tabUnread` y `emptyUnread`.
- Partes nuevas de `notificationBell`: `tabs`, `row`, `content`, `meta`, `source`, `extra`, `reason`, `reasonLink` y `actions`.

## 2.55.0 — 2026-12-23

Lo agregado no cambia nada sin sus props. Lo que se ve distinto sin tocar código está en «Cambiado».

### Agregado

- **`KapiBarChart max`**: dónde termina el eje de valores. Un porcentaje llega siempre a 100, y dos gráficos pueden compartir la escala. Lo que se pasa se corta en el borde y el texto sigue diciendo el valor; con `diverging` es el final de cada lado.
- **`KapiBarChart palette="ordinal"`** (tipo `KapiBarPalette`): para series que son los pasos de una escala, en orden. Un solo matiz, el del acento, que se aleja del fondo en cada paso; de 2 a 8 pasos, en claro y en oscuro.
- **`KapiBarChart fitLabels`**: la columna de etiquetas de un gráfico acostado se ajusta a la más larga, con `labelWidth` como máximo.
- **`KapiHeatmap formatValue`** (tipo `KapiHeatmapValueContext`): cómo se escribe un valor en la celda, el tooltip y la tabla. Con la prop la celda pasa a llevar el valor escrito; devolver `null` para `place: "cell"` la deja sólo con el color. Parte nueva `value`.
- **`KapiProgress aria-valuetext`**: el texto que anuncia un lector de pantalla en vez del porcentaje redondeado. Antes caía en el contenedor, donde no hacía nada.

### Cambiado

- **`KapiBarChart` acostado, sin apilar:** el valor escrito va siempre entero después de la barra. En un contenedor angosto quedaba mitad adentro y mitad afuera. El área de barras se angosta para hacerle lugar, hasta un tercio del gráfico; un texto más largo sigue en otra línea, y con un eje muy angosto se ocultan algunos números del eje para que no se pisen.

### Arreglado

- `KapiBarChart stacked` en vertical: la pila va centrada sobre el nombre de su categoría. Quedaba contra el borde derecho de su columna.
- `KapiScatterChart` se anuncia como «Gráfico de dispersión», no «Gráfico de líneas» (rótulo nuevo `kindScatter`).
- `KapiFilterBar`: al limpiar, el foco pasa al primer filtro habilitado a la vista, o al botón que los guarda, en vez de perderse con el botón. Si la app ya mueve el foco en `onClear`, se respeta.

## 2.54.0 — 2026-12-22

Todo es aditivo: sin las props nuevas cada control se dibuja igual que en la 2.53.2.

### Agregado

- **`labelSize` en la familia de campos** (`xs`, `sm`, `md`, `lg`, `xl`; `md` es el aspecto de siempre): agranda o achica la etiqueta y, con ella, el espacio hasta el control y la ayuda, para que el título de una pregunta no quede pegado a su control ni la ayuda chica a su lado. Lo aceptan `KapiField`, `KapiFieldset` y los controles con `label` o `legend` propio: `KapiInput`, `KapiTextarea`, `KapiNumberInput`, las entradas con máscara, `KapiNumberStepper`, `KapiSelect`, `KapiAutocomplete`, `KapiTagInput`, `KapiDatePicker`, `KapiDateRangePicker`, `KapiPinInput`, `KapiRating`, `KapiSegmented`, `KapiScale`, `KapiChoiceList`, `KapiMatrix`, `KapiRankList`, `KapiConstantSum` y `KapiRepeater`. Un campo anidado no hereda el tamaño. `KapiSlider` y `KapiChecklist` dibujan su rótulo en su propia fila y no lo tienen; `KapiFileUpload`, `KapiCheckbox`, `KapiSwitch` y `KapiRadio` lo toman del `KapiField labelSize` que los envuelve.
- **`KapiNumberInput align`** (`"end"` de entrada, o `"start"`): el número a la izquierda, para una cantidad suelta que no se compara en columna.
- **`KapiNumberInput width`** (`xs`, `sm`, `md`, `lg`, `full`; los mismos anchos que `KapiField width`): angosta sólo la caja; la etiqueta y la ayuda conservan el renglón.
- **`KapiMatrixColumn.description`**: un texto bajo el rótulo de la columna (los extremos de una escala: «1 · Muy malo», «5 · Muy bueno»). En la lista angosta va al lado del rótulo y forma parte del nombre accesible de cada opción. Parte nueva `columnDescription` (`kapi-matrix__coldesc`).

## 2.53.2 — 2026-12-22

### Arreglado

- **`KapiNumberInput decimals="auto"` lee `15.000` como quince mil.** Con decimales automáticos un único punto seguido de tres cifras se tomaba como decimal, así que `15.000` quedaba en 15 y `1.500` en 1,5. Ahora decide el locale: su separador de miles seguido de exactamente tres cifras es un grupo de miles (`15.000` → 15000 en español, `1,234` → 1234 en inglés) y el otro separador sigue siendo el decimal (`1,234` → 1,234 en español). `1.5`, `1.50` y `3,14159` no cambian, y con decimales fijos nada cambia. `parseTypedAmount` acepta `locale`.

## 2.53.1 — 2026-12-22

### Arreglado

- **`KapiNumberInput` ya no multiplica un importe por una coma repetida.** Un separador de un solo tipo repetido se leía siempre como miles, así que `1234,,50` (una tecla que rebota) daba 123450 y `1,2,3` daba 123. Ahora un separador en la parte entera sólo vale como miles si los grupos son de miles (`1.234.567`, `1,234,567`); lo demás no es un número y el campo conserva el último valor legible.
- `KapiScale stack="narrow"`: las barras apiladas ocupan el ancho de la escala. Medían el del rótulo más largo, porque la regla que lo fijaba estaba sobre la raíz dentro de su propia consulta de contenedor y nunca aplicaba.
- `KapiLineChart`, `KapiPieChart` y `KapiScatterChart` con `view="both"`: el resumen accesible ya no manda a cambiar a la tabla, que está a la vista. `KapiChartLabels` suma `pieSummaryInline`.

### Interno

- El control de especificidad (`scripts/cssEspecificidad.test.mjs`) lee todas las hojas, no sólo `kapi.css`; dos pruebas de `KapiTable` que pasaban sin comprobar nada ahora afirman sus reglas.

## 2.53.0 — 2026-12-22

### Agregado

- **`KapiFileUpload` controlado**: `files` / `defaultFiles` / `onFilesChange` con ítems `KapiFileUploadItem` (`id`, `name`, `size?`, `file?`, `href?`, `status?`, `progress?`, `error?`). Un ítem puede no tener `File` (restaurado de un borrador) y llevar estado: `uploading`, `done` o `error` con su mensaje, que la fila muestra y anuncia. `onRetry` agrega «Reintentar» a las filas con error. `required` (prop o `KapiField`) llega a la zona por su descripción accesible: `aria-required` no es válido en un `role="button"`. Tipos nuevos `KapiFileUploadItem` y `KapiFileUploadStatus`; `KapiFileUploadLabels` suma `done`, `failed`, `retry` y `required`.
- **`KapiNumberInput decimals="auto"`**: conserva los decimales como se escribieron, hasta diez, sin ceros de relleno ni redondeo (30 se lee «30», no «30,00»). Ojo: con `"auto"` un `1.234` se lee como decimal, no como miles.
- **`KapiNumberInput clamp={false}`**: no ajusta a `min`/`max` al salir del campo; el formulario muestra el rango como error.
- **`helpPosition` en `KapiMatrix`, `KapiRankList` y `KapiConstantSum`**: `"above"` pone la ayuda entre el rótulo y el control; el error queda abajo.
- **`KapiScale stack="wrap"`**: en un contenedor angosto las cajas envuelven en renglones con el rótulo inicial arriba y el final abajo. Una escala 0–10 a 390 px pasa de unos 560 px de alto a 134.

### Cambiado

- Las filas de `KapiFileUpload` envuelven (`flex-wrap`): la barra de `progress` ahora sí ocupa su propio renglón, como decía el comentario del CSS, y no se dibuja sobre un ítem `done` o `error`.

## 2.52.1 — 2026-12-22

### Agregado

- **`errorAnnounce` en `KapiMatrix`, `KapiRankList` y `KapiConstantSum`**: con `false` el error no lleva `role="alert"`, para un formulario cuyo `KapiErrorSummary` ya anuncia una vez.
- **`KapiMatrix narrowLayout="inline"`**: en un contenedor angosto, las opciones de cada fila quedan en una línea con su texto debajo, en vez de una por renglón. Para columnas de texto corto (una escala de 1 a 5), donde la lista triplicaba el alto.

### Arreglado

- `KapiFilterBar` ya no cuenta como filtro un hijo `""`: `{(a || b) && <Boton />}` con textos vacíos dejaba una celda vacía con el alto de un control y una fila en blanco.

## 2.52.0 — 2026-12-22

### Agregado

- **`KapiRepeater`** (con `KapiRepeaterCell` y `KapiRepeaterTotal`): filas repetibles con los mismos campos, agregar y quitar con el foco y los anuncios resueltos, y un pie de totales alineado con su columna. Con ancho es una grilla con encabezado; en un contenedor angosto cada fila se apila con sus etiquetas a la vista.
- **`useDiscardGuard`**: aviso de cambios sin guardar al cerrar un modal o un panel lateral. Devuelve un `onClose` que pregunta «¿Descartar los cambios?» cuando hay cambios (`dirty`) y el diálogo para dibujar; cubre Escape, fondo, X y el «Cancelar» de la app.
- **`KapiSelect selectedOption`**: el nombre de un valor ya guardado que no está entre las opciones cargadas (un buscador remoto paginado), sin reemplazar la lista. Texto nuevo `labels.searchPrompt` («Escribe para buscar»).
- **`KapiWizard`**: `asForm` (Enter avanza), `loading`, pasos con `id` que pueden aparecer y desaparecer (`stepId`, `defaultStepId`, `onStepIdChange`), `titleAs` y `focusOnStepChange`.
- **`usePersistentState`**: `maxAge`, `version` también como texto, `validate` y `onDiscard(motivo)`; un valor vencido, de otra versión o con otra forma se descarta y se borra.
- **`KapiBarChart`**: `labelWidth`, `formatValue` (dos valores por barra, también en el tooltip y la tabla), `axisLabel` y `view="both"` (la tabla debajo del gráfico).
- **`KapiHeatmap`**: `labelWidth`, `rowValue` (un total o promedio por fila) y `view="both"`.
- **`helpPosition` y `errorAnnounce`** en los controles que traen su propio campo (`KapiInput`, `KapiTextarea`, `KapiSelect`, `KapiDatePicker` y el resto).

### Cambiado

- `KapiWizard` mueve el foco al paso al cambiar de paso (se apaga con `focusOnStepChange={false}`) y su panel es un grupo con nombre.
- Barras horizontales: los rótulos largos de categoría bajan de línea en vez de cortarse, las etiquetas de valor quedan dentro del gráfico y la primera y la última marca del eje se alinean a los bordes.
- `KapiHeatmap`: un rótulo de fila largo baja de línea.
- Un `KapiSelect` con `loadOptions` y sin resultados para la búsqueda vacía dice «Escribe para buscar».
- `KapiSelectLabels` suma la clave `searchPrompt` y `KapiChartView` el valor `"both"`.

## 2.51.0 — 2026-12-22

### Agregado

- **`KapiNumberInput`: un número que se escribe libre** (importes, cantidades). Acepta coma o punto decimal, muestra los miles al salir del campo y no tiene flechas ni reacciona a la rueda. Al enfocar selecciona todo el texto, así lo que se escribe reemplaza al valor. `decimals`, `min`/`max` (ajustan al salir), `allowNegative`, `prefix`/`suffix` para la moneda o la unidad. Valor `number | null`; con `name` envía el número con punto decimal.
- **`KapiField` y `KapiFieldset`: `helpPosition`** (`below` por defecto, `above` pone la ayuda entre el rótulo y el control) **y `errorAnnounce`** (`false` saca el `role="alert"` del mensaje de error, para formularios con `KapiErrorSummary`, que ya lo anuncia una vez). También en `KapiChoiceList` y `KapiScale`.
- **`KapiFieldset`: `required`, `help`, `error` e `invalid`**, con la misma semántica que `KapiField`: asterisco en la leyenda y el grupo descrito por la ayuda y el error.
- **`KapiChoiceList`: «Otro» con etiqueta visible y largo máximo** (`other={{ fieldLabel, maxLength }}`), **y `maxBehavior="allow"`**, que no bloquea al llegar al máximo ni agrega «Elige hasta N»: la validación queda en la app con `validateChoice`.
- **`KapiScale stack="narrow"`:** la escala sin rótulo por punto pasa a lista en un contenedor angosto.
- **`KapiSegmented` sin selección:** `value` y `defaultValue` aceptan `null` (una pregunta sin responder). `onChange` sigue emitiendo siempre un id.
- **`KapiEmpty titleAs`:** el elemento del título (`h1`…`h6`, `p` o `div`).
- **`KapiCard fill` y `KapiTabPanel fill`:** la cadena de alto ya no se corta dentro de una tarjeta ni de una pestaña; una tabla con `fill` adentro scrollea sus filas.
- **`KapiTable`: `minHeight`, `caption`, `aria-label` y `aria-labelledby`.** Con `fill`, el área de filas tiene un piso (220 px por defecto, o `minHeight`) y por debajo scrollea la página. `caption` nombra la tabla para el lector de pantalla, y `aria-label`/`aria-labelledby` llegan al `<table>`.
- **`KapiGrid min="xs"`** (160 px), para cinco cifras en una fila.
- **`KapiFilterBar`: `minOverflow` y `KapiFilterBarGroup`.** Si quedarían menos de `minOverflow` filtros (3 por defecto) en «Más filtros», quedan a la vista en una segunda línea y el botón no se dibuja. `KapiFilterBarGroup` agrupa filtros que no se separan, como un rango de fechas. En `layout="grid"`, «Más filtros» aparece solo cuando los filtros pasan de dos filas.

### Cambiado

- **El asterisco de obligatorio es rojo** (`--kapi-danger`) en todos los campos.
- **Tarjetas de una misma fila con el mismo alto:** una `KapiCard` o `KapiStat` sola dentro de un `KapiCol` ocupa todo el alto de la columna, y la cabecera de `KapiCard` mide lo mismo con o sin `actions`.
- **`KapiFilterBar layout="row"`:** los controles con rótulo y sin rótulo terminan en la misma línea.
- **`KapiAppBar` en ancho angosto:** la búsqueda no baja del ancho de su botón y las herramientas pasan a otra línea en vez de taparla.
- **`KapiPageHeader` dentro de un marco inset:** la variante por defecto ya no deja el relleno de banda arriba.

## 2.50.0 — 2026-12-22

### Agregado

- **`KapiMatrix`: grilla de preguntas.** Una fila por enunciado y una columna por opción, con una respuesta por fila o varias con `multiple`. Es una tabla real con radios o casillas nativos, y el nombre de cada celda combina fila y columna. En ancho angosto cada fila pasa a ser un bloque con sus opciones y rótulos a la vista, con el mismo DOM. `invalidRows` marca las filas que faltan con ícono y texto, no sólo con color. Con `name`, cada fila se envía como `nombre[fila]`. `matrixUnansweredRows(rows, value)` devuelve las filas sin responder.
- **`KapiRankList`: ordenar opciones por preferencia.** Se ordena arrastrando, con los botones de subir y bajar o con las flechas, Inicio y Fin sobre el asa; cada movimiento se anuncia con la posición nueva. `max` cuenta sólo las primeras N y separa el resto («Sin ordenar»); `rankedIds(value, max)` devuelve las que cuentan. El valor queda en `[]` hasta el primer movimiento o hasta que la persona confirma el orden dado.
- **`KapiConstantSum`: repartir un total entre opciones.** Un campo numérico por opción y una línea con la suma y lo que falta o sobra, que es una región `status` y no depende sólo del color. No bloquea la escritura: la validación sale de `validateConstantSum({ value, total, required })`, que devuelve `required`, `under`, `over` o `null`.
- **`KapiSaveStatus`: estado del guardado automático** de un borrador. Estados `idle`, `saving`, `saved` (con el tiempo relativo desde `savedAt`), `error` (con «Reintentar» si se pasa `onRetry`) y `offline`. Es una región `status` con ícono y texto, y no toma el foco.
- **`KapiBarChart diverging`: barras divergentes** para resultados de escalas de acuerdo. Las series negativas crecen del centro hacia el inicio y las positivas hacia el fin, con la misma línea central y la misma escala en todas las filas. Con `true` el corte sale del orden de las series (la del medio es neutral si son impares); `{ neutral: [ids] }` nombra las neutrales. Implica `stacked` y `horizontal`. Parte nueva: `center`.
- Demo: Inputs · Encuesta · grillas.

### Cambiado

- **Una hoja de CSS por componente.** Las cinco hojas compartidas (`navigation.css`, `display.css`, `feedback.css`, `inputsExtra.css` y `overlays.css`) se partieron en hojas co-locadas, y lo que era de un solo componente salió de la base. Con `styles.css` no cambia nada: son las mismas reglas. Con CSS por componente cada módulo trae sólo lo suyo, y `KapiShell`, `KapiPageHeader`, `KapiNav` y `KapiNavLink` ya no arrastran los estilos de navegación que no dibujan.

### Corregido

- **`KapiErrorSummary`: los enlaces no se leían en tema claro.** Usaban el color de texto sobre fondo sólido (blanco) encima del fondo suave. Ahora usan `--kapi-danger`.
- **`KapiScale` de 0 a 10 desbordaba en ancho angosto.** Las casillas tenían un piso de ancho y la fila se salía de una tarjeta en un teléfono de 360 px. Ahora achican todas por igual.

## 2.49.0 — 2026-12-22

### Agregado

- **`KapiScale`: escala de encuesta** para NPS (0–10), Likert y diferencial semántico. Es un grupo de radios nativos: las flechas mueven y eligen. Los puntos salen de `points` (con rótulo por punto) o de `min`/`max`, con rótulos sólo en los extremos (`startLabel`/`endLabel`). Ningún punto ni rango lleva color propio: sólo el elegido se marca, para no sesgar la respuesta. Con rótulo por punto pasa a lista vertical en un ancho angosto (consulta de contenedor); 0–10 entra en una fila a 400 px. `null` es «sin responder».
- **`KapiChoiceList`: elección simple o múltiple en tarjetas** (`KapiCheckCard`). Cada opción puede llevar descripción e imagen, y el `alt` de la imagen es obligatorio. `other` agrega «Otro» con un campo de texto que aparece y toma el foco al elegirlo (`otherText`/`onOtherTextChange`; su id es `KAPI_CHOICE_OTHER` y en un formulario nativo el texto viaja como `<name>-other`). En la múltiple, `max` bloquea el resto al llegar al tope y lo anuncia («Elige hasta N»), y `columns` (1–3) baja a una columna en un ancho angosto. `validateChoice` devuelve el motivo tipado (`required`, `too-few`, `too-many`, `other-empty`), también desde `@kapiuara/ui/logic`.
- **`KapiErrorSummary`: resumen de errores al enviar** un formulario o un paso. Es un `alert` con un enlace por error: el enlace lleva el foco al campo, o al primer control si el id es de un grupo, y lo trae a la vista. Toma el foco al aparecer y cada vez que llega una lista nueva con errores, o sea en cada envío que sigue fallando (`focusOnMount`). Sin errores no dibuja nada.
- **`KapiRating`: `icon="face"` y `valueLabels`.** Las caritas van de la más triste a la más contenta, todas del mismo color. `valueLabels` nombra cada valor para el lector de pantalla y muestra el rótulo del valor elegido o señalado. Sin estas props el componente no cambia.
- **`KapiSlider`: rótulos en los extremos y estado «sin responder».** `startLabel`/`endLabel` van bajo la pista y parten en líneas. Con `value` o `defaultValue` en `null`, el deslizador no marca ningún valor y `aria-valuetext` dice «Sin responder» (clave nueva de textos `slider.unanswered`) hasta la primera interacción; `onChange` sigue recibiendo un número.
- Demo: Inputs · Encuesta.

### Corregido

- **`KapiCheckCard` como radio:** el punto del radio marcado quedaba claro sobre la tarjeta, porque la regla de la caja del radio pisaba el fondo de `:checked`. Ahora se rellena con el color primario, igual que el checkbox.

## 2.48.0 — 2026-12-21

### Agregado

- **`rowTone` acepta `neutral`:** fondo gris suave para las filas de grupo o subtítulo (antes sólo se podía usar `total`).
- **`KapiPieChart legend={false}`:** saca la leyenda cuando la pantalla ya lista las partes con sus importes. La vista de tabla sigue nombrando cada porción.
- **`onInputReject` en `KapiDatePicker` y `KapiDateRangePicker`:** avisa cuando un texto tipeado no se acepta y el campo vuelve al último valor válido, con el texto y el motivo (`invalid` o `out-of-range`), para mostrarle a la persona por qué.
- **`KapiContextSlot wrapLabels`:** todos sus `KapiPanelItem` pasan un texto largo a dos líneas sin poner `wrap` ítem por ítem; un ítem puede seguir apagándolo con `wrap={false}`.

### Documentado

- **El buscador de una `KapiTable` puede ser el `search` de un `KapiFilterBar` vecino:** `filter={{ text, column: null }}` filtra las filas aunque la tabla no tenga `filterable`, y sus herramientas se suman a la fila de la barra (`dockTools`). Lo fija un test.

## 2.47.0 — 2026-12-21

### Agregado

- **`KapiPieChart`: torta y anillo** (`variant: "pie" | "donut"`). Cada porción toma `--kapi-series-N` en orden; de la novena en adelante se suman en «Otros». Los porcentajes suman siempre 100 (resto mayor) y la vista de tabla accesible es la misma del resto de los gráficos. El anillo muestra el total en el centro (`center` lo cambia; `null` lo saca). Lógica pura pública: `piePercentages`, `pieAngles`, `pieArcPath`, `groupPieSlices` y `seriesColor`, también desde `@kapiuara/ui/logic`.
- **`KapiSeriesSwatch`:** la muestra de color de una serie (`series`, desde 1), para armar leyendas propias fuera de los gráficos.
- **`min` y `max` en `KapiDatePicker`, `KapiCalendar` y `KapiDateRangePicker`.** Los días fuera de rango quedan deshabilitados (no se eligen con el mouse ni con el teclado, que se acota a las puntas) y una fecha tipeada fuera de rango se rechaza como una inválida. En `datetime` se compara por día.
- **Tono por fila en `KapiTable` y `KapiDataTable`:** `rowTone` devuelve `primary`, `info`, `success`, `warning` o `danger` (fondo suave) o `total` (negrita con una línea arriba). La fila seleccionada conserva su color.
- **Sangría por nivel:** `indent` en una columna devuelve el nivel de cada fila (plan de cuentas, estados contables en árbol).
- **`KapiBadge wrap`:** un estado largo parte en líneas dentro de su ancho en vez de quedar en una sola.

### Corregido

- El resumen accesible de los gráficos y del mapa de calor decía «Cambiá»; ahora dice «Cambia», con tuteo como el resto de la librería.

## 2.46.0 — 2026-12-20

### Agregado

- **Paginación con números en `KapiTable`.** `pagination` (servidor y cliente) suma `variant: "numbered"`, que dibuja la tira de números de página en vez de «3 / 20», y `siblings` (páginas vecinas; 0 en pantalla angosta, como `KapiPagination`).
- **Buscador sin selector de columna.** `KapiTableFilter` suma `columnSelect={false}` (y `columns` pasa a ser opcional), y `KapiTable` suma `filterColumnSelect={false}`: queda sólo el campo de texto, para una API que busca con un único parámetro (`q`).
- **Grosor del texto de las celdas.** `cellWeight` en `KapiTable` y `KapiDataTable`, y `weight` en cada columna (`regular`, `medium`, `semibold`, `bold`; la columna le gana a la tabla). Sin las props quedan en seminegrita, como hasta ahora; no cambian la cabecera ni el pie.
- **`KapiDataTable` suma `footer` y `stale`.** El pie de totales es el mismo de `KapiTable` (como función recibe las filas en el orden en que se muestran); `stale` atenúa las filas viejas y avisa `aria-busy` sin saltar de alto. La paginación y la selección siguen siendo de `KapiTable`.
- **Ítems largos del panel.** `KapiPanelItem` con ícono pone el nombre completo como `title` del texto recortado, y suma `wrap` para pasarlo a dos líneas; `KapiNavPanel` suma `wrapLabels` para todos sus ítems.

## 2.45.0 — 2026-12-19

### Cambiado

- **`KapiSteps` horizontal va centrado.** El marcador y el texto quedan en el medio de su columna y la línea une los centros; antes quedaban pegados al inicio. El vertical no cambia.

### Corregido

- **`KapiEmpty` dentro de una tabla vacía queda centrado.** La descripción heredaba el `nowrap` de la celda: no partía en líneas y se corría a la derecha.

## 2.44.0 — 2026-12-19

### Agregado

- **`KapiColumnPicker`: «es distinto de» en columnas de números.** El filtro es `{ not: 7 }` y deja pasar las filas sin dato, igual que en el texto. El tipo `KapiColumnPickerLabels` suma la clave `number`.
- **`cleanPivotValue` es pública**, también desde `@kapiuara/ui/logic`: deja una configuración de `KapiPivot` sin repetidos, sin claves que ya no existen y sin un orden que ya no corresponde.

### Gates

- El arnés de capturas vuelve a medir hasta que el alto se asienta también después de agrandar la ventana. Con el CI cargado sacaba, cada tanto, una segunda foto de más.

## 2.43.0 — 2026-12-19

### Agregado

- **`KapiPivot` ordena al tocar un encabezado.** Una medida: de mayor a menor, al revés y sin orden, dentro de cada grupo. Una dimensión en filas: por nombre y al revés, con «Sin dato» siempre al final. Queda en `value.sort` (tipo `KapiPivotSort`), así que se guarda con el resto, y `pivotData` lo respeta al exportar. `KapiPivotColumn` suma `keys`, los valores de la columna sin traducir.
- **Esconder los campos de `KapiPivot`:** un botón deja sólo la tabla, a todo el ancho. `fieldsOpen`, `defaultFieldsOpen` y `onFieldsOpenChange` lo manejan desde la app.
- **Cada filtro de `KapiPivot` dice cuántos valores hay elegidos, de cuántos** («Estado: Abierto, En curso (2 de 4)»).
- **`KapiColumnPicker`:** el texto suma «es distinto de», «empieza con» y «termina con», y los números y las fechas suman «está vacío». «Es distinto de» deja pasar las filas sin dato.
- **`labels.quote` en `KapiColumnPicker`:** cómo se cita en el chip el texto buscado. Por defecto, «así».

### Cambiado

- **Una dimensión puede estar en Filas y en Columnas a la vez en `KapiPivot`.** El botón «+» ahora la suma y ya no la saca de la otra zona; arrastrar el chip o «Pasar a…» la sigue moviendo.

### Migración

`selectedCount` de `KapiPivotLabels` recibe ahora `(elegidos, total)` y aparece en todos los filtros que filtran: quien lo había cambiado revisa su texto. Los tipos `KapiPivotLabels` y `KapiColumnPickerLabels` suman claves, que sólo afectan a quien arma el objeto completo.

## 2.42.0 — 2026-12-19

### Agregado

- **`KapiPivot`:** tabla dinámica. Los campos se reparten en Filas, Columnas, Medidas y Filtros, arrastrando, con el botón «+» de cada campo o desde el propio chip, que es el camino del teclado y del teléfono. El encabezado se agrupa por nivel, las filas se abren y cierran con su subtotal, y el total, el encabezado y la primera columna quedan fijos. Con muchas filas dibuja sólo las que se ven, y con más de `maxColumns` columnas recorta y lo avisa. Una clave de `value` que ya no existe se ignora, así un enlace viejo no rompe la pantalla.
- **`pivotData`:** la misma cuenta sin la tabla, para exportarla. Recorre los datos una sola vez. `toolbarActions` como función recibe ese resultado.
- **`KapiColumnPicker`:** elegir las columnas de un listado, ordenarlas y filtrarlas en el mismo lugar. Cada chip dice su filtro («Año: 2025, 2026») y al tocarlo abre el de su tipo: texto, número, fecha u opciones.
- **`applyColumnFilters`:** aplica ese resultado a las filas. El texto ignora mayúsculas y acentos, y los dos extremos de un rango entran.
- **`rowGap` y `columnGap` en `KapiGrid` y `KapiCluster`.** Una salida explícita para el caso en que los dos ejes no significan lo mismo: los datos de un acta, donde entre filas es el mismo dato continuando y entre columnas son datos distintos (6px de fila, 16px de columna). Mismo tipo que `gap` (`KapiGap`: nombre de la escala, número en px o largo CSS), y pisan a `gap` **sólo en su eje**: con `gap="md" rowGap="xs"` las columnas quedan en `md` y las filas en `xs`. Un eje sin valor propio ni `gap` sigue con el de `density` o el del contexto, no con el del otro eje.
- **El default no se mueve.** Sin las props nuevas el estilo que se escribe es el mismo de antes (un solo `gap`). Con ellas se escriben las dos longhands y nunca el atajo, para que React no avise al re-renderizar.
- **Por qué no `gap={{ row, column }}`.** `gap` ya es una unión de tres tipos; sumarle un objeto empeora los mensajes de TypeScript y el Playground del demo, que arma un control por prop desde la doc generada, no sabría qué hacer con él. Y los nombres son los de CSS.
- **En la grilla por `columns` y en `responsive`,** `--kapi-grid-gap` sigue siendo el de las **columnas** (con él se calculan los `offset` de `KapiCol` y cuántas columnas entran), y las filas van en `--kapi-grid-row-gap`, que no se hereda a una grilla anidada.
- **Un `gap` de dos valores (`"4px 8px"`) no se combina** con `rowGap`/`columnGap`: una longhand no lo acepta.
- **Fuera de alcance, a propósito:** `KapiStack` y `KapiCenter` no los llevan (una pila no tiene eje de columnas y `KapiCenter` no salta de línea: una prop que no hace nada es el mismo defecto silencioso que `gap="4"`), `KapiSplit` tiene un solo eje y `KapiMasonry` pone la separación vertical con el `margin-bottom` de cada ítem, así que un `rowGap` tocaría el cálculo del empaque: queda como tarea aparte.

### Corregido

- **Elegir en un `KapiSelect`, un menú o un autocompletado dentro de un `KapiPopover` cerraba el popover.** Su lista se dibuja fuera de él, y tocarla contaba como un clic afuera. Ahora lo que se abre desde adentro de una capa es parte de ella; un clic afuera de las dos las cierra a las dos.

### Gates

- **`gapSource.test.ts` ahora mira `rowGap` y `columnGap`.** `\bgap` no encuentra el `gap` dentro de `rowGap`, así que sin nombrarlos en `LENGTH_PROPS` el gate no los veía. Verificado mutando: un `rowGap="4"` en el demo lo pone en rojo.

## 2.41.0 — 2026-12-18

### Agregado

- **`kapiConfirm` y `KapiConfirm` piden un texto: `input={{ label, required, multiline, maxLength }}`.** Es el «¿por qué lo rechaza?», que cada app armaba con un modal propio. El campo toma el foco inicial, `onConfirm` recibe lo escrito sin espacios en los extremos, y si la acción falla el texto queda para reintentar. Obligatorio y vacío no apaga el botón: al apretarlo marca el campo (texto nuevo `labels.required` de la clave `confirm`) y le devuelve el foco. En `kapiConfirm`, con `input` el tipo exige `onConfirm`, porque es el único lugar donde se entrega el texto.
- **`secondaryAction={{ label, onClick }}` en los dos.** Una segunda salida entre Cancelar y Confirmar («Devolver»). Recibe el mismo texto y corre con las mismas reglas que `onConfirm`, pero la promesa de `kapiConfirm` da `false`: `true` sigue siendo sólo la acción principal.
- **`KapiChecklist layout="chips"`:** los ítems como píldoras que se acomodan en renglones. Misma selección y teclado, más izquierda y derecha (con RTL). El alto sale de `--kapi-ctl-h-sm`, así que sube solo al piso táctil.
- **`KapiChecklist collapse={n}`:** muestra los primeros `n` y un botón que dice cuántos faltan y cuántos de ésos están marcados. Buscar muestra todas las coincidencias; «Marcar todo» y Ctrl/Cmd + A alcanzan también a los plegados. Textos nuevos `showMore` y `showLess` de la clave `checklist`.
- **`KapiAvatar icon`:** un ícono en lugar de las iniciales, para un grupo, un sistema o un edificio. Escala con `size`, es decorativo (el nombre sigue saliendo de `name`) y también es el respaldo si la imagen falla.
- **`size` en `KapiDatePicker`, `KapiDateRangePicker` y `KapiSearchChip`**, como campo y como chip, con la escala de los demás controles.
- **Aviso en desarrollo cuando `KapiPageHeader scrollRoot` recibe un elemento que no scrollea.** Pasaba con el `<main>` de `KapiAppFrame layout="fixed"`: el colapso se calculaba mal y nada lo decía.

### Corregido

- **`KapiSelect variant="chip"` ignoraba `size`.** Un chip `sm` y uno `lg` medían lo mismo. Ahora las cuatro piezas que comparten la caja del chip (select, los dos pickers y la búsqueda) respetan la misma escala, y su clase sale de un solo lugar. Sin `size`, nada cambia.
- **Un `KapiContextMenu` con más ítems que el alto de la ventana dejaba los últimos inalcanzables.** El menú raíz ahora tiene tope y scrollea, con la misma señal de «sigue más abajo» de los demás overlays.

- **La tira del panel plegado se confundía con el riel.** Las dos son angostas y del color de la tarjeta, así que pegadas se leían como una sola columna. Ahora las separan 4px de fondo de página, en `KapiShell` y en `KapiAppFrame` con `layout="flow"`. No cambia con `surface="inset"`, en el celular ni en un panel sin riel al lado.

### Migración

Un `KapiSelect variant="chip"` que ya pasaba `size` cambia de alto, porque antes la prop no hacía nada. En `KapiSearchChip`, `size` era el atributo nativo del `<input>` (ancho en caracteres) y ahora es el alto del control: quien lo usaba así fija el ancho con `className`. Los tipos `KapiConfirmLabels` y `KapiChecklistLabels` suman claves: sólo afecta a quien arma el objeto **completo** con ese tipo; `labels={{ … }}` y el locale siguen siendo parciales. `KapiConfirmOptions` ahora es una unión (con `input`, `onConfirm` es obligatorio): una `interface` que la extendía pasa a `type X = KapiConfirmOptions & { … }`.

## 2.40.0 — 2026-12-18

### Agregado

- **El relleno vertical de `KapiPageHeader` sigue a la `density` de la raíz.** Era `--kapi-space-10` escrito en el selector (20px) y no se enteraba de nada: el header era el único bloque grande de la pantalla que se quedaba igual mientras los controles y las filas se comprimían, y un consumidor real lo resolvía con un override en su CSS. Ahora sale de `--kapi-pageheader-pad-y` (token nuevo de `@kapiuara/tokens`): `compact` 16px, `default` 20px (el de siempre, no cambia nada sin `density`), `comfortable` 24px. Va en px y en los dos bloques de densidad, igual que `--kapi-row-y`, y `densityScale.test.mjs` lo exige (sumó una línea a su lista fija).
- **Por qué 16 y 24.** Es relleno de arriba Y de abajo, así que ±4px por lado son ±8px de banda: lo mismo que baja un control `md` en `compact` (40 a 32). Simétrico en los dos sentidos, como `--kapi-row-y` (10/13/16). Y 16px es `--kapi-space-8`, el mismo aire que ya separa el título de las acciones dentro del header: debajo de eso la banda se leería más apretada que lo que lleva adentro.
- **El tamaño del título es un token que se pisa, y la densidad NO lo mueve.** `--kapi-pageheader-title-fs` (valor de hoy: `var(--kapi-fs-4xl)`, 28px) reemplaza al `font-size` escrito en el selector, así que cambiarlo ya no obliga a replicar `.kapi .kapi-pageheader__title`: alcanza con `.kapi { --kapi-pageheader-title-fs: 24px }`. Queda a propósito fuera de los bloques de densidad: el relleno es espacio, que es lo que `density` gradúa; el tamaño del título es jerarquía tipográfica, y si `compact` lo moviera cambiaría la escala de lectura de la página, que es otra decisión que nadie pidió. La flecha de `back` lee el mismo token, así que sigue alineada con la línea del título si se lo pisa.
- **Lo que el token NO gobierna:** el título colapsado (`--fs-xl`) y el del header angosto (bajo 560px, `--fs-3xl`) siguen con su tamaño propio, y `variant="hero"`, `variant="plain"` y la barra colapsada traen su relleno vertical y no leen `--kapi-pageheader-pad-y`. El colapso no se toca: el alto sigue midiéndose del DOM, así que un relleno distinto cierra la suma igual.
- **El demo lo muestra** en «Densidad»: un `KapiPageHeader` en cada una de las tres columnas.

### Gates

- **`packages/tokens/scripts/densityScale.test.mjs`**: cada bloque de densidad mueve exactamente los cinco tamaños de control, `--kapi-row-y` y `--kapi-pageheader-pad-y`. `--kapi-pageheader-title-fs` queda a propósito fuera de la lista (sólo en el bloque base).

### Arreglado (rompe visualmente)

- **La cabecera de página alinea con el contenido de abajo.** `KapiPageHeader` tenía
  `padding-inline: var(--kapi-space-12)`, así que el título, la flecha de volver y las acciones
  quedaban 24px a la derecha de los filtros, las tablas y las tarjetas de la misma pantalla, que
  toman el gutter del área de contenido. La banda en reposo es **invisible** —fondo transparente,
  borde transparente, sin sombra—, así que no había ninguna superficie que justificara el sangrado.
  Medido en la demo: la caja del header arrancaba en el mismo x que el contenido y el título 24px
  más a la derecha. Ahora el relleno lateral es 0 en reposo **y** en la barra fija: sacarlo sólo en
  reposo haría que el título salte de costado al pegarse al scrollear, que es peor que el desfase.
  Las variantes de ancho completo (`hero`, `bleed`) y `plain` fijan el suyo y no cambian.
  **Si tu cabecera va fuera del área de contenido y querés el sangrado de antes**, poné
  `--kapi-pageheader-pad-x: var(--kapi-space-12)`.

### Arreglado

- **La reserva del header colapsable sigue a la densidad.** El `ResizeObserver` del componente
  ignora el alto a propósito (el padding transiciona y reaccionar al alto dispararía en cada frame
  del colapso), así que al mover la densidad en caliente el alto expandido cambiaba y la reserva se
  quedaba con la de antes: medido en Chromium, `compact` se pasaba 8px y `comfortable` quedaba 8px
  corto, con el contenido de abajo saltando al colapsar. Ahora el componente observa el atributo
  `data-density` de la raíz —la señal exacta, que no se repite por frame— y vuelve a medir.
  Lo fija `visual/headerDensity.spec.ts`, en Chromium, porque jsdom no aplica layout.
- **El título colapsado y el de pantalla angosta respetan el override.** Con
  `--kapi-pageheader-title-fs` pisado por debajo de 22px, el título **crecía** al angostar la
  pantalla (el angosto era un `--kapi-fs-3xl` fijo). Los tres tamaños salen ahora de un `min()`
  contra el token, así que la escala queda monótona. Con el valor por defecto resuelven a lo mismo
  de antes: 28px en reposo, 22px angosto, 17px colapsado.

## 2.39.0 — 2026-12-18

### Agregado

- **El arrastre para scrollear se configura para toda la app y se nota que existe.** `useDragScroll` ya permitía mover el scroll arrastrando, pero sólo con el botón derecho y sin ninguna pista: `cursor: grabbing` aparecía recién mientras arrastrabas. Estaba probado, exportado y usado por `KapiTable`, y nadie sabía que estaba ahí (el propio mantenedor afirmó que no existía hasta que un usuario se lo mostró). Ahora el botón que dispara es una decisión de la app: `dragScrollTrigger` en `KapiRoot` y `KapiShell` (`"primary"`, `"secondary"` o `"both"`), y un área lo afina con `useDragScroll({ trigger })`. Precedencia de la casa: default < raíz < prop del área; una raíz anidada sin valor hereda la de arriba. Es una sola perilla arriba y no una por componente porque el gesto tiene que ser el mismo en toda la app. Tipo nuevo: `KapiDragScrollTrigger`.
- **El default sigue siendo el secundario, a propósito.** Pasarlo a primario cambiaría el gesto de todos los consumidores actuales sin ningún error ni aviso, y un cambio de comportamiento silencioso es peor que uno que rompe: nadie se entera hasta que una persona se queja. Quien lo quiere en primario lo pide en la raíz.
- **El compromiso con la selección de texto.** Con el primario el navegador empieza a seleccionar desde el primer píxel, así que no se puede arrastrar y conservar toda la selección. Lo que se hace es lo que ya validó una implementación en producción: hasta 5px de movimiento no se toca nada y el texto se selecciona como siempre; al pasar el umbral se corta la selección que se había empezado (`kapi-grabbing` pone `user-select: none`); y al soltar se traga el click de ese gesto, para que no ordene una columna ni abra una fila. **Lo único que se pierde es seleccionar arrastrando de costado.** Doble y triple click, y cualquier click con Shift, Ctrl, Alt o Meta, siguen siendo de la selección y no arrancan un arrastre. Tampoco arranca sobre un interactivo, sobre algo con arrastre propio (un `draggable`, una imagen, el tirador de resize de una columna, un campo editable), sobre la barra de scroll nativa ni en un área que no tiene nada que scrollear. Mueve los dos ejes que scrolleen.
- **La manito sólo aparece cuando hay desborde real.** `cursor: grab` (clase `kapi-dragscroll`) sale si el disparador incluye el primario y el área desborda en un eje que el autor deja scrollear; un área corta no promete un gesto que no hace nada. Reacciona al desborde (una tabla que se filtra, una ventana que se achica) porque mide con `useScrollEdges`, la misma medida de «hay más contenido de este lado» del resto de la librería, que ahora acepta `ref` y `enabled`. Con el secundario no hay manito: la mano promete el botón izquierdo. Y con el default la medición está apagada, así que un área que no usa el gesto no paga observadores ni re-renders.
- **Dónde está cableado.** Además de `KapiTable`: `KapiScrollArea`, el contenido de `KapiAppFrame` (`.kapi-frame__content`) y el `main` de `KapiShell`. Son áreas de adhesión (`optIn`): sin disparador en la raíz ni en el área no hacen nada, ni siquiera suprimen el menú del click derecho, así que cablearlas no cambia lo que ya andaba. Con áreas anidadas (una tabla dentro del marco) el gesto es de la de adentro. **Quedan afuera, a propósito:** los menús, popovers, selects, listas con teclado, paleta de comandos, paneles y modales (el gesto no les sirve), el código y los diffs (ahí lo que se hace es seleccionar), el hilo de chat (seleccionar para copiar) y los gráficos (tienen hover y puntero propios).
- **El demo lo muestra** en «Hooks › useDragScroll», con el disparador a la vista (secundario, primario, ambos) para probarlo sin tocar código; cambia el de toda la demo.

### Cambiado

- **`.kapi-grabbing` deja de estar atada a `.kapi-tablewrap`.** El cursor `grabbing` y el corte de la selección valen para cualquier área que use el hook; la tabla se ve y se comporta igual. Suma `.kapi-dragscroll` a la hoja base, que subió de techo (94.550 a 94.870 bytes) por eso.

## 2.38.0 — 2026-12-18

### Corregido

- **`KapiPageHeader` ya no vuelve a medirse (ni toca su DOM) cuando el padre renderiza sin que nada cambie.** El efecto de medición dependía de la identidad de `actions`, `meta`, `subtitle`, `leading`, `chip` y `breadcrumbs`: escritos inline en el JSX son objetos nuevos en cada render, así que corría siempre. Y medir no es una lectura, porque `measureHeights` pone y saca clases en el `<header>` para leer sus dos altos. Un consumidor real que observaba ese subárbol con un `MutationObserver` y reaccionaba con un `setState` armaba un lazo: sus mutaciones, su render, props nuevas, el efecto otra vez, más mutaciones. Sólo lo frenaba, a veces, que React corta cuando el estado nuevo es igual al viejo, y por eso se veía «a veces» y en el umbral de colapso. Medido en jsdom sobre un `KapiPageHeader sticky` con `actions` inline en un padre que renderiza una vez: **4 mutaciones de `class` por render del padre, y ahora 0**.
- **La decisión de volver a medir ahora sale de lo que el usuario ve, no de una referencia.** El efecto de medición sólo depende de lo que cambia su montaje (`collapseOnScroll`, `responsive`); el contenido lo vigila otro efecto, que corre en cada render pero únicamente lee: compara el HTML de los hijos del header con el de la última medición y mide sólo si cambió. Un cambio real de contenido (otro rótulo, una acción que entra o pasa al ⋯) sigue remidiendo, así el header no queda con un alto viejo. Que el consumidor memorice cada `actions` de cada pantalla no era una salida.

### Lo que NO se arregló, y por qué

- **Medir sigue mutando el header cuando hay un cambio real**: al montar, al cambiar el ancho, al cambiar el contenido y al cargar las fuentes. Para leer el alto colapsado hay que dejar al header colapsado, y no hay forma de hacerlo sin tocar algo. Se evaluó medir sobre un clon (insertar el nodo también es una mutación, para quien observe un ancestro; el alto natural depende de una container query y de las reglas del header, que no se reproducen fuera de su contenedor) y derivar el colapsado restando lo que desaparece (no muta nada pero copia en JS lo que el CSS decide: padding, tamaño del título, partes ocultas, reglas por container query). Ninguna sale bien sin rediseñar cómo se calcula el alto colapsado. Lo que sí vale ahora es el criterio: **un render que no cambia nada para el usuario no produce mutaciones**. Las que quedan acompañan un cambio real.

### Gates

- **`src/components/layout/KapiPageHeader.measureMutations.test.tsx`**: un render del padre emite cero mutaciones de `class`; tampoco de ningún otro tipo (atributos sin filtro, `childList`, texto), así que cambiar de `class` a `style` no esquiva el gate; y un cambio real de contenido sigue disparando la medición.

## 2.37.0 — 2026-12-18

### Agregado

- **`KapiWizard navVariant="floating"`: la barra de botones `sticky` como card flotante.** Con `sticky` la barra es una franja (`border-top`, fondo de la card, sin relleno horizontal) pensada para ir dentro de una `KapiCard`. Fuera de una card, sobre el fondo de la pantalla, la franja blanca se ve entera y los botones quedan contra el filo; lo reportó un portal real, en una inscripción de aspirante. Con `navVariant="floating"` la barra pasa a ser su propia caja: `radius-xl`, `shadow-sm`, sin `border-top`, despegada del borde (`space-6`) y con relleno en los cuatro lados. Es la receta de las otras barras flotantes (`KapiBulkBar`), todo de tokens: la sombra deriva de la tinta en claro y es negro neutro en oscuro, sin valores nuevos. Valores: `"bar"` (default, la franja de siempre) y `"floating"`; sin `sticky` no hace nada.
- **Es opt-in, y no un cambio del sticky, por la alineación.** La salida obvia era darle relleno horizontal a la franja, y rompe el uso normal: hoy los botones están alineados con los campos de arriba justamente porque ni la barra ni el contenido tienen relleno horizontal. Con relleno, los botones se corren hacia adentro en TODOS los wizards que van dentro de una card, que son la mayoría, para arreglarle algo a los que no. Medido en Chromium sobre una inscripción con `sticky` dentro de una `KapiCard`: borde izquierdo del primer botón y del primer campo, **396px y 396px antes y después**; relleno de la barra `14px 0px`, `border-top` 1px, igual. La otra salida evaluada, que la franja sangre hacia afuera con margen negativo, se descartó para este cambio.
- **Elegir la forma es del consumidor, no de la librería.** Que la barra deba flotar depende de dónde vive el wizard (dentro de una card o sobre el fondo del sistema), y eso no se deduce desde el componente. Por eso es una prop y no una detección.
- **Nombre y tipo.** `navVariant` y no `variant`: el wizard tiene otras partes (la cabecera, el riel) y la prop sólo elige la forma de la barra. Los valores son los de `KapiWizardNavVariant`, tipo nuevo exportado.
- **El demo muestra las dos formas** en «Estructura › Wizard y paneles», dentro de una zona con scroll sobre el fondo del sistema, que es donde se ve para qué sirve.

### Gates

- **`src/components/navigation/KapiWizard.sticky.test.tsx`**: el default no cambia las clases de la raíz (con y sin `sticky`), `bar` es igual al default, `floating` marca la raíz en horizontal y en vertical, sin `sticky` no hace nada, la hoja dibuja la card con tokens y sin `border-top`, y axe.

## 2.36.1 — 2026-12-18

### Corregido

- **Al abrir un grupo del panel, el resaltado del activo quedaba atrás y pintaba otro ítem.** Con el activo en un grupo de abajo, abrir un `KapiPanelGroup` de arriba empuja el ítem activo con la animación de alto del grupo, y el resaltado de `KapiNavPanel` (un indicador aparte, que no se mueve con el ítem) lo perseguía con su propia transición. Medido en Chromium sobre el demo: **hasta 72px de desfase durante medio segundo**, unos dos ítems. En un panel real de celular se veía así: «Actas de examen», el activo, quedaba con su fondo encima de «Mesas pendientes de cierre» y después bajaba, así que parecía que se había activado el otro y que el activo volvía a moverse.
- **La regla ahora es: el indicador DESLIZA cuando cambia el activo y SIGUE al activo cuando sólo se mueve.** Un ítem que cambia de lugar (un grupo de arriba que se abre o se cierra, un panel que cambia de ancho) no es una selección nueva, así que el indicador va pegado a él, sin transición, cuadro a cuadro; la transición vuelve en el cuadro siguiente, así una selección nueva sigue deslizando. Vale para todos los que usan el motor (`useSlidingIndicator`: riel, tabs, segmentado, navegación y listas del panel). Medido después del arreglo, en el momento de pintar: **0px de desfase** en todo el recorrido.

### Gates

- **`src/hooks/useSlidingIndicator.follow.test.tsx`**: el mismo activo que se mueve va sin transición y la recupera al cuadro siguiente; un activo nuevo desliza; re-medir sin movimiento no apaga la transición.

## 2.36.0 — 2026-12-18

### Agregado

- **`KapiAppFrame scrollKey`: al cambiar de pantalla, el contenido vuelve arriba.** Con `layout="flow"` (el default) el único que scrollea es el `<main>`, y ni el router ni el navegador lo tocan: sólo resetean la ventana, que en ese modo no se mueve. Así, después de bajar en una página y pasar a otra desde el menú, la nueva se abría a la misma altura, no arriba. Lo reportó una app real, que lo tapaba en su propio layout poniendo `scrollTop = 0` a mano sobre el `id` del contenido. Ahora se pasa `scrollKey={location.pathname}` (o cualquier valor que identifique la pantalla) y, cuando cambia, el marco lleva su scroll arriba: en `flow` el `<main>`, en `layout="fixed"` el documento. Es opcional y no cambia nada sin ella: el marco nunca mueve el scroll por su cuenta.
- **Lo que NO hace, a propósito.** El primer render no mueve nada (la posición inicial es del navegador: una recarga o un «atrás» que la restaura no se pisa), un re-render con la misma clave tampoco (un filtro o un cambio de estado conservan la posición) y el foco no se toca, porque adónde va al cambiar de ruta lo decide la app. El reset corre en un efecto de layout, antes de pintar, así la página nueva no se ve un cuadro a la altura de la anterior, y compara contra la clave anterior en vez de saltear «el primer efecto», así el doble montaje de `StrictMode` tampoco mueve nada. Conviene pasar sólo lo que cambia de pantalla: con `pathname + search`, un filtro que vive en la URL también volvería arriba.
- **El demo la usa** en los tres marcos de «Estructura › Marco institucional» (`?marco=portal`, `gestion`, `digesto`), que cambian de sección sin recargar.

### Gates

- **`src/components/layout/KapiAppFrame.scrollKey.test.tsx`**: clave nueva en `flow` lleva el contenido arriba y no mueve la ventana; en `fixed` lleva el documento arriba; el primer render, la misma clave y la ausencia de la prop no mueven nada; anda con `contentAs` y claves numéricas; el foco no se mueve.

## 2.35.0 — 2026-12-17

### Agregado

- **Los cuerpos con scroll de los overlays avisan que sigue más abajo.** `KapiOffcanvas`, `KapiModal` (también el de pantalla completa), `KapiPopover`, `KapiCommandPalette`, el menú de `KapiMenuButton` y el submenú de `KapiContextMenu` marcan con `data-edge-start` / `data-edge-end` el lado que tiene más contenido y lo dibujan. Antes ningún overlay usaba el motor de bordes: lo tenían `KapiScrollArea`, `KapiRail`, `KapiContextSlot`, `KapiTabs` y `KapiChatThread`, todos de layout o navegación, y un cuerpo largo se cortaba contra el borde sin ninguna pista de que se podía seguir. No hay prop nueva: la señal es intrínseca, como la animación, y no hay zonas de paginado (las de `KapiScrollArea` compiten con el contenido de un overlay); es sólo la señal visual. Es `useScrollEdges({ axis: "y" })` —los cinco que ya lo usaban son tiras horizontales, el cuerpo de un overlay scrollea en vertical—.
- **Dos formas de dibujarla, y la elección no es estética.** Offcanvas, modal y paleta usan el fade que ya existía (`.kapi-fade-y`, una máscara, la misma de `KapiContextSlot`): no suma CSS a la base. El popover y los menús NO pueden usar una máscara, por dos razones que no se ven en el diff. Son a la vez el scroller y la caja con sombra, y una máscara recorta todo lo que sale de la caja, sombra incluida. Y el menú aloja a su submenú `position: fixed`: `overflow` no recorta a un descendiente fijo, pero una máscara sí, así que un submenú abierto desde un menú que desborda habría quedado cortado. Para esos dos va `overlays/scrollShade.css` (`.kapi-shade-y`): un degradé de la superficie, pegado con `position: sticky` al borde que tiene más, sin tocar el contenido. El color sale de `--kapi-shade-bg` (default `--kapi-card`, con override oscuro; el popover usa `--kapi-surface`).
- **El demo ejercita los seis con contenido que desborda** (modal, modal de pantalla completa, offcanvas, popover con alto acotado, paleta con un grupo «Directorio» de 24 comandos, menú largo y submenú largo), y `visual/a11yOverlays.spec.ts` los abre en claro y oscuro, exige `data-edge-end` y corre axe. Es lo que evita repetir la lección de la 2.34.0: el gate de accesibilidad abre cada ruta sin tocar nada, así que un overlay cerrado no está en el DOM y su señal no tenía ninguna cobertura en Chromium.

### Corregido

- **Un cuerpo que scrollea sin nada enfocable adentro no lo podía recorrer un teclado.** Es una violación seria de axe (`scrollable-region-focusable`) y la ve cualquiera que ponga texto largo en un `KapiModal` o un `KapiOffcanvas`: con la rueda se lee, con el teclado no. La librería ya lo resolvía así en `KapiTable` (`:891`) y en `KapiScrollArea` (`:91`), con un comentario que lo explica; faltaba en los overlays. Ahora el cuerpo del modal y el del offcanvas llevan `tabIndex` **sólo cuando scrollean de verdad** —`edges` es falso de los dos lados sin desborde—, así no se suma una parada de tabulación que no hace nada. Los menús, la paleta y el popover no lo necesitan: los dos primeros siempre traen ítems enfocables y el popover recibe el foco al abrirse.

### Gates

- **`src/components/overlays/scrollEdges.test.tsx`** cubre, para cada overlay, que con desborde aparezca `data-edge-end`, que al scrollear al fondo aparezca `data-edge-start` y desaparezca `data-edge-end`, y que sin desborde no aparezca ninguno. jsdom no tiene layout: la geometría se simula con getters.

### Pendiente, a propósito

- **El menú contextual raíz no scrollea.** `.kapi-ctxmenu` no declara `max-height` ni `overflow`; sólo el submenú (`--sub`) y el menú de `KapiMenuButton` lo hacen. Un `KapiContextMenu` con más ítems que el alto de la pantalla se sale por abajo (el motor de posición lo acota, pero no lo achica). La señal ya está cableada en el cuerpo del menú y aparecerá sola el día que el raíz desborde dentro de un alto máximo.
- **La tira del panel plegado todavía no se distingue del riel.** Se intentó en esta versión y se dio marcha atrás **midiendo**: la tira pasaba a `--kapi-surface`, que en claro es `#f6f5fd` contra el `#f4f2fb` del fondo de página, o sea **2 sobre 255**. Dejaba de confundirse con el riel y pasaba a confundirse con el fondo, que es textual lo que se había reportado. En claro no hay tres neutros disponibles —`card` es el riel y las tarjetas, `bg` es la página, `surface` queda pegado a `bg`—, así que la separación tiene que venir de un **borde** entre riel y tira, no de un relleno distinto. Queda para la siguiente, con la captura oscura de `panel-mini`, que hoy no existe.

## 2.34.0 — 2026-12-17

### Agregado

- **`KapiEventCalendar onDateClick(date, { view })`.** Clic en un día de la vista de mes o de la de año, para flujos como «crear evento en este día» (en FullCalendar era `dateClick`). `view` dice de cuál vista vino (`"month"` o `"year"`) y sale de la vista real, no de un valor fijo: es lo único que le da sentido a ese parámetro. La vista de lista no tiene celdas de día y no dispara nada. `onEventClick` y `onMonthChange` no cambian.
- **Por qué el botón es el NÚMERO del día y no la celda.** La celda del mes ya contiene botones —los eventos cuando hay `onEventClick`, y el «+N más»—, y un `<button>` no puede contener botones: es HTML inválido y axe lo marca. Así que la celda no puede ser el control. El camino de teclado y de lector de pantalla es el número, que pasa a ser un `<button>` con nombre accesible completo («Elegir el martes, 10 de noviembre de 2026», clave `pickDay` de `labels`, con la fecha larga por `formatDate`) y trae Enter y Espacio nativos. El camino de puntero es la celda: un clic en su espacio vacío también dispara `onDateClick`, y se descarta si viene de un botón de adentro, así que un clic en un evento o en «+N» sigue siendo sólo de ese evento. Como el número ya es el control accesible, la celda no suma otro tabstop ni un rol.
- **Sin `onDateClick` no se dibuja ningún control.** Es la misma regla que ya tenían los eventos con `onEventClick`: un control que no hace nada igual recibe foco y promete algo que no va a pasar. El número del día sigue siendo el `<span>` de siempre y el tab order no cambia. En la vista de año los mini-días pasan a botones con la misma condición, salvo los de relleno de los meses vecinos, que no se eligen.
- El número del día como botón mide al menos 24px (piso de WCAG 2.5.8): el «hoy» pasa de 20 a 24px de alto sólo cuando hay `onDateClick`.
- **El mini-día de la vista de año también declara el piso de 24px, y hoy no cambia un píxel.** Su lado sale de la proporción de la grilla: barriendo de 360px a 1920px el mínimo medido es **24,0px exacto, a 1600px**, y ninguno queda por debajo. O sea que el objetivo táctil alcanzaba por geometría, pero por un décimo. Queda declarado en la regla para que lo garantice el CSS y no la casualidad: si mañana cambia el ancho de un mini-mes o el espaciado de la grilla, no se cae en silencio en un ancho que ninguna captura fotografía.
- **El demo ejercita la prop nueva**, en la vista de mes y en la de año. No es cosmético: el gate de accesibilidad (`visual/a11y.spec.ts`) es el único que corre en Chromium real y mide tamaño de objetivo y contraste, y mira el demo compilado. Una función que el demo no usa no tiene ninguna cobertura en navegador.

## 2.33.0 — 2026-12-17

### Corregido

- **Los chips de filtro no tenían el mismo alto entre sí ni el mismo que el resto de los controles.** `.kapi-filterchip` era la única familia de controles de la librería sin `height` ni `min-height`: su alto salía del relleno más la caja de línea de su contenido. Y es la caja compartida de tres componentes que meten contenidos distintos —el chip de `KapiSelect` mete un `<span>`, el de `KapiDatePicker` y `KapiDateRangePicker` meten un `<input>` de verdad y dos íconos, `KapiSearchChip` mete un campo de texto—, así que en una misma fila de filtros el rango de fechas se veía más alto que el select de al lado. **Medido en el demo a 1280px: el mismo chip daba 33px en una pantalla y 34px en otra, contra los 40px del botón de al lado.** Ahora deriva de `--kapi-ctl-h`, como el resto, y los tres dan 40. Por lo mismo, un chip vacío ya no mide menos que uno con valor cargado.
- **En el celular los chips de filtro no llegaban al objetivo táctil (WCAG 2.5.5).** Es el mismo defecto y conviene leerlo junto: `touch.css` sube los controles a `--kapi-tap` (44px) **redefiniendo `--kapi-ctl-h*`**, así que un control que no deriva de esos tokens no sube. **Medido a 390px: el chip se quedaba en 32px mientras el botón, el select y la búsqueda facetada de la misma fila daban 44.** Derivar el alto lo arregla sin una sola regla táctil nueva. Estaba tapado: el CSS del demo tenía su propio bloque `@media (pointer: coarse)` que subía los chips a 44px **sólo ahí**, y el gate de accesibilidad corre contra el demo, así que medía 44 mientras el consumidor recibía 32. Ese parche se borró, y con él `.kapi-filterpill` entró de verdad a la lista táctil de `touch.css`, que decía tenerla desde siempre y no la tenía.

### Gates

- **`src/styles/controlHeightSource.test.ts`.** Exige que cada familia de controles —input, inputbox, select, chip de filtro, taginput, facetas, disparador de búsqueda y botón— declare un alto que llegue a `--kapi-ctl-h*` o `--kapi-tap`, siguiendo hasta dos saltos de variable propia. Es el complemento de `controlHeights.test.ts` y hacen falta los dos: aquél caza un alto en px escrito a mano, o sea mira el VALOR de lo declarado; éste mira la AUSENCIA, que es por donde entró este defecto. Un control nuevo que comparta fila con esos se suma a su lista.

### Pendiente, a propósito

- **El chip de filtro todavía ignora la prop `size`.** `KapiSelect variant="chip"` emite `kapi-filterchip kapisel--chip` y nunca `kapisel--<size>`, así que un chip `sm` y uno `lg` miden lo mismo: los 40px de `md`. Esta versión empareja los chips entre sí y con los controles `md` de su fila, que es el caso reportado. Hacer que el chip respete `size` es un cambio de TSX en tres componentes y queda para después.

## 2.32.0 — 2026-12-17

### Agregado

- **`KapiCard nested`.** Una card DENTRO de otra queda sin sombra y con un borde de línea fina, para que se lea como una subdivisión y no como otra capa flotando encima: dos sombras encimadas se ven como un borde sucio, y tres como suciedad a secas. Trae su borde él solo, así que no hace falta sumarle `bordered`; el mismo `--kapi-card-border` cambia los dos. Reemplaza el `style={{ boxShadow: "none" }}` que las apps venían poniendo a mano.
- **`KapiGrid alignControls`.** Los controles de una misma fila quedan a la misma altura aunque sus etiquetas ocupen distinta cantidad de renglones. Cada celda de la grilla es independiente, así que una etiqueta que corta en dos bajaba su control y rompía la línea con sus vecinos, y la librería no tenía con qué resolverlo. Reserva la misma altura de etiqueta para todos los campos de la grilla, en renglones de la propia etiqueta, así la reserva sigue a su tipografía; cuántos renglones sale de `--kapi-grid-label-lines` (default `2`). Es opt-in: cuando ninguna etiqueta corta, la fila queda un renglón más alta.
- **`KapiWizard sticky`.** Pega la barra de botones al borde inferior del contenedor que scrollea, para que «Atrás / Siguiente / Cancelar» no queden abajo de un paso largo y fuera de la pantalla (pasaba con un paso de veinte campos, incluso a 1920x1080). Es `position: sticky` y no `fixed`, y de ahí sale lo mejor del arreglo: la barra se pega sólo mientras el paso pasa el borde de la zona que scrollea, así que un paso que entra completo se ve exactamente igual que antes, y al llegar al final la barra vuelve sola a su lugar y no tapa el último campo. Es opt-in porque pegada necesita fondo opaco —si no, se leen encimados los botones y el contenido que pasa por debajo— y el fondo que corresponde depende de la superficie donde la app pone el asistente; usa `--kapi-card`, el mismo de `KapiBulkBar` y `KapiUnsavedBar`. Sirve en las dos orientaciones. Ojo: a `sticky` lo anula un ancestro con `overflow: hidden`/`clip` o con `transform`.

### Cambiado

- **`KapiPageHeader` ya no pinta una banda blanca en reposo: la banda aparece cuando está pegado.** El fondo del header era `--kapi-card` SIEMPRE, y en reposo el header no lleva borde ni sombra (las dos aparecen recién al colapsar), así que sobre una página de `--kapi-bg` quedaba una banda blanca suelta: una superficie distinta del resto de la pantalla sin ningún borde que la explique. Medido en un front real, el header daba `rgb(255,255,255)` dentro de un contenedor de `rgb(244,242,251)`, sin ninguna card en el medio, y como sale de una plantilla de ficha afectaba a todas sus pantallas. Ahora en reposo es `transparent` y toma el fondo de la superficie que lo contiene, y el fondo opaco, el borde y la sombra los pone la clase nueva `--stuck`, que es cuando de verdad pasa contenido por debajo. **Qué cambia para el consumidor:** un header sobre una card se ve igual que antes (hereda `--kapi-card`); uno sobre el fondo de la página pierde la banda en reposo y la recupera al scrollear. `variant="plain"` y `variant="hero"` no cambian. Ojo con un detalle: `--stuck` es una clase aparte de `--collapsed` a propósito, porque `sticky` con `collapseOnScroll={false}` nunca recibe `--collapsed` y se habría quedado transparente justo mientras está pegado; por eso el centinela ahora se dibuja también con `sticky` sin colapso.

### Corregido

- **`KapiPageHeader` reacomodaba sus acciones a mitad del colapso.** Al colapsar transicionan el relleno de la cabecera, el tamaño del título y el `gap` de los botones, y el observer que decide cuántas acciones entran miraba ese mismo elemento sin filtrar por ancho: disparaba en cada frame y medía un estado intermedio que no existe. Los anchos quedaban guardados mal, así que las acciones entraban y salían del menú ⋯ en pleno scroll y la cabecera quedaba torcida después de terminar.
- **El texto de sugerencia de los campos se leía como un dato ya cargado.** Los campos escriben su valor en peso 600 y la sugerencia sólo pisaba el color, así que a igual peso y tamaño «2018» o «Técnico mecánico electricista» pasaban por valores del formulario. Ahora las siete piezas de sugerencia de la librería declaran `font-weight: 400`: `KapiInput` (y con él `KapiTextarea`), `KapiSelect`, el campo con adornos, `KapiTagInput`, `KapiSearchChip`, `KapiFacetedSearch` y `KapiCommandPalette`, que venía en 700. **El color no se aclaró, y no es un olvido:** `--kapi-muted-2` mide 5,14:1 sobre `--kapi-bg`, la superficie clara más oscura y por lo tanto la que manda, y el siguiente paso de la rampa cae a 4,48:1, abajo de AA. Lo que la rampa de énfasis de `tokens.css` ya decía: desde `ink-3` la diferencia la termina de hacer el peso, no el color.
- **Un `KapiSelect` bloqueado se leía como uno a medio cargar, y su motivo quedaba ilegible.** `.kapisel--disabled` apagaba con `opacity: 0.55` sobre toda la caja, y era el único campo de la librería que lo hacía: `.kapi-input:disabled`, `.kapi-inputbox.is-disabled` y el propio chip del select usan los mismos tres tokens (`--kapi-soft` de fondo, `--kapi-muted` de tinta, `not-allowed` de cursor). La diferencia no era cosmética: una opacidad apaga el contenido, así que hundía el contraste del texto muy por debajo de AA y el motivo del bloqueo —«Elegí primero un país», en el placeholder o en `help`— quedaba ilegible justo cuando más hace falta leerlo. Ahora cambia la superficie, como el resto.

## 2.31.1 — 2026-12-15

### Corregido

- **Un `KapiDateRangePicker` con sus dos fechas ya no tapa el filtro de al lado en `KapiFilterBar layout="grid"`.** El chip medía 337px en una celda de 246px. Ahora llena su celda, y el rango ocupa dos columnas cuando la grilla las tiene, así que las dos fechas se leen enteras. Con una sola columna el texto se corta con «…».
- **`KapiAuthLayout layout="centered"` sin presentación centra el formulario.** Sin `eyebrow`, `headline`, `lead` ni `aside` la columna del texto quedaba reservada y vacía, y el formulario corrido a la derecha.

## 2.31.0 — 2026-12-15

### Agregado

- **`KapiCommandPalette` busca también en el servidor.** `onQueryChange` avisa cada cambio del texto, `loading` muestra la espera (spinner en lugar de la lupa, `aria-busy`, aviso `labels.searching`, clave nueva, y sin «Sin resultados» mientras busca) y un grupo con `remote: true` muestra sus comandos tal como llegan, sin volver a filtrarlos por el texto. Sirve para sumar personas o expedientes a la paleta que ya lleva a las pantallas.

## 2.30.0 — 2026-12-15

### Agregado

- **`KapiSearchChip loading`.** Mientras se busca en el servidor, un spinner chico reemplaza a la lupa, el campo toma `aria-busy` y un aviso para lectores dice `labels.searching` (clave nueva, «Buscando…»). Mismos tiempos que `KapiInput loading`: una respuesta rápida no parpadea. Reemplaza el `KapiSpinner` que las apps ponían al lado.
- **`KapiSplit stickySide`.** La columna lateral queda a la vista mientras scrollea el contenido, con el alto de lo visible y su propio scroll. Apilada vuelve a su lugar. Es para una navegación de secciones al lado de un contenido largo.

### Corregido

- **Un ítem de `KapiContextPanel` con segunda línea (`detail`) perdía su `icon`.** Ahora va en el círculo del avatar; con `initials` siguen ganando las iniciales.

## 2.29.4 — 2026-12-15

### Corregido

- **Los ítems del panel (`KapiPanelItem`, `KapiNavPanel`, `KapiContextPanel`) no respondían al pasar el puntero.** Sólo el encabezado de un grupo (`KapiPanelGroup`) tenía hover, así que en un mismo panel unas filas se pintaban y otras no. Ahora los ítems y los recientes que no están activos toman `--kapi-surface` al pasar el puntero; el activo lo sigue pintando el indicador deslizante.

## 2.29.3 — 2026-12-15

### Corregido

- **Una tabla en tarjetas (`mobileCards`) dentro de un `KapiCard flush` ya no queda pegada al borde.**
  La tarjeta `flush` no tiene relleno, así que en un teléfono el «Ordenar» y cada fila tocaban el
  contorno de la tarjeta. Ahora, sólo en modo tarjeta, el orden y el área de filas toman el mismo aire
  que ya tenía la tabla con `card`. En ancho no cambia nada.
- **La X de `KapiConfirm` (y de `KapiSplitModal` sin cabecera) vuelve arriba a la derecha.** Una regla
  de la base que da a la X su área táctil invisible le ponía `position: relative` con la misma
  especificidad que la regla que la hace flotar, y ganaba por el orden de las hojas: la X caía al flujo,
  arriba a la izquierda, corrida hacia afuera del borde y cortada en el celular.

## 2.29.2 — 2026-12-14

### Corregido

- **Las listas en tarjeta (`mobileCards`) ya no llevan «Ordenar por: Sin orden» arriba.** Sin orden
  activo, el orden del modo tarjeta era un renglón a lo ancho con su rótulo, un select y un botón de
  dirección deshabilitado, encima de cada lista con alguna columna ordenable. Ahora es un control
  compacto al final del renglón: un ícono y «Ordenar» (`labels.sortIdle`, clave nueva), con el
  `<select>` nativo transparente encima, así el toque abre el selector del sistema y el teclado sigue
  igual; su nombre accesible sigue siendo «Ordenar por». Con un orden elegido vuelve la forma completa:
  la columna y el botón de dirección. Vale igual en `KapiTable` y en `KapiDataTable`.
- **Los campos de una tarjeta angosta ya no parten el valor en cuatro o cinco renglones.** El rótulo de
  cada campo se quedaba con hasta el 45% del ancho aunque el valor no entrara. Con la tabla bajo 400px
  de ancho (un teléfono) el rótulo va arriba, en su renglón, y el valor toma todo el ancho; más ancha,
  rótulo y valor siguen lado a lado pero el rótulo se encoge antes que el valor.
- **Los botones «Filtros» y «Limpiar filtros» de `KapiFilterBar` tienen nombre accesible en el
  celular.** Ahí quedan en su ícono y el CSS esconde la palabra (`display: none`, un recorte,
  `font-size: 0`); el nombre dependía de ese texto escondido. Ahora lo dan con `aria-label` desde sus
  etiquetas (`labels.filters` en el celular, `labels.more` en ancho, con el contador entre paréntesis
  cuando hay filtros activos: «Filtros (2)»; `labels.clear`).

## 2.29.1 — 2026-12-14

### Corregido

- **El buscador ya no crece al tipear.** La × de limpiar de `KapiSearchChip` (14px más su aire) era
  más alta que la línea de texto: con la primera letra la caja pasaba de 33px a 36px y quedaba más alta
  que el chip de al lado en la fila de filtros. Lo mismo en `KapiSelect clearable`: su × de 24px fijos
  llevaba un select `size="xs"` de 24px a 30px al elegir un valor (y en densidad `compact`, `sm` de
  28px a 30px), y un chip `variant="chip"` con `clearable` también crecía. Ahora la × no le suma alto a
  la línea (un `margin-block` negativo de la mitad de su tamaño) y en el select su tamaño tiene como
  techo el alto del control menos sus bordes: el control mide lo mismo vacío que con valor, en todos los
  tamaños, densidades y en el celular. `KapiInput clearable` no tenía el defecto (su caja tiene alto
  fijo). Medido en Chromium a 1280 y 390.
- **El panel de una fila expandida de `KapiTable` se ve igual debajo de una fila par o impar.** La
  cebra contaba la fila abierta y llegaba, por selectores de descendiente, a las celdas de una tabla
  anidada: debajo de una fila impar la tabla anidada perdía su cebra y su aspecto de tarjeta, debajo de
  una par no, y todas las filas de abajo de una abierta cambiaban de color. Ahora la cebra, el hover y
  la selección pintan sólo las filas propias (`>`), la fila abierta no cuenta en la cebra (la siguiente
  sigue con la paridad que tenía) ni se ilumina al pasar el mouse, el panel tiene su superficie propia
  (`--kapi-bg`, hundida, con su valor oscuro) y una tabla anidada se ve como una tarjeta con borde y su
  propia cebra. La cebra, el hover y la selección de las celdas se mudaron de `styles/kapi.css` a
  `KapiTable.css`, con el mismo peso.
- **La × de limpiar de `KapiSelect` conserva un objetivo de 24px** aunque se dibuje más chica en un
  control `xs`: un área invisible centrada, como la del buscador en pantalla táctil.
- **En el celular, el final de una página larga ya no queda pegado a la barra inferior.** Con
  `KapiStack fill` (`flex: 1; min-height: 0`) una página más alta que la pantalla desbordaba la pila, y
  el relleno de abajo del contenido quedaba detrás de la caja de la pila y no del contenido: la última
  tarjeta terminaba contra la barra (medido a 390×844: −0,4px; ahora 11,6px). La pila `fill` termina
  con un marcador en el flujo, corrido hacia abajo, que no ocupa lugar: devuelve su
  1px y el `gap` de la pila, así un hijo que llena (`KapiTable fill`, un hilo de chat, uno propio con
  `flex: 1; min-height: 0`) mide exactamente lo mismo (medido). El `gap` de `KapiStack` pasa por una
  variable heredable nueva, `--kapi-stackx-gap`, que escriben la pila, sus densidades y la prop `gap`.
  El corrimiento lo publica el contenedor que scrollea en `--kapi-fill-end` y nunca pasa su relleno de
  abajo: `KapiShell` corre 12px y `KapiAppFrame` el menor entre 12px y su `contentPadding`, así una
  página que no desborda no gana scroll con ningún relleno (medido: con `contentPadding={0}` y una
  tabla `fill`, 0px de scroll; un corrimiento fijo agregaba 12px). Una zona que scrollea propia no lo
  publica y el marcador no corre nada.
  Pasaba también en escritorio, contra el borde de abajo del contenido.

### Demo

- Sección nueva «Tabla: filas expandibles» (dos filas abiertas con una tabla anidada) y, en Inputs ›
  Selects, la tarjeta «Con valor y botón de limpiar», con un control vacío al lado de uno con valor en los
  cinco tamaños.

## 2.29.0 — 2026-12-14

### Añadido

- **Tema por defecto cuando la persona no eligió uno: `defaultThemePreference`** en `KapiShell` y
  `KapiRoot` (`"light"`, `"dark"` o `"system"`; default `"system"`, como hasta ahora), y
  `defaultPreference` en `useKapiThemeState`, `kapiThemeBoot`, `kapiThemeScript` y `<KapiThemeScript>`
  (más el segundo parámetro de `readThemePreference`). Sin nada guardado en `kapi:theme` la app arranca
  con ese tema aunque el SO esté en oscuro, y no se guarda: una elección de la persona sí, y desde ahí
  gana. El script de arranque lo aplica antes del primer cuadro y el plugin marca el `<html>` con él,
  así no hay destello. Ver «Claro por defecto» en el README.
- **`KapiFilterBar layout="grid"`**: arriba la búsqueda y las acciones, cada una en su zona; abajo
  todos los filtros a la vista (`pinned` primero) en columnas del mismo ancho
  (`--kapi-filterbar-col`, mínimo 14rem: las que entren), cada control al ancho de su celda con el
  valor cortado con «…»; y «Más filtros» (sólo con `more`, que se abre en las mismas columnas) y
  «Limpiar» en su renglón, debajo del último filtro, nunca entre los filtros y las acciones. Nada se
  mide ni se esconde por ancho. Partes nuevas `grid` y `gridEnd`. `layout="row"` sigue siendo el
  default.

- **`useKapiPanelCollapse(active = true)`: una pantalla densa pliega el panel de navegación mientras
  está montada** y al irse vuelve a como estaba. Sólo en escritorio; es un pliegue de vista (el
  `KapiContextSlot` no cambia su `open` ni llama a `onOpenChange`, así que la preferencia guardada de la
  persona no se pisa); desplegarlo a mano durante la visita gana hasta que se va la pantalla; los pedidos
  se cuentan (vuelve cuando se va el último). Prop nueva `collapseOnRequest` en `KapiContextSlot`
  (default `true` a la izquierda, `false` a la derecha). Lo proveen `KapiShell` y `KapiAppFrame`.

### Cambiado

- **Menús (`KapiMenuButton`, `KapiContextMenu`, menús de fila de `KapiTable`, «Más» de `KapiTabs`):
  si algún ítem trae `icon`, los que no lo traen guardan su lugar** (parte nueva `iconGap`,
  `.kapi-ctxmenu__icongap`, 16px), así los textos quedan en una columna. Un menú sin íconos no cambia.
  En desarrollo, un menú con íconos en algunos ítems y no en otros avisa con un `console.warn` que
  nombra los que faltan: un menú lleva ícono en todos sus ítems o en ninguno.
- **`KapiRail`: los ítems del menú «Más» de la barra inferior repiten su ícono** (llevado a 16px); antes
  salían sólo con el texto.

- **`KapiFilterBar`: el panel abierto de «Más filtros» es una grilla de columnas del mismo ancho**, y
  **en un teléfono cada filtro va en su renglón, a lo ancho** (fijos y los que abre «Filtros», en los
  dos `layout`). Eran chips del ancho de su texto en filas que se partían: en escritorio quedaban
  dentados y en un teléfono, en escalera.

- **`KapiPageHeader` fija arriba en un celular es una sola barra**: volver, el título cortado con «…» y
  las acciones en su ícono (el texto sigue siendo su nombre accesible) en el mismo renglón; el chip de
  estado se esconde en la barra y vuelve al desplegarse. Sólo cuando todas las acciones son botones:
  otro control (un checkbox con texto) no se achica y queda en su renglón, como antes. Antes eran dos
  renglones, unos 100px de la pantalla. Desplegada (sin scroll) no cambia. El demo suma una ficha
  de detalle con volver en «Header colapsable».

### Corregido

- **Un `KapiMenuButton` pasado como acción de `KapiFilterBar` o `KapiPageHeader` ya no queda como un
  menú dentro del menú ⋯.** En el celular la barra junta las acciones secundarias en el ⋯; un
  `KapiMenuButton` entre ellas se dibujaba como un botón «Más acciones» adentro, y el popover se cerraba
  con el mismo clic que debía abrirlo (sus ítems no se podían usar). Ahora sus ítems se dibujan sueltos
  dentro del ⋯ (`role="menu"`, agrupados bajo su rótulo, con íconos, apagados y teclado como en
  cualquier menú). Es una red de seguridad: pasar un menú como acción es un error de uso, las acciones
  van como botones individuales, y en desarrollo se avisa con un `console.warn`.
- **`KapiTable` en tarjetas (celular): una celda con sólo un `KapiButton variant="link"` es un dato, no
  una acción.** Subía a la cabecera de la tarjeta con `flex: none` y su texto sin partir, y al título le
  quedaban unos píxeles: el nombre de la materia salía letra por letra. Ahora queda como campo, con su
  rótulo; las acciones de la cabecera siguen siendo los botones que no son enlace y los `KapiMenuButton`.
- **`KapiCard`: las acciones de la cabecera ya no se salen de la tarjeta.** Bajan enteras al renglón de
  abajo como antes, pero ahí no pasan del ancho de la tarjeta y parten sus botones (al final). La caja
  era `flex: none` y medía sus botones en fila: con cuatro acciones en un teléfono, la última quedaba
  fuera de la pantalla.
- **`KapiNavPanel`: en el celular, volver a tocar el ítem activo cierra el drawer, también si es un
  enlace** (`href` o `render`). El rail deja al usuario en la primera hoja del área y, con las hojas
  como `<Link>`, tocarla no cambiaba la hoja ni corría ningún handler: el panel quedaba abierto. No se
  llama a `onSelect` (un enlace navega solo).
- **`KapiAuthLayout` en un teléfono (≤575px) ya no se ve chico**: la tarjeta y el margen aprietan su
  relleno (en una pantalla de 390px el formulario pasa de ~310 a ~332px), los controles toman el alto grande
  (`--kapi-ctl-h-lg`), los campos escriben a 16px (por debajo, iOS agranda la página al enfocar) y el
  título sube un paso. `--kapi-authlayout-card-padding` y `--kapi-authlayout-title-size` siguen
  ganando.

## 2.28.1 — 2026-12-14

### Corregido

- **`KapiSelect` nunca muestra el valor crudo** (un id: «11») mientras su opción no se resolvió: chip,
  campo y cada etiqueta de un múltiple dibujan un «…» apagado hasta que llega la opción. El formulario
  sigue enviando el valor, se puede limpiar, el lector oye «Cargando…» y `renderValue` no se llama con
  una opción sin resolver.
- **`KapiFilterBar`: el filtro activo de una fila justa ya no queda sin valor** (regresión de la 2.28.0):
  en Mesas a 1280, con Carrera y Plan fijos llevándose la fila, el chip «Estado» se dibujaba como
  «Estado:» con «Creada» en 0. El piso de su lugar pasa de 7rem a 13rem (un valor corto se ve entero,
  uno largo se corta con un trozo a la vista); si ni eso entra, la fila baja de renglón. Además la barra
  se vuelve a medir cuando un filtro cambia su texto sin cambiar el ancho de la fila (la etiqueta de un
  chip que llega después de sus opciones).

## 2.28.0 — 2026-12-14

### Cambiado

- **`KapiTabs`: las pestañas que no entran van a un botón «Más ▾», y es el default** (`overflow="menu"`;
  era `scroll`, con una tira que scrolleaba y no avisaba que había más). La activa siempre queda en la
  fila (si estaba en el menú, ocupa el lugar de la última visible), se vuelve a medir al cambiar el
  ancho y al cargar las fuentes, las flechas recorren las visibles y «Más» en ciclo, y elegir un ítem
  del menú activa la pestaña y deja el foco en ella. `overflow="scroll"` sigue, explícito. `wrap` gana
  sobre el menú.
- **`KapiSelect` en chip busca por defecto**, como todos los selects: tipear filtra (o llama a
  `loadOptions`). `searchable={false}` lo deja sin búsqueda. El campo de búsqueda no aporta ancho
  (`contain: inline-size`), ni vacío ni al tipear: el chip mide lo mismo que sin buscador (su valor, su
  placeholder o el ancho que reserva). En la 2.27 el `<input>` de 20 caracteres ensanchaba el chip y
  tiraba la barra de filtros a React #185.
- **`KapiFilterBar`: un fragmento en los filtros cuenta como un filtro por hijo.** `<>{sede}{estado}</>`
  eran un solo filtro (una caja con dos chips que entraba o salía entera de la fila).
- **Tablas con columnas ajustadas al ancho (`kapi-table2--fit`): los encabezados también parten
  líneas**, entre palabras. Con el encabezado sin partir, una tabla de 688px con encabezados largos
  pedía 928px y caía al scroll horizontal aunque las celdas ya partieran.
- **`KapiGrid cols` + `responsive`: pone menos columnas cuando cada una quedaría por debajo de
  `--kapi-grid-col-min` (20rem).** Antes bajaba por umbrales fijos de la grilla (2 columnas bajo 768px,
  1 bajo 480px): una grilla de 530px seguía en dos columnas de 260px. El gap pasa por
  `--kapi-grid-gap` (entra al cálculo) y ya no se escribe `--kapi-grid-cols-md`.
- **`KapiButton` no parte su texto en dos renglones**; la prop nueva `wrap` lo permite.

### Corregido

- **Un chip con valor cuya opción todavía no llegó reserva su techo** (`kapisel--pending`): con
  `?carrera=126` y las carreras cargando, el chip se dibujaba angosto y al llegar el nombre crecía hasta
  su techo, y los filtros de al lado se corrían 172px. En la fila de filtros que se reparten no lo
  reserva (la barra los mide); sí en los fijos (`pinned`).
- **`KapiFilterBar`: los filtros de un fragmento ya no quedan pegados** (2px entre la sede y el
  estado): la caja de un filtro separa sus cajas como la fila.
- **`KapiFilterBar` ya no puede oscilar** (`Maximum update depth exceeded`, React #185). Para un mismo
  ancho de contenedor cada disposición de la fila (holgada/justa, cuántos filtros a la vista) se prueba
  una vez: si las mediciones vuelven a una ya probada, la fila queda fija en la que entra hasta que
  cambie el ancho, los filtros o las fuentes. Además, con un filtro que dibuja varias cajas cortadas
  suma el corte de cada una en vez de sólo el mayor.
- **`KapiCard`: el header no aprieta el título contra las acciones.** Si no entran juntos, las acciones
  bajan enteras al renglón de abajo (al final) y el título sólo se parte si ni solo entra; el contador
  del título ya no baja debajo del título.
- **`KapiCluster justify="between" wrap={false}` (renglón título/detalle): el detalle corto no se
  parte** y cede el título (el detalle mide su contenido hasta la mitad del renglón).

### Agregado

- `KapiButton` `wrap`.

## 2.27.1 — 2026-12-13

### Cambiado

- **Sin cambios en la API ni en el CSS publicado.** El release a mano (`pnpm release`) ya no corre la
  suite completa: typecheck, lint, formato, build, `check:package` y los tests de lo que cambió desde
  el tag anterior; los mismos pasos, para publicar sin el script, están en `RELEASE.md`. Las
  capturas de la regresión visual se regeneraron para `KapiCard` como botón y la referencia de props.

## 2.27.0 — 2026-12-13

### Agregado

- **`KapiNav groups`: un menú lateral agrupado, plegable y con buscador.** Una tercera forma, al lado
  de `items` y `children`: `groups` (`KapiNavGroup`, un `id`, un `label` y sus `items`) dibuja un menú
  vertical con un rótulo por grupo. Con `collapsible` cada rótulo es un botón (`aria-expanded`) con el
  número de enlaces; sin controlar abre sólo el grupo del activo y se abre solo el grupo al que entra
  un activo nuevo (`openGroupIds` / `defaultOpenGroupIds` / `onOpenGroupIdsChange` para controlarlo).
  Con `searchable` un buscador filtra los enlaces de todos los grupos sin distinguir acentos ni
  mayúsculas, muestra abiertos los que coinciden y avisa `labels.noResults` si no queda ninguno. El
  activo se pinta en el enlace (fondo suave, filo al inicio), sin indicador deslizante. Nuevos:
  `KapiNavGroup`, `KapiNavLabels`, `DEFAULT_NAV_LABELS` y la clave `nav` del locale.
- **`KapiActionList`**: lista de acciones agrupada (las opciones de una ficha, una pantalla de ajustes).
  Una superficie con borde por grupo, con su título (`groupTitleAs`, `h3` por defecto), y filas que son
  botones enteros: ícono en recuadro suave, título, bajada, estado opcional (`tag`) y chevrón, con
  `onSelect(id)`. `searchable` filtra por título y bajada. Nuevos: `KapiActionListItem`,
  `KapiActionListGroup`, `KapiActionListLabels`, `KapiActionListProps`, `KapiActionListTitleElement`,
  `DEFAULT_ACTION_LIST_LABELS` y la clave `actionList` del locale.

### Corregido

- **`KapiCard` dibujada como botón (`render={<button type="button" />}`) ya no lleva el borde nativo
  del botón.** El `button.kapi-panelcard` no lo quitaba, así que cada tarjeta tocable mostraba el
  marco `outset` de 2px del navegador, oscuro y pesado. Ahora va sin borde, como las demás cards;
  `bordered`, `toneMark` y `selected` lo siguen poniendo.

### Cambiado

- **Un toast de error no se cierra solo por defecto.** Sin `duration`, `kapiToast.danger`, el error de
  `kapiToast.promise` y `show({ tone: "danger" })` quedan hasta que el usuario los cierra: a los 2,8 s
  se iban antes de leerlos y un error de la API parecía «no mostrar nada». `success`, `info` y
  `warning` conservan su duración, y una `duration` explícita sigue mandando también en los errores.
  Una app que ponía `duration: null` a mano en sus errores ya no lo necesita.

- `KapiNav labels` acepta además las claves de la forma agrupada (`search`, `searchPlaceholder`,
  `noResults`), al lado de `newTab`.

## 2.26.1 — 2026-12-13

### Corregido

- **`KapiFilterBar`: un `KapiField` alrededor de un chip ya no deja un hueco al lado del chip.** Con
  un valor largo (una carrera de 34 caracteres) el campo medía 345px y el chip, adentro, se cortaba
  en sus 320px: el filtro siguiente quedaba 25px más lejos y, a 390px, el campo era más ancho que la
  tarjeta. El techo del chip (`min(100%, 20rem)`) lleva un porcentaje, que al medir el contenido del
  campo no cuenta, así que el campo tomaba el ancho del valor entero. Ahora el campo lleva el mismo
  techo que su chip.
- **`KapiDatePicker` en chip: el rótulo no parte línea ni se encoge**, igual que el de `KapiSelect`.

## 2.26.0 — 2026-12-13

### Corregido

- **`KapiTabs` con `overflow="scroll"` (el default): los chevrones del borde ahora son botones.** A
  390px una ficha de cinco pestañas dejaba tres fuera de vista y el «›» del borde era sólo un dibujo
  (`::after` con `pointer-events: none`): con el mouse no había cómo llegar a ellas. Cada borde con más
  pestañas lleva un botón con nombre («Pestañas anteriores» / «Pestañas siguientes») que scrollea una
  página hacia ese lado, con el mismo degradé y el chevrón espejado en RTL. No suman paradas de Tab:
  con el teclado las flechas ya recorren todas las pestañas y la activa siempre se revela. `wrap` y
  `overflow="menu"` no cambian, y el default sigue siendo `scroll`.
- **`KapiFilterBar`: las acciones no bajan de renglón por un filtro activo de nombre largo.** Con la
  sede puesta en «Sede Concepción del Uruguay», «Más filtros 1», «Limpiar filtros» y el «Columnas» de
  una tabla acoplada, ni con la búsqueda cediendo su mínimo (2.25.2) entraba la fila, y «Columnas»
  quedaba solo en un segundo renglón. Ahora la barra calcula el lugar que le queda al filtro activo y lo
  acota a ese ancho: el chip corta su valor con «…» (el valor entero sigue en su texto y su `title`).
  Sólo una barra más angosta que sus propios botones se sigue partiendo.

### Agregado

- **`KapiTabsLabels.previous` y `KapiTabsLabels.next`**: los nombres de los botones de los bordes.

### Cambiado

- Con `overflow="scroll"` y sin `wrap`, la tira (`role="tablist"`, que sigue recibiendo `className`,
  `style`, `ref` y los atributos nativos) va dentro de un `<div class="kapi-tabsscroll">` junto con los
  botones de los bordes, como ya pasaba con `overflow="menu"` y su `.kapi-tabsbar`. Una regla de la app
  que apunte a `.kapi-tabs` como hijo directo de su contenedor deja de aplicar.

## 2.25.2 — 2026-12-13

### Corregido

- **`KapiFilterBar`: un filtro con valor al montar ya no vacía la fila.** Con una sede restaurada
  (de `localStorage`) en una barra justa, la búsqueda a su mínimo, «Limpiar» y «Más filtros 1» no
  dejaban lugar ni para la sede, y el grupo de filtros entero desaparecía: se veía sólo «Más filtros 1».
  Ahora el primero en prioridad, si tiene valor, queda siempre a la vista, y si no entra la búsqueda
  cede su mínimo (`kapi-filterbar--tight`, base de `8rem`) en vez de esconderlo o bajar las acciones a
  otro renglón. Los demás filtros siguen entrando sólo si caben.
- **Poner o vaciar un filtro vuelve a medir la fila.** El ancho recordado de un filtro escondido era el
  de su valor viejo («Sede Norte» después de limpiar a «Todas»), y la fila quedaba con menos filtros de
  los que entraban hasta volver a montar la pantalla.

## 2.25.1 — 2026-12-13

### Corregido

- **`KapiTabs overflow="menu"` ya no tira la página con «Maximum update depth exceeded» (React #185)**
  al elegir pestañas desde «Más». Con pestañas de anchos distintos, la elegida entraba a una fila más
  angosta mientras el indicador seguía sobre la anterior y desbordaba la tira; el seguimiento de bordes
  de scroll marcaba `data-edge-*`, los chevrones cambiaban la geometría, el desborde desaparecía, la
  marca se iba y el desborde volvía: un `setState` por commit, sin fin. Con `menu` la fila se reparte
  para entrar, así que ya no sigue bordes ni revela la activa scrolleando, y recorta (`overflow: clip`)
  en vez de desbordar. El reparto sigue siendo una función pura del ancho de la barra, el ancho natural
  de cada pestaña (las del menú se miden a `max-content`, sin depender de la fila), el del botón (se
  conserva el último medido) y la activa; la barra ocupa el ancho del contenedor (`width: 100%`), no el
  de su contenido. `overflow="scroll"` (el default) no cambia.
- **Con `menu`, la activa sola que no entra junto a «Más» se corta con «…»** en vez de desbordar la
  tira (se veía el chevrón ›): lleva `title` con el nombre entero.

## 2.25.0 — 2026-12-13

Problemas que se vieron en consumidores reales sobre la 2.24.0.

### Agregado

- **`formatPercent(valor, opciones?)` acepta decimales y locale.** Con `{ maximumFractionDigits,
minimumFractionDigits, locale }` lo arma `Intl.NumberFormat` con `style: "percent"`:
  `formatPercent(93.94, { maximumFractionDigits: 1 })` da `93,9 %` (locale `"es"` por defecto, espacio
  duro antes del signo; el espacio lo decide el CLDR de cada locale). **Sin opciones la salida es
  exactamente la de antes** (`94%`, entero y pegado), fijada por test, así que `KapiProgress` y todo
  llamador existente no cambian. También en `@kapiuara/ui/logic`.

### Arreglado

- **`KapiFilterBar` ya no esconde un filtro con valor detrás de «Más filtros».** Los `children` se
  quedaban en la fila por orden mientras entraran, así que una sede que la app restauraba al volver
  podía terminar en el panel y el usuario sólo veía «Más filtros 1». Ahora los filtros activos piden su
  lugar en la fila antes que los vacíos; la fila y el panel conservan el orden dado. «Activo» se lee de
  las props, sin cambios en la app: el elemento, o uno adentro hasta tres niveles (un `KapiField`
  alrededor), trae `value` puesto o `checked`.
- **El panel «Columnas» de `KapiTable` queda abierto mientras se tildan columnas** y se cierra con
  Escape, un clic afuera o su botón; ahora lo fija un test en la barra acoplada y en el renglón propio.

## 2.24.0 — 2026-12-13

Problemas que se vieron en consumidores reales sobre la 2.23.0.

### Cambiado

- **La cabecera de la tarjeta (`mobileCards`, `KapiTable` y `KapiDataTable`) ya no se lleva las columnas
  `shrink` de datos.** Desde la 2.22 toda celda `shrink` subía a la cabecera, al lado de la primera
  columna; con tres («ID», «Estado», «Ver») el título quedaba en una letra por renglón a 390px. Ahora
  sólo sube una celda con sólo botones de la librería (`KapiButton`, `KapiIconButton`, `KapiMenuButton`);
  una `shrink` de datos queda en el cuerpo como campo con su rótulo.
- **La cabecera es el título de la tarjeta:** sin el rótulo «COLUMNA» (le comía ~76px) y alineada al
  inicio. Un nombre largo entra en dos renglones a 390px.
- **Un botón ya no queda solo en un renglón vacío arriba de la tarjeta.** Sin expansor, una fila con un
  botón en una celda (un tacho, «Ver») toma su primera celda de datos como título, que comparte el renglón
  con el botón, igual que con expansor. La fila se reconoce por «una celda con un botón directo»: `:has()`
  no se anida en CSS.

### Arreglado

- **El panel «Columnas» de `KapiTable` ya no lo recorta un ancestro.** Se dibujaba `absolute` dentro de la
  barra de herramientas: en una tabla dentro de una tarjeta, en un split con lista lateral, debajo de
  pestañas, a 1366px abría hacia arriba (correcto, no había lugar abajo) y el `overflow` del ancestro
  dejaba ver sólo una franja blanca, así que no había forma de volver a mostrar una columna oculta.
  Ahora se portalea a la raíz `.kapi` con `position: fixed`, como los otros overlays: el lado lo sigue
  eligiendo el motor (`usePlacement`) y el panel se ata al borde del botón (lógica pura interna
  `columnsPanelPosition`), así abierto hacia arriba termina justo sobre el botón aunque mida menos que el
  estimado.

### Agregado

- **`KapiDataTable` ajusta sus columnas al ancho**, como `KapiTable` desde la 2.22 (el mismo hook,
  `useFitColumns`): una tabla de 1077px en un área de 1062px cortaba el botón de la última columna sin
  aviso. Si desborda, sus celdas de datos parten líneas (`kapi-table2--fit`) hasta entrar.

## 2.23.0 — 2026-12-13

### Agregado

- **`KapiTabs overflow="menu"`** (default `"scroll"`, que no cambia). Una ficha de detalle con once
  pestañas, a 1366px, cortaba una y dejaba las últimas detrás del chevrón ›. Con `menu` quedan a la vista
  las que entran y las demás pasan a un botón «Más» al final (un `KapiMenuButton`, fuera del `tablist`).
  Si la activa es una del menú, ocupa el lugar de la última visible: la activa siempre está en la fila y el
  indicador deslizante la sigue. Las flechas recorren sólo las visibles; elegir un ítem del menú llama a
  `onChange`. Se mide con `ResizeObserver` (reparto en la lógica pura interna `splitTabsOverflow`).
  Exports nuevos: `DEFAULT_TABS_LABELS` (clave de textos `tabs`, `more: "Más"`), los tipos
  `KapiTabsLabels` y `KapiTabsOverflow`, y la prop `labels` de `KapiTabs`.

## 2.22.0 — 2026-12-13

Problemas que se vieron en una revisión visual de una app real sobre la 2.21.0, a 1366px y a 390px.

### Agregado

- **`deriveNav(tree, id, { resolveToLeaf })`, y `resolveToLeaf` en `useKapiNav`, `KapiNavPanel` y
  `KapiNavRail`** (default `true`, como siempre). Una app que manda una ruta sin ítem propio
  (`/administrador/*`, `/configuracion`) al id de su área marcaba el primer ítem del panel («Noticias»,
  «Resumen») y las migas del celular lo nombraban. Con `false`, un id con hijos queda en ese nodo: se marca
  sólo el área del rail, ningún ítem del panel queda activo (un grupo, si lo es, se abre) y las migas
  terminan en el área. Un id que es hoja no cambia. Tipo nuevo `KapiDeriveNavOptions`.
- **`KapiTable dockTools`** (default `true`). Sin filtro propio (`filterable`) y con un `KapiFilterBar`
  justo antes (hermano anterior en el DOM), las herramientas de la tabla —«Columnas», CSV, recargar,
  `toolbar`, `toolbarActions`— se dibujan al final de la fila de la barra (un portal al nuevo lugar
  `.kapi-filterbar__tools`), en vez de quedar solas en un renglón entre los filtros y la tabla.
  `dockTools={false}` las deja arriba de la tabla. En un teléfono quedan en su ícono.
- **`KapiFilterBar` en el teléfono (≤575px): una fila.** La búsqueda comparte la fila con «Filtros» (sólo
  el ícono y el contador; la palabra sigue siendo su nombre), «Limpiar filtros» queda en su ícono y de las
  `actions` queda a la vista la ÚLTIMA (la principal, en su ícono si tiene) y las demás pasan a un menú ⋯
  («Más acciones», etiqueta nueva `labels.moreActions`). Un fragmento en `actions` cuenta por sus hijos. Los
  `pinned` siguen en su renglón, ahora después de la fila. Partes nuevas `tools`, `lead`, `overflow` y
  `overflowMenu`; constante interna `FILTER_BAR_PHONE_QUERY` (no está en el barril).
- **`KapiPageHeader`: acciones en una sola fila, con ⋯.** Las que no entran (las primeras: la principal va
  al final) pasan a un menú «Más acciones» en vez de bajar solas a un segundo renglón; en un teléfono queda
  sólo la última y el ⋯. La flecha de `back` sigue antes del título, en su renglón. Lógica pura
  `pageHeaderActionsInView` (interna); etiqueta nueva `labels.moreActions`; partes nuevas `overflow` y
  `overflowMenu`.
- **`KapiAlert`: la acción tiene caja propia (`.kapi-alert__action`, parte `action`)** y en un aviso de
  menos de 480px baja a su renglón bajo el texto; al lado lo apretaba en una columna angosta.

### Corregido

- **`KapiTable`: las columnas se ajustan al ancho antes de desbordar.** Todas las celdas de la base van sin
  partir líneas, así que una tabla con texto largo desbordaba su área: la columna fija de acciones se
  pintaba encima de la de al lado, cortada a cuchillo («Facultad de Human»), o la última salía de cuadro
  («Ver detalle» → «Ver»). Cuando la tabla desborda, sus celdas de datos parten líneas
  (`kapi-table2--fit`) y el reparto de la tabla las achica hasta que entren; las `shrink`, las fijas,
  checkbox, expansor y acciones no. Con lugar de sobra no cambia nada.
- **`KapiTable` `card` sin `fill` ya no se aplasta a 16px** como hijo de una columna flex con alto propio
  (`KapiStack fill`) en un teléfono: con `overflow: hidden` su mínimo automático era 0.
- **Modo tarjeta (`mobileCards`):** una celda con sólo botones (una columna «Acciones» propia) y las
  columnas `shrink` van en la cabecera de la tarjeta, al final y sin rótulo, como las acciones de la tabla
  (antes eran un renglón «VER … Ver», en un lugar distinto en cada tarjeta). Con `selectable`, el
  «seleccionar todo» comparte renglón con «Ordenar por» en vez de quedar solo en el suyo.
- **`KapiBadge` se ajusta a su contenido** también dentro de una columna flex (un `KapiStack` en una
  celda): se estiraba a todo el ancho.
- **Selects en una `KapiFilterBar`:** el rótulo de un chip nunca parte línea («Período / lectivo:»); el valor
  lleva el texto entero en `title` para cuando la elipsis lo corta; un `KapiField minWidth` alrededor de un
  chip ya no lo ensancha más que su rótulo y su valor (y su porcentaje cíclico ya no hace que la barra mida
  mal y se desborde); un select de campo en la barra tiene techo (20rem).

## 2.21.0 — 2026-12-12

Problemas que se vieron en una app real sobre la 2.20.0.

### Agregado

- **`KapiTable`/`KapiDataTable`: `getRowHref`, `linkColumn` y `onRowNavigate`.** `getRowHref(row)` da la
  dirección del detalle; la celda principal (la primera columna visible, o `linkColumn`) lleva un `<a href>`
  de verdad (`.kapi-rowlink`, con estilo de enlace de la librería). Ctrl/Cmd y el botón del medio abren
  otra pestaña de forma nativa; un clic izquierdo simple pasa por `onRowNavigate(href, event)` (con
  `preventDefault`) para un router de SPA. Un clic en el resto de la fila sigue el enlace, salvo que haya
  `onRowClick`, que manda. Las filas con enlace llevan la clase `is-linked`. Lógica pura en
  `rowClickLogic.ts` (`shouldInterceptRowLink`, `rowLinkKey`, internas).
- **Filas que se abren o llevan enlace se ven interactivas:** fondo `--kapi-primary-soft` al pasar el
  puntero (sólo con puntero que pasa; en tarjeta se tiñe la tarjeta entera), mano y anillo de foco
  (`onRowClick`) o fondo de fila con el foco en el enlace (`getRowHref`). Le gana al cebreado.
- **`KapiFilterBar` avisa en desarrollo si va dentro de otra `KapiFilterBar`**: la de afuera la medía como
  un filtro más y la aplastaba en una columna. El aviso nombra el arreglo (`search`, `more`, `actions` en
  una sola barra).

### Corregido

- **`KapiFilterBar`: un select de `pinned` ya no se recorta a una letra.** Con un `KapiField minWidth` al
  lado (`min(240px, 100%)`, un porcentaje cíclico que al medir cuenta 0) el grupo `pinned` quedaba corto y
  el otro select se encogía hasta «Plan: |». En ancho de escritorio `pinned` pasa a `display: contents`
  (sus filtros son cajas de la fila; su parte de `classNames` ya no pinta caja ahí), el componente lo mide
  por sus hijos, y un chip de la barra no se encoge por debajo de su rótulo y su valor.
- **`onRowClick` no se dispara al terminar una selección de texto** aunque la selección se haya perdido:
  si el puntero se movió más de 5px entre apretar y soltar es un arrastre (`pointerMoved`). Tampoco desde
  un menú portaleado dentro de la fila (un `KapiMenuButton` en `actions`): React hacía burbujear su clic
  hasta el `<tr>`. Vale también para la fila con enlace.
- **`rowMenu` que devuelve una lista vacía no dibuja el botón ⋯** de esa fila.
- **Una celda de caja cerrada no se pinta encima de la columna de al lado.** Una columna fija con `width`
  (o redimensionada) clava su ancho, y con el `nowrap` de las celdas un texto largo desbordaba sobre la
  vecina. Esas celdas llevan `is-bounded` y parten líneas (`overflow-wrap: anywhere`). Ojo: un texto que
  antes se pasaba unos px de su `width` (y lo tapaba el relleno) ahora parte línea; un identificador que
  debe ir en un renglón necesita el `width` que mide (pasó en el demo con «PLANILLA-2026-000008» a 170px).
- **Tarjetas (`mobileCards`) con expansor:** el chevron ya no queda solo arriba a la izquierda. La primera
  celda de datos es la cabecera de la tarjeta (`kapi-cardhead`) y comparte renglón con el checkbox, las
  acciones y el chevron, que va siempre al final.
- **`KapiNavPanel` (el panel de `useKapiNav`): ítems y grupos son una sola lista.** El tramo heredaba los
  13px del panel (`gap: inherit`), así que entre un ítem y un `KapiPanelGroup`, o entre dos grupos,
  quedaban ~12px más que entre dos ítems. Ahora llevan el ritmo de `.kapi-ctxlist` (2px); la etiqueta de
  la lista y el contenido propio del panel siguen separados como antes.

## 2.20.0 — 2026-12-12

Tres problemas que encontró una auditoría de UX de una app de administración real.

### Cambiado

- **`KapiFilterBar`: la fila tiene una regla de prioridad y lo que no entra va a «Más filtros».**
  Antes la barra envolvía: el placeholder de la búsqueda se cortaba («Buscar docente (ap»), los
  filtros bajaban a un segundo renglón con la búsqueda centrada al lado, la acción principal caía
  sola abajo, y un switch podía quedar solo arriba empujando la búsqueda. Ahora:
  - la búsqueda tiene un ancho mínimo de 16rem (su `flex-basis`) y crece hasta 40rem;
  - los `pinned` siguen, y «Limpiar filtros» y las `actions` quedan al final de la primera fila;
  - los `children` entran en orden mientras quepan; la barra se mide (con `ResizeObserver`, sin mirar
    la ventana) y los que no caben se mueven al panel de «Más filtros», antes del contenido de
    `more`. El botón aparece cuando algo pasó al panel, aunque no haya `more`. Cada filtro a la vista
    va envuelto en un `.kapi-filterbar__item` (parte nueva `item` de `classNames`), que es lo que se
    mide. Un filtro que pasa al panel se vuelve a montar ahí;
  - si bajar de renglón es inevitable, los renglones se apilan desde arriba (`align-content:
flex-start`) y cada uno centra lo suyo.
  - En el teléfono no cambia nada: la búsqueda, los `pinned` y «Filtros» a la vista, el resto detrás.
  - La lógica pura vive en `filterBarLogic.ts` (`filterBarVisibleCount`, interna).
- **Barra de herramientas de `KapiTable`/`KapiDataTable`:** el filtro arranca en 20rem (antes 280px,
  que con el selector de columna al lado cortaba el placeholder) y crece hasta 36rem; si la barra
  baja de renglón, los renglones se apilan desde arriba.
- **`KapiGrid`: con 2 a 4 columnas pasa a una sola cuando la grilla mide menos de 576px.** Un
  formulario en dos columnas quedaba en dos en un teléfono y recortaba sus selects. Prop nueva
  **`stackOnNarrow`** (default `true`), para `cols` sin `responsive` y para `columns` de 2 a 4
  pistas: bajo 576px de ancho de la GRILLA (container query, no la ventana) cada hijo ocupa la fila
  entera; un `KapiCol` conserva sus propios `span`. En ancho no cambia nada (las columnas siguen
  escritas). `stackOnNarrow={false}` vuelve al comportamiento anterior. Ojo: la grilla de `cols`
  pasa a ser contenedor (`container-type: inline-size`), así que su ancho sale de su lugar y no de
  su contenido: dentro de una fila flex sin ancho propio, dale uno (o apagá la prop).
- **`KapiTabs`: pista visible cuando las pestañas no entran.** La máscara de fade dejaba la última
  pestaña cortada a la mitad («Vis…»), que se leía como texto truncado. Ahora cada borde con más
  pestañas lleva un degradé al color de la tira con un chevrón (‹ ›) pegado al borde visible
  mientras se scrollea; la máscara se apaga en la tira. Siguen igual la revelación de la pestaña
  activa y que ninguna pestaña recorte su texto (lo fija un test de CSS).

## 2.19.1 — 2026-12-12

### Corregido

- **El fondo de página de la librería ya no le gana al de la app.** Las reglas `html[data-theme]` de
  la 2.19.0 tenían más especificidad que el `html { background }` con el que una app pinta su marca
  antes de montar, así que la reemplazaban (medido en dos portales reales: el claro y el oscuro
  pasaban a los neutros de la librería, y en un build de producción desde el primer pintado). Ahora
  van envueltas en `:where()`, con especificidad cero: la regla de la app gana siempre, cargue su
  hoja antes o después. Una app sin fondo propio sigue recibiendo el de la librería.

## 2.19.0 — 2026-12-12

### Agregado

- **Arranque sin destello: la página se pinta con el tema antes de que monte la app.** Hasta que
  React dibujaba la raíz `.kapi` (o si el JS de la app fallaba) la página se veía blanca, aunque la
  persona hubiera elegido el tema oscuro: los tokens sólo pintan bajo `.kapi`. Ver «Arranque sin
  destello» en el README.
  - **`@kapiuara/ui/vite`**, entrada nueva con el plugin **`kapiThemeBoot({ namespace? })`**: una
    línea en `vite.config.ts` (`plugins: [react(), kapiThemeBoot()]`) pega el script de arranque
    inline al principio del `<head>` y escribe `data-theme="system"` en el `<html>` del
    `index.html` (un `data-theme` que ya traiga no se toca). Sin dependencias: no importa `vite`, su
    tipo es estructural.
  - **`KAPI_THEME_BOOT_SCRIPT`** (también en `@kapiuara/ui/logic`): el mismo script como string, con
    el namespace por defecto, para pegarlo a mano en un `<script>` del `<head>`.
  - **Fondo de la página en `@kapiuara/tokens`**: `html[data-theme]` toma el fondo (`--kapi-bg`) y el
    `color-scheme` claros; `html[data-theme="dark"]`, los oscuros; `html[data-theme="system"]` sigue
    a `prefers-color-scheme`. Sólo aplica si el `<html>` lleva `data-theme`: una isla montada dentro
    de otra página no le toca el fondo a su host. Con el fondo por defecto no hay salto al montar; con
    un `institution` o un `accent` que cambian el fondo, la raíz pinta el suyo al montar. Como
    `color-scheme` se hereda, en esas páginas la raíz oscura recibe `color-scheme: dark` del
    `<html>`: barras de scroll y controles nativos oscuros.

### Cambiado

- **`kapiThemeScript` / `KapiThemeScript` escriben además el tema resuelto en `data-theme` del
  `<html>`**, así una app con SSR también recibe el fondo de la página antes de hidratar. Si leer el
  storage tira (cookies bloqueadas), el script ya no se corta: sigue al SO.
- **El tema elegido mantiene al día el `<html>`**: si el script de arranque lo marcó, al cambiar el
  tema (`setTheme`, `toggle`) `useKapiThemeState` actualiza su `data-theme`, para que el fondo de
  la página no quede con el anterior. Un `<html>` sin `data-theme` no se toca, ni con un tema
  impuesto por la app (`theme` de la raíz).

## 2.18.0 — 2026-12-12

Lo que una auditoría de una app de administración real encontró a 390px de ancho, arreglado en la
librería para que lo reciba cada consumidor.

### Agregado

- **`KapiRail bottomBarMax`** (por defecto `4`): cuántos destinos de la zona del medio muestra, como
  máximo, la barra inferior del celular antes del «Más». Ver «Cambiado».
- **`KapiFilterBar pinned`**: filtros obligatorios de contexto (p. ej. Carrera y Plan, sin los que el
  listado no muestra nada). Van después de la búsqueda y se ven en todo ancho; en el teléfono quedan
  fuera de «Filtros», donde van los `children`. Antes una pantalla que pedía «Elige una carrera y un
  plan» tenía esos selectores escondidos detrás del botón. Parte nueva `pinned`
  (`.kapi-filterbar__pinned`, `classNames.pinned`).
- **`KapiWizard`: cabecera compacta en angosto.** Con seis pasos en 390px los títulos se pegaban
  («AcadémicaDocumentaciónAntecedentes») y el último quedaba cortado. En un contenedor de menos de
  560px (container query sobre el asistente, así vale también dentro de un modal o una columna) la
  lista se reemplaza por «Paso 2 de 6 · Datos personales» y una barra de avance; en vertical, al
  ancho de celular. En ancho no cambia nada. Texto nuevo `labels.stepOf`
  (`"Paso {current} de {total}"`). Partes nuevas `header` (`.kapi-wz__head`, envuelve la lista
  horizontal), `compact`, `count` y `progress` (`.kapi-wz__compact`, `__count`, `__progress`).
- **«Ordenar por» del modo tarjeta** en `KapiTable` y `KapiDataTable` (`mobileCards`). Ver
  «Cambiado». Texto nuevo `labels.sortNone` («Sin orden»). Partes nuevas `cardSort`,
  `cardSortLabel`, `cardSortSelect` y `cardSortDirection` en `table` y `dataTable`
  (`.kapi-cardsort`, `__label`, `__select`, `__dir`).

### Cambiado

- **`KapiRail` en celular: a lo sumo 4 destinos y el «Más».** Antes la barra mostraba todos los que
  entraban con el piso táctil de 44px: con ocho destinos en 390px entraban casi todos y cada etiqueta
  se cortaba («Perso…», «Acadé…»). Ahora se ven `bottomBarMax` (4) y el «Más» con el resto; con 5 o
  menos van todos. **El activo siempre se ve:** si le tocaba el «Más», toma el último lugar y el que
  lo ocupaba pasa al menú (antes quedaba adentro y el «Más» se marcaba). **Una etiqueta nunca se
  parte:** la barra mide el ancho natural de cada etiqueta y, si las de los destinos a la vista no
  entran enteras en una línea, muestra menos y manda el resto al «Más»; los puntos suspensivos quedan
  sólo para cuando ni un destino entra entero.
  Para volver a decidir sólo por el ancho, `bottomBarMax={Infinity}` (el activo igual se
  mantiene a la vista). En escritorio no cambia nada.
- **Modo tarjeta de las tablas: un «Ordenar por» en vez de una píldora por columna.** A 390px cada
  columna ordenable era un botón arriba de las tarjetas (con ocho columnas, tres renglones antes del
  primer dato). Ahora es un `<select>` nativo con las columnas ordenables y un botón que invierte la
  dirección. En ancho ordena la cabecera, como siempre.

## 2.17.0 — 2026-12-12

### Cambiado

- **`KapiCard tone`: la marca por defecto pasa del filo de color a un punto de estado.** Hasta
  2.16.0 una card con `tone` llevaba un filo de 3px al inicio y el borde teñido, un aspecto que se
  leía como plantilla. Ahora la card queda neutra (su borde y su fondo de siempre) y un punto de
  10px del color del tono va delante del título; sin título, al inicio de la cabecera, y sin
  cabecera, en la esquina del final dentro del relleno (sigue a RTL). Prop nueva
  **`toneMark`**: `"dot"` (por defecto), `"outline"` (borde de 1px del color pleno del tono) o
  `"stripe"`. **Para conservar el aspecto anterior, `toneMark="stripe"`.** Clases nuevas
  `kapi-card--mark-dot|outline|stripe`, que el componente pone sólo cuando hay `tone`; la clase
  `kapi-card--tone-*` ya no dibuja borde por sí sola, sólo define los colores. La marca es
  decorativa: el estado tiene que decirlo el contenido (un `KapiBadge`, el texto).

## 2.16.0 — 2026-12-12

### Agregado

- **`KapiAppLauncher`: una app sin ícono ni logo muestra su inicial.** Antes el tile quedaba vacío
  con sólo el nombre abajo, difícil de reconocer de un vistazo (pasa con la lista que entrega un
  portal cuando una app no tiene logo). La inicial va en un círculo suave con la tinta del tema;
  parte nueva `initial` (`.kapi-launcher__initial`, `classNames.initial`).

## 2.15.2 — 2026-12-12

### Corregido

- **`prose.css`: los links de un texto se ven todos iguales.** Dentro de `.kapi-prose`, un
  `kapi-link` (el link compacto de migas y acciones de tabla, chico y en negrita) ahora se lee como
  un `<a>` sin clase: tinta del tema, subrayado, con el tamaño y el peso de la frase. Un artículo ya
  no mezcla dos clases de link. Los botones dibujados como `<a>` (`kapi-btn`) no cambian.

## 2.15.1 — 2026-12-12

### Corregido

- **`KapiContextSlot`: la fila de celular no repite el nombre.** Si el ítem activo se llama igual que
  el panel, la fila muestra sólo el título («Personas») en lugar de «Personas · Personas».

## 2.15.0 — 2026-12-12

### Cambiado

- **`KapiContextSlot` / `KapiNavPanel` en celular: el panel plegado se reabre con una fila arriba
  del contenido.** El botón flotante de abajo al inicio tapaba el comienzo de las etiquetas de las
  tarjetas que pasaban por debajo. Ahora es una fila en el flujo, de borde a borde, con el título del
  panel y la sección actual (el ítem con `aria-current="page"`, p. ej. «Secciones · Vencidos») y el
  ícono de reabrir; tocarla abre el drawer como antes. Va fuera del drawer, como hermana del slot: en
  `KapiShell` y `KapiAppFrame` queda entre la cabecera y el contenido, nunca tapa nada y no se
  esconde al scrollear. Su nombre accesible es el texto visible más «(Desplegar panel)». Es la parte
  nueva `bar` (`.kapi-ctxslot__bar`, `classNames.bar`). En escritorio y tableta no cambia nada.

### Quitado (rompe)

- **Las variables del flotante de reabrir en celular** (`--kapi-ctxslot-fab-size`, `-offset`, `-bg`,
  `-fg`, `-shadow`, `-radius`, `-floor`) y **`--kapi-reopen-space`**, que el contenido de `KapiShell`
  y `KapiAppFrame` sumaba al final: sin flotante ya no hacen nada. La fila se retoca con
  `classNames.bar`.

## 2.14.0 — 2026-12-12

### Agregado

- **`KapiWizard`: esconder y apagar los botones de la barra.** `hideCancel` esconde «Cancelar» del
  primer paso (un flujo que no se puede abandonar), `hideBack` esconde «Atrás» en todos los pasos y
  `nextDisabled` deshabilita «Siguiente»/«Finalizar» en todos. Cada paso acepta además `hideBack` y
  `nextDisabled` para un solo paso (p. ej. «Siguiente» apagado hasta completar el formulario del
  paso). Las dos formas se suman: basta con que una diga `true`. Deshabilitado no llama a
  `validate`. Con el botón de la izquierda escondido, el de avanzar sigue al final de la barra.

## 2.13.0 — 2026-12-12

### Cambiado

- **Enlaces sin clase.** Un `<a>` sin clase dentro de `.kapi` —el `Link` de un router dentro de una
  frase, «Volvé a la lista»— salía en el azul del navegador, ilegible en oscuro. Ahora toma la
  tinta del tema (`--kapi-primary-ink`) y va subrayado. La regla va en `:where()`, así que pesa lo
  mismo que `.kapi` sola: cualquier clase de la app le gana, y un enlace con clase (botón, ítem de
  menú, `kapi-link`) no cambia.

## 2.12.0 — 2026-12-12

### Agregado

- **`KapiTable` / `KapiDataTable`: columna `textLabel`.** El nombre en texto de una columna cuyo
  `label` no es texto (una abreviatura con tooltip, un ícono). La tabla lo usa donde necesita texto:
  la etiqueta de la fila en la tarjeta del teléfono, el encabezado del CSV, el menú de columnas y los
  nombres accesibles de ordenar y redimensionar. Antes esa fila de la tarjeta quedaba sin etiqueta y
  el CSV usaba la `key`. Con un `label` de texto no hace falta, y el `label` gana.

### Corregido

- **Columna `tight` ordenable.** En un encabezado ordenable la sangría vive en el botón de ordenar,
  no en la celda: `tight` recortaba la celda y dejaba el botón con 18px por lado, así que la columna
  costaba unos 60px más que su rótulo. Ahora recorta los dos.

## 2.11.1 — 2026-12-12

### Corregido

- **`KapiTabs`: la tira ya no se aplasta en una columna corta de alto.** Como desplaza de costado
  (`overflow-x: auto`), como ítem flex tenía `min-height: 0`; dentro de una pila que llena el alto,
  encima de una tabla larga dibujada como tarjetas en un teléfono, quedaba de 8px y las pestañas no
  se podían tocar. Ahora no cede alto (`flex-shrink: 0`).
- **`KapiFilterBar`: la búsqueda cede ancho antes de que las acciones bajen de renglón.** Una fila
  flex que parte líneas decide por la BASE de cada ítem, antes de encoger nada: con la base de 14rem
  de la búsqueda, una barra con tres filtros, «Más filtros» y una acción no entraba por pocos píxeles
  y el botón de alta caía solo a un segundo renglón. La base pasa a 9rem y la búsqueda crece al ancho
  libre, con el mismo tope de 22rem.

## 2.11.0 — 2026-12-12

### Agregado

- **`KapiTable` / `KapiDataTable`: columna `wrap`.** La celda y el encabezado parten líneas sin
  absorber el ancho sobrante, que es lo que hace `flex`. Varias columnas pueden llevarlo; con `width`,
  ese ancho es el mínimo. Antes sólo la columna `flex` partía líneas y una tabla con dos textos largos
  se desplazaba de costado.
- **Columna `tight`.** Recorta la sangría horizontal de una columna de un ícono o un estado corto.
- **Columna `secondary`.** Segunda línea apagada debajo del valor, sin armar la celda a mano. No
  cambia el orden, la copia ni la exportación de la columna.
- **`KapiBadge pulse`.** Hace latir el punto (`dot`) de algo que está pasando ahora. Con movimiento
  reducido queda quieto.

## 2.10.1 — 2026-12-11

### Corregido

- **`KapiTurnstile` ocupa el ancho del contenedor**: Cloudflare lo dibujaba de 300px fijos y en un
  formulario quedaba angosto y desalineado respecto de los campos. Ahora `widgetSize` es
  `"flexible"` por defecto (llena el ancho, mínimo 300px, según la documentación de Cloudflare) y la
  raíz y el contenedor del widget miden `width: 100%`; el alto sigue reservado (65px). `"normal"` y
  `"compact"` siguen disponibles para quien quiera el tamaño fijo.
- **Los campos autocompletados por el navegador conservan el color del tema**: Chrome los pintaba
  con su gris y, en un campo con adornos (contraseña con el ojito, búsqueda con ícono, grupos),
  el gris cubría sólo el `<input>` y dejaba una franja del fondo propio a la izquierda. Ahora el
  campo autocompletado mantiene el fondo y el texto del tema, claro y oscuro (`--kapi-card`,
  `--kapi-ink`), sin gris ni franja, en `KapiInput` y sus variantes con adornos, `KapiInputGroup`,
  `KapiAutocomplete`, `KapiTagInput`, los selectores de fecha y `KapiPinInput`.
- **`KapiSelect` enfocado o abierto ya no se ve en rojo**: una coma de más junto a
  `.kapisel:focus-within` lo fundía con la regla de error, así que todo select con foco tomaba el
  borde de `--kapi-danger`. Ahora el foco tiene su regla (borde y aro primarios, como `KapiInput`), y
  con error más foco el borde sigue rojo con su aro. Un test lee las hojas y exige que ningún
  selector de foco, hover o abierto entre solo en una regla de borde de error.

### Agregado

- **`KapiInput loading` y búsqueda con avisos de carga**: mientras una búsqueda del servidor
  trabaja, un spinner chico reemplaza a la lupa dentro del campo, el `<input>` toma `aria-busy` y un
  aviso para lectores dice «Buscando…» (`loadingLabel` lo cambia). Aparece recién a los 150 ms y,
  una vez a la vista, dura al menos 300 ms, así una respuesta rápida no parpadea. Pasar `loading`
  (aun en `false`) arma la caja de adornos desde el principio, así el input no se remonta ni pierde
  el foco.
- **`KapiTable` avisa que busca**: con `stale` (recarga con las filas a la vista) o `loading`, el
  buscador del toolbar (`filterable`) muestra su spinner solo, la región toma `aria-busy` y, con
  `stale`, además de atenuar las filas corre una barra de progreso fina en el borde de arriba (a los
  150 ms, sin ocupar lugar). La primera carga sin filas sigue con el esqueleto de siempre.
  `KapiTableFilter` suelto recibe `loading` para lo mismo.

## 2.10.0 — 2026-12-11

### Agregado

- **`KapiTurnstile`**: el CAPTCHA de Cloudflare Turnstile (modo Managed) como componente. Carga el
  script de Cloudflare una sola vez por página (también con StrictMode y con varias instancias),
  dibuja el widget y entrega el token con `onToken`; `onExpire` avisa que ya no vale y `onError`
  que falló. `theme="auto"` sigue al tema de kapi, `language` es `"es"`, y `action`, `widgetSize` y
  `appearance` pasan a Cloudflare. Reserva el alto del widget para que la página no salte. Si el
  script no carga muestra un mensaje con «Reintentar», y si el token vence otro que pide
  completarlo de nuevo (`labels`: `region`, `loadError`, `retry`, `expired`). Para empezar otro
  desafío: `handleRef.current.reset()` o cambiar `resetKey`. `ref` queda en la raíz, como en el
  resto. La página que lo use necesita una CSP que permita `script-src` y `frame-src` para
  `https://challenges.cloudflare.com`.

## 2.9.0 — 2026-12-11

### Agregado

- **`KapiFilterBar`**: la barra de filtros de un listado en una superficie propia. `search` va
  adelante, los filtros principales quedan a la vista (`children`), el resto se abre con «Más
  filtros» dentro de la misma barra (`more`), `activeCount` + `onClear` muestran el contador y
  «Limpiar filtros», y `actions` va al final. En un teléfono quedan la búsqueda y el botón
  «Filtros». Una fila suelta de quince chips sobre el fondo no se leía como parte de la pantalla.

## 2.8.1 — 2026-12-11

### Corregido

- **Una tabla `fill` en tarjetas fluye con la página en un teléfono**: con `mobileCards` y `fill`,
  bajo 575px la tabla toma su alto natural y scrollea la página. Antes las tarjetas quedaban en la
  franja que sobraba bajo los filtros, con scroll propio: en una app real a 390px entraba una
  tarjeta a la vez (177px de alto para 9.116px de tarjetas).

## 2.8.0 — 2026-12-09

### Agregado

- **`KapiProductCard hideName`**: oculta el nombre a la vista y deja `meta` y `description`, para un
  `logo` que ya trae el nombre escrito. El nombre sigue siendo el de la acción y la acción sigue
  cubriendo toda la card. Ocultar la parte `name` con `classNames` (`kapi-sr-only`) la dejaba de 1px
  y la card no respondía al clic: esa parte ES la acción.

### Corregido

- **Las pestañas no se achican**: `.kapi-tab` lleva `flex-shrink: 0`. En un teléfono, una lista de
  pestañas que no entraba las comprimía hasta el piso táctil de 44px y los textos se pisaban; ahora
  conservan su ancho y la lista se desplaza de costado, como ya estaba previsto.

## 2.7.0 — 2026-12-09

### Agregado

- **`KapiAccentPicker`**: la persona elige el color del sistema: el del sistema («Por defecto»), uno de
  los doce de `KAPI_ACCENTS` o uno propio con el selector de color nativo (`custom={false}` lo oculta).
  Es un grupo de radios con flechas, lee y escribe `useKapiTheme().accent` y avisa con
  `onChange(accent)`. Textos en `DEFAULT_ACCENT_PICKER_LABELS` (clave `accentPicker`) y partes `root`,
  `group`, `swatch`, `custom` e `input`.

### Cambiado

- **El color que elige la persona también tiñe el fondo.** En `KapiRoot` y `KapiShell`, el acento de
  `setAccent` ocupa el lugar del `accent` del sistema: tiñe los neutros y se ajusta a AA sobre ellos.
  Antes sólo pisaba `--kapi-primary`, tal cual y sin ajustar. Lo fijado a mano (institución,
  `brandTheme`, `tokens`) le sigue ganando, y un valor que kapiuara no lee se sigue emitiendo tal cual, como antes.

### Corregido

- Los neutros opcionales de `KapiInstitutionColors` admiten `undefined`, como todo miembro opcional de
  la librería (con `exactOptionalPropertyTypes`, un `bg: undefined` no compilaba).

## 2.6.0 — 2026-12-09

### Cambiado

- **Los neutros de un `KapiInstitutionPreset` son opcionales.** `KapiInstitutionColors` exige sólo
  `font` y `fontHeading`; `bg`, `card`, `line` e `ink` se pueden omitir. Un preset sin neutros fija la
  tipografía y los radios de la institución y deja que el `accent` de cada sistema tiña su fondo; uno
  con neutros sigue fijándolos para todos, como antes.

## 2.5.0 — 2026-12-09

### Cambiado

- **`accent` tiñe los neutros.** El fondo, la tarjeta, los bordes y la tinta de los dos esquemas toman
  el tono del color del sistema, con la misma luminosidad y saturación que los de kapiuara (se rota el
  tono en OKLCH): fondo durazno para un sistema naranja, celeste para uno azul, lila para uno violeta.
  El acento se ajusta a AA contra ese fondo teñido. Sólo se tiñe lo que nadie fijó: un `bg`, `card`,
  `line` o `ink` de `institution` o de `brandTheme`, o un `tokens` (`--kapi-bg`…), le gana clave por
  clave. Un sistema con `accent` y sin neutros propios cambia de fondo; para conservar el anterior,
  fijalo en `brandTheme`. Sin `accent`, nada cambia.

## 2.4.1 — 2026-12-09

### Corregido

- **`KapiProductCard logoOnly` ya no se ve transparente.** Sin cuerpo, el área del logo es toda la
  tile y usaba `--kapi-surface`, un paso entre la página y la card: sobre una página cálida o
  teñida la tile casi no se distinguía del fondo. Con `logoOnly` el medio toma `--kapi-card`;
  `--kapi-productcard-media-bg` sigue mandando.

## 2.4.0 — 2026-12-08

### Agregado

- **`KapiCard tone` y `bordered`**: la tarjeta toma un tono (`primary`, `success`, `info`,
  `warning`, `danger`; tipo `KapiCardTone`) y un borde sin escribir CSS, con las variables
  `--kapi-card-padding` y `--kapi-card-border` para ajustarlos.
- **`KapiAlert titleAs`** (`h2`…`h6`, tipo `KapiAlertTitleElement`): el título del aviso como
  encabezado real del documento.
- **`KapiPerson initials`**: iniciales propias cuando las que salen del nombre no sirven.
- **`KapiContextSlot hideCollapse`**: apaga el botón de plegar del panel cuando la app controla la
  apertura por su lado.
- **`KapiPinInput align`** (`start` · `center` · `end`) para centrar o llevar al final las cajas sin
  CSS propio; escribe `--kapi-pin-justify`, que la app también puede fijar en un ancestro.
- **`KapiAuthLayout formTitle`, `formSubtitle` y `formTitleAs`** (`h1` por defecto): título y bajada
  dentro de la tarjeta del formulario, con partes `intro`, `title` y `subtitle` y las variables
  `--kapi-authlayout-title-size` y `--kapi-authlayout-subtitle-color`.
- **`KapiPasswordRequirements`**: lista de requisitos de contraseña con estado en vivo mientras se
  escribe. Cada regla muestra si se cumple con ícono, color y texto para lectores de pantalla
  («(cumplido)» / «(pendiente)»), y una región cortés avisa una sola vez cuando se cumplen todas.
  Reglas listas en `@kapiuara/ui` y `@kapiuara/ui/logic`: `passwordMinLengthRule(n)`,
  `passwordUppercaseRule()`, `passwordLowercaseRule()`, `passwordDigitRule()` y
  `passwordSymbolRule()` (con Unicode: `Ñ`, `á`), más `evaluatePasswordRules(rules, value)` para
  validar con las mismas reglas al enviar o en el backend. Textos en la clave `passwordRequirements`
  (`DEFAULT_PASSWORD_REQUIREMENTS_LABELS`).
- **Aviso en desarrollo cuando falta una fuente**: si la familia de `--kapi-font` o
  `--kapi-font-heading` no cargó, `KapiRoot` lo avisa una vez por consola (sólo en desarrollo,
  después de `document.fonts.ready`), en vez de que el navegador use la del sistema sin que nadie se
  entere.

### Cambiado

- **Las sombras y los velos siguen el color del texto** (`@kapiuara/tokens` 1.6.0): en claro derivan
  de `--kapi-ink`, así un marco institucional con tinta propia tiñe también sus sombras; las de
  elementos coloreados siguen al primario y en oscuro no cambian.
- **Piso táctil también en pantallas angostas**: el alto mínimo de los controles se aplica con
  puntero grueso **o** con menos de 768px de ancho, no sólo con pantalla táctil.
- **`KapiAppFrame` reserva el carril de la barra de scroll** (`scrollbar-gutter: stable` en el
  contenido), así el contenido no se corre ~10px al pasar de una página corta a una larga. Se apaga
  con `--kapi-frame-gutter: auto`.
- **`kapi-modal--origin` pasa de la base a `KapiModal.css`**: combinado con `grow`, cuál animación
  ganaba dependía del orden en que el bundler cargara la base. El gate de orden del CSS ahora compara
  también dos modificadores del mismo bloque en hojas distintas.

## 2.3.2 — 2026-12-08

### Corregido

- **El flotante de reabrir también se esconde cuando lo que scrollea es una zona interna** (una
  tabla con `fill` que llena la pantalla), no sólo el documento o el contenido de
  `KapiShell`/`KapiAppFrame`: en una pantalla así la 2.3.1 no lo movía. Mide la zona que se movió
  último, ignora la que sólo scrollea de costado, y el primer movimiento de una rueda de mouse ya
  cuenta.

## 2.3.1 — 2026-12-08

### Cambiado

- **El flotante que reabre el panel plegado en celular (`KapiContextSlot`) se esconde al bajar
  leyendo** y vuelve al subir, arriba del todo y al final del contenido, como las barras de una app
  nativa: antes quedaba fijo encima del texto que pasaba por debajo. Mira lo que scrollea en cada
  app (el documento o el contenido de `KapiShell`/`KapiAppFrame`), ignora movimientos de menos de
  8px y no se esconde con el foco puesto. Sin cambios de API.

## 2.3.0 — 2026-12-07

### Agregado

- **`accent` por esquema** en `KapiRoot`, `KapiShell` y `composeBrandTheme`: además de un color,
  acepta `{ light, dark }` (tipo `KapiAccentSetting`) cuando la marca usa otro color en cada esquema
  (azul en claro, dorado en oscuro, en vez de un dorado oscurecido a ocre para llegar a AA). Cada uno
  pasa por `resolveAccent` y sigue ajustado a AA; un solo color se comporta igual que antes.
- **Color de acción y color de marca**: `accent={{ action, mark }}` (`KapiAccentRoles`, cada uno un
  color o `{ light, dark }`) y `mark` en `brandTheme`. La acción (`--kapi-primary`: botones,
  enlaces, texto del activo) se ajusta a AA como siempre; la marca (`--kapi-mark`) va tal cual y la
  dibujan la franja de `KapiAppBar accent="stripe"` y los indicadores del activo
  (`--kapi-indicator`: subrayado de `KapiNav`, barra de `KapiToc` y de `KapiTree markSelected`,
  mosaico actual de `KapiAppLauncher`). Un indicador pide 3:1 (WCAG 1.4.11): donde la marca no llega
  (un dorado sobre blanco da 1,8:1) queda en el color de acción. Sin `mark` todo sigue en el primario,
  igual que antes.

## 2.2.0 — 2026-12-06

### Agregado

- **`density="none"`** en `KapiStack`, `KapiCluster` y `KapiGrid`: sin aire entre los hijos, para
  dos renglones de un mismo dato (el nombre y su documento en una celda, una cifra y su rótulo).
  Reemplaza `gap={0}`. Con avatar, nombre y detalle sigue siendo `KapiPerson`.
- **`KapiList density`** en una lista `divided`: el alto de las filas con nombre, `relaxed` 12px
  arriba y abajo (una fila con avatar y dos renglones: personas, aplicaciones), `compact` 4px y
  `none` sin relleno; sin `density`, los 8px de siempre. Reemplaza el `padY` extra de la app en cada
  fila.

### Cambiado

- **`KapiCard` respira menos en un teléfono** (≤575px): el relleno pasa de 18/20px a 12/16px (el
  lateral es el paso `lg` de la escala, también en la cabecera y el pie de una tarjeta `flush`). En
  escritorio no cambia: 18/20px, medido en Chrome a 1280 y 390px.
- **`KapiAvatar size="xl"` baja un paso en un teléfono** (≤575px): 64 → 48px, como los títulos,
  así la cabecera de una ficha deja lugar al nombre. Un `size` numérico no cambia.

## 2.1.0 — 2026-12-06

### Agregado

- **`KapiSplitFallback`**: el reemplazo del lado de un `KapiSplit collapse="hide"` en el lugar del
  contenido donde la app lo pone (debajo del título, junto al conteo de resultados), en vez de arriba
  de todo como `sideFallback`. Aparece sólo con el lado plegado, por container query, y no agrega
  caja (`display: contents`).
- **Pasos de sección `2xl` (48px) y `3xl` (88px) en la escala de espacio** (tipo nuevo
  `KapiSpaceName`): el relleno de una portada o una franja de página, `<KapiBox padY="3xl">`. En un
  teléfono bajan a 32 y 48px, como el resto de los pasos grandes. Leen los tokens nuevos
  `--kapi-space-2xl` y `--kapi-space-3xl`.
- **`KapiFlowNode size="sm" | "md" | "lg"`** (144×56, 176×66, 220×80; tipo nuevo `KapiFlowNodeSize`)
  y la constante **`KAPI_FLOW_NODE_SIZE`** con los mismos píxeles, para que el layout del diagrama
  (dagre, elk) use el número que dibuja el nodo: `g.setNode(id, KAPI_FLOW_NODE_SIZE.md)`. `width` y
  `height` siguen andando, en desuso, y ganan sobre `size`.
- **Alto con nombre `card` (160px)**, la espera o el vacío dentro de una tarjeta (token nuevo
  `--kapi-height-card`), y **`KapiBrandLoader minHeight`** acepta los altos con nombre:
  `<KapiBrandLoader surface="plain" minHeight="card" />`. Los números siguen andando, en desuso.
- **`KapiContextSlot resizeRange="normal" | "wide"`** (tipo nuevo `KapiContextSlotResizeRange`):
  entre qué anchos se arrastra un panel `resizable`, con nombre. `normal` 200–420px (el de siempre),
  `wide` 300–560px para un panel de lectura. `minWidth`/`maxWidth` siguen andando, en desuso, y ganan.
- **`KapiField width` y `minWidth` con nombre** (tipo nuevo `KapiFieldWidth`): el ancho del dato en
  una fila de filtros, `xs` 120px (un número, un código), `sm` 160px (una fecha, un rol), `md` 240px
  (un nombre, un estado), `lg` 360px (una búsqueda, un título) y `full`. Los nombres nunca pasan el
  ancho disponible (`min(…, 100%)`). Los números siguen andando, en desuso.

### Cambiado

- **`KapiPagination variant="numbered"` se angosta sola**: sin `siblings`, muestra un vecino por lado
  de la página actual y ninguno en una pantalla angosta (≤767px), así la tira no salta de línea en un
  teléfono. Un `siblings` explícito gana siempre. Reemplaza el `useMediaQuery` de la app.

## 2.0.0 — 2026-12-06

Versión mayor: la librería decide el espaciado, los anchos y el comportamiento responsive; la app
configura color y marca. Los props numéricos siguen andando (en desuso), pero algunos valores por
defecto cambian. Ver «Migración a 2.0» al final de esta sección.

### Agregado

- **Anchos con nombre de uso: `narrow` (420px), `form` (620px) y `reading` (720px)**, junto a
  `sm` … `xl`, en todo lo que toma un ancho (`KapiBox maxWidth`, `KapiAppFrame contentWidth`,
  `KapiModal`/`KapiOffcanvas width`…). Leen los tokens nuevos `--kapi-width-narrow|form|reading`.
  `KapiSplit` suma `sideWidth="narrow" | "normal" | "wide"` (unos filtros, un índice, un panel) y
  `mainWidth="reading"` (tipo nuevo `KapiSplitSideWidth`). Los números siguen andando, en desuso.
- **Altos con nombre de uso: `row` (64px), `panel` (`min(52vh, 460px)`) y `viewer`
  (`min(70vh, 640px)`)** en `minHeight` de `KapiBox`, `KapiStack` y `KapiCluster` y en `height` de
  `KapiViewport`, `KapiFlowFrame` y `KapiFileViewer` (tipos nuevos `KapiHeight` y `KapiHeightName`).
  Leen los tokens nuevos `--kapi-height-*`. Los números siguen andando, en desuso.
- **`density="compact" | "relaxed"`** en `KapiStack`, `KapiCluster` y `KapiGrid` (tipo nuevo
  `KapiLayoutDensity`): el mismo componente en otro contexto, con nombre y sin número. `compact` junta
  (pila 6px, fila 4px, grilla 8px), `relaxed` separa (pila 20px, fila 16px, grilla 20px). Gana sobre
  el contexto.
- **`KapiSplit collapse="hide"` y `sideFallback`**: bajo `collapseBelow` el lado se va (en vez de
  apilarse) y `sideFallback` aparece arriba del contenido, el botón que abre los filtros o un índice
  plegado. **`KapiOffcanvas sheetBelow="sm" | "md"`**: en una pantalla angosta se abre desde abajo,
  como una hoja de 85 % de alto. Reemplazan los `useMediaQuery` de layout de las apps.
- **`KapiGrid min="sm" | "md" | "lg"`** (220 · 280 · 340px; tipo nuevo `KapiGridMin`): el ancho
  mínimo de la tarjeta que se repite, con nombre. Los números siguen andando, en desuso.

### Cambiado

- **El espacio lo decide el contexto** (cambia valores por defecto). Sin `gap`, cada primitiva toma
  el de dónde está: hijo directo de la columna de `KapiAppFrame` 20px (16px en un teléfono),
  `<form>`/`KapiFieldset` 16px, una pila dentro de otra o en el cuerpo de un diálogo 8px. Los
  defaults sin contexto cambian: `KapiCluster` 12px → **8px**, `KapiGrid` 12px → **16px**, las
  columnas de `KapiSplit` 12px → **24px** (16px apiladas); `KapiStack` sigue en 12px. `gap`
  numérico sigue andando y gana sobre todo, en desuso.
- **En un teléfono (≤575px) la librería se aprieta sola** (cambia el aspecto en pantallas angostas):
  los títulos `3xl`, `4xl` y `5xl` bajan un paso (22 → 19, 28 → 22, 36 → 28px) y los pasos `lg` y
  `xl` de la escala de espacio pasan de 20 a 16px y de 32 a 20px, así todo `gap`/`pad` con nombre se
  ajusta sin `useMediaQuery` en la app.

### Migración a 2.0

Medido en las cuatro apps que consumen la librería (≈1400 props de espaciado y tamaño, 9
`useMediaQuery` de layout). Por contexto, el valor que de verdad usaban y qué escribir ahora:

| Contexto                                 | Antes (lo más usado)                                          | Ahora                                       |
| ---------------------------------------- | ------------------------------------------------------------- | ------------------------------------------- |
| Columna de la página (pila raíz)         | `KapiStack gap={20}` · `KapiGrid gap={20}`                    | sin `gap` (20px; 16px en un teléfono)       |
| Formulario                               | `KapiStack gap={16}` en `<form>`                              | sin `gap` (16px)                            |
| Pila dentro de un diálogo                | `KapiStack gap={8}` / `{10}`                                  | sin `gap` (8px)                             |
| Subgrupo (pila dentro de pila)           | `gap={4}` … `{8}`                                             | sin `gap` (8px) o `density="compact"`       |
| Cuerpo de tarjeta                        | `gap={6}` … `{18}`, sin moda clara                            | sin `gap` (12px)                            |
| Fila de acciones, filtros, ícono y texto | `KapiCluster gap={8}`                                         | sin `gap` (8px)                             |
| Fila de insignias o metadatos            | `KapiCluster gap={4}` / `{6}`                                 | `density="compact"` (4px)                   |
| Lista de tarjetas, secciones             | `KapiStack gap={20}`, `KapiGrid gap={16}`                     | `density="relaxed"` / sin `gap`             |
| Columnas de una pantalla con filtros     | `KapiSplit gap={40}` / `{24}`                                 | sin `gap` (24px)                            |
| Ancho de un formulario                   | `KapiBox maxWidth={620}`                                      | `maxWidth="form"`                           |
| Formulario corto, aviso                  | `maxWidth={420}`, `"25rem"`                                   | `maxWidth="narrow"`                         |
| Texto de lectura                         | `maxWidth="45rem"`, `mainWidth="minmax(0, 45rem)"`            | `maxWidth="reading"`, `mainWidth="reading"` |
| Columna de filtros / índice / panel      | `sideWidth="12.25rem"` / `"15rem"` / `"minmax(300px, 380px)"` | `sideWidth="narrow" \| "normal" \| "wide"`  |
| Ancho mínimo de la tarjeta de una grilla | `KapiGrid min={220}` / `{280}` / `{340}`                      | `min="sm" \| "md" \| "lg"`                  |
| Piso de una fila de estado               | `minHeight={64}`                                              | `minHeight="row"`                           |
| Visor de PDF, diagrama, archivo          | `minHeight={600}`, `height="min(70vh, 640px)"`, `"26rem"`     | `"viewer"` / `"panel"`                      |

`useMediaQuery` de layout que la app ya puede borrar:

| Antes                                                                 | Ahora                                                 |
| --------------------------------------------------------------------- | ----------------------------------------------------- |
| `KapiTitle size={movil ? "4xl" : "5xl"}`                              | `size="5xl"` (baja un paso solo en un teléfono)       |
| `KapiBox pad={telefono ? 16 : 24}` / `{telefono ? 8 : 24}`            | `pad="lg"` (20px, 16px en un teléfono)                |
| `KapiSplit side={desdeMd && filtros}`                                 | `side={filtros} collapse="hide" sideFallback={…}`     |
| índice al costado o arriba según `(max-width: 75rem)`                 | `collapseBelow="xl" collapse="hide" sideFallback={…}` |
| `KapiOffcanvas side={telefono ? "bottom" : "right"} height={… "85%"}` | `sheetBelow="sm"`                                     |

Lo que sigue numérico, a propósito: el `size` de los íconos (lo pide lucide, no es layout), los
`width`/`height` de `KapiSkeleton` (imitan el contenido que reemplazan), el `width` de un `KapiField`
de filtro (depende del dato: una fecha, un número de documento) y el estado de un panel lateral que se cierra al navegar en un
teléfono (es comportamiento, no layout).

## 1.4.1 — 2026-12-06

### Corregido

- **Plain tables (`striped={false}`) highlight every row on hover.** The rule that paints even rows with the card colour outranked the hover and selection rules, so only odd rows lit up. Both now reach every row of `KapiDataTable`, `KapiTable` and `KapiSheet` without stripes.

## 1.4.0 — 2026-12-06

### Agregado

- **`brandTheme.fontMono`**: la familia monoespaciada de la identidad (`--kapi-font-mono`), la que
  leen el código, las teclas, `KapiText mono` y los campos `mono`. Sin declararla queda la del
  sistema. La elección de fuente de la persona no la quita: esa elección es de lectura, no de código.
- **`KapiCluster minHeight`**: un alto mínimo (número = px o largo CSS) para la fila; sus hijos
  quedan centrados en él con el `align` por defecto. Reemplaza la caja vacía que hacía de piso.

## 1.3.0 — 2026-12-06

### Agregado

- **Ayudas para imprimir: `KapiVisible print`, `.kapi-printonly`, `KapiTabPanel printTitle` y un
  `@page` por defecto.** `print="only"` muestra algo sólo en papel (la línea de origen de una copia)
  y `print="hide"` lo saca de la impresión; son las clases `.kapi-printonly` y `.kapi-noprint`, que
  ahora valen en cualquier lugar de la raíz y también sueltas en el HTML de un Markdown (antes
  `.kapi-noprint` sólo actuaba dentro de `KapiAppFrame` o `KapiShell`). `KapiTabPanel printTitle`
  imprime el panel aunque no esté activo, encabezado por ese título, que sólo se ve en papel. La
  raíz trae márgenes de página de 18 × 16 mm. Reemplaza la hoja de impresión propia de una app.
- **`KapiHeadingAnchor` y la clase `.kapi-anchorlink`: el `#` de un título.** Un enlace a la sección
  que aparece al pasar por el título o al enfocarlo (siempre visible en pantallas táctiles, nunca
  impreso), con nombre accesible propio (`labels.link`, «Enlace a esta sección»). La clase sirve
  sola en el HTML de un Markdown dentro de `.kapi-prose`. Los títulos y los destinos de ancla
  (`:target`), dentro de cualquier raíz, llevan `scroll-margin-top: var(--kapi-scroll-offset)`, un token nuevo de
  `@kapiuara/tokens` (12px), así un salto del índice no los deja pegados al borde ni bajo una
  cabecera pegajosa. Reemplaza las anclas con CSS propio de una app.
- **`KapiCodeBlock` pinta las variables y los tokens de Prism y highlight.js que faltaban.**
  `token variable` (y `parameter`, `hljs-variable`, `hljs-template-variable`, `hljs-params`) toma
  `--kapi-code-variable`, un token nuevo de `@kapiuara/tokens` con override oscuro y AA en los dos
  temas. Además caen en su rol `attr-value`, `regex`, `url` e `inserted` (texto), `atrule` e
  `important` (palabra clave), `symbol` (número), `namespace` (tipo), `entity` y `deleted`
  (propiedad), `cdata` (comentario), y `bold`/`italic` se ven en negrita y cursiva.
- **`KapiDragHandle`: el asa para arrastrar y reordenar.** Un botón de ícono grip sin fondo, con
  nombre accesible («Reordenar», por `labels` o `aria-label`), cursor de agarrar y
  `touch-action: none`, que es lo que necesita el sensor de puntero de dnd-kit para que un dedo
  reordene en vez de scrollear. No depende de ninguna librería de orden: sus `attributes` y
  `listeners` se esparcen tal cual. Reemplaza la clase propia de una app sobre un `KapiButton`.
- **Tamaño de texto base desde el tema: `brandTheme.textSize` y `brandTheme.lineHeight`.** La raíz
  hereda el tamaño y el interlineado de la página; una app que quería otros los fijaba con CSS en
  `body`. Ahora van en el objeto del tema (`{ textSize: "0.9375rem", lineHeight: "1.6" }`), que
  emite `--kapi-text-size` y `--kapi-text-lh`; sin declararlos nada cambia. La escala de los
  componentes (`--kapi-fs-*`) no se mueve.
- **Un `<mark>` suelto toma el aspecto de `KapiHighlight`.** Las coincidencias de búsqueda que una
  app marca a mano con `<mark>` salían con el amarillo del navegador; ahora llevan el fondo de aviso
  suave y la tinta plena del tramo de `KapiHighlight`, AA en los dos temas.
- **`KapiText mono`**: el texto en la familia monoespaciada (`--kapi-font-mono`), sin el fondo ni el
  recuadro de `as="code"`, para una cita normativa, un identificador o un hash dentro de un texto. Se
  combina con `break`. Reemplaza la clase propia de una app.
- **`KapiBox padTop`, `padBottom` y `minHeight`; `KapiStack minHeight`.** `padTop`/`padBottom` pisan
  a `padY` (y a `pad`) en su lado, para un relleno distinto arriba y abajo. `minHeight` (número = px
  o largo CSS) reserva el alto de algo que llega después, como la página de un PDF mientras se
  dibuja, así el layout no salta; en `KapiStack` gana sobre el `min-height: 0` de `fill`.
- **`KapiPdfPage`: una página de PDF dibujada por pdf.js.** El canvas como una hoja de papel sobre
  el fondo y, encima, la capa de texto transparente en la posición de los glifos, para seleccionar
  y copiar: el equivalente mínimo de las reglas `.textLayer` de `pdf_viewer.css`, con los tokens.
  La librería no depende de pdf.js; la app dibuja en `canvasRef` y `textLayerRef`. Reemplaza la
  hoja propia de un visor de PDF.
- **`KapiText keepLineBreaks`**: respeta los saltos de línea del texto (`white-space: pre-line`),
  para un texto publicado tal como vino, con sus renglones. Reemplaza la clase propia de una app.
- **`KapiText leading`**: el interlineado de una escala nueva de tokens (`--kapi-lh-*`): `tight`
  para títulos y rótulos, `normal` para la interfaz, `relaxed` para la prosa y `loose` (1.8) para la
  lectura larga de un texto normativo. Sin `leading` hereda el de su contexto. Junto con `size`,
  `keepLineBreaks` y `KapiBox maxWidth` reemplaza la clase de lectura propia de una app.

### Arreglado

- **La etiqueta de una arista (`KapiFlowEdgeLabel`) ya no queda debajo de los nodos.** React Flow
  dibuja la capa de etiquetas antes que la de nodos, así que un nodo opaco tapaba la etiqueta de la
  arista que pasaba por debajo. `KapiFlowFrame` sube esa capa sobre los nodos quietos; un nodo
  elegido o arrastrado sigue pasando por encima.
- **Al imprimir en tema oscuro, toda la página sale con tinta negra, no sólo la prosa.** La tinta
  negra estaba dentro de `kapi-prose`; la cabecera de un documento y el resto del marco salían con
  la tinta clara del tema oscuro sobre el papel blanco. Ahora la raíz oscura, al imprimir, reasigna
  los tokens de texto a negro, los de superficie a blanco y los de línea a gris, así cada pieza
  imprime bien sin regla propia, también con `brandTheme`, `institution` o `accent`.

## 1.2.0 — 2026-12-06

### Agregado

- **`KapiTree` suma `wrap`, `guides`, `strongRoots` y `markSelected`** para árboles de navegación. `wrap` parte las
  etiquetas largas en renglones en vez de cortarlas con «…» (el chevron queda con el primero);
  `guides` dibuja una línea vertical por grupo bajo el chevron del padre (sin efecto con `virtual`);
  `strongRoots` pone el primer nivel en seminegrita y tinta plena, sin tocar el seleccionado;
  `markSelected` suma una barra primaria al inicio del resaltado del seleccionado. Son clases
  modificadoras de la raíz (`kapi-tree--wrap`, `--guides`, `--strong-roots`, `--mark-selected`) y
  reemplazan las anulaciones de `.kapi-tree__*` que una app escribía para su índice de documentos.
  Con puntero grueso las filas ya medían `--kapi-tap` (44px); con `wrap`, un renglón solo queda
  centrado en esa altura. El nivel `--kapi-tree-level` pasa de la fila al `<li>` que la envuelve, así el grupo de hijos lo
  hereda del padre.

- **`KapiAppFrame` y `KapiShell` se imprimen como documento.** Un `@media print` propio de cada
  marco: la raíz, el marco, el cuerpo y el contenido pasan a crecer con lo que tienen (antes salía
  sólo lo que entraba en una pantalla), la cabecera, el rail, los paneles y sus botones de plegar
  no se imprimen, y el contenido va a todo el ancho, sin el engaste de `surface="inset"`, sin el
  relleno de `layout="fixed"` ni el tope de `contentWidth`. `kapi-noprint` vale en cualquier página
  del marco, no sólo con `prose.css`. Sin `!important`: reemplaza las anulaciones de `.kapi-frame*`
  que una app de documentos escribía para imprimir. Los enlaces de una `KapiCallout` también salen
  en negro.

- **`shrink`: una columna que se ajusta a su contenido.** En la columna de `KapiTable`
  (`{ key, label, shrink: true }`) y en `KapiSheetCell`/`KapiSheetHeaderCell`: la columna no recibe
  el ancho sobrante de la tabla (`width: 1%`, sin partir líneas), así las acciones de una fila o un
  código corto no se estiran. Reemplaza la clase propia con `width: 1%` que una app ponía en sus
  celdas de acciones.

- **`KapiButton` suma `justify`** (`center` · `start` · `between`, tipo `KapiButtonJustify`): dónde
  va el contenido de un botón más ancho que él. Con `fullWidth` arma una lista vertical de accesos
  con el ícono y el texto al inicio (`start`), o con el `endIcon` al final (`between`). Va con la
  misma especificidad que `fullWidth`, así que no hace falta pelear con `.kapi-btn` desde la app.

- **`KapiPrevNext`: anterior y siguiente al pie de un documento.** Un `<nav>` con dos enlaces, cada
  uno con su rótulo («Anterior», «Siguiente», con flecha) y el título de la página vecina; el
  siguiente queda siempre a la derecha aunque no haya anterior, y sin ninguno no dibuja nada. Cada
  enlace es `{ title, href }` o `{ title, render: <Link … /> }` (tipo `KapiPrevNextLink`). Textos en
  la clave nueva `prevNext` (`DEFAULT_PREV_NEXT_LABELS`), partes de `classNames` `root`, `link`,
  `caption` y `title`. No se imprime. Reemplaza la grilla de «vecinas» que una wiki se dibujaba con
  CSS propio.

- **`KapiBreadcrumb` suma `muted`**: migas de contexto, con los enlaces en el gris del texto
  secundario (el color de enlace vuelve al pasar por encima) y la página actual en tinta en vez del
  primario. Para encima del título de un documento; en `KapiPageHeader`, `mutedBreadcrumbs`. Reemplaza las anulaciones de `.kapi-link`
  dentro de las migas que escribía una app.

- **`KapiUnstyledButton`: un `<button>` sin aspecto propio.** Sin fondo, borde ni relleno, con la
  letra, el color y la alineación de donde está, `type="button"` por defecto y el anillo de foco del
  sistema; `fullWidth` lo vuelve un bloque a todo el ancho. Es la parte accionable de algo que se
  dibuja con otros componentes adentro (un ítem de una lista maestro-detalle). Reemplaza el reset de
  botón que una app escribía a mano.

- **`KapiVisible`: mostrar u ocultar según el ancho de la ventana.** `from` (visible desde ese
  ancho, inclusive) y `below` (sólo por debajo), combinables, con los umbrales de
  `DEFAULT_BREAKPOINTS` (`sm` 576 · `md` 768 · `lg` 992 · `xl` 1200 · `xxl` 1400; tipo
  `KapiVisibleBreakpoint`). Es CSS, sin JS: sale bien del servidor y no parpadea al hidratar. El
  envoltorio (`div`, o `span` con `as`) no arma caja (`display: contents`). Reemplaza las clases de
  visibilidad con `display: none !important` que una app se escribía.

- **`KapiProductCard` suma `logoOnly`**: sólo el área de medios, para un logo que ya trae el nombre
  escrito. El nombre queda para lectores de pantalla (sigue siendo el nombre de la acción estirada),
  `meta` y `description` no se dibujan y las `actions` flotan en la esquina de abajo del medio, sin
  franja propia. Reemplaza las anulaciones de `__media` y `__actions` que escribía un portal.

- **`prose.css`: listas de tareas, alineación por columna y bloques que no son Markdown.** Un `<li>`
  que empieza con una casilla (`- [x]`) pierde la viñeta y la casilla toma el primario, se reconoce
  por estructura con cualquier renderizador; las celdas con `align="center"`/`align="right"` (la
  alineación por columna de una tabla de Markdown) se respetan, a la derecha con cifras tabulares;
  un hijo directo `div`/`section`/`article`/`aside`/`details`/`nav` lleva el margen de un párrafo, y
  adentro de un contenedor anidado (un panel de pestañas) el primer y el último bloque no dejan aire.
  Reemplaza cuatro bloques de CSS propio de una wiki.

- **`KapiToc` suma `sticky`** (acompaña el scroll a `offset` px del borde y, si es largo, scrollea
  solo, con el alto acotado a la ventana menos la cabecera y el relleno del marco) **y filas de alto
  de dedo**: con puntero grueso cada enlace llega a `--kapi-tap`. Reemplaza la columna pegajosa y el
  relleno táctil que una wiki le ponía al índice.

- **`KapiPerson`: avatar, nombre y una línea de detalle.** La celda de una persona en una tabla o
  una lista: `name`, `detail` (correo, cargo), `src`, `avatarSize` y `tone` del avatar. El avatar es
  decorativo (el nombre se lee una vez) y el texto parte en cualquier punto en vez de ensanchar la
  columna. Partes de `classNames`: `root`, `avatar`, `text`, `name`, `detail`. Reemplaza la celda de
  persona que un portal se armaba con CSS propio.

- **`KapiBox` suma `maxWidth`, `grow` y `shrink`.** `maxWidth` es la medida (nombre de la escala o
  largo CSS: `"sm"`, `"70ch"`): la caja ocupa el ancho entero hasta ese tope. `grow` toma el ancho
  libre de una fila (`KapiCluster`) y puede encoger por debajo de su contenido; `shrink={false}`
  conserva su ancho. Reemplaza las clases de medida y de crecer/fijo que una app escribía.

- **`KapiCenter fullScreen`**: ocupa la ventana entera (alto mínimo `100dvh`, con el relleno de
  página) para una página suelta afuera del marco, como el ingreso. Reemplaza la clase de pantalla
  centrada que una app escribía.

- **`KapiBadge variant="plain"` e `icon`.** `plain` es un estado en línea con su etiqueta, sin
  pastilla: el texto en la tinta que lo rodea y el color del tono sólo en el punto (`dot`) o en el
  ícono (`icon`, nueva parte `kapi-badge__icon`). Para vigencia, firma o el estado de un servicio;
  reemplaza el «punto de estado» que una app dibujaba con CSS propio y atributos por estado.

- **`KapiTable stale`**: una recarga en segundo plano (otra página, otro filtro) atenúa las filas a
  la vista y la tabla avisa `aria-busy`, sin cambiarlas por el esqueleto de `loading`, que hace
  saltar el alto. Reemplaza la clase «recargando» que una app le ponía a la tarjeta de la tabla.

- **`KapiCard selected` y tarjeta como botón.** `selected` marca la elegida de un grupo (la que
  está abierta en una cola de revisión) con el borde y el fondo del primario; el estado lo dice la
  app con `aria-current`. Con `render={<button type="button" />}` la tarjeta entera se toca y no
  hereda el aspecto del botón nativo. Reemplaza la «tarjeta elegible» que una app dibujaba a mano.

- **`KapiCard` y `KapiCardHeader` suman `titleAs`** (`"h2"` … `"h6"`): el título entra en el
  esquema de la página con el mismo aspecto. Sin él sigue siendo un `<span>`. Tipo nuevo
  `KapiCardTitleElement`.

- **`KapiDataTable` suma `striped` y anuncia la carga.** `striped={false}` deja todas las filas
  iguales, como `KapiSheet`. Con `loading` la tabla avisa `aria-busy` y un `role="status"` anuncia
  `labels.loading`: las filas de esqueleto son `aria-hidden` y la carga pasaba en silencio. El JSDoc
  de `maxHeight` documenta `maxHeight="none"` para una tabla que es la página.

- **`kapi-prose--ruled`**: variante del contenedor de prosa con una línea fina bajo cada `h2` (se ve
  de un vistazo dónde empieza cada parte de una página larga) y sin el `hr` pegado a un `h2`.

- **`KapiViewport height`** (número = px o largo CSS): el marco encuadra solo, sin que la app le dé
  alto a un contenedor. Sin `height` sigue llenando el alto del suyo.

- **`KapiAppBar` suma `navAlign`, `search` y `shortTitle`.** `navAlign` (`stretch` · `center` ·
  `start` · `end`) reemplaza escribir `--kapi-appbar-nav-align`. `search` es una zona de búsqueda
  antes de las herramientas, con tope de ancho, que encoge y sigue en el celular. `shortTitle` es el
  nombre corto que se ve sólo con la barra compacta, cuando el `title` se esconde (`aria-hidden`:
  el nombre accesible sigue siendo el `title`). Partes nuevas `kapi-appbar__search` y
  `kapi-appbar__short`; tipo nuevo `KapiAppBarNavAlign`.

- **`KapiAppFrame footer`**: el pie del contenido (el de una página pública) va dentro del `<main>`
  después de la página y queda abajo de todo aunque la página sea corta. Parte nueva
  `kapi-frame__footer`. Reemplaza la página en columna con `min-height` calculado que una app
  escribía para empujar su pie.

- **`KapiList marker`** (`none` · `disc` · `decimal`): viñeta o número con la sangría que deja el
  marcador dentro de la caja, en el gris secundario. Reemplaza escribir la viñeta como texto. Tipo
  nuevo `KapiListMarker`.

- **`KapiInput` y `KapiTextarea` suman `mono`**: letra monoespaciada para valores que se leen
  carácter por carácter (una clave, un JSON, una expresión), también con adornos y con `multiline`.
  Sólo la letra: no cambia el `type` ni valida.

- **`KapiText break`** (`word` · `all`): `all` parte una URL o un hash en cualquier carácter, que es
  lo que hace falta en una celda de tabla (`overflow-wrap` no baja su ancho mínimo y la tabla se
  ensanchaba); `word` sólo la palabra que no entra. Tipo nuevo `KapiTextBreak`.

- **`KapiTabs wrap`**: las pestañas que no entran bajan de renglón en vez de scrollear de costado,
  y el indicador sigue a la activa en los dos ejes. Para pocas pestañas de nombre largo en una
  columna angosta.

- **`KapiUnstyledButton render`**: la misma pieza sin aspecto dibujada como otro elemento, para una
  fila entera que es un enlace del router. El enlace no toma el color ni el subrayado de los links;
  al pasar, subraya lo que lleve `kapi-unstyled-btn__title`. Reemplaza la «fila enlace» con CSS
  propio de una app.

- **`KapiFieldset`**: un `<fieldset>` sin aspecto propio (sin borde, relleno, margen ni el ancho
  mínimo del navegador), con `legend` opcional. Para nombrar un grupo o apagar de una vez todos los
  controles de adentro con `disabled`. Reemplaza el «fieldset plano» con CSS propio de una app.

- **`KapiMiniNav`**: la tira de un panel plegado que dibuja la app (`useKapiPanelMini`), una columna
  centrada de `KapiMiniNavItem` sin viñetas, cada uno en su `<li>`, que el modo mini deja a la vista.
  Reemplaza la lista con CSS propio que escribía cada app (y el propio demo).

- **`KapiSearchTrigger`**: el disparador de una búsqueda que se abre aparte (`KapiCommandPalette`),
  un botón con aspecto de campo con la lupa, el texto (`label`, que también lo nombra) y el atajo
  (`shortcut`, en `.kapi-kbd`); en el celular queda sólo la lupa. Reemplaza el disparador con CSS
  propio de una app, que antes era un `<input readOnly>` dentro de un botón.

- **`KapiToolbar` y `KapiToolbarSeparator`**: una barra de controles (`role="toolbar"`) con
  separadores verticales entre grupos; `floating` la vuelve una píldora con borde y fondo de
  tarjeta para ir encima de lo que controla, como la barra de un visor de PDF. Reemplaza la barra
  con CSS propio de una app.

- **`KapiImageFrame`**: una imagen entera en un marco de medida fija (`width`/`height`, default
  160×48) con borde, radio y el fondo de la tarjeta, apoyada al inicio o centrada (`position`). La
  vista previa de un logo; reemplaza el marco con CSS propio de una app.

- **`KapiProductCardSkeleton`**: una `KapiProductCard` mientras carga, con la misma anatomía (banda
  del logo y cuerpo) en silueta, así la grilla no salta cuando llegan las apps. Decorativa: la carga
  la anuncia el contenedor. Reemplaza el esqueleto armado a mano en una app.

- **`KapiFlowFrame`, `KapiFlowNode` y `KapiFlowEdgeLabel`: diagramas de React Flow con los tokens.**
  Sin depender de React Flow: el marco apunta a sus clases públicas (`react-flow__*`) y a sus
  variables (`--xy-*`) y viste lienzo, controles, minimapa, asas y aristas, claro y oscuro desde los
  tokens. El nodo trae franja de estado (`tone`, `stripe`), borde de rol (`outline`), `selected` y
  `dim`; las aristas y el minimapa toman clases `kapi-flow-edge--*` y `kapi-flow-mini--*`; la
  etiqueta de una arista se posiciona sola con `x`/`y`, sin estilos en línea en la app. Reemplaza
  las hojas propias de dos diagramas de una app (285 líneas).

- **`KapiTitle size="5xl"` (y `KapiText`)**: un tamaño de exhibición de 36px sobre el token nuevo
  `--kapi-fs-5xl`, para el título de una portada. Ningún nivel lo trae por defecto. Necesita
  `@kapiuara/tokens` con ese token.

- **`KapiPageHeader variant="plain"`**: la misma disposición (título, subtítulo, acciones, volver)
  sin la banda: sin fondo, borde, sombra ni relleno lateral, para una cabecera dentro de una hoja o
  una tarjeta. Arranca sin `sticky` ni `collapseOnScroll`; si se piden, mandan.

### Cambiado

- **`KapiButton variant="link"` toma el peso del texto que lo rodea**, como `KapiAnchor`. Antes iba
  en 600 y un enlace hecho con botón se veía más pesado que uno hecho con `KapiAnchor` al lado; ahora
  los dos se leen igual dentro de una oración.
- **La columna de acciones de `KapiTable`/`KapiDataTable` ya no apaga los `KapiButton`.** El
  aspecto de ícono gris se aplicaba a todo `<button>` de la columna, así que una papelera `danger` o
  un botón `tonal` salían iguales que el `⋯`. Ahora sólo los botones sueltos lo toman; un
  `KapiButton`/`KapiIconButton` conserva su `tone` y su `variant`. La regla pasa de la base
  (`kapi.css`) a `KapiTable.css`.

- **El área con scroll de `KapiTable` y `KapiSheet` ya no reserva el carril de la barra** cuando no
  desborda: `scrollbar-gutter` pasa de `stable` a `auto`. Con la barra fina de la librería, `stable`
  dejaba una franja vacía de 10px al final de toda tabla corta (medido en Chrome:
  `offsetWidth - clientWidth` = 10 sin desborde), pegada a la columna de acciones. El precio es un
  salto de 10px del ancho sólo al cruzar el umbral de desborde. Una app lo pisaba con
  `.kapi .kapi-tablewrap { scrollbar-gutter: auto }`, que ya se puede borrar.
- **`prose.css` imprime en tinta negra también lo que tiene color propio.** Tarjetas, pestañas y
  código resaltado dentro de la prosa toman sus colores del tema, y en tema oscuro salían claros
  sobre el papel blanco. En `@media print` todo lo de adentro del bloque va en negro y sin fondo.

### Arreglado

- **`KapiPerson` en una celda de tabla de ancho fijo ya no pisa la celda de al lado.** Una tabla no
  parte líneas, así que un correo largo en una columna fijada o redimensionada se salía de su
  celda. El nombre y el detalle ahora se cortan con «…» cuando no pueden partir; en una lista o una
  columna `flex` siguen partiendo como antes.
- **`KapiCard` ya no se encoge dentro de una `KapiStack`.** Su base es una columna flex con
  `min-height: 0`; sólo estaba protegida como hijo directo del contenido de la cáscara, así que en
  una pila `fill` con alto acotado (en el celular) se aplastaba y su contenido quedaba encima de lo
  que seguía. Ahora conserva su alto en cualquier pila; un `flex: 1` propio para que llene sigue
  ganando.

- **`KapiSelect variant="chip"` conserva su nombre accesible dentro de un `KapiField` sin `label`.**
  El `chipLabel` dejaba de nombrar al control apenas había un campo alrededor, aunque el campo no
  tuviera rótulo (sólo `help` o `minWidth`): el combobox quedaba sin nombre. Ahora decide el rótulo
  del campo, no su presencia.

- **`KapiAppFrame` ya no remonta la pantalla al cambiar `contentWidth`.** La columna aparecía sólo con
  un ancho, así que pasar de no tenerlo a tenerlo (o al revés) cambiaba el padre de los hijos y React
  desmontaba todo lo de abajo: una pantalla que carga al montar entraba en bucle. Ahora la columna
  (`kapi-frame__column`) existe siempre; sin ancho lleva `kapi-frame__column--full` y es
  `display: contents`, así `fill` y la banda de `KapiPageHeader` siguen funcionando igual.

## 1.1.0 — 2026-12-06

### Agregado

- **`KapiSplit`: columna lateral + contenido.** Una columna de ancho acotado (`side`, por defecto
  `minmax(240px, 280px)`; `sideWidth` acepta px o cualquier pista de grilla) y el contenido fluido al
  lado (`children`, `mainWidth`), alineados arriba y con el `gap` de la escala. `sidePosition="end"`
  pone el lado a la derecha y después del contenido también en el DOM. Se apila en una columna cuando
  su **contenedor** baja de `collapseBelow` (`sm` · `md` · `lg` · `xl`, los umbrales de `KapiGrid
columns`; `md` por defecto, `false` nunca), con container queries y sin JS. Sin `side`, el
  contenido ocupa todo el ancho. Reemplaza la grilla de dos columnas que cada pantalla con secciones
  a un costado o un panel de detalle se escribía a mano.
- **`KapiPageHeader` suma `back` y `leading`.** `back` dibuja la flecha de volver al inicio, alineada
  con la línea del título en todos los estados (colapsado, angosto, con migas): `{ onClick }`,
  `{ href }` o `{ render: <Link … /> }`, con nombre accesible de `label` o del locale (clave nueva
  `pageHeader`, `DEFAULT_PAGE_HEADER_LABELS`, «Volver»). `leading` pone algo antes del título (un
  `KapiAvatar`). Con alguno de los dos, en un contenedor angosto el título se queda al lado y son las
  acciones las que bajan a su fila. Partes nuevas de `classNames`: `back` y `leading`. Sin las props
  nuevas la cabecera no cambia. Tipos nuevos: `KapiPageHeaderBack`, `KapiPageHeaderLabels`.
- **`KapiList`: lista simple.** `<ul>` (o `as="ol"`) sin viñetas ni relleno; con `divided`, cada fila
  lleva relleno vertical y una línea `--kapi-border` entre filas. Los hijos son `<li>`.
- **`KapiCheckCard` acepta `icon`.** Un ícono a la izquierda del texto, después del control:
  decorativo (`aria-hidden`, la tarjeta se sigue nombrando con título y detalle), con el color del
  texto de la tarjeta también en oscuro y sin achicarse ante un título largo. Con `type="radio"` arma
  las tarjetas de elección (un reporte, un indicador) que las apps dibujaban con `KapiCard` + CSS
  propio, con el resaltado de selección que la tarjeta ya traía.
- **`KapiStat` puede ser un enlace: `href` y `render`.** Con `href` la tarjeta entera es un `<a>`
  nativo; con `render` dibuja el `<Link>` del router (`render={<Link to="/inscriptos" />}`), con la
  misma convención que `KapiCard render`, y gana sobre `href`. Como enlace toma el color de texto de
  la tarjeta (no el de los links), la sombra de hover de una card interactiva y el anillo de foco
  del sistema, y es la celda de la grilla, así que se estira al alto de la fila sin envoltorio.
- **`KapiField` acepta `width`, `minWidth` y `grow`.** Dimensionan el campo en una fila de filtros
  sin `style` inline: `width`/`minWidth` en px si son número o tal cual si son string, y `grow`
  reparte el espacio libre (`true` = `flex: 1`, un número es la proporción). El `style` del
  consumidor se suma y gana en la misma propiedad. Para un control con `label` propio (`KapiSelect
label`…) se envuelve en un `KapiField`, que dibuja lo mismo.

### Arreglado

- **El título de un grupo del panel se alinea con el texto de los ítems.** `KapiPanelLabel` y las
  etiquetas de sección de `KapiContextSections` no tenían relleno lateral y los ítems sí, así que el
  título arrancaba 12px a la izquierda del texto (medido en Chrome: x=106 contra x=118). Ahora llevan
  la clase `kapi-ctxlabel`, con el mismo relleno que `.kapi-ctxitem`. `.kapi-ct` no cambia: también
  es la etiqueta de `KapiStat`. El modo mini los sigue ocultando.
- **`KapiAppFrame` en el celular pone el cuerpo en columna.** `.kapi-frame__body` era una fila en
  todos los anchos, así que un `KapiRail` pasado en `panel` (que en el celular es una barra inferior)
  quedaba al costado del contenido con el ancho entero y el `<main>` se achicaba a 32px. Bajo 769px
  el riel cae abajo de borde a borde, como en `KapiShell`, y el flotante que reabre un panel plegado
  se apoya encima de esa barra (`--kapi-ctxslot-fab-floor`), cosa que sólo pasaba con el riel de
  `KapiShell`. `layout="fixed"` no cambia.
- **`KapiAppFrame` deja llenar el alto con `fill`.** Cuando el contenido tiene como hijo un
  `KapiStack fill` o un `KapiTable fill`, pasa a ser una columna flex, como el de `KapiShell`: la
  pantalla de listado toma el alto del `<main>` y scrollea sólo la tabla. Antes era siempre un bloque
  y `fill` no tenía de quién tomar el alto. Sin un hijo así el contenido sigue siendo un bloque, así
  que ninguna otra página cambia: ni el ancho de un hijo centrado con `max-width`, ni el colapso de
  márgenes entre un título y su párrafo. Los hermanos del que llena conservan su alto
  (`flex-shrink: 0` de especificidad cero).
- **`KapiTable card` dentro de una `KapiCard` va plana**: sin relleno, radio, fondo ni sombra, para
  no dibujar una tarjeta dentro de otra. La tabla conserva su pie y su barra.
- **Una fila de filtros con campos etiquetados alinea sus controles por abajo.** `.kapi-filters`
  centraba todo, así que con un `KapiField` (o un control con `label`) al lado de un botón o de un
  campo sin etiqueta, estos quedaban a media altura de la etiqueta y las apps lo parchaban con
  `style={{ alignItems: "flex-end" }}`. Ahora la fila pasa a `align-items: flex-end` cuando tiene un
  `.kapi-field` como hijo directo. Sin campos etiquetados sigue centrada, porque es lo correcto para
  chips, búsqueda y botones de una línea con altos distintos (un `KapiSelect size="sm"` junto a los
  chips, como en la pantalla de Personas del demo); por eso no se cambió el default para todas.

## 1.0.2 — 2026-12-06

### Arreglado

- **El indicador de `KapiNavPanel` también se desliza hacia una sección plegada.** Con la 1.0.1, al
  elegir un ítem de un grupo cerrado el primer cálculo veía el activo todavía oculto (el grupo se
  abre un instante después), apagaba el indicador y le sacaba la animación, así que al abrirse el
  grupo aparecía de golpe. Ahora la lista compartida lo oculta conservando la posición y, cuando el
  grupo termina de abrirse, se desliza desde el ítem anterior. `useSlidingIndicator` suma la opción
  `keepPositionWhenHidden` (por defecto `false`, sin cambios para el resto de los indicadores).

## 1.0.1 — 2026-12-06

### Arreglado

- **El indicador de `KapiNavPanel` viaja entre secciones.** Cada grupo desplegable y cada tramo de
  ítems sueltos era una lista con su propio indicador, así que al pasar de un ítem de una sección a
  uno de otra la píldora se apagaba en una y aparecía de golpe en la otra; sólo se deslizaba dentro
  de la misma sección. Ahora el panel dibuja un solo indicador para todos sus tramos, que sigue al
  activo de cualquiera de ellos y se oculta si el activo queda dentro de un grupo plegado. El
  espacio entre tramos no cambia (la lista exterior toma el `gap` del panel) y el modo mini queda
  como estaba. `KapiPanelList` y `KapiPanelGroup` sueltos no cambian.

## 1.0.0 — 2026-12-05

**Primera versión mayor.** Lo que cambia es el contrato de versionado, no la política: desde acá un
cambio que rompe exige subir el major. **La política de no mantener compatibilidad no cambia** —sigue
habiendo una sola versión viva, la última, sin backports ni alias de compatibilidad (`CLAUDE.md`,
«Decisiones»)—, cambia el número con el que se anuncia.

Para los consumidores hay una diferencia concreta: en `0.x` el caret de npm sólo admitía parches
(`^0.43.0` resolvía a `>=0.43.0 <0.44.0`), así que los minors no llegaban solos y había que subir el
rango a mano. Con `^1.0.0` sí llegan los minors y los parches, y un breaking queda fuera del rango
hasta que se suba el major a propósito.

### Agregado

- **`KapiEdgeTab`** — marcador anclado al borde de la ventana: una pestaña siempre visible, con las
  esquinas de afuera cuadradas contra el borde, para colgar una acción que tiene que estar a mano
  en cualquier pantalla (abrir un panel, volver al índice).

  **No se desplaza al apuntarlo, y vale decir por qué**, porque es lo primero que se va a querer
  agregar: la idea original era un señalador que descansa medio escondido y se asoma con el hover.
  El invariante de `styles/motionLifts.test.ts` ("ningún :hover desplaza") lo prohíbe, y ese
  invariante existe porque antes hubo tres opt-out por componente para cancelar el lift de 1px del
  botón. El hover cambia la sombra, igual que `.kapi-btn--primary`.

  `side` es lógico (`start`/`end`) y viaja así al DOM: el lado lo resuelven `inset-inline-*` y los
  radios lógicos, no el JS, así en RTL se da vuelta solo.

  **Auditado contra `docs/ux-guidelines`** (que entró al repo después de escribirlo), con cinco
  huecos cerrados y uno anotado en `docs/pendientes.md`. Los cuatro que se ven desde afuera:

  - El `:hover` va dentro de `@media (hover: hover)` (pauta 11): en táctil un tap dejaba la sombra
    pegada, porque el dedo no tiene «salir del elemento». El `:focus-visible` queda afuera de la media
    query, porque en táctil existe con un teclado externo.
  - El label lleva `min-width: 0` y la raíz `max-width: 40vw` (pautas 116 y 113). Sin el techo, el
    `text-overflow: ellipsis` era código muerto: un flex item trae `min-width: auto` y no se encoge por
    debajo de su contenido.
  - El lado se pega al borde del **área segura**, no del viewport (pauta 17), con el mayor de los dos
    insets laterales porque `env()` sólo existe en forma física y acá el lado es lógico.
  - La etiqueta usa `--kapi-primary-fg` y no `--kapi-primary-ink` (pautas 36 y 76). El par estaba
    cruzado y el texto quedaba en **1.28:1**, violeta sobre violeta, donde AA pide 4.5:1. La regla:
    `-fg` es la tinta del color **sólido**, `-ink` es el color oscurecido y va sobre el tinte `-bg`.
    Lo encontró `visual/a11y.spec.ts`, el único gate que mide contraste.
  - El quinto no se ve: nada probaba que el anillo de foco del respaldo de `kapi.css` siguiera
    llegando (pauta 102), y declarar `outline` acá lo apagaría en silencio. Lo fija un test.
  - Queda abierto que el marcador tapa contenido y no reserva su espacio (pautas 2 y 17).

## 0.50.0

### Agregado

- **`KapiContextSlot footer`: pie fijo y cuerpo que scrollea con fade.** Con un árbol largo, lo que
  iba al final del panel (la versión, «Volver», «Cerrar sesión») scrolleaba junto con él: había que
  bajar todo para verlo. Pasar `footer` (aunque sea `null`) parte el panel en cabecera fija, cuerpo y
  pie fijo; sólo el cuerpo (`children`) scrollea, y desvanece el borde que tiene más contenido, el
  mismo `.kapi-fade-y` de `KapiScrollArea` (una máscara: sirve en claro y oscuro y no anima, así que
  no depende de `prefers-reduced-motion`). Desaparece al llegar a cada extremo. En la tira plegada
  (`collapsedMode="mini"`) el pie y el cuerpo siguen a la vista y filtran lo que no cabe, como el
  resto del panel (`.kapi-mini-keep` los deja pasar). Sin `footer` el panel es el de siempre. Partes
  nuevas para `classNames`: `body` y `footer`.

### Corregido

- **Los títulos de grupo del panel (`KapiPanelLabel`) dentro de un `KapiPanelList` llevan espacio
  arriba.** Con dos grupos, el segundo título quedaba pegado al último ítem del primero. Todo título
  menos el primero toma `margin-block-start: var(--kapi-space-8)` (el primer hijo de la lista es la
  píldora del indicador, y el selector la salta). Sin cambio de API.

### Cambiado

- **`KapiFilterChips`: la píldora sin elegir tiene relleno sólido y la elegida lleva un tilde.** Antes
  el fondo era `transparent`, y sobre una página de fondo teñido (los filtros de una búsqueda) la
  píldora se leía hueca, como un contorno. Ahora el relleno es `--kapi-card` con el borde de siempre;
  al pasar el mouse se oscurece un poco (en tema oscuro se aclara); la deshabilitada conserva el
  relleno. La elegida sigue con `--kapi-primary-soft` y suma un tilde adelante (parte nueva `check`
  para `classNames`), para que el estado no dependa sólo del color. Sin cambio de API: sigue siendo
  un grupo de botones con `aria-pressed` y flechas.

### Documentado

- **Para que el indicador deslizante viaje entre grupos, los grupos van en UNA lista.** El indicador
  es de la lista (`KapiPanelList`, `KapiContextSections`): con una lista por grupo se oculta en uno y
  aparece de golpe en el otro. Con `KapiPanelLabel` entre los ítems de una sola `KapiPanelList` se
  desliza igual entre grupos (lo mide el mismo `useSlidingIndicator`).

## 0.49.0

Cierra los huecos que encontraron tres consumidores reales (una wiki, un portal y una app de textos
legales), cada uno con su test.

### Agregado

- **`KapiHighlight` ignora las tildes por defecto y marca palabra por palabra con `words`.** En un
  buscador en español nadie escribe las tildes: «tramite» marca «Trámite» (la marca conserva el
  texto original, y una tilde ya descompuesta queda adentro). `accentSensitive` vuelve a exigirlas.
  Con `words`, «tramites academicos» marca «Trámites» y «Académicos» por separado, en cualquier
  orden; donde dos palabras empiezan juntas gana la más larga. Tipo nuevo: `KapiHighlightOptions`.

- **`KapiCodeBlock` pinta el resaltado de Prism y highlight.js con la paleta `--kapi-code-*`** de
  `@kapiuara/tokens` 0.9.0 (AA sobre el fondo del bloque en los dos temas). La librería sigue sin
  traer highlighter: la app usa el suyo y sus clases (`.token.keyword`, `.hljs-string`…) toman los
  colores sin escribir CSS; con otro highlighter, la app asigna los mismos tokens. Va con
  especificidad cero: el tema del highlighter, si la app lo carga, gana. El fondo pasa a ser el token
  `--kapi-code-bg`.

- **Estado de error con reintento: `KapiEmpty tone="danger"` + `onRetry`.** Las pantallas lo
  armaban a mano con un `KapiAlert` y un botón, cada una distinto. Con `tone="danger"` el círculo del
  ícono toma el color de peligro (con el ícono del tono si no se pasa otro) y la raíz se anuncia como
  `role="alert"`; `onRetry` dibuja «Reintentar» (después de `action`) y `retrying` lo deja `loading`.
  El texto sale del registro de locale (clave `empty`, `DEFAULT_EMPTY_LABELS`). Tipos nuevos:
  `KapiEmptyTone`, `KapiEmptyLabels`.

- **`KapiAppLauncher` con `loading` y `error`.** Una regla entre sistemas pide la lista de apps en
  cada apertura, y el panel abría vacío. `loading` sin apps muestra «Cargando aplicaciones» (con
  apps, la grilla queda y se marca `aria-busy`); `error` muestra el error con `KapiEmpty
tone="danger"` y, con `onRetry`, «Reintentar», que deja el panel abierto. El foco va al estado (o
  al «Reintentar») al abrir. Textos nuevos en el registro: `appLauncher.loading` y
  `appLauncher.error`.

- **`KapiButton fullWidth`:** ocupa todo el ancho de su contenedor (el botón de un login, las
  acciones en el celular). Los consumidores lo escribían con `width: 100%` en su CSS.
- **`KapiButton variant="link"`:** una acción que se lee como un link dentro de un texto, sin la caja
  del control (alto, relleno, borde, fondo), con la letra del texto y subrayada. Sin `tone` es
  primary; acepta todos los tonos y las familias. Como `KapiButtonAppearance` lo comparten,
  `KapiIconButton` y `KapiMenuButton` también lo aceptan.
- **`KapiAlert tone="neutral"`:** una nota que no es una novedad (las reglas de una página, cómo
  funciona un formulario), con el fondo neutro y el ícono apagado. Se anuncia como `status`. Antes
  había que usar `info`, que pinta de azul y dice «pasó algo».

- **`as` en `KapiStack`, `KapiCluster` y `KapiTitle`.** Los consumidores envolvían una pila en un
  `<ul>` (o copiaban las clases a mano) para tener una lista con el espaciado de la pila, y dibujaban
  un `<p className="kapi-heading …">` para un título que no debe ser encabezado. `KapiStack` y
  `KapiCluster` aceptan contenedores, listas y formularios (`KapiLayoutElement`); `KapiTitle` acepta
  `p`, `div`, `span` y `legend` (`KapiTitleElement`), y `level` sigue eligiendo el tamaño. El `ref`
  de los tres pasa a `Ref<HTMLElement>` (un `useRef<HTMLDivElement>` sigue sirviendo).

### Quitado (rompe)

- **`splitByQuery(text, query, caseSensitive)` pasa a `splitByQuery(text, query, options)`.** El
  tercer parámetro booleano se reemplaza por `{ caseSensitive, accentSensitive, words }`:
  `splitByQuery(t, q, true)` es `splitByQuery(t, q, { caseSensitive: true })`. Y el default cambia:
  sin opciones ya no distingue tildes (`{ accentSensitive: true }` para el comportamiento anterior).

### Corregido

- **El separador de `KapiContextSlot resizable` ya no es la primera parada del Tab de la página:**
  iba antes del panel en el DOM y le ganaba a la navegación que el panel contiene. Ahora va después
  (está posicionado en el borde, así que no se mueve nada en pantalla).
- **Los JSDoc de `KapiAppBar.leading` y `KapiAppFrame.panel` dicen lo que pasa:** el botón de
  reabrir un `KapiContextSlot` plegado es siempre un flotante del slot y ninguna cabecera lo aloja
  (desde la 0.39). Decían que se mudaba solo a la barra.
- **El `<pre>` de `KapiCodeBlock` se alcanza con el teclado** (axe `scrollable-region-focusable`):
  una línea larga lo hace scrollear en horizontal y sin foco el teclado no llegaba al final. Lleva
  `tabIndex=0`, `role="group"` (no `region`: dos bloques del mismo lenguaje repetirían un landmark)
  y el nombre del bloque; el anillo de foco va hacia adentro porque la caja recorta.
- **`KapiRoot fullscreen` + `KapiAppFrame layout="fixed"` ya no recorta la página.** La raíz medía
  la ventana con `overflow: hidden` y el modo fijo necesita que scrollee el documento: el contenido
  largo quedaba cortado, sin rueda ni End. Ahora una raíz cuyo hijo directo es un marco fijo crece con el
  contenido (mínimo, la ventana) y no recorta. Medido en Chromium a 360 y 1366: el documento pasó
  de medir la ventana (760px) a medir el contenido, y el final de la página se alcanza.

## 0.48.0

Cierra los diez huecos que encontró la auditoría con las pautas de UX de UI UX Pro Max
(`docs/ux-guidelines/README.md`), cada uno con su test.

### Agregado

- **`shortLabel` en los ítems de `KapiRail` y en `KapiNavNode`: la etiqueta de la barra de
  celular.** Ahí cada ítem tiene unos 44px y una etiqueta larga se cortaba con puntos suspensivos
  («Funda…»). En la barra inferior `shortLabel` reemplaza a `label` del todo, también como nombre
  accesible, para que lo que se ve y lo que se dice coincidan; en escritorio y en el menú «Más»
  sigue `label`.

### Cambiado

- **`KapiButton` con `loading` conserva el foco.** Ya no pone `disabled` nativo, que sacaba el foco
  del botón y lo mandaba al principio de la página (el login, un paso de `KapiWizard` que falla).
  Ahora marca `aria-disabled` y `aria-busy`, y frena el click: no dispara `onClick`, ni con Enter
  ni con Espacio, y un `type="submit"` no envía el formulario. Rompe un test, no la app: un
  `expect(boton).toBeDisabled()` sobre un botón cargando pasa a ser
  `toHaveAttribute("aria-disabled", "true")`. Lo mismo vale para el confirmar de `KapiConfirm`,
  `KapiDialogHost` y `KapiCanvasForm` mientras esperan.

### Corregido

- **Un botón deshabilitado se ve deshabilitado.** No había un estilo genérico: un `KapiButton
disabled` se veía igual que uno activo. Ahora se desvanece (todas las variantes y tonos, nativo o
  `aria-disabled`) con el cursor de no permitido.
- **Un campo de sólo lectura se distingue de uno editable.** `KapiInput` y `KapiTextarea` con
  `readOnly` llevan el relleno suave y el borde punteado, con la tinta normal (a diferencia del
  deshabilitado, se lee).
- **El contenido de `KapiAppFrame` ya no dibuja un anillo de foco alrededor de toda la página**
  cuando el skip link o un cambio de ruta lo enfocan: es un destino de foco, no un control.
- **El botón de reabrir de `KapiContextSlot` ya no queda en el orden del tab** mientras el panel
  está abierto (estaba oculto sólo con opacidad): es `inert` hasta que el panel se pliega.
- **Enter en plena composición de un IME ya no confirma** en `KapiTagInput` (no agrega la etiqueta)
  ni en `KapiAutocomplete` (no elige la opción activa): confirma el texto compuesto.
- **Una URL o un id largo ya no desborda su caja** (alertas, estados vacíos, tarjetas): la raíz
  `.kapi` hereda `overflow-wrap: break-word`, que no cambia el tamaño de las columnas de una tabla.
- **El hover de fila de `KapiTable` ya no queda pegado en pantallas táctiles:** va dentro de
  `@media (hover: hover)`.
- **Las pestañas de `KapiTabs` llegan al área táctil mínima** con puntero grueso (antes medían
  29px): `.kapi-tab` entra al piso de `--kapi-tap` de `touch.css`.

## 0.47.0

### Agregado

- **`KapiRangeBar`, `KapiRangeLegend` y `KapiRangeAxis`: rangos sobre una misma pista.** Para una
  jornada (horario previsto, lo fichado, una entrada sin salida), una reserva o un turno. Cada
  segmento lleva `from`/`to` en las unidades de `min`/`max`, un `tone` y un `variant`: `soft`
  (franja suave, el plan), `solid` (barra llena encima, lo que pasó) u `open` (barra rayada, sin
  `to`: corre hasta el final de la pista). Un segmento corto no desaparece (ancho mínimo) y uno
  fuera de la pista no se dibuja. La barra es una imagen para lectores de pantalla y se nombra
  sola con sus segmentos con `label` («Horario 8:00–15:00; Fichado 8:30–14:00»), salvo que pases
  `aria-label`. `KapiRangeLegend` dibuja una muestra igual a cada tipo de segmento y
  `KapiRangeAxis` las marcas del eje para la cabecera de una columna. La geometría es pura
  (`rangeBarLogic.ts`). Demo en Display · «Barra de rangos».

## 0.46.0

### Agregado

- **`surface="inset"` en `KapiAppFrame` y `KapiShell`: el marco como una sola pieza.** Cabecera,
  rail y paneles se unen sin línea contra el contenido (la de rail y panel queda, son dos niveles) y el contenido queda encastrado, con esquinas
  redondeadas y un margen; sólo scrollea el contenido. No cambia ningún color: el marco conserva
  la superficie de tarjeta y el contenido el fondo de la página, en claro y en oscuro. En celular
  no cambia nada (los paneles siguen siendo drawers). El default sigue siendo `"flat"`. El demo
  suma la casilla «Marco envolvente» para comparar los dos layouts.

### Corregido

- **La tira mini del panel plegado ya no corta los íconos con el CSS por componente.** La base fija
  el panel plegado en 44px con la misma especificidad que el ancho de la tira (60px), y con la
  condición `kapi-css` la base puede cargar después: la tira quedaba en 44px y los ítems, corridos
  8px, se cortaban. Las reglas de la tira suben una clase y ganan en cualquier orden.

## 0.45.0

### Agregado

- **`KapiAuthLayout layout="centered"`:** un acceso sin banda de color, sobre el fondo normal de la
  página, con el contenido centrado en un ancho máximo: la marca y las acciones arriba, el texto a un lado y el formulario al
  otro. En el celular queda en una columna. `"split"` sigue siendo el default.
- **`KapiInstitutionPreset.brand.dark` es opcional.** Sin él, el oscuro es el de kapiuara (el mismo
  en todos los sistemas de la familia) con las fuentes de la institución.

### Cambiado

- **El modo oscuro es más claro y separa mejor las capas** (viene de `@kapiuara/tokens`): fondo,
  tarjeta, superficie y bordes suben a un gris violáceo, en vez de casi negro. El borde de los
  controles sube para seguir en 3:1.
- **Un panel plegado ya no queda vacío.** `collapsedMode` de `KapiContextSlot` y `KapiContextPanel`
  pasa a `mini` por defecto: plegado deja los ítems como íconos (o su inicial) con tooltip y avisos.
  Para volver al panel que sólo deja el botón de reabrir: `collapsedMode="hidden"`.

### Corregido

- **`deriveTheme` mide el borde de control ya redondeado a hex:** en una superficie oscura el
  redondeo solo bajaba un candidato de 3,00 a 2,98:1.
- **`KapiAuthLayout` en oscuro:** la banda de color usaba el acento aclarado para oscuro y quedaba un
  bloque claro con un corte brusco contra la página oscura. Ahora usa `--kapi-band-bg` de
  `@kapiuara/tokens`, que en oscuro se hunde en el fondo. `--kapi-authlayout-band-bg` sigue pisándola.
- **La franja de `KapiAppBar accent="stripe"` ya no la tapa el hover de la navegación:** era una
  sombra interior, que se pinta debajo de los ítems; ahora es una capa encima.
- **El hover de `KapiNav` dentro de `KapiAppBar` ya no es un bloque flotante:** el link ocupa el alto
  de la barra, así que su fondo de hover iba del borde de arriba al de abajo. Ahora anticipa la línea
  del activo: un subrayado tenue sobre el borde de la barra.
- **`KapiAppBar` mide lo que su contenido.** Tenía `height: 100%` y, dentro de una tarjeta o una
  celda de grilla, se estiraba al alto del contenedor y empujaba el resto afuera.
- **La cabecera del panel lateral es una cabecera de verdad.** Al scrollear, las filas de la lista
  se pintaban encima del título fijado (mismo `z-index`). Ahora queda por encima, opaca, y una línea
  la separa de la lista cuando hay contenido pasando por debajo.

## 0.44.0

### Quitado (rompe)

- **La librería ya no trae instituciones.** No es de ninguna: se usa en varias y en proyectos que no
  son instituciones. Se borraron:
  - `KAPI_INSTITUTIONS` (con su único preset, `ucu`) y el tipo `KapiInstitution`. `institution`
    recibe sólo un `KapiInstitutionPreset`, que escribe la app. Reemplazo: copiar los valores que
    daba el preset a un objeto propio (`label`, `accent`, `brand.light`, `brand.dark`, `brand.radii`)
    y pasarlo igual a todas las raíces: `institution={MI_INSTITUCION}`.
  - La entrada `@kapiuara/ui/fonts-ucu.css` y los peers opcionales `@fontsource-variable/public-sans`
    y `@fontsource-variable/bricolage-grotesque`. Reemplazo: la app los instala y hace
    `import "@fontsource-variable/public-sans"` y `import "@fontsource-variable/bricolage-grotesque"`.
  - `--kapi-dl-inline-max`, ver abajo.

### Corregido

- **`KapiDescriptionList inline` ya no deja media tarjeta en blanco.** Lee el ancho de su contenedor:
  angosta (un panel), la etiqueta al inicio y el valor al final; desde 32rem, una columna de
  etiquetas (`--kapi-dl-label-w`, default `minmax(8rem, 30%)`) y el valor al lado. Reemplaza el tope
  de 32rem de la 0.40.0, que dejaba el lado derecho vacío.

### Cambiado

- Los ejemplos, el demo y los tests usan instituciones inventadas (`tone="navy"` en vez del nombre de
  una), y un gate nuevo (`scripts/noInstitution.test.mjs`) falla si un archivo del repo vuelve a
  nombrar una.

## 0.43.0

### Agregado

- **`institution` acepta un preset propio, no sólo un nombre de `KAPI_INSTITUTIONS`.**

  El marco institucional de la 0.41.0 entraba por `institution="ucu"`, y `KapiInstitution` es
  `keyof typeof KAPI_INSTITUTIONS`: una lista cerrada con una sola clave. O sea que el único modo
  de que una institución se viera de la misma familia era que la librería la trajera adentro.

  Eso confunde dos cosas. La librería no es de una institución: se usa en varias, y también en
  proyectos que no son instituciones. La tabla de presets es el **atajo** para las que vienen
  incluidas, no el conjunto de las que sirve. Ahora `institution` toma además un
  `KapiInstitutionPreset` armado por la app, y compone idéntico: neutros y tipografía de los dos
  esquemas, radios, y su acento por defecto cuando ni la app ni el sistema fijaron `primary`.

  Es aditivo: `institution="ucu"` sigue haciendo exactamente lo mismo.

- **Las fuentes que la librería nombra ahora las sirve la librería**, self-hosteadas y sin pedidos
  a terceros: `@kapiuara/ui/fonts.css` (Roboto Variable, la familia por defecto de `--kapi-font`) y
  `@kapiuara/ui/fonts-ucu.css` (Public Sans + Bricolage Grotesque, las de `institution="ucu"`). Los
  paquetes de `@fontsource` son peers **opcionales**, como ya lo era Roboto.

  Antes la librería nombraba cuatro familias y no publicaba forma de servir ninguna: `fonts.css`
  existía pero era del demo, fuera de `exports`. Cada app tenía que acordarse de instalar los
  paquetes por su cuenta, y medido en tres consumidores reales salieron tres formas distintas de
  equivocarse con lo mismo: uno las pedía a Google Fonts (la IP de cada persona a un tercero), otro
  no instalaba ninguna y caía a `system-ui`, y el tercero self-hosteaba una fuente que su propio
  stack no nombra. El navegador no avisa de nada de eso: cae al genérico y la captura se ve «bien».

  Lo sostiene un gate: toda familia nombrada por un preset de institución, y la de `--kapi-font`,
  tienen que tener su hoja publicada, y ninguna hoja de fuentes puede pedir nada por red.

### Corregido

- **Un preset de institución podía traer `bg: undefined` y compilaba.** Sus colores se tipaban
  `Required<Pick<KapiBrandColors, …>>`, y con `exactOptionalPropertyTypes` la convención del repo
  es `bg?: string | undefined`: `Required` saca el `?` y **deja** el `| undefined` escrito. O sea
  que el tipo prometía seis colores presentes y permitía los seis en `undefined`, que es justo lo
  que fijarlos venía a evitar. Ahora es `KapiInstitutionColors`, un tipo mapeado con `-?` y
  `NonNullable`, que saca las dos cosas. Lo encontró el typecheck al escribir un preset propio: con
  la tabla incluida nunca se veía, porque un `as const` da literales de texto.

## 0.42.0

Una escala de tamaños para todo: los mismos nombres en cada `size`, `gap`/`pad` y `width`, para que todos los
sistemas midan igual sin elegir números, y un valor propio en cada uno por si hace falta. `sm`, `md` y `lg` se
ven igual que antes.

### Agregado

- **`xs` y `xl` en todo componente con `size`** (escala `KapiSize`: `xs · sm · md · lg · xl`, `md` por defecto).
  Controles: `KapiButton`, `KapiMenuButton`, `KapiInput` (con y sin adornos), `KapiAutocomplete`, `KapiSelect`,
  `KapiTagInput`, `KapiInputGroup` y `KapiNumberStepper` (24 · 32 · 40 · 48 · 56 px). Indicadores: `KapiBadge`,
  `KapiCountdown`, `KapiTag`, `KapiTabs`, `KapiSegmented`, `KapiSpinner`, `KapiProgress`, `KapiRating`,
  `KapiSteps`, `KapiNav` y `KapiFilterChips`, que pasan de dos o tres pasos a cinco. `KapiAvatar`,
  `KapiAvatarGroup` (20 · 28 · 36 · 48 · 64) y `KapiIconTile` (28 · 36 · 48 · 56 · 72) también.
- **Alto propio en un control:** un número en `size` (`size={36}`) fija `--kapi-ctl-h` en ese control; el
  relleno y la letra quedan los de `md`. En `KapiInputGroup` lo heredan los controles de adentro.
- **Espacios con nombre** en `gap` de `KapiStack`, `KapiCluster`, `KapiGrid`, `KapiCenter` y `KapiMasonry`, `pad`
  /`padX`/`padY` de `KapiBox` y `contentPadding` de `KapiAppFrame`: `xs · sm · md · lg · xl` = 10 · 12 · 16 · 20
  · 32 px, los mismos píxeles que Mantine. Los numéricos y los largos CSS siguen igual. Antes `gap="md"` compilaba
  y el navegador lo descartaba.
- **Anchos con nombre** (`sm · md · lg · xl` = 640 · 880 · 1180 · 1440 px, `full` = 100%) en `width` de
  `KapiOffcanvas` (también al redimensionar: arranca de los px del nombre), su acompañante, el `aside` de
  `KapiSplitModal`, `maxWidth` de `KapiPageHeader` y `formWidth` de `KapiAuthLayout`. Un número o un largo CSS
  siguen valiendo.
- **`KapiModal width`** (y `KapiSplitModal width`): el ancho de la tarjeta con la escala compartida; gana sobre
  el ancho de `size`, y `style.width` le gana a los dos. `size` sigue como estaba.
- Tipos `KapiSize`, `KapiControlSize`, `KapiSpace` y `KapiWidth`.
- Tokens (`@kapiuara/tokens`, inlineados en el CSS): `--kapi-ctl-h-xs` (24px) y `--kapi-ctl-h-xl` (56px), que se
  mueven con `density` y suben a `--kapi-tap` con puntero grueso (`xs`); `--kapi-ctl-h-md`, alias de
  `--kapi-ctl-h`; `--kapi-space-xs` … `--kapi-space-xl` y `--kapi-space-16` (32px).

### Cambiado

- Los tipos de tamaño se ensanchan a la escala: `KapiButtonSize`, `KapiInputSize`, `KapiSelectSize`,
  `KapiTagInputSize` y `KapiInputGroupSize` son `KapiControlSize`; `KapiBadgeSize`, `KapiTagSize`, `KapiTabsSize`,
  `KapiSegmentedSize`, `KapiSpinnerSize`, `KapiProgressSize`, `KapiRatingSize`, `KapiStepsSize` y `KapiNavSize`
  son `KapiSize`; `KapiAvatarSize` y `KapiIconTileSize` suman `xs`/`xl`. `KapiGap` es `KapiSpace` y
  `KapiContentWidth` es `KapiWidth`. Todo lo que compilaba sigue compilando.
- El tamaño por defecto se lee en la clase también en `KapiTabs` (`kapi-tabs--md`), `KapiSegmented`
  (`kapi-seg--md`), `KapiSpinner` (`kapi-spinner--md`), `KapiSteps` (`kapi-steps--md`) y `KapiNav`
  (`kapi-nav--md`), como ya hacían los demás.
- `headerHeight`/`panelWidth` de `KapiAppFrame` y `minHeight` de `KapiBrandLoader` son `number | string`: no
  son espacios, así que un nombre no se traduce a `--kapi-space-*`.
- `base.css` pasa de 93.303 a 95.174 bytes: los pasos `xs`/`xl` de `.kapi-btn`, `.kapi-input`, `.kapi-inputbox`
  y el spinner viven en la base, junto a su identidad.

### Documentación

- README: «Tamaños: una escala para todo»; `docs/personalizar.md` apunta ahí.
- Demo: vista «Estructura › Tamaños» (controles, indicadores, espacios, anchos y valor propio).

## 0.41.0

Marco institucional: lo común de una institución en la raíz y lo propio de cada sistema en su color, sobre
las piezas que ya existían. Ningún componente nuevo.

### Agregado

- **`accent` en `KapiRoot` y `KapiShell`**: el color del sistema, un preset de `KAPI_ACCENTS` (doce tonos
  bien separados: `red`, `orange`, `amber`, `lime`, `green`, `teal`, `cyan`, `blue`, `indigo`, `violet`,
  `pink`, `slate`) o cualquier color hex/`rgb()`. Se ajusta por esquema hasta leerse con AA (4,5:1) sobre el
  fondo y la tarjeta, y de él salen hover, tinte, borde y tinta encima. Los doce están validados en claro y
  oscuro, sobre la base y sobre cada institución, con una distancia perceptual mínima entre cualquier par.
  El acento que elija la persona (`setAccent`) le sigue ganando.
- **`institution` en `KapiRoot` y `KapiShell`**: un preset de `KAPI_INSTITUTIONS` con lo común de todos los
  sistemas de una institución (neutros de los dos esquemas, tipografía y radios). Hoy `"ucu"`: fondo cálido,
  tinta marino, Public Sans y Bricolage Grotesque (las carga la app; sin ellas cae en Roboto). Capas:
  institución < `brandTheme` < `accent`.
- `resolveAccent(accent, scheme, surfaces?)` y `composeBrandTheme({ institution, brandTheme, accent })`,
  también en `@kapiuara/ui/logic`. Tipos `KapiAccent`, `KapiAccentName`, `KapiAccentSurfaces`,
  `KapiInstitution`, `KapiInstitutionPreset` y `KapiBrandLayers`.
- **`KapiAppFrame contentWidth`**: el ancho máximo del contenido, una columna centrada dentro del `<main>`
  (parte nueva `column`, `.kapi-frame__column`). Acepta la escala con nombre `"sm" | "md" | "lg" | "xl"`
  (tokens `--kapi-width-*` de `@kapiuara/tokens`: 640/880/1180/1440 px), `"full"`, un número (px) o un largo
  CSS. Tipos `KapiContentWidth` y `KapiWidthName`.
- **`KapiAppFrame bottomNav`**: la barra inferior del celular (una `KapiBottomNav`) como último hijo de la
  raíz, fuera del `<main>` que scrollea.
- **`KapiAppBar accent`** (`KapiAppBarAccent`): `"stripe"` (franja arriba) o `"tonal"` (fondo en tono) con el
  color del sistema, para reconocer de un vistazo en qué sistema estás. Variables `--kapi-appbar-accent`,
  `--kapi-appbar-accent-size` y `--kapi-appbar-tonal-bg`. Default `"none"`: la barra no cambia.

### Cambiado

- `KapiAppBar maxWidth` acepta la misma escala con nombre que `contentWidth` (`"lg"` →
  `var(--kapi-width-lg)`); un número o un largo CSS siguen igual.

### Corregido

- `KapiButton` con `tone` `danger`, `success`, `warning` o `info` (y el contador del segmentado con esos
  colores) escribía con la tinta del primario (`--kapi-primary-fg`) en lugar de la de su tono. Con un
  primario oscuro en modo oscuro el botón de peligro bajaba a ~2,8:1. Ahora cada tono usa su `-fg`.

### Documentación

- README: «Marco institucional: lo común y lo propio de cada sistema», con la tabla de combinaciones.
- Demo: vista «Estructura › Marco institucional» (los doce colores sobre la misma barra) y cuatro sistemas
  de ejemplo a pantalla completa con `?marco=portal|gestion|digesto|tramites` (`&tema=dark`).

## 0.40.0

### Agregado

- **Navegación desde un modelo.** Un solo árbol (`KapiNavNode<Id>[]`: rail → ítem o grupo del panel → subítem) y el
  id actual de la URL: de ahí se deriva todo, sin estado guardado. Refrescar o entrar con un link profundo deja
  activos el rail, el panel, el grupo y el ítem.
  - `KapiNavRail` (todo lo de `KapiRail`) y `KapiNavPanel` (todo lo de `KapiContextSlot`, más `listLabel`, `children`
    y `closeOnSelect`): los grupos se dibujan con `KapiPanelGroup`, abiertos si contienen el actual.
  - `useKapiNav({ tree, currentId, onNavigate })` los cablea: tocar un ítem del rail lleva al último subítem visitado
    bajo él (o al primero), y en el celular abre el drawer; elegir un subítem lo cierra (`openOnRailSelect`,
    `closeOnSelect`). `useNavMemory` es la memoria de la sesión, sola.
  - Lógica pura en `@kapiuara/ui/logic`: `deriveNav` (`path`, `railId`, `panel`, `openIds`, `leafId`, `breadcrumb`
    listo para `KapiBreadcrumb`), `matchNavId` (prefijo más largo de la URL, por segmentos enteros), `firstLeaf` y
    `findNavPath`. Tipos `KapiNavNode`, `KapiNavState`, `KapiNavCrumb`, `KapiNavTreeLike`, `KapiNavRailProps`,
    `KapiNavPanelProps`, `UseKapiNavOptions` y `UseKapiNavResult`.
  - Compatible con `filterNav` de `@kapiuara/access` mapeando `key` → `id` (ejemplo en el README); `@kapiuara/ui` no
    depende de `access`.
- `--kapi-dl-inline-max`: `KapiDescriptionList inline` mide hasta 32rem por defecto (la etiqueta y su valor no
  quedan a lados opuestos de la tarjeta); `none` la deja ocupar todo el ancho.
- `--kapi-appbar-nav-align` (default `stretch`; `center` para unas migas), `--kapi-authlayout-brand-font`,
  `--kapi-authlayout-brand-size`, `--kapi-authlayout-brand-weight` y `--kapi-pageheader-bleed-pad-min` (el piso del
  relleno lateral de `bleed`, default `--kapi-space-8`).

### Cambiado

- **`KapiPanelGroup` se abre solo cuando entra el activo.** Sin `defaultOpen`, arranca abierto si `activeId` es uno
  de sus subítems (antes, siempre cerrado); sin controlar, se abre cuando el activo entra, sólo en ese cambio: si el
  usuario lo cierra, moverse dentro del grupo no lo reabre. Con `open` controlado no cambia nada.
- `KapiAppLauncher`: la plantilla `labels.tile` ya no se aplica al tile de la app actual, que no es una acción: lee
  «Portal (actual)» y no «Ingresar a Portal (actual)». Un tile no disponible la conserva, porque se puede elegir.
- `base.css` pasa de 106.667 a 93.303 bytes: la identidad de cada componente vive ahora en la misma hoja que sus
  modificadores (`.kapi-panelcard` en KapiCard.css, `.kapi-divider` en KapiDivider.css, el rail entero con su barra
  inferior en KapiRail.css, `.kapi-check` en checkControl.css, `.kapi-dp*` en KapiDatePicker.css, `.kapi-upload*`
  en KapiFileUpload.css, `.kapi-seg*` en inputsExtra.css). `.kapi-btn` sigue en la base y las variantes de
  `KapiButton` bajaron a ella.

### Corregido

- **El CSS por componente ya no depende de que la base cargue antes.** Con la condición `kapi-css`, Vite enlaza el
  CSS de los chunks compartidos antes que `base.css`, y una regla de la base le ganaba a un modificador de igual
  especificidad: `KapiCard flush` salía con padding en producción, y lo mismo el separador punteado o vertical, el
  rail compacto, el checkbox con descripción, el calendario en el celular, el foco de la zona de carga, el tono
  `family` del segmentado, las variantes de `KapiButton` (`outline-info`, `tonal-info`, `tonal-neutral`, `ghost-*`,
  familias), el foco del ítem de `KapiMenuButton`, el panel plegado y mini, el botón de reabrir y el ítem del menú de
  cuenta. En dev no se veía. Un gate nuevo (`cssOrder.test.ts`) falla si una regla co-locada empata en
  especificidad con una de la base sobre el mismo elemento y la misma propiedad.
- `KapiAuthLayout`: un `KapiButton`/`KapiIconButton` `variant="ghost"` (sin `tone`) dentro de `bandActions` toma la
  tinta de la banda en vez de `--kapi-ink-2`, que sobre la banda no se leía.

### Documentación

- README: sección «Navegación desde un modelo» (las pestañas como último nivel de la ruta, el puente con
  `filterNav`) y el ejemplo del router corregido: `KapiShell` no tiene `items`/`activeId`/`onSelect`; la navegación
  va en el `KapiRail` que se le pasa en `rail`.
- Demo: el catálogo navega con el modelo sobre el hash, las pestañas de «Stat y timeline» entran por la URL
  (`#/display/stat-timeline/timeline`) y hay una vista nueva, «Navegación desde un modelo».

## 0.39.0

### Cambiado

- **En el celular, el botón de reabrir un `KapiContextSlot` plegado es siempre un flotante abajo al inicio** (al
  final con `side="right"`), encima de una `KapiBottomNav` fija, de la barra del rail de `KapiShell` y del área
  segura, igual en `KapiShell`, `KapiAppFrame` y un slot suelto. Antes iba arriba a la izquierda y tapaba el título,
  o lo alojaba la cabecera en una fila propia. Mientras se ve, la raíz publica `--kapi-reopen-space` y el contenido
  (`.kapi-content`, `.kapi-frame__content`) lo suma al final, así no tapa la última línea. Se ajusta con
  `--kapi-ctxslot-fab-size` (default `--kapi-tap`), `--kapi-ctxslot-fab-offset`, `--kapi-ctxslot-fab-bg`,
  `--kapi-ctxslot-fab-fg`, `--kapi-ctxslot-fab-shadow` y `--kapi-ctxslot-fab-radius`. En escritorio no cambia nada.
- La base del CSS bajó (~0,9 kB): la regla del botón de reabrir en celular se mudó a la hoja de navegación.

### Agregado

- Token `--kapi-on-scrim` (`@kapiuara/tokens`): la tinta sobre un scrim, blanca en los dos temas.
- `--kapi-accordion-radius`: el radio de `KapiAccordion`.

### Corregido

- **Cuatro tokens fantasma** que el navegador descartaba en silencio (`--kapi-on-primary`, `--kapi-ink-soft`,
  `--kapi-muted-bg`, `--kapi-surface-2`): el ícono de un punto de `KapiTimeline` con tono era tinta oscura sobre el
  color (negro sobre verde) y ahora usa el `-fg` de su tono; la barra y la leyenda del visor de imágenes eran tinta
  oscura sobre el scrim y ahora usan `--kapi-on-scrim`; el árbol, el diff, el bloque de código y el índice de un
  menú usan tokens que existen. Un gate nuevo (`undefinedVars.test.ts`) exige que todo `var(--kapi-*)` sin fallback
  nombre una variable definida.
- `KapiAccordion`: el anillo de foco del primer y el último disparador ya no pierde las esquinas contra el
  contenedor redondeado.
- `KapiAppFrame` con `layout="fixed"` y `panelWidth`: la columna interior del `KapiContextSlot` toma ese ancho; antes
  seguía en 258px y el botón de plegar quedaba sobre el borde del panel.

### Quitado (rompe)

- `KapiPageHeader` y `KapiAppBar` ya no alojan el botón de reabrir el panel, y `KapiShell` ya no lo dibuja en el
  flujo del contenido. Se quitan las partes `reopen` de `KapiShell` (`classNames.reopen`, `.kapi-content__reopen`,
  `data-slot="shell-reopen"`) y de `KapiPageHeader` (`classNames.reopen`, `.kapi-pageheader__reopen`,
  `data-slot="pageheader-reopen"`). Reemplazo: el flotante del propio slot (`classNames.reopen` de
  `KapiContextSlot`, `.kapi-ctxslot__reopen`). `KapiAppBar` sin `leading` ya no dibuja `.kapi-appbar__leading`.

## 0.38.0

Segunda tanda del chrome de familia, con lo que encontró el Portal UCU al adoptar la 0.37, y una regla para
todo lo nuevo: cada decisión visual que una app pueda querer cambiar es una variable CSS del componente
(`--kapi-<componente>-<propiedad>`) con default en un token. La app la cambia con la variable o con
`brandTheme.tokens`, nunca pisando selectores de la librería.

### Agregado

- **`KapiAppFrame` cede el botón de reabrir** de un `KapiContextSlot` plegado a la `KapiAppBar` del `header` (en
  `leading`, antes de lo que pongas) en el celular, como ya hacía `KapiShell` con `KapiPageHeader`. Con barra y
  cabecera de página a la vez lo dibuja sólo la barra, que no se va con el scroll; sin ninguna anfitriona sigue el
  botón flotante del slot. Ya no hace falta reservarle lugar en la barra.
- **`KapiPageHeader variant="hero"` suma `bleed`**: la banda va de borde a borde del contenido de `KapiAppFrame`
  aunque esté dentro de una columna centrada, y el título y las acciones quedan alineados a la columna (o a
  `maxWidth`). `KapiAppFrame` publica el ancho del contenido en `--kapi-frame-content-w`. Variables de la banda:
  `--kapi-pageheader-hero-radius` (esquinas de abajo, default `0px`), `--kapi-pageheader-hero-pt` /
  `--kapi-pageheader-hero-pb`, `--kapi-pageheader-bleed-w` y `--kapi-pageheader-bleed-top`.
- **`KapiAuthLayout`**: `eyebrow` (volanta), `headline` (titular; la parte en `<em>` va en el color de acento),
  `lead` (bajada), `bandActions` (controles al final de la fila de la marca) y `formSurface="card" | "plain"`.
  Partes nuevas: `top`, `actions`, `copy`, `eyebrow`, `headline`, `lead`. Variables: `--kapi-authlayout-bg`,
  `-band-bg`, `-band-fg`, `-band-muted`, `-band-padding`, `-accent`, `-headline-font`, `-headline-size`,
  `-form-width`, `-card-bg`, `-card-border`, `-card-radius`, `-card-shadow`, `-card-padding`.
- **`KapiProductCard`**: `mediaFit="contain" | "cover"` (el logo llena el área de medios) y `symbol` (imagen dentro
  del recuadro en lugar del ícono; parte `symbol`). Variables: `--kapi-productcard-media-bg`, `-media-border`,
  `-media-ratio`, `-media-padding`. La línea `meta` alinea un ícono con el texto y usa cifras tabulares.
- **`KapiAppLauncher`**: texto `tile` en `labels` (default `"{name}"`) para el nombre accesible de cada tile, p. ej.
  `labels={{ tile: "Ingresar a {name}" }}`. El estado («actual», «no disponible») se sigue sumando; sin `{name}` el
  texto va antes del nombre, así el nombre visible queda siempre adentro.
- **`KapiSkipLink`**: variables `--kapi-skiplink-bg`, `--kapi-skiplink-fg`, `--kapi-skiplink-radius` y
  `--kapi-skiplink-shadow`.

### Corregido

- `KapiSkipLink` escondido ya no deja asomar su sombra como una mancha gris arriba a la izquierda.
- `KapiAccountMenu` abierto va dentro de una región con nombre («Menú de cuenta»): portaleado ya no queda fuera de
  todo landmark (axe `region`). El menú (`role="menu"`) y su teclado no cambian.
- `KapiAuthLayout`: la banda es un `<header>` (landmark `banner`); antes quedaba fuera de todo landmark.
- `KapiProductCard`: `title`, `footer`, `interactive` y `responsive` que llegan desde JS sin tipos ya no se cuelan a
  `KapiCard` (un `title` dibujaba una cabecera con encabezado).

### Cambiado

- `KapiPageHeader` sin `collapseOnScroll` (el default de `hero`) ya no dibuja el centinela de scroll de 1px, que en
  una columna flex con `gap` sumaba un hueco arriba de la banda.

### Quitado (rompe)

- Variables de `KapiAuthLayout`: `--kapi-auth-band-bg` → `--kapi-authlayout-band-bg`, `--kapi-auth-band-fg` →
  `--kapi-authlayout-band-fg`, `--kapi-auth-form` → `--kapi-authlayout-form-width`.

## 0.37.1

### Corregido

- El botón que reabre el panel plegado en el celular, cuando lo aloja `KapiPageHeader` o `KapiShell` (vía el bus
  de reabrir), anuncia `aria-expanded="false"` y apunta al panel con `aria-controls`, igual que los botones propios
  de `KapiContextSlot` desde la 0.37.0. `KapiReopenInfo` suma `controls` (el `id` del panel).

## 0.37.0

Chrome de familia: las piezas que arman la cara de una app (cabecera, lanzador de apps, cuenta,
tarjeta de producto, barra inferior, pantalla de acceso, portada, pie y espera con la marca) pasan a ser
componentes de la librería. Cada sistema elige colores y layout, y todos se reconocen como de la misma
familia porque el chrome es el mismo. Salen de lo que el Portal UCU tuvo que hacer a mano.

### Agregado

- **`KapiAppBar`** (`KapiAppBarProps`, `KapiAppBarClassNames`, `KapiCompact`): la cabecera de app de la familia.
  Zonas `leading` (el botón que reabre el panel: el lugar que le faltaba a `KapiAppFrame`), `brand` + `title`
  (enlace con `brandHref` o `brandRender`), `nav`, `actions` y `account`; `maxWidth` centra el contenido al ancho
  de la columna y `compact` (`"auto"` en el celular, `true`, `false`) esconde el título (sigue accesible) y la
  navegación. Un `KapiNav` horizontal adentro toma el alto de la barra y deja su línea, así la barra del activo
  cae sobre el borde de abajo, sin CSS de la app.
- **`KapiAccountButton`** (`KapiAccountButtonProps`, `KapiAccountButtonMenuProps`, `KapiAccountButtonLabels`,
  `DEFAULT_ACCOUNT_BUTTON_LABELS`): avatar, nombre y chevron que abre `KapiAccountMenu` anclado a sí mismo, fuera
  del riel (`menu` le pasa acciones, ítems y textos). `aria-haspopup="menu"`, `aria-expanded` y `aria-controls`;
  en el celular queda el avatar solo, con el mismo nombre accesible («Cuenta de {name}»).
- **`KapiAppLauncher`** (`KapiAppLauncherItem`, `KapiAppLauncherProps`, `KapiAppLauncherLabels`,
  `DEFAULT_APP_LAUNCHER_LABELS`): botón de grilla que abre los tiles de las apps (ícono o imagen y nombre; `href`,
  `render` del router, `newTab`), con `currentId` (`aria-current` y anillo), `disabled` y `unavailable` (punto de
  aviso y «no disponible» en el nombre, elegible igual). Flechas por la grilla, Home/End, Escape, clic afuera y Tab
  cierran; elegir devuelve el foco al botón.
- **`KapiCardAction`**: la acción principal de una `KapiCard` con el área de clic estirada. Su `::after` cubre la
  card y los otros controles de adentro siguen clickeables por encima; la card toma sola el cursor, la elevación al
  hover y el anillo de foco cuando el foco visible está en la acción. Es la forma accesible de una card clickeable
  con botones adentro (un enlace no puede contenerlos).
- **`KapiProductCard`** (`KapiProductCardProps`, `KapiProductCardLabels`, `KapiProductCardClassNames`,
  `DEFAULT_PRODUCT_CARD_LABELS`): tile de producto o app sobre `KapiCard`, con área de medios (logo, ícono o
  inicial), nombre, meta, bajada, insignias en la esquina, acciones en el pie y acción principal estirada (`href`,
  `render` u `onClick`). El nombre accesible es sólo el del producto; la bajada y el estado `unavailable`
  («No disponible») lo describen.
- **`KapiBottomNav`** (`KapiBottomNavItem`, `KapiBottomNavProps`, `KapiBottomNavHideFrom`, `KapiBottomNavPosition`,
  `KapiBottomNavLabels`, `KapiBottomNavClassNames`, `DEFAULT_BOTTOM_NAV_LABELS`): barra inferior del celular con
  ícono arriba y etiqueta corta, el activo resaltado, `activeId` + `onSelect`, `href`/`render`, avisos con
  `KapiNavBadge`, área segura (`env(safe-area-inset-bottom)`) y `hideFrom` (`sm`/`md`/`lg`/`false`). Mientras la
  barra fija se ve, la raíz expone `--kapi-bottomnav-space`, y el contenido de `KapiAppFrame` lo suma solo a
  su relleno de abajo; otra zona que scrollea lo reserva con `padding-bottom: var(--kapi-bottomnav-space, 0px)`. Va fuera de cualquier zona con `transform` o
  `container-type`.
- **`KapiPageHeader variant="hero"`** (`KapiPageHeaderVariant`): banda de marca a todo el ancho para portadas. El
  fondo es un degradé de `--kapi-primary` hacia `--kapi-primary-ink`, así que sigue a `brandTheme` y al tema oscuro
  solo; se pisa con `--kapi-pageheader-hero-bg`/`-fg`. `maxWidth` alinea título y acciones a una columna, y
  `overlap` hace que el contenido siguiente se monte sobre el borde inferior. Con `hero`, `sticky` y
  `collapseOnScroll` pasan a `false` por defecto. Sin `variant`, nada cambia.
- **`KapiAuthLayout`** (`KapiAuthLayoutProps`, `KapiAuthLayoutClassNames`): el marco de las pantallas de acceso
  (ingresar, 2FA, elegir cuenta, restablecer contraseña). Banda de marca con `brand` y `aside`, formulario centrado
  en el único `<main>` (`tabindex="-1"`, `mainId`, `mainAs`) y `footer` como `contentinfo`. Dos columnas en
  escritorio; en el celular, una columna con la banda arriba y compacta. `formWidth` fija el ancho del formulario.
- **`KapiSkipLink`** (`KapiSkipLinkProps`, `KapiSkipLinkLabels`, `DEFAULT_SKIP_LINK_LABELS`): «Saltar al
  contenido», visible sólo con foco. Mueve el foco al destino (le pone `tabindex="-1"` si hace falta) sin navegar
  por hash. Sin `target` salta al primer `<main>`.
- **`KapiAppFooter`** (`KapiAppFooterProps`, `KapiAppFooterLabels`, `KapiAppFooterClassNames`,
  `DEFAULT_APP_FOOTER_LABELS`): pie de app con `copyright`, `links` (en un `<nav>` con nombre) y `version` en
  monoespaciada. Con un padre flex en columna se va al fondo solo.
- **`KapiBrandLoader`** (`KapiBrandLoaderProps`, `KapiBrandLoaderSurface`, `KapiBrandLoaderLabels`,
  `KapiBrandLoaderClassNames`, `DEFAULT_BRAND_LOADER_LABELS`): espera con la marca, el logo respirando sobre la
  banda de marca (`surface="brand"`) o sin fondo (`"plain"`), con `fullScreen` o `minHeight`. Es un `role="status"`
  con «Cargando…» oculto, y el logo es decorativo. Como los demás loops de carga, con movimiento reducido sigue,
  más lento.
- **`KapiPopover aria-labelledby`**: nombra la superficie con un título visible de adentro.
- Partes nuevas en `classNames`/`data-slot`: `appBar`, `accountButton`, `appLauncher`, `productCard`, `bottomNav`,
  `authLayout`, `appFooter` y `brandLoader`.

### Corregido

- `KapiPanelItem` y `KapiTabs` dibujados con `render={<Link />}` ya no muestran el subrayado del navegador: el
  reset cubre cualquier `<a>` con la clase del ítem o de la pestaña.
- Los ítems enlace de `KapiAccountMenu` (con `href` o `render`) ya no se subrayan; antes el reset sólo existía
  dentro de los menús contextuales.
- El área que scrollea de `KapiAppFrame` (`.kapi-frame__content`) ahora es `position: relative`: un `.kapi-sr-only`
  cerca del final de un contenido largo ya no hace scrollear el documento entero.
- Los botones de plegar y reabrir de `KapiContextSlot` anuncian su estado con `aria-expanded` y apuntan al panel con
  `aria-controls` (el `id` del consumidor, o uno generado).
- `KapiAccessCard` acepta el resto de los atributos nativos (`aria-label`, `aria-describedby`, `data-*`, handlers)
  en sus dos formas, sin pisar el rol ni el teclado propios; el `onKeyDown` del consumidor corre primero.
- `KapiPopover` respeta el `width` de `style`: `usePlacement` devolvía `width: undefined` cuando el ancho es el del
  contenido y lo escribía encima del propio. Con `matchAnchorWidth` el mínimo del ancla sigue ganando.

## 0.36.0

### Agregado

- **`brandTheme` fija derivados por nombre con `tokens`** (`KapiBrandColors`, `KapiBrandTokens`): en la forma
  plana o en cada mitad de `{ light, dark }`, `tokens: { "--kapi-border": "#…", "--kapi-muted": "#…",
"--kapi-success-bg": "#…" }` gana sobre lo que `deriveTheme` calcula de los colores base. Antes los bordes,
  el texto apagado, los divisores y los tintes de estado se escribían en línea en la raíz y una app sólo podía
  pisarlos con `!important`. Cambiar el color base sigue moviendo los derivados que no se fijaron, y lo que
  mueve la persona (`setAccent`, `setCustomTheme`, `setRadii`, `setFont`) sigue ganando. Sin `tokens`, nada
  cambia.
- **`KapiSelect allowDeselect`**: en un select simple, volver a elegir la opción elegida la deselecciona
  (`onChange(null)`), con el mouse o con Enter. Default `false`: sin la prop, nada cambia.
- **`KapiSelect clearable` también desde el teclado:** Backspace o Delete con el control enfocado y la búsqueda
  vacía limpian un select simple. La X sigue fuera del orden de tabulación, así que hasta ahora limpiar sólo se
  podía con el mouse.
- **`KapiNumberStepper allowEmpty`**: el campo puede quedar vacío. Borrarlo y salir (o Enter) confirma
  `null`, `value`/`defaultValue` aceptan `null` (sin `defaultValue` arranca vacío) y `onChange` recibe
  `number | null`; − / + y las flechas desde vacío llevan al valor de partida (0 acotado a `min`/`max`).
  El tipo depende de la prop, como `multiple` en `KapiSelect`: **sin `allowEmpty` todo sigue igual** y un
  handler `(n: number) => void` sigue sirviendo. Tipos nuevos: `KapiNumberStepperBaseProps`,
  `KapiNumberStepperNumberProps`, `KapiNumberStepperEmptyProps`. Ojo si envolvés el componente con
  `Omit<KapiNumberStepperProps, "value" | "onChange">`: como `KapiNumberStepperProps` ahora es una unión,
  ese `Omit` deja `allowEmpty: boolean` y deja de compilar; usá `KapiNumberStepperBaseProps`.
- **`KapiOffcanvas fullWidthBelow`** (`KapiOffcanvasFullWidthBelow`): `"md"` (≤768px, default: lo de siempre),
  `"sm"` (≤480px) o `false` (nunca: `width` manda también en el celular, dentro de los 10px de margen). Un menú
  de celular al 80 % es `width="80%" fullWidthBelow={false}`, sin CSS propio. Sólo `left`/`right`.

### Arreglado

- **`KapiAnchor underline`: los tres valores se dibujan como dicen.** `"hover"` (el default) no
  escribía clase y `"hover"`/`"never"` dependían de que la regla base de `.kapi-link` le ganara al
  subrayado que el navegador le pone a todo `<a>`; ahora cada valor escribe su clase
  (`kapi-anchor--underline-hover|always|never`) y tiene su regla en la hoja del componente. `never`
  tampoco subraya al pasar el mouse. Lo prueba `visual/anchorUnderline.spec.ts` en Chromium.

## 0.35.0

### Agregado

- **`KapiCallout`** — nota destacada de un documento (wiki, guía, reglamento): `tone` `info` |
  `success` | `warning` | `danger` (`KapiCalloutTone`, default `info`), ícono del tono (el mismo de
  `KapiAlert`; `icon` lo reemplaza y `icon={false}` lo oculta), `title` opcional y contenido rico
  (párrafos, listas, código, enlaces). Borde de acento y fondo suave con los tokens de estado, en
  claro y oscuro. Es `<div role="note">`: contenido estático, no se anuncia como un aviso, y no es
  `<aside>` para no sumar un landmark por nota. El tono se lee también sin color: un prefijo sólo
  para lectores de pantalla («Nota:», «Atención:»…, en `DEFAULT_CALLOUT_LABELS`). Partes por
  `classNames` (`root`, `icon`, `body`, `title`, `content`).
- **`KapiCodeBlock` tiene `size`** (`"md"` por defecto, `"sm"`; tipo `KapiCodeBlockSize`): `sm`
  compacta la barra y el botón de copiar. Sin la prop, la barra de siempre.
- **`prose.css`: tablas con borde de marco y encabezado tintado; scroll y variantes opt-in.** Por
  defecto la tabla sigue siendo tabla de ancho entero. Una ancha scrollea dentro de la columna con
  el wrapper `kapi-prose-table` (el recomendado) o, para Markdown sin envolver, con
  `kapi-prose--scroll-tables` en el contenedor. `kapi-prose--striped` y `kapi-prose--dense` también
  son opt-in.
- **`prose.css` imprime:** negro sobre blanco, URL de los enlaces externos, sin cortes dentro de
  código, filas, figuras y notas, código que se parte en renglones, y sin el chrome interactivo
  (copiar, `KapiToc`, la clase `kapi-noprint`). Dentro de `KapiShell` imprime el documento entero:
  la raíz y el `<main>` crecen con el contenido y el rail y los paneles no salen. `KapiCallout` y
  `KapiCodeBlock` también tienen reglas de impresión propias.

## 0.34.0

### Agregado

- **`KapiAccountMenu` tiene `placement`** (`"auto"` por defecto, `"trigger"` o `"rail"`; tipo
  `KapiAccountMenuPlacement`). Con `triggerRef` y el disparador fuera de un `.kapi-rail`, el menú se
  ancla a él con `usePlacement`: debajo (arriba si no entra), alineado al borde que tenga lugar,
  acotado al viewport y portaleado a la raíz `.kapi`. Dentro del rail, o sin `triggerRef`, sigue en
  su posición fija de siempre.
- **`KapiCard` acepta `render`**, como `KapiButton` y `KapiBox`: la card puede ser un `<a href>`, el
  `<Link>` del router, un `<article>` o un `<section>`, con sus clases, cabecera, cuerpo y pie. Una
  card enlace toma sola el hover y el anillo de foco de `interactive`, sin el color ni el subrayado
  de los links del host.

### Arreglado

- **El menú de cuenta abría lejos de su disparador fuera del rail:** quedaba clavado en la
  posición del rail (abajo a la izquierda), pegado al borde del viewport. Ahora se ancla al
  disparador (ver `placement`).
- **`KapiContextSlot` en celular (drawer) se cierra con Escape**, igual que con el fondo o el botón
  de plegar, y avisa `onOpenChange(false)`. En escritorio el panel es persistente y Escape no lo
  pliega.
- **Un modal ya no se vacía mientras anima la salida.** Si el padre limpiaba el contenido al cerrar
  (`{item && …}`, `title={item?.nombre}`), el diálogo seguía montado con `data-closing` y dibujaba
  las props vacías. `KapiModal`, `KapiConfirm`, `KapiSplitModal`, `KapiOffcanvas` y `KapiPopover`
  dibujan, mientras salen, lo último que mostraron abiertos.

## 0.33.1

Es la primera versión en npm desde la `0.31.0`: **la `0.32.0` y la `0.33.0` se taggearon pero nunca
llegaron al registro.** Las Actions no consiguieron runner, y al publicarlas a mano el gate de
`check:package` las frenó a las dos: `dist/kapi.css` pesaba 37.241 bytes gzip contra un techo de
37.000. Esta versión es exactamente la `0.33.0` (y por lo tanto también trae la `0.32.0`) más el
techo ajustado; para lo que entró, ver las dos entradas de abajo. La `0.32.0` queda superada y no
se va a publicar.

### Cambiado

- El techo de bytes de `dist/kapi.css` en `check:package` sube a 38.400 por `KapiNav` y su forma
  compuesta, y el de `dist/index.js` baja a 8.000, que es lo que mide hoy con aire.

## 0.33.0

### Agregado

- **`KapiNav` es un contenedor que se compone, como el `Nav` de reactstrap.** Adentro van dos piezas
  nuevas: **`KapiNavItem`** (el `<li>`) y **`KapiNavLink`** (lo accionable: `<a href>`, el `<Link>`
  del router con `render`, o un `<button>` con `onClick`; además `active`, `disabled`, `newTab`,
  `icon` y `badge`/`badgeTone`/`badgeLabel`). El activo lo marca `active` en el enlace y lleva
  `aria-current="page"`. La barra o la píldora deslizante también siguen al enlace activo con hijos,
  y `classNames` (`item`, `link`) se suma igual que con `items`.

  ```tsx
  <KapiNav aria-label="Secciones" variant="pills">
    <KapiNavItem>
      <KapiNavLink render={<Link to="/alumnos" />} active>
        Alumnos
      </KapiNavLink>
    </KapiNavItem>
  </KapiNav>
  ```

  Las piezas sirven sueltas: fuera de un `KapiNav` no rompen, sólo no hay indicador ni clases por
  parte. Con `role="tablist"` en el `KapiNav` los enlaces pasan a ser pestañas (`aria-selected`,
  tabindex móvil, flechas y Home/End; la lista y los ítems salen del árbol con `role="none"`), así
  la misma barra sirve de tira de pestañas con tu propio panel. Para pestañas con sus paneles ya
  armados sigue estando `KapiTabs`. Tipos nuevos: `KapiNavItemProps` y `KapiNavLinkProps`.

### Cambiado

- **`items` queda como forma corta de `KapiNav`** y se dibuja con las mismas piezas. Las dos formas no
  se mezclan: el tipo rechaza `items` junto con `children`, y `activeId`/`onSelect` son sólo de
  `items`.
- **El tipo del elemento de `items` se llama `KapiNavEntry`** (antes `KapiNavItem`, que ahora es el
  componente). La `0.32.0` no llegó a publicarse en npm, así que no hay consumidores del nombre viejo.

## 0.32.0

### Agregado

- **`KapiNav`**: una barra de enlaces (superior o lateral) con el aspecto elegible por prop, como
  el `nav` de Bootstrap. `variant="underline"` (el default) marca el activo con una barra debajo,
  `"pills"` con una píldora llena y `"tabs"` con pestañas de borde que se apoyan sobre el contenido.
  La barra y la píldora se deslizan de un enlace a otro con el mismo motor del indicador que usan
  rail, tabs, segmented y la lista del panel (`useSlidingIndicator`), y con movimiento reducido
  saltan.

  No es una variante de `KapiTabs`, a propósito: `KapiTabs` es un `tablist` que cambia un panel de
  la misma página (flechas, roving tabindex, `aria-selected`); una barra de secciones es una lista
  de enlaces que se recorre con Tab y marca la página actual con `aria-current="page"`. Mezclarlos
  le hubiera dado a un lector de pantalla el rol equivocado en uno de los dos casos.

  Sigue el contrato de las listas de navegación: `activeId` lo decide la app (normalmente el
  router) y cada ítem es un `<a href>`, el `<Link>` del router con `render`, o un `<button>` que
  llama a `onSelect(id)`. Además `orientation` (`horizontal` · `vertical`), `size` (`sm` · `md` ·
  `lg`, con el alto derivado de los tokens de control), `tone` (cualquier `KapiTone` o una familia
  de la app), `justify` (`start` · `center` · `end` · `fill` · `justified`), `disabled`, `newTab`
  y `badge`/`badgeTone`/`badgeLabel` por ítem, y `classNames` por parte (`root`, `list`, `item`,
  `link`, `indicator`). En horizontal se parte en renglones si no entra; plegarla en un menú en
  pantallas chicas es de la app. Tipos nuevos: `KapiNavProps`, `KapiNavItem`, `KapiNavVariant`,
  `KapiNavOrientation`, `KapiNavSize`, `KapiNavJustify` y `KapiNavClassNames`.

### Cambiado

- **`KapiButton` anima el paso a `loading` y la vuelta.** El texto se desliza hacia abajo y se
  desvanece mientras el spinner entra desde arriba; al terminar, el camino inverso. Antes el cambio
  era de golpe. El ancho sigue sin moverse (el contenido conserva su caja) y con
  `prefers-reduced-motion` o `data-motion="reduced"` el cambio vuelve a ser instantáneo. Mientras
  el texto vuelve, el botón ya está habilitado y sin `aria-busy`, y lleva la clase `is-unloading`
  unos 250 ms. No hay prop para apagarlo: el movimiento de la librería es del componente y lo
  apaga el switch de movimiento, igual que el resto. Las reglas de las partes del botón cargando
  (`.kapi-btn__content`, `.kapi-btn__spinner`) pasaron de `styles/kapi.css` a `KapiButton.css`, así
  que la base pesa menos.

## 0.31.0

### Agregado

- **`KapiPagination` dibuja también la tira numerada**, con `variant="numbered"`.

  Hasta acá sólo sabía escribir un rango con flechas («1–10 de 42», ‹ ›), que sirve para
  recorrer de a una página pero no para SALTAR a la 7. La tira numerada es el control que
  esperaba todo front que llega desde otra librería, y no había ninguno: el Portal UCU llegó al
  final de su migración con cinco pantallas que paginan y ni una podía migrar.

  Es la misma API: `page`, `pageSize` y `total` en FILAS. La cantidad de páginas se deriva, así
  que las dos variantes se intercambian sin tocar el cableado. `siblings` (vecinos de la actual)
  y `boundaries` (fijas en cada extremo) controlan el ancho de la tira; con `siblings={0}` entra
  en un teléfono. La página actual se marca con `aria-current="page"` —no con una clase— y de
  ahí sale el pintado, así que lo que ve quien mira y lo que oye quien usa lector no se pueden
  separar. El salto («…») va `aria-hidden`: es decoración entre números.

  Dos partes nuevas para `classNames`: `pages` (la tira) y `gap` (el salto).

- **`showRange`** apaga el resumen «1–10 de 42» de la izquierda. Una pantalla que ya dice
  cuántos resultados hay no necesita que el paginador lo repita.

- **`KapiIconButton` acepta `variant` y `tone`**, los mismos que `KapiButton`. Dibujaba siempre
  `.kapi-btn--icon`, con fondo y borde, así que un botón de ícono sin fondo —el de tema en una
  cabecera— sólo salía con `KapiButton iconOnly variant="ghost"`, que no es donde nadie lo busca: el
  componente que se llama «botón de ícono» era justo el que no podía. Con alguna de las dos props se
  dibuja como `KapiButton iconOnly` (mismas clases, familias de color y `render`). **Sin ninguna, el
  aspecto no cambia.**

- **`triggerClassName` en `KapiMenuButton`**: la clase del `<button>` disparador. `className` cae en
  la raíz, así que ajustar el botón obligaba a escribir `.mi-clase .kapi-btn`, acoplado a la
  estructura interna: el día que el botón deje de ser `.kapi-btn`, ese CSS se rompe sin aviso.

- **`arrow` en `KapiTooltip`**: una flecha en la burbuja que apunta al disparador. Sin ella, con
  varios disparadores cerca la burbuja no señalaba a ninguno. Sale del lado RESUELTO —si la burbuja
  se dio vuelta por falta de espacio, la flecha también—, que es justo lo que el consumidor no podía
  hacer por CSS porque la colocación la decide el componente. Se pinta con `--kapi-tip-bg`, así que
  sigue al tema oscuro sin override propio. Default `false`: nada cambia si no se pide.

### Corregido

- **`KapiAppFrame` en flujo (el default) ya scrollea sólo el contenido, como promete.** La raíz
  tenía `min-height: 100dvh`, así que crecía con la página: el `<main>` nunca desbordaba y
  scrolleaba el documento entero, cabecera incluida. Ahora mide `height: 100dvh` con
  `max-height: 100%`, que además lo deja entrar en una caja de alto fijo. `layout="fixed"` no
  cambia: ahí la raíz sigue creciendo con el contenido porque scrollea el documento.
- **`KapiAppFrame layout="fixed"` ya no reserva el ancho del panel en un celular.** A 390×844 el
  `<main>` del Portal UCU quedaba corrido 240px (`padding-inline-start` desde `--kapi-frame-panel`)
  mientras el panel estaba fuera de pantalla, y el host no podía arreglarlo: la variable viaja en
  línea, así que un `@media` suyo no la pisa. Bajo el breakpoint del shell (`max-width: 768px`) el
  contenido arranca en su relleno y la cabecera va de borde a borde; en escritorio el panel
  acoplado reserva su ancho como antes. Es CSS, no JS, así que sale bien también del servidor. El
  gate de celular (`visual/mobile.spec.ts`) mide ahora `estructura/marco-app`, con un marco fijo
  nuevo en el demo, y la contracara a 1280px.

- **Sin un tema elegido, la raíz `.kapi` sigue al tema oscuro del SO.** Con
  `prefers-color-scheme: dark` y el storage vacío se veía claro, y el hook guardaba
  `kapi:theme="light"` al montar: desde ahí la preferencia del sistema no se seguía nunca más.
  Medido en Chromium sobre el Portal UCU. Ahora la preferencia por defecto es `system`, sigue los
  cambios del SO con la página abierta y `kapi:theme` sólo se escribe cuando la persona elige
  (`setTheme`, `setPreference`, `toggle`); una elección explícita de `light`/`dark` se guarda y
  manda como antes. `kapiThemeScript` (el script del `<head>`) hace lo mismo sin nada guardado,
  así no hay destello claro antes de hidratar. **Nuevo en `KapiThemeState`: `themeChosen`**
  (`true` si hay una elección guardada). Quien ya tenía `kapi:theme="light"` guardado por el
  defecto viejo lo conserva: no se puede distinguir de una elección, y elegir «Sistema» en el
  selector lo libera.

- **El envoltorio de `KapiTooltip` ya no cambia el layout del disparador.** Envolvía al hijo en un
  `span.kapi-tip` `inline-flex`, así que un disparador que era flex item de su contenedor dejaba de
  serlo: donde se estiraba, pasaba a medir su contenido, y el consumidor lo descubría por el layout
  roto. Ahora, con un único elemento de disparador y sin `className` ni `style` en el tooltip, el
  envoltorio es `display: contents` y la burbuja se ubica midiendo al HIJO. Con `className` o
  `style` conserva su caja (estilarlo es pedir que exista; así la usan las columnas de
  `KapiBarChart`), igual que con texto suelto, donde el envoltorio es el disparador. Sólo aplica
  donde la burbuja va a la top layer (`popover`); sin soporte, sigue siendo la caja que la contiene.

- **Un botón dibujado como enlace ya no sale subrayado.** `render={<Link/>}` produce un `<a>`, y
  `.kapi-btn` no apagaba el subrayado del navegador: todo botón-enlace aparecía subrayado y cada
  consumidor se escribía la misma línea de CSS. No hay botón subrayado en ningún diseño, así que
  lo apaga la clase.

- **Cambio de contrato**: el panel de `KapiContextSlot` se llama como su título.

  El `<aside>` es un landmark, así que necesita nombre, y el nombre caía SIEMPRE en la constante
  `labels.region` («Panel contextual»): el `title` que escribe quien consume no entraba. Dos
  consecuencias: con dos paneles en una pantalla quedaban dos landmarks idénticos —`axe` lo marca
  con `landmark-unique`— y quien usa lector oía «Panel contextual» mientras quien ve leía
  «Secciones». Ahora lo nombra su propio título vía `aria-labelledby`, que además no puede
  desincronizarse del texto porque es el mismo nodo.

  `labels.region` sigue vivo para un `title` que no es texto (un ícono, un nodo sin palabras),
  donde apuntar ahí daría un nombre vacío. Un `aria-label` explícito gana como siempre.

- **`KapiAppFrame`**: el marco de una app — cabecera arriba, panel(es) al costado, contenido en
  el medio. Son cuatro reglas de flex y existe porque CADA consumidor las venía reescribiendo con
  su propio prefijo. Medido sobre cuatro apps reales: dos usaban `AppShell` de Mantine con 240px
  de barra y 68 de riel —el mismo número, escrito dos veces por separado—, una se escribió el
  layout a mano dejando un comentario de por qué `KapiShell` no le servía, y la cuarta usaba
  258px. Cuatro anchos distintos porque ningún componente era dueño de esa decisión.

  Lo que lo hace reutilizable donde `KapiShell` no lo era: **no es dueño del panel**. Le pasás el
  que quieras —un `KapiContextSlot`, un `KapiRail`, tu propia navegación— y el marco sólo
  resuelve dónde va. `KapiShell` trae los suyos, y el que necesita otros se escribe el layout
  entero. Los dos siguen existiendo: `KapiShell` para el marco opinado de Kapi, `KapiAppFrame`
  para armarlo con las piezas que quieras.

  Trae los dos modelos, porque los cuatro consumidores usaban los dos. `layout="flow"` (default)
  los hace hermanos de un flex y deja que scrollee sólo el `<main>`: el documento mide la
  ventana. `layout="fixed"` los pone en posición fija y deja que scrollee el DOCUMENTO, que es
  lo que hace falta cuando algo necesita el alto real del contenido — una captura `fullPage`,
  imprimir, un `scrollIntoView` o un ancla `#id`.

  Además `before` (lo primero del DOM, para un enlace de «saltar al contenido»), `contentId`
  (para que ese enlace tenga a quién apuntar) y `contentAs` (un `<main>` no puede ir dentro de
  otro landmark, así que un marco embebido va con `section` o `div`).

- **Un control deshabilitado ahora se ve deshabilitado entero.** `.kapi-check` atenuaba la caja
  al 40% y dejaba la etiqueta a pleno: la mitad del control decía «no se puede» y la otra mitad
  decía «sí», y lo que se lee primero es el texto. Ahora la etiqueta baja a `--kapi-muted` —menos
  que la caja, porque un requisito deshabilitado se sigue leyendo— y el cursor es `not-allowed`
  en todo el control.

- **`docs/personalizar.md`**: cómo personalizar la librería y, sobre todo, la trampa que cuesta
  una tarde. El CSS base se escribe entero bajo `.kapi`, así que cada regla base pesa (0,2,0) y
  una regla de una sola clase escrita por quien consume **pierde siempre**, esté escrita después
  o no. Hay que escribir `.kapi .mi-clase`. Estaba en el código y en ningún texto.

- **`pnpm migrate-kapi <ruta>`**: un codemod para los renombres de la PROPIA librería, no sólo
  para migrar desde Mantine. Aplica la tabla de «Quitado (rompe)» de la 0.26.0 y la 0.27.0: el
  `variant` combinado de `KapiButton`/`KapiMenuButton` separado en `tone` + `variant` (las 24
  combinaciones, no los cuatro ejemplos de la tabla), el intercambio de `tone` y `variant` en
  `KapiBadge`, los renombres de prop y de tipo, `danger: true` en ítems de menú y los valores
  viejos `error`/`warn`/`ok`.

  Existe porque en JavaScript nada frena un nombre que ya no existe: `variant="primary"` deja de
  ser un valor conocido, el botón cae a su aspecto por defecto y lo que se ve es un contorno donde
  había un relleno. Sin error, sin warning. Pasó migrando un consumidor y costó una bisección.

  Lo ambiguo no se toca: `variant="tonal"` quería decir el tonal PRIMARIO y ahora quiere decir el
  tonal NEUTRO, así que se reporta con archivo, línea y qué decidir en vez de cambiar un color sin
  que nadie lo pida.

- **Cambio de contrato**: el tamaño por DEFECTO ahora también se lee en la clase. `size="md"` no
  emitía `kapi-btn--md`, así que una regla escrita contra esa clase no matcheaba nunca y había que
  llegar por `:not(.kapi-btn--sm):not(.kapi-btn--lg)` — algo que sólo se descubre sondeando el DOM.
  Peor: no era parejo, `KapiSelect` sí la emitía y había tests fijando las dos conductas. Ahora son
  los doce componentes con tamaño, y `components/sizeClass.test.tsx` lo sostiene. `KapiIconButton`
  queda afuera a propósito: es cuadrado y fijo, no tiene prop `size`.

  Si tu CSS llegaba al tamaño por defecto con `:not(...)`, ahora podés pedirlo por su nombre.

- La regresión visual fotografía TODAS las pestañas del catálogo, no sólo la que abre sola.
  Medido: 8 vistas con pestañas y 18 pestañas que ninguna captura miraba nunca — casillas, radios,
  interruptores, fechas, sliders y archivos entre ellas. El gate decía 454 capturas y la mitad del
  catálogo no entraba. Son 86 capturas nuevas; ninguna existente cambió.

- La alineación de casilla y radio CON ayuda nunca se aplicó. `styles/kapi.css` se escribe entera
  bajo `.kapi`, así que `.kapi .kapi-check { align-items: center }` (0,2,0) le ganaba a
  `.kapi-check--desc { align-items: start }` (0,1,0) por más que estuviera escrita después. La
  casilla se dibujaba centrada contra todo el bloque de ayuda en vez de alinearse con la primera
  línea de la etiqueta. Un test nuevo (`scripts/cssEspecificidad.test.mjs`) compara propiedad
  contra propiedad y falla cuando una modificadora pelea una que su base ya fija con más peso.

- La ayuda de casilla, radio e interruptor ya no se mete en el NOMBRE del control. Vive dentro del
  mismo `<label>`, así que el nombre accesible salía «Superadmin Control total.» y, como
  `aria-describedby` apunta a lo mismo, el lector la decía dos veces: una como nombre y otra como
  descripción. Ahora la etiqueta se nombra explícitamente y la ayuda queda sólo como descripción.

- `help` en `KapiSwitch`, igual que en la casilla: la descripción vive dentro de la misma etiqueta,
  debajo del texto, y el `<input>` la nombra por `aria-describedby`. Cierra el último hueco que
  obligaba a envolver un interruptor en un `KapiField` sólo para alojar una línea de texto.

- **`KapiVisuallyHidden`.** Texto que sólo recibe quien usa un lector de pantalla. La clase
  `.kapi-sr-only` ya existía y el propio paquete la usaba en dos lugares, pero no estaba expuesta:
  quien la necesitaba afuera tenía que reescribir el recorte a mano, y la receta tiene filo —
  `display: none` y `visibility: hidden` sacan el texto también del árbol de accesibilidad, así que
  nadie lo recibe. Sirve para lo que el diseño ya dice visualmente y el marcado no: el texto de un
  botón que sólo muestra un ícono, la unidad de un número, a qué columna pertenece una acción de
  fila. Para lo contrario —decoración que el lector NO debe anunciar— sigue yendo `aria-hidden`.

- **`help` en `KapiCheckbox` y `KapiRadio`.** Una línea que explica qué habilita marcar la casilla,
  atada al control con `aria-describedby`. Patrón corriente de los formularios de permisos. Antes no
  había ranura: ese texto terminaba como nodo suelto dentro del `<label>`, que no reserva alto y se
  desbordaba sobre lo que seguía. Con descripción la casilla se alinea con la PRIMERA línea de la
  etiqueta, no con el centro de la pila. Nuevas partes `check.text` y `check.help` para `classNames`.

- **`--kapi-border-control`, el borde de un control que se ve.** El borde de una casilla sin marcar
  es el único indicio de que ahí hay algo que se puede tocar, y WCAG 1.4.11 le pide **3:1**. Usaba
  `--kapi-border`, que está derivado para separar superficies (tarjetas, divisores) donde 1.2:1
  alcanza: medido sobre blanco daba **1.13:1** y la casilla casi desaparecía. El token nuevo sale del
  decorativo caminando hacia `--kapi-ink` sólo hasta cruzar el 3:1, así que conserva el tono del tema
  en vez de ser un gris ajeno. Claro **3.04:1**, oscuro **3.08:1**, verificado en los cinco temas de
  `themeDeriveLogic.test.ts`.

- **El asterisco de obligatorio es un elemento propio** (`.kapi-field__req`, parte `field.required`).
  Salía como nodo de texto suelto dentro del `<label>`, así que no había forma de pintarlo,
  espaciarlo ni cambiarlo sin tocar el texto de la etiqueta entera.

### Cambiado

- **El chevron de `KapiMenuButton` usa los defaults de lucide, 16 / trazo 2** (era 15 / 2.2). Es la
  medida de los chevrons de navegación de la librería —filas de `KapiTable`, `KapiShell`, la
  paginación, `KapiEventCalendar`, `KapiPanelGroup`— y la de quien dibujaba el suyo con lucide antes
  de migrar, que cambiaba de ancho un píxel y corría lo que tenía al lado. No se corregía por CSS:
  `stroke-width` en un SVG se escala con el `viewBox`, y pisarlo adelgazaba el trazo. **Cambia lo que
  se ve**: el chevron crece un píxel y se afina.

- `KapiInput` manda `style` a donde ya mandaba `className`: con adornos, a la CAJA. Antes el estilo
  bajaba al `<input>` de adentro, así que un `marginBottom` del consumidor quedaba encerrado y la
  página no crecía. La misma intención terminaba en dos elementos distintos según la prop.

- **El error ya no se come la ayuda.** `resolveFieldMessage` elegía uno de los dos: con `error`
  puesto, el `help` desaparecía. O sea que el campo escondía las instrucciones de formato justo en
  el momento en que el usuario más las necesita, que es cuando se equivocó: `"Sin guiones, 11
dígitos"` no deja de ser cierto porque el CUIT esté mal, es exactamente lo que hay que volver a
  leer. Ahora se dibujan los dos —la pista en gris arriba, el error con su color y su
  `role="alert"` abajo— y `aria-describedby` los nombra a los dos, en ese orden. Idea tomada de
  Mantine, que trata `description` y `error` como independientes. **Cambia lo que se ve** en todo
  campo que pase `help` y `error` a la vez: crece una línea al aparecer el error.

- **`fieldClassName` ya no se descarta en silencio.** Sin etiqueta ni ayuda no se dibujaba envoltorio
  y la clase no se aplicaba en ningún lado: una prop que a veces no hace nada es peor que una que no
  existe. Ahora pedirla alcanza para que el envoltorio exista. No rompe a nadie: antes era un no-op.

- **El asterisco de obligatorio sale del nombre accesible.** Su elemento lleva `aria-hidden`, así que
  un campo "Nombre" obligatorio ahora se anuncia `"Nombre"` y no `"Nombre *"`. Lo que comunica la
  obligatoriedad es `aria-required`, que no cambió; el asterisco siempre fue decoración y repetirlo
  en el nombre sólo estorbaba. Si tenés una prueba que busca por `name: "X *"`, saca el ` *`.

## 0.30.0

### Agregado

- **La densidad de raíz ahora llega a las filas de tabla.** `density` prometía en su JSDoc «qué tan
  apretados o holgados son los controles» y cumplía sólo eso: movía los tres `--kapi-ctl-h*` y una
  tabla no se enteraba, porque su sangría de celda estaba clavada en `13px`. Una pantalla
  administrativa que pedía `compact` se quedaba con las tablas igual de holgadas, que es justo
  donde más se nota. Nuevo token `--kapi-row-y`, **10 / 13 / 16 px** por densidad.

  **El default no cambia**, así que ninguna tabla se mueve si no pedís densidad: 454/454 pruebas
  visuales en verde, cero baselines resselladas.

### Cambiado

- **El codemod ya no aborta una familia `Table` por `verticalSpacing`.** La descarta **avisando**
  que la densidad se pide una vez en `KapiRoot` y la toman todas las tablas. Medido en el piloto de
  `portal`, esas 15 apariciones bloqueaban **191 call sites**. `horizontalSpacing` sigue sin
  equivalente —ese eje no tiene token— y su mensaje, que decía que «la única densidad alternativa
  es `density="card"`», quedó corregido.

## 0.29.0

### Agregado

- **`KapiTree` con `loadChildren`**: el árbol se encarga del ciclo completo de los hijos diferidos.
  Se le pasa `loadChildren(node, { signal })`, y él muestra el spinner y el `aria-busy` mientras
  carga, guarda los hijos cuando llegan, y si falla muestra el error del nodo con un botón para
  reintentar. El pedido se aborta por el `signal` al cerrar el nodo y al desmontar el árbol.

  `onExpand` ya existía, pero devuelve el ciclo entero al consumidor: hay que poner `loading: true`
  en el nodo, mezclar los hijos en los propios `nodes` y —según su propia documentación— «volver a
  poner `loading: false` (sin `children`)» cuando falla, porque **no hay estado de error**. Así, un
  subárbol que no cargó se queda ahí pareciendo vacío, que es exactamente lo que un usuario lee como
  «no hay nada acá». Con `loadChildren` el estado de las cargas lo guarda el componente: los `nodes`
  del consumidor son suyos y no hay que escribirles banderas.

  Con las dos props puestas gana `loadChildren` y `onExpand` no se llama, para que un consumidor a
  mitad de la migración no dispare dos cargas. Sin `loadChildren`, `onExpand` sigue igual que antes.

  Suma `labels.error` y `labels.retry` a `KapiTreeLabels`.

- **`KapiTree` con `onReorder`**: `Alt+↑` / `Alt+↓` mueven el nodo enfocado entre sus hermanos. El
  árbol propone el orden nuevo y el consumidor lo aplica, como con `selectedIds`; el detalle trae
  `node`, `from`, `to`, `parentId` y `total`. Al llegar al borde del nivel NO pasa al nivel de
  arriba: sacar un nodo de su padre no es reordenar, y en un árbol de permisos o de carpetas eso es
  destructivo. Un nodo `disabled` no se mueve, y sin `onReorder` las teclas no hacen nada y el
  evento llega entero a la app.

  El movimiento se anuncia en una región viva (`labels.moved`). El foco se queda en el mismo nodo
  con el mismo nombre, así que sin el anuncio el reordenamiento es invisible para un lector de
  pantalla. WCAG 2.2 · 2.5.7 pide una alternativa a arrastrar; acá el teclado es el único camino.

  Suma el tipo `KapiTreeReorderDetail` y `labels.moved` a `KapiTreeLabels`.

- **`KapiTree` con `onRename`**: `F2` abre un campo en el lugar con el nombre del nodo ya
  seleccionado; Enter y salir del campo confirman, Escape cancela. No se llama con un nombre vacío
  ni con el mismo de antes, y un nodo `disabled` no se renombra.

  El campo se queda con TODAS sus teclas: sin eso, escribir dispara el type-ahead del árbol, `Home`
  salta al primer nodo y las flechas mueven el foco fuera de lo que se está escribiendo; y el
  Escape que cancela subiría al modal que contiene al árbol y lo cerraría entero. Mientras se edita,
  la etiqueta sigue en el DOM aunque no se vea, porque el `aria-labelledby` del `treeitem` apunta a
  ella y si no el nodo se quedaría sin nombre accesible justo mientras se lo renombra.

  Suma `labels.rename` a `KapiTreeLabels`.

- **`KapiTree` con `nodeActions`**: un menú de acciones por nodo, con los mismos `KapiMenuItem` que
  `KapiContextMenu` y el menú de fila de `KapiTable`. Un arreglo vacío no dibuja el botón, y un nodo
  `disabled` tampoco lo tiene.

  El botón sigue al nodo enfocado con el mismo tabindex itinerante que los nodos, así el árbol sigue
  siendo UNA parada de tabulación: con un botón tabulable por fila, cruzar un árbol de 10.000 nodos
  serían 10.000 Tabs. Abierto con el teclado el menú cuelga del botón, porque un Enter sobre un
  botón genera un click sin coordenadas y posicionar con eso lo manda a la esquina de la pantalla.

  Suma `labels.actions` a `KapiTreeLabels`.

- **`KapiTree` entra al catálogo de partes** (`classNames`, `data-slot`): `root`, `group`, `item`,
  `row`, `toggle`, `chevron`, `label`, `spinner`, `retry`, `rename` y `actions`. Con esto sus clases
  internas pasan a ser contrato, y la lista de bloques pendientes baja de 59 a 58.

  `item` y `row` son partes distintas a propósito: el alto, el padding y el fondo viven en `row`,
  mientras que el foco y la selección se leen de `item`. Y `toggle` (el área clickeable) es más
  grande que `chevron` (el ícono) para llegar al mínimo táctil, así que también son dos cosas.

  Suma el tipo `KapiTreeClassNames`.

- **Seis componentes de navegación más entran al catálogo de partes**: `KapiAccordion`,
  `KapiCollapsiblePanel`, `KapiFilterChips`, `KapiSteps`, `KapiTabs` y `KapiWizard`. La lista de
  bloques pendientes baja de 58 a 50.

  `KapiWizard` declara partes DISTINTAS para cada orientación (`steps`/`step` en horizontal,
  `rail`/`verticalStep`/`dot` en vertical) en vez de las mismas con otro estilo: compartir nombre
  haría que retocar una tocara la otra.

  `KapiSteps` y `KapiFilterChips` no declaran `root` porque su clase raíz la arma una receta según
  orientación y tamaño; `className` sigue llegando ahí igual.

  Suma los tipos `KapiAccordionClassNames`, `KapiCollapsiblePanelClassNames`,
  `KapiFilterChipsClassNames`, `KapiStepsClassNames`, `KapiTabsClassNames` y
  `KapiWizardClassNames`.

- **La barra de herramientas de `KapiTable` y `KapiTableFilter` declaran partes.** La lista de
  bloques pendientes baja de 50 a 47.

  `KapiTable` suma `toolbarLabel`, `toolbarChevron`, `columnsMenu` y `columnsBackdrop`: son de la
  tabla y no de un bloque aparte, porque la barra ya es su parte `toolbar`.

  `KapiTableFilter` suma el bloque `tableFilter` con `field` y `count`. El selector de columna no es
  una parte: lo dibuja un `KapiSelect`, que tiene `data-slot` propio y no reenvía el de afuera. Se
  alcanza con `[data-slot="select-root"]` dentro del filtro.

  Suma el tipo `KapiTableFilterClassNames`.

- **Quince componentes de `inputs` declaran sus partes**, 74 en total: `KapiAutocomplete`,
  `KapiButton`, `KapiCheckCard`, `KapiChecklist`, `KapiFacetedSearch`, `KapiFileUpload`,
  `KapiInput`, `KapiNumberStepper`, `KapiPinInput`, `KapiRating`, `KapiSearchChip`,
  `KapiSegmented`, `KapiSlider`, `KapiSwitch` y `KapiTagInput`. La lista de bloques pendientes
  baja de 47 a 32.

  `KapiInput` declara `startIcon`/`endIcon` y `prefix`/`suffix` como partes separadas aunque
  compartan clase interna: son los nombres de las props que las dibujan, y quien tiñe el ícono de
  la izquierda casi nunca quiere lo mismo en el de la derecha. Es además la paridad uno a uno con
  `leftSection`/`rightSection` de Mantine.

  `KapiFileUpload` separa `root` de `dropzone`: pintar el borde de la zona punteada no tiene por
  qué mover la lista de archivos.

  Suma los tipos `Kapi<X>ClassNames` de los quince.

- **Los once componentes de `display` declaran sus partes**, 61 en total: `KapiAnnotation`,
  `KapiBadge`, `KapiComment`, `KapiCommentComposer`, `KapiDescriptionList`, `KapiFileItem`,
  `KapiFileViewer`, `KapiStat`, `KapiTag`, `KapiTimeline` y `KapiTruncate`. La lista de bloques
  pendientes baja de 21.

  El bloque CSS de `KapiCommentComposer` es `kapi-composer`, pero su clave en `data-slot` es
  `commentComposer`: `composer` ya es `KapiComposer`, de la familia de chat, y un nombre de
  componente no puede significar dos cosas.

  `KapiFileItem` usa **una sola parte `name`** para el texto y para el botón que abre el archivo:
  es el mismo elemento con un modificador. Y `KapiFileViewer` agrupa en `frame` el `<object>` del
  PDF y el `<iframe>` del texto, que son el mismo marco.

  Suma los tipos `Kapi<X>ClassNames` de los once.

- **Siete componentes de `layout` declaran sus partes**, 48 en total: `KapiAccessCard`,
  `KapiNotificationBell`, `KapiDivider`, `KapiMasonry`, `KapiScrollArea`, `KapiContextSlot` y
  `KapiAccountMenu`. La lista de bloques pendientes baja a 14.

  `KapiNotificationBell` separa `root` (el botón) de `panel` (el popover portaleado): son dos
  árboles del DOM y no se alcanzan uno desde el otro.

  `KapiDivider` **no declara `root`**, y no porque una receta arme la clase: tiene dos raíces
  distintas según lleve texto o no, y un `data-slot` que apareciera sólo en una de las dos formas
  contestaría mal la pregunta que el atributo existe para contestar.

  Suma los tipos `Kapi<X>ClassNames` de los siete.

- **La familia de paneles de contexto declara sus partes**, 46 en total: `KapiContextPanel`,
  `KapiPanelGroup`, `KapiPanelItem`, `KapiPanelList`, `KapiMiniNavItem` y `KapiContextMenu`, más
  partes nuevas en `KapiContextSlot` y `KapiAccountMenu`. La lista de bloques pendientes baja a 8.

  **`KapiContextMenu` lleva el nombre del marcado y no uno por componente**, y esto tiene una
  consecuencia que conviene conocer: los ítems de un menú los dibuja un renderer compartido con
  `KapiMenuButton` y con los `items` de `KapiAccountMenu`. Darle un nombre por dueño le pondría tres
  `data-slot` distintos al mismo marcado. En esos dos casos las partes se alcanzan por
  `[data-slot="context-menu-item"]` y por la clase, **no** por `classNames`.

  Suma `KapiContextPanelClassNames`, `KapiPanelGroupClassNames`, `KapiPanelItemClassNames`,
  `KapiPanelListClassNames`, `KapiMiniNavItemClassNames`, `KapiContextMenuClassNames` y
  `KapiPanelListProps`.

- **Los cinco bloques que faltaban de `data` declaran sus partes**, 45 en total: `KapiEventCalendar`
  (26 partes, el más grande del catálogo), `KapiPagination`, `KapiDataTable` y seis partes nuevas de
  `KapiTable` (`expandButton`, `cell`, `cellValue`, `cellCopy`, `rowActions`, `rowMenuButton`).
  **Quedan 3 bloques sin declarar.**

  `KapiDataTable` gana `classNames` por primera vez.

  **`KapiPagination` lleva el nombre del marcado**, con el mismo tipo de costo que
  `KapiContextMenu`: dentro de un `KapiTable` sus partes se alcanzan por
  `[data-slot="pagination-button"]` y por la clase, no por `classNames`.

  Suma `KapiEventCalendarClassNames`, `KapiDataTableClassNames` y `KapiPaginationClassNames`.

- **EL CATÁLOGO DE SLOTS QUEDA COMPLETO: 98 componentes, 716 partes, ningún bloque pendiente.** Los
  tres últimos declaran sus partes: `KapiTooltip`, `KapiInputGroup`, y la familia del calendario
  (`KapiCalendar`, `KapiDatePicker`, `KapiDateRangePicker`, 43 partes entre los tres).

  Desde esta versión **todo componente con partes retocables acepta `classNames` por partes y emite
  `data-slot`**, y el gate impide que vuelva a haber bloques sin declarar.

  **Un cambio de comportamiento a tener en cuenta:** el envoltorio que `KapiTooltip` dibuja ahora
  emite `data-slot="tooltip"` donde antes no emitía ninguno. Eso afecta a los cinco lugares que lo
  montan como envoltorio (`KapiTruncate` y los cuatro gráficos): sus clases
  `kapi-truncate__tip`, `kapi-barchart__slot`, `kapi-linechart__dotwrap`,
  `kapi-scatterchart__dotwrap` y `kapi-heatmap__cellwrap` se siguen alcanzando por clase, y ahora
  también por `[data-slot="tooltip"]` dentro del componente.

  Suma `KapiTooltipClassNames`, `KapiInputGroupClassNames`, `KapiCalendarClassNames`,
  `KapiDatePickerClassNames` y `KapiDateRangePickerClassNames`.

## 0.28.0

Cuatro lotes del catálogo de partes: **27 componentes** entran con **234 partes**, y la lista de
bloques sin declarar baja de **89 a 59**. `KAPI_SLOTS` pasa de 16 tablas a **43**.

### Agregado: 27 componentes al catálogo de partes (`data-slot` + `classNames`)

El mecanismo es el de la 0.18.0 y no cambió: cada parte sale con `data-slot="<componente>-<parte>"`
y se puede retocar por `classNames={{ parte }}`. Lo que cambia es cuántos componentes lo tienen.

| Familia                                | Componentes | Partes |
| -------------------------------------- | ----------- | ------ |
| Chat                                   | 6           | 32     |
| Gráficos                               | 5           | 80     |
| `feedback` (10 bloques, 7 componentes) | 7           | 49     |
| `overlays`                             | 9           | 73     |

- **Chat:** `KapiMessageBubble`, `KapiComposer`, `KapiChatDivider`, `KapiChatList`,
  `KapiChatThread`, `KapiTypingIndicator`.
- **Gráficos:** `KapiBarChart` 20, `KapiLineChart` 22, `KapiScatterChart` 18, `KapiHeatmap` 15,
  `KapiSparkline` 5. Las 9 partes del marco compartido se declaran **una vez por gráfico**, no una
  sola vez en común: el valor de una parte es la clase que esa parte ya tiene, y esas clases llevan
  el prefijo de su bloque (`kapi-barchart__head`). Declarar no es renombrar.
- **`feedback`:** `fab` 12, `progress` 10, `tour` 9, `toast` 8, `unsavedBar` 4, `bulkBar` 3,
  `offlineBanner` 3. Diez bloques resultaron siete componentes: `KapiToastContainer` dibuja la pila
  **y** cada aviso, así que la raíz es la pila y el aviso es `item`; y los tres `kapi-fab-*` son el
  mismo `KapiFab`.
- **`overlays`:** `commandPalette` 13, `offcanvas` 17, `splitModal` 15, `imageViewer` 9,
  `shapeSheet` 7, `confirm` 4, `viewport` 3, `loading` 3, `menuButton` 2.

**Sin `classNames` el DOM no cambia, salvo el atributo `data-slot` nuevo en cada parte.**

Tres cosas del contrato que conviene saber antes de escribir un selector:

- **`KapiOffcanvas` y `KapiSplitModal` reusan las clases `kapi-modal__*` pero llevan tabla propia.**
  Las mismas clases salen bajo `data-slot="offcanvas-head"` y `data-slot="splitModal-head"`, así que
  `[data-slot="modal-title"]` no alcanza a los tres. Nadie pudo haber dependido de eso: **ninguno de
  los dos emitía `data-slot` hasta ahora**, y `.kapi-modal__title` sí los sigue alcanzando. La
  alternativa —que dibujaran con la tabla de `modal`— los haría emitir `data-slot="modal-*"`:
  mentir sobre qué componente dibujó el elemento, que es justo lo que el atributo existe para
  contestar.
- **El panel lateral de `KapiOffcanvas` y `KapiSplitModal` lleva partes propias**
  (`asideHeader`, `asideTitle`, `asideClose`, `asideBody`, `asideFooter`, y `companion*` en
  offcanvas), no las del cuerpo: compartiendo nombre, `classNames.head` tocaría **las dos**
  cabeceras.
- **Un componente compuesto puede nombrar a un componente interno como su parte propia**, y entonces
  el interno deja ganar el `data-slot` que le llega. `KapiViewport` lo hace para el `stage` de
  `KapiImageViewer`. El costo está escrito: un elemento tiene un único `data-slot`, así que esa
  parte toma el nombre del contenedor y **deja de ser direccionable** como `viewport-root`.

### Corregido

**`KapiSplitModalProps` aceptaba un `classNames` que no hacía nada.** Lo heredaba de `KapiModalProps`
por su `Omit` y el componente **nunca lo desestructuraba**: el tipo aceptaba la prop, compilaba, y no
pasaba nada. Peor que no tenerla. Ahora omite el heredado y declara el propio.

**El JSDoc de `KAPI_SLOTS` decía que las claves van en minúscula** y 8 de 22 entradas eran camelCase
(`commandPalette`, `imageViewer`, `shapeSheet`…). Dice lo que es.

### Interno

- El README documenta los tres huecos medidos de las primitivas de layout.
- El CSS del demo perdió 10 clases muertas y quedó cerrado con un gate que las vuelve a cazar;
  `.scr`, `.scr__head` y `.scr__actions` pasaron a `KapiStack` y `KapiCluster` en sus 17 call sites.
- `chartFrame` ya no recibe `block="kapi-barchart"` sino la tabla de slots del gráfico y sus
  `classNames`, y dibuja con `slot()`. El tipo `KapiChartBlock` se fue; no se exportaba.

## 0.27.0

Cola de la 0.26.0. Esa versión borró los alias buscando la marca `@deprecated`, y eso dejó afuera
una población que la búsqueda no veía: **los alias descritos sólo en prosa del JSDoc**. Apareció
sola, porque `KapiSelect.label` era uno y lo encontré de casualidad al romperlo. Entonces busqué el
resto a propósito.

### Quitado (rompe)

**`align` ya no acepta `"left"` ni `"right"`.** Eran alias de `"start"` y `"end"` y se mapeaban en
`columnAlign`. Afecta a `KapiTableColumn.align`, a las celdas de `KapiSheet` y al pie de
`KapiTable`. La forma lógica es la única: `start` y `end` siguen la dirección del texto, así que en
RTL `end` es la izquierda. Migración: `align: "right"` → `align: "end"`, `align: "left"` →
`align: "start"`.

**`KapiTableStickySide` NO cambia:** sigue siendo `"left" | "right"`. Fijar una columna a un borde
es físico de verdad, no una forma vieja de decir `start`/`end`.

De paso se fueron dos cosas que ya no hacían nada:

- **Las clases `is-align-left` y `is-align-right`.** `tableCells` las emitía como «las viejas» y
  **ningún CSS las definía**: se escribían en el DOM y no pintaban nada. Peso muerto, verificado con
  `rg 'is-align-(left|right)' src --glob '*.css'`, que no devuelve nada.
- **`columnAlign`** (interno), que al sacarle el alias quedaba como la identidad.

### Corregido

**Siete JSDoc que mentían.** Nombraban valores que la 0.26.0 había borrado, así que la
documentación de la prop describía una API que ya no existe:

- `status`: `KapiInput`, `KapiTextarea`, `KapiField`, `KapiInputGroup`, `KapiAutocomplete` y
  `KapiNumberStepper` seguían diciendo «el valor `err` está deprecado». `KapiFieldStatus` es
  `"ok" | "pending"`: `err` no existe. Ahora dicen que para marcar un error va `invalid`.
- `KapiMenuButton.variant` seguía hablando de los valores viejos que mezclan color y forma
  (`tonal-primary`…). Ahora dice que el color va en `tone`.

Un JSDoc que nombra un valor inexistente es peor que no tener JSDoc: el que lo lee prueba ese valor
y el typecheck lo rechaza sin explicar por qué.

### Interno

- `toneFamilyLogic` decía «the deprecated alias `error`». `error` ya no es un alias, pero sigue
  siendo un **nombre reservado** que una familia de tonos propia no puede tomar. Se corrigió la
  descripción; `RESERVED_TONE_NAMES` no cambia.
- `DEFAULT_LABELS` de `countdownLogic` («Alias kept for existing imports») no era público y se borró.

## 0.26.0

### Quitado (rompe)

**Se borraron las 215 marcas `@deprecated`.** La librería no mantiene compatibilidad entre
versiones: hay una sola versión viva, la última. Cada una de esas marcas ya decía «se quita en 1.0»;
se quitó ahora. La cláusula de `CLAUDE.md` que mandaba conservar alias hasta 1.0 se reescribió.

Dos poblaciones muy distintas:

- **161 eran internos filtrados al barril** (`barScale`, `linePath`, `themeRootStyle`, `storageKey`…).
  Nunca fueron API pública a propósito: su JSDoc decía «Interno». Dejaron de exportarse desde los
  barriles; las definiciones siguen ahí porque las usa el código interno. Esto **encoge** la
  superficie pública, que es ganancia.
- **54 eran alias de renombre de verdad.** Esos son el breaking change, y van uno por uno abajo.

En total, **172 nombres menos** en la superficie pública fijada por `src/publicApi.test.ts`.

#### Tono y forma

| Antes                                                                                          | Ahora                                                     |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `variant` como color en `KapiAlert`, `KapiConfirm`, `kapiConfirm()`, `kapiAlertDialog()`       | `tone`                                                    |
| `KapiAlertVariant`, `KapiConfirmVariant`, `KapiAlertDialogVariant`                             | `KapiAlertTone`, `KapiConfirmTone`, `KapiAlertDialogTone` |
| `color` en `KapiAvatar` y en los ítems de `KapiAvatarGroup`                                    | `tone`                                                    |
| `KapiAvatarColor`                                                                              | `KapiAvatarTone`                                          |
| `color` en un ítem de `KapiSegmented`                                                          | `activeTone`                                              |
| `KapiSegmentedColor`                                                                           | `KapiSegmentedTone`                                       |
| `badgeTone` en `KapiCountdown`                                                                 | `badgeVariant`                                            |
| `KapiBadge`: `variant="<color>"`                                                               | `tone="<color>"`                                          |
| `KapiBadge`: `tone="solid" \| "subtle"`                                                        | `variant="solid" \| "subtle"`                             |
| `KapiBadgeVariant` / `KapiBadgeTone`                                                           | `KapiTone` / `KapiBadgeAppearance`                        |
| `KapiChatDivider`: prop `tone`                                                                 | `variant` (tipo `KapiChatDividerVariant`)                 |
| `danger: true` en ítems de `KapiMenuItem`, `KapiContextMenu` y `toolbarActions` de `KapiTable` | `tone: "danger"`                                          |

**`KapiButton` y `KapiMenuButton`: los `variant` combinados se separan en `tone` + `variant`.**

| Antes                      | Ahora                             |
| -------------------------- | --------------------------------- |
| `variant="primary"`        | `tone="primary"`                  |
| `variant="tonal"`          | `tone="primary" variant="tonal"`  |
| `variant="outline-danger"` | `tone="danger" variant="outline"` |
| `variant="tonal-success"`  | `tone="success" variant="tonal"`  |
| `variant="default"`        | (nada: es el default)             |

Los tipos `KapiButtonVariant` y `KapiLegacyButtonVariant` ya no existen.

#### El valor `error` (el rojo es `danger`)

| Antes                                     | Ahora                         |
| ----------------------------------------- | ----------------------------- |
| `kapiToast.error(…)`                      | `kapiToast.danger(…)`         |
| `kapiToast.push("error", …)`              | `kapiToast.push("danger", …)` |
| `tone: "error"` en `show()` / `update()`  | `tone: "danger"`              |
| `KapiToastItem.variant` (el campo)        | `tone`                        |
| `KapiToastVariant`                        | `KapiToastTone`               |
| `kapiAlertDialog({ variant: "error" })`   | `{ tone: "danger" }`          |
| `KapiUnsavedGuard`: `dialogProps.variant` | `dialogProps.tone`            |

#### Nombres sueltos

| Antes                                                                                                                                                    | Ahora                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `KapiTabs`: `tabs`                                                                                                                                       | `items`                                                                                     |
| `KapiTree`: `expanded` / `defaultExpanded` / `onExpandedChange`                                                                                          | `expandedIds` / `defaultExpandedIds` / `onExpandedIdsChange`                                |
| `KapiTree`: `selected` / `defaultSelected` / `onSelectedChange`                                                                                          | `selectedIds` / `defaultSelectedIds` / `onSelectedIdsChange`                                |
| `KapiWizard`: `onCancel`                                                                                                                                 | `onClose` (se llama con `"cancel"`)                                                         |
| `kapiAlert()` / `KapiAlertOptions`                                                                                                                       | `kapiAlertDialog()` / `KapiAlertDialogOptions`                                              |
| `KapiAutocomplete`: `debounceMs` / `noResultsText` / `loadingText`                                                                                       | `loadDelay` / `emptyMessage` / `loadingMessage`                                             |
| `KapiTableFilter`: `debounce`                                                                                                                            | `loadDelay`                                                                                 |
| `KapiCommandPalette`: `emptyLabel`                                                                                                                       | `emptyMessage`                                                                              |
| `KapiChatList`: `empty`                                                                                                                                  | `emptyMessage`                                                                              |
| `KapiSelect`: `noOptionsMessage`                                                                                                                         | `emptyMessage`                                                                              |
| `KapiNumberStepper` y `KapiSlider`: `wrapperClassName`                                                                                                   | `fieldClassName`                                                                            |
| `status="err"` (en `KapiField`, `KapiInput`, `KapiTextarea`, `KapiAutocomplete`, `KapiNumberStepper`, `KapiInputGroup`, `KapiPinInput`, `KapiTagInput`…) | `invalid`                                                                                   |
| `clampMenuPosition(…)`                                                                                                                                   | `placePopover({ x, y }, size, viewport, { offset: 0, flip: false, shift: "both", margin })` |

`KapiFieldStatus` pasa a ser `"ok" | "pending"`: `status` ya no expresa error, y el único flag de
error es `invalid`.

#### `KapiSelect` / `KapiDatePicker` / `KapiDateRangePicker`: `label` ya no rotula el chip

Hasta ahora, en modo chip un `label` sin `chipLabel` caía como rótulo del chip, y en los pickers
además **decidía** que el componente fuera un chip. Eran la misma regla vieja y se fueron juntas:

- `chipLabel` rotula el chip. `label` etiqueta el `KapiField`. **Cada prop hace una cosa.**
- Sin `variant`, la cara del picker la infieren `icon` y `chipLabel`, que son props que sólo tienen
  sentido en un chip. Lo explícito sigue siendo `variant="chip"` o `variant="field"`.

Migración: `<KapiDatePicker label="Fecha" />` → `<KapiDatePicker chipLabel="Fecha" />` si querías el
chip; si querías el campo, no cambia nada salvo que ahora además se envuelve en `KapiField`, que es
lo que `label` siempre dijo que hacía.

#### Componente borrado

**`KapiDropdown`** (con `KapiDropdownProps`, `KapiDropdownOption`, `KapiDropdownDrop`,
`dropdownMenuClass`, `dropdownItemClass`). El reemplazo es `KapiSelect` en variante chip:

```tsx
// antes
<KapiDropdown label="Facultad" options={[{ value: "ing", label: "Ingeniería" }]} />
// ahora
<KapiSelect variant="chip" chipLabel="Facultad" options={[{ value: "ing", label: "Ingeniería" }]} />
```

Sus props `drop` y `minWidth` ya no tenían efecto desde hacía varias versiones.

### Interno

- **El generador de `src/logic.ts` ahora formatea su salida.** Emitía líneas con el largo que le
  salía y el `format:check` del gate las rechazaba: cada regeneración dejaba `pnpm check` en rojo
  por una razón que no tenía nada que ver con el contenido, y había que acordarse de correr
  `prettier --write` encima. Un paso manual después de un comando automático se olvida.
- **El README decía «90 exports en 41 módulos» para `/logic` cuando eran 108 en 67.** Se sacó la
  cuenta a mano: el `pnpm build` la imprime en cada corrida, medida sobre `dist`, que es lo que
  importa el consumidor. Es el mismo error que ya se había corregido en este CHANGELOG con la lista
  de versiones.

## 0.25.1

### Arreglado

- **En la tira del panel plegado, el ítem activo se veía igual que los demás.** `.kapi-ctxitem--on`
  sólo cambia el color del texto: el fondo del activo lo dibuja el indicador deslizante de
  `.kapi-ctxlist`, que es un hermano. Un `KapiMiniNavItem` fuera de esa lista —que es el caso para
  el que el componente se hizo público en la 0.25.0— se quedaba sin nada, y como la píldora de la
  inicial ya pinta ese mismo color, activo e inactivo salían **idénticos**. Medido en un consumidor:
  mismo fondo y mismo color en los dos, con uno marcado activo. Ahora la píldora del activo se
  rellena (`--kapi-primary` sobre `--kapi-primary-fg`), que es el mismo salto de suave a sólido que
  ya hace `KapiBadge` entre `subtle` y `solid`.

### Interno

- **El modo mini tiene su primera captura**: la ruta `estructura/panel-mini` del catálogo. No había
  ninguna, y por ese hueco pasaron los dos defectos de la 0.24.2 y de esta versión: los tests DOM no
  los ven porque jsdom no aplica CSS, y el único panel fotografiado estaba desplegado. Es ruta
  propia y no una tarjeta más abajo de otra a propósito, porque la captura es la primera pantalla.

## 0.25.0

### Agregado

- **`KapiMiniNavItem`**: el ítem de la tira del panel plegado, que hasta ahora era interno. Dibuja
  la píldora con la inicial (o un ícono), el tooltip, el aviso en la esquina y el nombre accesible,
  y acepta `href`/`render` para ser un enlace de verdad.

  Es la otra mitad de lo que se arregló en la 0.24.2. `useKapiPanelMini` es público y le dice a la
  app que dibuje SU tira cuando el panel se pliega, pero la pieza para dibujarla estaba del lado de
  adentro, así que el consumidor la reimplementaba. Y le salía peor: en el caso medido, la píldora
  se dibujaba sólo en el ítem activo, así que el resto de la tira eran letras sueltas sin forma de
  botón. Una librería que pide algo no puede guardarse la herramienta.

## 0.24.2

### Arreglado

- **El modo mini del panel ocultaba el contenido propio de la app, que es justo para lo que existe
  `useKapiPanelMini`.** El hook es público y su JSDoc decía «para contenido propio dentro del
  panel», pero una regla de `navigation.css` le ponía `display: none` a todo hijo del panel que no
  fuera una pieza de navegación de kapi. O sea que el consumidor escribía su tira de 60px, la veía
  en el DOM y en pantalla no aparecía nada. Medido en un consumidor: tira presente, 2 chips, cada
  uno de 0×0 px. La salida es la clase **`kapi-mini-keep`** en el elemento raíz del contenido
  propio; lo que no la lleva se sigue ocultando, porque en 60px no entra un título ni un buscador.
  El JSDoc del hook ahora la nombra y trae el ejemplo completo.

## 0.24.1

### Arreglado

- **`KapiSheet` ahora avisa que la tabla sigue a la derecha, como `KapiTable`.** Dibujaba las mismas
  clases (`kapi-tablewrap`, `kapi-table2`) pero no la LÓGICA que le prende el difuminado del borde:
  `is-corta-derecha` la calcula el componente con `useTableEdges`, y `KapiSheet` no lo usaba. El
  resultado es que una tabla que desborda se cortaba a cuchillo en el píxel del borde, sin una sola
  señal de que hubiera contenido a la derecha — que es exactamente lo que ese hook se escribió para
  evitar en `KapiTable`.

  Medido en un consumidor, sobre una tabla que viene de Markdown: caja de 888px contra 1149px de
  contenido, **261px invisibles**, y el difuminado no aparecía ni al scrollear ni al redimensionar.

  `KapiSheet` pasa a usar el mismo hook, con `rightEdge: false` (no tiene columna de acciones ni
  fijas a la derecha, que son los dos casos en que `KapiTable` lo apaga porque ya hay otra sombra en
  ese borde). El `ref` del consumidor se une al interno con `useMergedRefs`, así que sigue llegando
  al contenedor con scroll.

## 0.24.0

### Cambiado (rompe)

- **Un id que no existe entre los ítems ahora es un error de compilación, en los nueve componentes
  genéricos.** Las 21 props opcionales que llevan un `Id` que ya se infiere de los ítems pasaron a
  `NoInfer<Id>`: `activeId` de `KapiRail`, `KapiPanelGroup` y `KapiContextPanel`; `value` y
  `defaultValue` de `KapiTabs`, `KapiFilterChips`, `KapiSegmented` y `KapiChecklist`; `openIds` y
  `defaultOpenIds` de `KapiAccordion`; y las ocho de `KapiTree` (`selectedIds`, `expandedIds`, sus
  dos `default*` y los cuatro alias deprecados). Los callbacks no cambian: `Id` ahí está en posición
  de salida.

  La convención ya existía —la cumplían `KapiChatList`, `KapiSteps` y `chatLogic`— y el motivo es
  que si la prop participa de la inferencia, su literal se suma como candidato de `Id`, lo ancla a
  él, y el componente acepta un id inexistente.

  **El agujero que esto cierra se midió, y era más grande de lo que parecía.** El tipado sólo
  protegía cuando el consumidor escribía el handler con el parámetro anotado a mano
  (`onChange={setView}`). Con una flecha de parámetro inferido —`onChange={(id) => …}`, la forma en
  que cualquiera escribe un handler— los nueve componentes aceptaban un id que no existe, y el error
  salía recién en el navegador: una pestaña que nunca se marca activa, un nodo que no se expande.
  Lo fija `src/components/idInference.types.test.tsx`, con 17 `@ts-expect-error` verificados en rojo
  antes del arreglo.

  **Cómo migrar, si algo deja de compilar.** El síntoma es
  `Type 'string' is not assignable to type '"a" | "b"'` en `value`, `activeId` o `selectedIds`. Hay
  dos salidas, y la que corresponde depende de de dónde sale el id:

  - El id lo manda la **app o la ruta** (es un `string` y no se puede probar en compilación que esté
    en la unión): anotá los ítems con el genérico en `string` —`const items: KapiTabItem[] = […]`—
    y `Id` vuelve a ser `string`. Es la salida explícita, y es la que usa el propio demo para una
    pestaña que es una ruta.
  - El conjunto de ids es **cerrado y lo escribís vos**: angostá el estado,
    `useState<"a" | "b">("a")`. Es el caso en el que el chequeo paga.

  Sin cambios en runtime: es un cambio de tipos. Medido en el repo, rompió 5 llamadas entre el demo
  completo y 5.354 pruebas.

## 0.23.1

### Arreglado

- **«Label in Name» (WCAG 2.5.3) en tres componentes.** axe 4.14 sacó
  `label-content-name-mismatch` de experimental, así que el gate de accesibilidad empezó a correrla
  y encontró 11 nodos en `KapiFilterChips`, `KapiSteps` y `KapiTree`. El síntoma común: **el texto
  visible de un control no formaba parte de su nombre accesible**, y eso rompe el control por voz —
  la persona dice lo que ve y el comando no engancha.

  Las tres causas eran distintas, y dos de ellas son la misma trampa: **axe compara el texto del
  DOM, no el layout**. Dos textos separados por `gap` de CSS están pegados en el DOM.

  - `KapiFilterChips`: visible `"Aprobados7"` contra nombre `"Aprobados, 7"`. Se agregó un espacio
    de texto real entre la etiqueta y el contador, y el nombre pasó a usar espacio en vez de coma.
    No mueve el layout: un nodo de sólo espacios dentro de un flex no se renderiza como ítem.
  - `KapiSteps`: visible `"IniciadoEvaluación de entradas"` contra
    `"Iniciado (Completado) Evaluación de entradas"`. Se agregó el espacio, el estado oculto pasó al
    **final** del nombre (en el medio partía la sub-cadena) y el número del paso —que se veía pero
    no se anunciaba— entró al nombre.
  - `KapiTree`: el `role="treeitem"` estaba en el `<li>`, que contiene al grupo de hijos porque es
    la única anidación válida en HTML. Así, «Tecnología» tenía por texto visible
    `"TecnologíaTecnología de SistemasTecnología Civil"`. El rol pasó al `div` de la fila y el grupo
    quedó como hermano. Es seguro acá porque la jerarquía no se deduce del anidado: la declaran
    `aria-level`, `aria-setsize` y `aria-posinset`, y el modo virtual ya dibujaba la lista entera
    plana, sin un solo `role="group"`.

- **`KapiViewport` ya no se come sus propios controles.** El marco es un flex con `overflow: hidden`
  y no tenía alto propio, así que se estiraba hasta el alto del contenido y entonces no recortaba
  nada: el contenido desbordaba al contenedor y los controles de zoom —que son `position: absolute`
  contra el marco— quedaban abajo de todo, fuera de la vista.

  Medido sobre un diagrama real de 1136px dentro de un contenedor de 416px recortado: los cuatro
  botones (`Alejar`, `Acercar`, `Ajustar`, `Pantalla completa`) estaban en el DOM, a **663px por
  debajo** del recorte. Desde afuera se ve como "el visor no hace nada". Ahora el marco lleva
  `block-size: 100%`: llena a su contenedor en vez de crecer con el contenido. Un `100%` sobre un
  padre de alto automático vuelve a resolver `auto`, así que esto no cambia nada para quien ya le
  daba el alto al propio marco.

- **`KapiCommandPalette`: el aviso de "sin resultados" salió del listbox.** Un `role="listbox"` sólo
  admite `option` y `group` como hijos, así que el `role="status"` adentro era marcado inválido
  (`aria-required-children`). El listbox se sigue dibujando vacío para que el `aria-controls` del
  campo nunca apunte a un id que no existe.

### Interno

- Dependencias de desarrollo al día: 15 paquetes más pnpm (ESLint 10.15, Vitest 5.1.1, jsdom 31,
  Vite 8.3.8, typescript-eslint 8.74, `@testing-library/jest-dom` 8, `lucide-react` 1.79, entre
  otros). **TypeScript se queda en 6.0.3**: `typescript-eslint@8.74.0` declara
  `typescript: ">=4.8.4 <6.1.0"`, así que TS 7 deja al linter sin soporte.

  El salto encontró cosas que las versiones viejas no veían, y vale anotarlas porque las tres
  parecían regresiones y ninguna lo era:

  - **jsdom 31 devuelve `""` en `getComputedStyle` de un elemento suelto** (sin insertar en el
    documento). `scrollableAxes` lee el computado, así que su test daba `{x:false,y:false}` en los
    tres casos con desborde.
  - **jsdom 31 serializa el cero con unidad**: `minmax(0, 1fr)` se lee como `minmax(0px, 1fr)`. El
    valor que escribe la librería no cambió.
  - **`@testing-library/user-event` llama a `composedPath()` por su cuenta** sobre un `FocusEvent`
    propio, así que un espía global sobre `Event.prototype` cuenta una llamada de más.

## 0.23.0

### Arreglado

- **El panel de contexto scrollea su contenido.** Un contenido más alto que el panel quedaba
  **inalcanzable**: `KapiContextSlot` recorta con `overflow: hidden` —lo necesita para el separador
  de resize y para el plegado— y nadie en la cadena scrolleaba, así que lo que no entraba se perdía
  y no había rueda ni teclado que llegara. Medido sobre un árbol de navegación real: **10.328px de
  contenido en un panel de 748px, 9.641px recortados, el 93%**. En el propio catálogo de la
  librería la ruta del shell escondía 206px así.

  `.kapi-ctxpanel` pasa a `overflow-y: auto` y su encabezado a `position: sticky`. Lo segundo no es
  cosmético: el botón de plegar vive en el encabezado y es el único modo de cerrar el panel, así
  que con un contenido largo se iba de pantalla junto con todo lo demás. El scrollbar no necesitó
  estilo nuevo, lo peina el mismo `*` que el resto del repo (`scrollbar-width: thin`, pulgar en
  píldora sobre track transparente).

  **Para quien tenga baselines propias:** las capturas de un panel cambian aunque no se mueva nada.
  Un contenedor de scroll se promueve a capa compuesta y Chromium rasteriza el texto distinto, así
  que el diff da miles de píxeles de puro antialiasing. Para distinguirlo de un movimiento real,
  comparar las dos imágenes desenfocadas: si es antialiasing, el delta se desploma.

### Cambiado

- **El resaltado de `KapiTree` arranca donde arranca el contenido, no en el borde de la fila.** La
  sangría por nivel es `padding`, así que el canal de la sangría quedaba **adentro** del color del
  nodo seleccionado y el hueco crecía con la profundidad: medido en un panel de 258px, el hueco
  coloreado a la izquierda del contenido iba de 30px en el nivel 1 a **120px en el nivel 6**, o sea
  la mitad del resaltado. Se notaba porque la fila lleva `border-radius` y anillo de foco: eso es
  forma de **chip**, y un chip que no abraza su contenido se lee como un error. Ahora el resaltado
  se pinta en un pseudo-elemento que empieza después de la sangría, así que el chip queda idéntico
  en todos los niveles —medido: 30px de hueco en los tres niveles del demo, antes 30/48/66— y sólo
  cambia de posición. El anillo de foco se movió con él, por el mismo motivo.

  **El área de click NO cambia: la fila sigue siendo clickeable de punta a punta**, incluido el
  canal de la sangría. Sangrar con `margin` habría arreglado el visual en una línea y achicado el
  destino justo donde ya es más chico —un árbol hondo en un panel angosto—, que es lo que gatea
  WCAG 2.5.8.

  Es un cambio **visible** en cualquier árbol con más de un nivel. Lo que se ve distinto es el ancho
  del resaltado de los nodos anidados; nada de la API cambia.

## 0.22.0

### Agregado

- **`brandTheme.radii`: la marca declara su forma, no sólo sus colores.** Una identidad no es sólo
  una paleta: los controles en píldora (`999px`) y las tarjetas de `22px` del Portal UCU son tan
  suyos como su azul. Hasta ahora eso no entraba por `brandTheme` y la única API de radios era
  `setRadii`, que es la preferencia de **la persona** y se persiste en `localStorage`: usarla para
  la marca es escribir en el casillero de otro. `radii` va **arriba** del objeto y no dentro de
  `light`/`dark`, porque la forma no cambia con el esquema —una píldora es una píldora en los dos—
  y repetirla invitaría a que se desincronice. La preferencia de la persona le **gana** a la marca:
  si alguien eligió esquinas rectas, la marca no se las vuelve a redondear. Sin declararla no se
  emite ningún token de radio, así que nada cambia para quien no la usa.
- **`brandTheme.fontHeading`: la segunda familia de la identidad.** Lo normal en una identidad
  impresa son dos tipografías, una de titulares y otra de texto; `brandTheme.font` era una sola
  ranura que hereda a todo. Ahora `fontHeading` emite `--kapi-font-heading`, que leen los `h1`–`h6`
  de adentro de la raíz **incluidos los que escribe la app**: la marca es una sola para la
  pantalla, no sólo para los componentes de la librería. El token cae por defecto en
  `var(--kapi-font)`, así que sin declararla no cambia nada. Si la persona eligió su propia fuente,
  la marca pierde las **dos**: elegir familia suele ser una decisión de accesibilidad y dejarle los
  titulares a la marca la dejaría a medias.

  La regla **sólo existe si la marca declaró titulares**, que es lo que marca `data-heading-font` en
  la raíz. Hace falta así porque una regla que apunta al titular le gana a un valor **heredado**
  aunque esté en `:where()`: medido, un `<h2>` dentro de un `.doc { font-family: Georgia }` perdía
  la Georgia mientras el `<p>` hermano la conservaba. O sea que «sin declararla nada cambia» era
  falso para cualquier app que le ponga la fuente a un contenedor y confíe en la herencia. Sin el
  atributo no hay regla y los titulares heredan como siempre. Y va con **especificidad cero** para
  que una regla del host también le gane: una raíz embebida existe para no pisar a la página que la
  aloja.

- **`KapiButton endIcon`: ícono a la derecha.** `icon` dibuja a la izquierda y no había otra
  ranura, así que un `Ingresar →` —el botón de la tarjeta de producto de un launcher— había que
  armarlo metiendo el ícono dentro de `children`. Se llama `endIcon` porque es el nombre que ya usa
  `KapiInput` para lo mismo; `icon` se queda igual, renombrarlo rompería a todos sin ganancia.
  Con `loading`, los dos íconos viajan dentro del contenido que conserva el ancho del botón.

### Corregido

- **Una raíz `fullscreen` ahora apila en columna, y sus hijos ocupan todo el ancho.** `.kapi` es
  una fila flex —la necesita `KapiShell`, que dibuja el riel al lado del contenido—, así que una
  app que ocupa la ventana y arma su propio layout veía a cada hijo medirse por su contenido.
  Medido en una app real antes del arreglo: **749px de una ventana de 1360**, sin nada en el JSDoc
  que lo anticipara y con un síntoma que no señala a la raíz. `KapiRoot fullscreen` suma la clase
  **`kapi--app`** con `flex-direction: column`; `KapiShell` y la raíz embebida no cambian. La marca
  hace falta porque las dos raíces emitían la misma clase `kapi` y no había cómo distinguirlas.
  Se descartó estirar al hijo único (`> :only-child`): `KapiToastContainer` y `KapiDialogHost` se
  portalean **dentro** de la raíz, así que montar un toast lo volvía uno de varios y el arreglo se
  apagaba solo.

### Documentación

- **Una isla con otro esquema va con una raíz ANIDADA, no pisando tokens.** Pisar `--kapi-card`,
  `--kapi-ink` y `--kapi-line` en un subárbol —una tarjeta oscura sobre un hero, dentro de una
  pantalla clara— deja **ilegibles** las etiquetas de los campos: usan `--kapi-ink-2`, un token
  **derivado** que se calcula una sola vez por raíz y se queda con el valor del esquema de afuera.
  El camino equivocado compila, pasa los tipos, renderiza y se ve roto; nada avisa. Lo correcto es
  `<KapiRoot theme="dark" brandTheme={…}>` anidada. Queda escrito en el JSDoc de `brandTheme`.

## 0.21.0

### Agregado

- **`@kapiuara/ui/prose.css`: la capa de documento.** Estiliza un bloque de Markdown ya renderizado
  —elementos desnudos: `<h2>`, `<p>`, `<ul>`, `<table>`— con la medida, el interlineado y el ritmo
  vertical de un documento. Se aplica con la clase `kapi-prose`. Salió de la primera app real: la
  librería tenía las PIEZAS de documentación (`KapiCodeBlock`, `KapiDiff`) pero nada que ordenara un
  documento entero, así que cada app que renderiza Markdown reinventaba lo mismo. Medido en la wiki
  antes de esta hoja: `line-height: normal` (≈1.2), líneas de 108 caracteres y 8 de 9 párrafos con
  margen 0; después, 68ch, 1.65 y cero párrafos sin ritmo. **`KapiText` no sirve para esto, y está
  bien que no sirva:** fija sólo `margin: 0` y hereda tamaño, color y peso como un `<span>`, que es
  lo que permite meterlo dentro de cualquier cosa; una primitiva que hereda y una capa que impone
  ritmo son dos trabajos distintos. **Usa una escala de lectura propia:** los `--kapi-fs-*` son una
  escala de UI densa (`--kapi-fs-body` es 13.5px), correcta para chrome y chica para leer, así que
  la prosa arranca en `1rem` sobre la base del navegador. La medida (`--kapi-prose-measure`, 68ch) y
  el interlineado (`--kapi-prose-lh`, 1.65) se pisan con variables, sin pelear selectores. Es
  **opt-in** como `host.css`: una app de UI densa no la importa y no paga sus bytes — verificado con
  448 pruebas visuales y de accesibilidad en verde sin mover una sola baseline. Ojo al componer: en
  un bloque de prosa conviene emitir elementos desnudos, porque `KapiTitle` deriva un `size` del
  `level` cuyo modificador (0,3,0) le gana a la capa (0,2,1) y deja el título en la escala de UI.

### Cambiado

- **Ningún `:hover` de la librería desplaza.** Se sacaron los cuatro lifts que quedaban: el
  `translateY(-1px)` de `.kapi-btn` y `.kapi-fab`, y el `translateY(-2px)` de
  `.kapi-card--interactive` y `.kapi-accesscard`. El hover cambia color, borde o sombra; la posición
  no se mueve. El micro-press de `:active` se queda: pasa sólo mientras el botón está apretado,
  confirma el click y no puede mover el elemento bajo un puntero que ya está quieto.

  La prueba de que el default estaba mal es que **tres componentes lo cancelaban a mano** con
  `transform: none` —`KapiInputGroup`, el `más` de `KapiRail` y el compositor del chat— y el del chat
  tenía además un test fijando ese override. Un default que sus propios consumidores apagan no es un
  default. Los tres opt-out se borraron y en su lugar hay **un** gate en `motionLifts.test.ts`: si un
  `:hover` vuelve a desplazar, falla nombrando el selector. Verificado mutando. De paso salieron 8
  líneas muertas de las dos listas del gate de movimiento, que apagaban lifts que ya no existen.

- **`KapiCard interactive` ya no se levanta en hover.** Hacía `translateY(-2px)` más sombra; ahora
  cambia sólo la elevación. Mover físicamente un elemento bajo el puntero cuesta tres cosas
  concretas: el elemento se corre DEBAJO del cursor, así que cerca del borde el hover entra y sale
  solo y parpadea; en una grilla de tarjetas el ojo lee el salto como que algo cambió de lugar, no
  como que algo respondió; y es movimiento no funcional, que es justo lo que `data-motion="reduced"`
  existe para apagar. El cambio de sombra dice lo mismo sin desplazar nada. Los botones y el FAB
  mantienen su lift de 1px.
- **Los enlaces de `KapiToc` cumplen el objetivo mínimo de WCAG 2.5.8.** Medían **18px** contra los
  24 que pide el criterio: `--kapi-fs-caption` (11.5px) con `line-height: normal` y 2px de padding
  vertical. Ahora `--kapi-fs-sm` con interlineado explícito y 4px, que da ~26px. El encabezado del
  índice también pasa a `sm`. Mueve una baseline visual (`fundamentos/documentacion`).

### Interno

- `scripts/host-css.mjs` pasa a `scripts/standalone-css.mjs` y copia la lista de hojas opt-in en vez
  de una sola.
- **El gate de 2.5.8 ahora mide geometría, además de correr axe.** La regla `target-size` de axe
  aplica las excepciones del criterio —entre ellas la de los enlaces dentro de un bloque de texto— y
  por eso daba VERDE con los enlaces del índice en 18px. Verificado mutando: con el defecto puesto,
  el test de axe de esa misma ruta pasa y el nuevo falla nombrando cada enlace y su medida. Además,
  el gate muestreaba 1 de cada 6 rutas de componente y la del índice nunca caía; ahora hay una lista
  de rutas que no dependen del muestreo. El defecto lo encontró una app real, no el gate.
- Las entradas CSS que `attw` no puede juzgar ahora se derivan del `exports` en vez de
  estar escritas a mano: agregar `./host.css` había dejado `check:package` en rojo, y ese gate corre
  sólo en el CI, así que el síntoma aparecía recién al cortar el release.

## 0.20.0

### Agregado

- **`KapiRoot` acepta `fullscreen`.** La raíz ocupa la ventana (`100dvh`, recorta, pinta el fondo)
  en vez de medir lo que su contenido. `KapiRoot` siempre agregaba `kapi--embed`, cuya regla
  `.kapi.kapi--embed` lleva especificidad 0,2,0 **a propósito** para ganarle a `.kapi` sin depender
  del orden de las hojas — y no había forma de desactivarla. Una app que ES la página entera pero
  arma su propio layout no tenía salida: `KapiShell` es la única raíz de pantalla completa, y su
  panel y su contenido son hermanos de una fila flex, así que **no puede dar una cabecera de ancho
  completo por encima del panel**, que es el layout de cualquier wiki, documentación o panel de
  administración. Quedaba empatarle la especificidad a mano desde la app. Salió de construir la
  primera app real sobre la librería. El default no cambia: sin la prop, `KapiRoot` sigue embebiendo.

- **`@kapiuara/ui/host.css`: el reset del host, como entrada opt-in.** `KapiShell` monta una raíz de
  `100dvh` y el `margin: 8px` que el navegador le pone al `<body>` por defecto la empuja 16px fuera
  de la ventana: el documento entero scrollea y se ve un reborde alrededor de la app, con una barra
  de scroll que no corresponde a ningún contenido. Lo sufría **toda** app que consume la librería, y
  hasta ahora cada una copiaba el mismo bloque de CSS desde el README. Ahora es un import.
  **Sigue siendo opt-in, no entra en `styles.css`:** una app que monta la librería como isla dentro
  de otra página recibiría un pisotón al margen de su host, que es exactamente lo que la decisión de
  no escribir fuera de `.kapi` existe para evitar (ver «Sin `@layer`»). La hoja hace una sola cosa:
  `margin: 0` en `html`/`body`, y `height: 100%` en `html`, `body` y `body > #root`.

## 0.19.0

### Cambiado

- **El color de marca pasa de 238,7° a 252°** (`#5457e0` → `#6c4fdf` en claro, `#8487f2` → `#967ff2`
  en oscuro). **Cambia la cara de todo lo que use la librería**, así que es lo único de peso de esta
  versión. El tono viejo era el mismo decimal que el `indigo-500` de Tailwind, pero el motivo del
  cambio no es parecerse a algo: 238,7° dejaba al primario FUERA de su propia familia —los neutros
  (bg 253,3°, ink 251,1°) y las 68 sombras violetas viven en 245–253°— y a sólo 32° de
  `--kapi-info` (206,8°), el par más cercano de la paleta y el que más se cruza en pantalla. A 252°
  queda en el centro de su familia y la separación con `info` sube a 45°. La luz se resolvió para
  que el contraste quede igual que antes (5,50 blanco sobre el primario, 4,96 sobre el fondo); en
  oscuro manda otra restricción, la banda de L OKLab de la paleta de series, así que ahí se igualó
  la L del valor anterior y el contraste queda en 5,31. La rampa secuencial (`--kapi-seq-*`) se
  rotó al mismo tono, porque tenía el primario escrito literal. 215 baselines regeneradas, con el
  gate de contraste de axe en verde sobre todas las rutas y los dos temas.

### Agregado

- **`getRowKey` en `KapiTable` y `KapiDataTable`**, la salida de escape de `keyField`. `keyField` se
  tipa con un condicional sobre `T`, así que un **wrapper genérico** —lo primero que hace cualquier
  app para fijar sus defaults— no podía pasarlo: con `T` sin resolver TypeScript rechaza hasta un
  `keyof T & string`, y el componente quedaba inenvolvible. `getRowKey: (row, index) => string |
number` no depende de ningún condicional, atraviesa el wrapper, y además cubre el caso de una fila
  cuyo id es opcional o `null`, donde `keyField` colapsa a `never` (con razón: una clave vacía mezcla
  la selección, la expansión y las keys de React). Gana sobre `keyField` cuando están los dos. **La
  salida es de tipos, no de seguridad:** el aviso de desarrollo por claves repetidas o vacías mide
  las claves que la tabla usa de verdad, vengan de donde vengan.

## 0.18.0

### Agregado

- **`KapiViewport` y `KapiImageViewer`: un solo motor de zoom.** `KapiViewport` es el marco con
  rueda, doble clic, pellizco, arrastre, ajustar y pantalla completa; `KapiImageViewer` es la
  galería encima (navegar, contador, pie). Toda la matemática vive en `viewportLogic.ts`, pura y
  testeada. Dos decisiones que no se ven en el código:
  - **La rueda usa el MISMO motor de pasos que los botones** (`nextWheelZoom`, el que ya existía),
    no un factor continuo propio: si no, un gesto de trackpad y tres clics en `+` dejarían escalas
    distintas y «Ajustar» volvería a un lugar que no coincide con ninguna.
  - **Acercar deja quieto el punto bajo el cursor.** Sin eso el contenido crece desde el centro y lo
    que la persona estaba mirando se le va de la pantalla. El contenido más chico que el marco **no
    se arrastra**: queda centrado, para que una imagen chica no se pueda sacar de la vista.

- **`KapiScatterChart`: la forma que faltaba, dispersión.** Es una **forma nueva y no una prop**
  de otra, y el motivo es el dato: todas las demás llevan un eje categórico (`categories`) y una
  serie de valores contra él; acá cada punto tiene **dos números** y no hay categorías.
  - **Su eje NO arranca en cero, y eso no es un descuido ni duplica `barScale`.** El eje de una
    barra _tiene_ que empezar en cero porque el largo de la barra ES el valor y truncarlo miente
    sobre las proporciones; el de una dispersión es una **ventana** sobre los datos, y forzarlo a
    cero aplastaría la nube contra una esquina cuando los valores están lejos del origen (sueldos,
    años). Son dos reglas distintas sobre el mismo problema.
  - Los puntos son **HTML posicionado en porcentajes**, no círculos de un SVG estirado: dentro de
    un `viewBox` con `preserveAspectRatio="none"` un círculo sale ovalado, y acá el círculo es todo
    el gráfico. Semitransparentes, porque opacos esconderían cuántos puntos hay superpuestos.
  - La vista de tabla trae **una fila por punto con sus dos coordenadas**. Para eso el marco de
    gráficos acepta ahora `tableRows`: su modelo categoría × serie tendría que tirar una de las dos.
- **`KapiCountdown` acepta `now`, y con eso se arregla una baseline que se movía sola.** El demo
  armaba los tres estados con `Date.now()` al montar y el componente leía el reloj por dentro con
  un tick de un segundo, así que la captura de esa pantalla fotografiaba **un número distinto de
  segundos en cada corrida** (medido: 374 píxeles cambiando en la caja de los dígitos, en una vista
  que nadie había tocado). Eran dos convenciones del repo rotas a la vez: los datos del demo son
  deterministas, y un componente con tiempo relativo acepta `now` para tests y capturas. Con `now`
  el tick además **no se arma**: un intervalo que re-renderiza cada segundo sin cambiar nada de lo
  que se ve es trabajo puro.

- **`KapiShortcutsHelp`: la ayuda «?» que lista los atajos.** `useHotkey` acepta ahora
  `description` y `group`, y con eso el atajo entra en un registro que la ayuda dibuja sola. **Sin
  `description` el atajo sigue funcionando pero NO se lista**, porque una tecla sin explicación no
  ayuda a nadie; y un atajo apagado (`enabled: false`) deja de listarse, porque prometería una
  tecla que no hace nada. El registro es un **singleton de módulo y no un contexto**, a propósito:
  `useHotkey` ya escucha en `window`, así que el conjunto de atajos activos ya es global y un
  provider daría la ilusión de que se puede acotar por subárbol cuando el `keydown` no se acota.
  `mod` se dibuja `⌘` o `Ctrl` según la plataforma.
- **`KapiTimeline`: `href`, `icon` y `marker` por ítem.** `href` hace link **sólo el texto**: la
  fecha queda afuera a propósito, porque es contexto y no destino, y adentro haría que el lector
  anuncie «texto fecha, enlace». Usa `KapiAnchor`, así que hereda `newTab` con su aviso y `render`
  para el `<Link>` del router. `icon` va dentro del punto y `marker` lo reemplaza entero.
- **`KapiFileUpload`: pegar del portapapeles (`paste`) y progreso por archivo (`progress`).**
  Pegar es soltar por otro camino: **comparte el filtro de `accept` y el mismo `mergeFiles`**, para
  que las tres puertas (elegir, arrastrar, pegar) no puedan divergir en qué aceptan. `progress` es
  una **función y no un mapa por nombre** porque la lista admite dos archivos con el mismo nombre y
  un mapa se los pisaría; devolver `undefined` para un archivo es no mostrarle barra, y cada barra
  se nombra con su archivo, porque tres barras llamadas «Subiendo» no dicen cuál es cuál.

- **`KapiTooltip`: por id (`target`), `multiline`, `disabled`, `openDelay` y `opened`.** Lo que
  faltaba para migrar los ~50 `UncontrolledTooltip target={id}` de los fronts Bootstrap. **`target`
  no es azúcar: `UncontrolledTooltip` NO envuelve a su disparador**, así que envolverlo cambiaría
  el layout en cada uno de esos 50 lugares. Con `target` el componente le cuelga los eventos y el
  `aria-describedby` al elemento del id y **los limpia al desmontar o al cambiar de id**, dejando
  el atributo como estaba (un `aria-describedby` que apunta a una burbuja que ya no existe es peor
  que ninguno). El tipo obliga a elegir una de las dos formas: `children` o `target`, nunca las
  dos. `label` pasa de `string` a `ReactNode`. `disabled` además **no deja el `aria-describedby`**
  puesto, porque describir una burbuja que nunca se ve es mentirle al lector de pantalla.

- **`KapiSpinner`: el indicador de carga que faltaba en el medio.** Había dos extremos y nada
  entre ellos: `.kapi-spinner` era **sólo una clase** —cada pantalla escribía el `<span>` a mano y
  casi siempre sin anunciar nada— y `KapiLoading` es un **overlay** que tapa la pantalla entera.
  No trae CSS propio: usa las clases que la hoja base ya dibuja, así que el gate de movimiento lo
  sigue tratando como loop de carga. **Y armarlo destapó dos defectos de accesibilidad del patrón
  que se venía copiando a mano:** `role="status"` NO toma su nombre del contenido (no es un rol
  «name from content»), así que lo que se anuncia es el texto de adentro y por eso va un
  `.kapi-sr-only`; y `aria-busy="true"` sobre una región viva le dice al lector que **espere** a
  que termine de cambiar antes de anunciar, o sea que suprimiría justo el anuncio — `aria-busy` va
  en la zona que carga, no en el indicador. `decorative` lo saca del árbol cuando el estado ya lo
  anuncia otra cosa.
- **Tres hooks que cada app venía escribiendo a mano: `useDisclosure`, `useDebouncedValue` y
  `useElementSize`.** `useDisclosure` da `[abierto, { open, close, toggle }]` con handlers de
  identidad **estable** y avisos `onOpen`/`onClose` que suenan **sólo cuando el estado cambia de
  verdad**. `useDebouncedValue` publica el último valor que se quedó quieto, con `leading` y
  `cancel`, y cancela al desmontar. `useElementSize` observa el elemento (no la ventana, que no se
  entera cuando el que cambia es un panel) y **no re-renderiza si el tamaño no cambió**, porque el
  observador también avisa cuando el elemento sólo se movió.

- **`bindField`: puente entre `getInputProps` y los controles de Kapi.** Un front que ya usa
  `@mantine/form` (147 `getInputProps` sólo en sistema_ticket) no tiene que reescribir su
  validación para pasar sus controles a Kapi. **Medido antes de construirlo, y la premisa del
  plan era falsa a medias:** el `onChange` que devuelve `getInputProps` ya absorbe tanto un
  evento del DOM como un valor pelado —por eso el mismo spread anda en el `TextInput` y en el
  `Checkbox` de la propia Mantine—, así que en runtime el spread pelado **ya funcionaba**. Lo
  que sí rompe, y es lo que el helper cierra, son los tipos (el `onChange` de la librería no
  tiene la firma del control de destino), `value` y `defaultValue` llegando juntos desde el modo
  no controlado, y las claves de más de `enhanceGetInputProps` que ponen `tsc` en rojo al
  spreadearlas. Tres modos (`event` por default, `value`, `checked`) con tipos
  `KapiFieldSource`, `KapiFieldMode`, `KapiEventFieldProps`, `KapiValueFieldProps` y
  `KapiCheckedFieldProps`; el modo equivocado **no compila**, verificado mutando.
  `react-hook-form` sigue siendo la ruta oficial para código nuevo.

- **`KapiSteps` acepta `onSelect(id)`, y un paso acepta `disabled`.** Hasta ahora el circuito era
  de solo lectura: se veía el estado de un trámite y no se podía saltar a un paso. Medido en
  `portal`, el `Stepper` de Mantine quedaba sin equivalente en 3 call sites, y `KapiWizard` no
  servía porque es el **flujo** —dibuja el contenido de cada paso y controla el avance—, no el
  indicador.
- **Sin `onSelect` el markup no cambia**, y hay un test de control que lo fija: el componente
  sigue siendo de solo lectura por defecto, así que ningún consumidor actual ve un cambio de
  foco, de markup ni de estilo. Con la prop, cada paso se envuelve en un `<button>` que **toma**
  el layout flex del `<li>` en vez de agregarse encima.
- `disabled` en un paso lo deja sin apretar. Es un `<button disabled>` de verdad, así que el
  teclado lo saltea sin lógica propia.
- **Override por partes en `KapiAlert`, `KapiEmpty`, `KapiCountdown` y `KapiAvatarGroup`.** Los
  cuatro aceptan `classNames` y emiten `data-slot` estable en cada parte, con sus tipos
  `KapiAlertClassNames`, `KapiEmptyClassNames`, `KapiCountdownClassNames` y
  `KapiAvatarGroupClassNames`. Ninguna clase interna cambió: las partes sólo se declaran.
  - `alert`: `root` · `icon` · `body` · `title` · `message` · `close`
  - `empty`: `root` · `icon` · `title` · `description` · `action`
  - `countdown`: `root` · `prefix` · `time`
  - `avatarGroup`: `root` · `item` · `more`
- El catálogo pasa de 11 a 15 componentes y la lista de bloques pendientes baja de 91 a 87. Esa
  lista **sólo puede achicarse**: el gate falla también si una entrada vieja dejó de ser cierta.

### Corregido

- **El nombre accesible de un paso apretable se componía pegado.** Al envolver el contenido en un
  botón, las tres partes (label, estado oculto, descripción) se fusionan en **un** nombre, y el
  algoritmo **recorta cada nodo y los concatena sin separador**: medido, el botón se llamaba
  `«Iniciado(Completado)Mesa de entradas»`. Agregar un espacio adentro del span no arregla nada,
  porque es justo lo que se recorta. Se compone con `aria-labelledby`, que une los nombres de los
  elementos referenciados **con un espacio**.

### Cambiado

- `KapiStepsProps` omite el `onSelect` nativo de `OlHTMLAttributes`. React ya declara uno para el
  evento `select` del DOM y sin omitirlo el parámetro del handler llegaba como
  `string | SyntheticEvent`, imposible de usar sin castear. Un evento `select` sobre un `<ol>` no
  significa nada, así que no se pierde nada; queda anotado porque es un cambio del tipo.
- **`KapiAvatarGroupProps` omite `role`.** La raíz siempre fue `role="group"`, pero el `{...rest}`
  iba último y un `role` del consumidor lo pisaba. Al pasar el spread adelante —la convención de
  passthrough del repo, para que rol, ARIA y handlers propios no se pisen— ese `role` se
  descartaría en silencio; omitirlo del tipo lo vuelve un error de compilación. Mismo trato que
  `KapiAlert`, que ya omitía el suyo.

### Notas

- `avatarGroup.more` se declara **sin clase propia** (`null`). Lo encontró el gate al exigir que
  cada clase del catálogo exista en algún CSS: `.kapi-avatargroup__more` no aparece en **ningún**
  CSS del paquete, el "+N" se distingue por el `tone="neutral"` de su avatar. La clase se sigue
  emitiendo por si alguna app la apunta desde afuera, y la parte queda direccionable por
  `data-slot="avatar-group-more"` y por `classNames.more`.
- **Límite conocido y ahora declarado: las reglas `[dir]` de la base no están scopeadas a `.kapi`.**
  `[dir="rtl"]` y `[dir="ltr"]` declaran `--kapi-inline-sign` en cualquier elemento con `dir` de la
  página host y, desde un `<html dir>`, se hereda a todo el documento del consumidor. No cambia nada
  visible —una custom property no pinta— y **las reglas no se tocaron en esta versión**: lo que entra
  es la documentación del límite y dos gates.
  Se intentó cerrarlo y se revirtió, porque el arreglo era peor que la fuga: con `:where([dir]) .kapi`
  más `.kapi[dir]`, dos ancestros de `dir` distinto empatan en especificidad y gana el bloque que va
  segundo en vez del más cercano, así que una isla RTL dentro de un host LTR quedaba con el signo
  invertido (flechas y `translateX` al revés). La herencia, que es lo que hace la versión sin scope,
  es lo único que toma el `dir` más cercano. Cerrarlo de verdad necesita `:dir()` —que el build baja a
  una lista de `:lang()`, que mira el idioma— o que `KapiRoot` escriba el `dir` ya resuelto en la raíz.
  Lo que sí queda: `tokensSource.test.ts` falla si aparece una fuga **nueva** en la base (estas dos
  están declaradas con su motivo, y el gate también falla si alguna deja de existir), y
  `visual/rtl.spec.ts` mide el signo en nueve casos en Chromium real, los dos de doble ancestro
  incluidos, porque **jsdom no aplica CSS** y una regla de cascada es justo lo que un test DOM no ve.

## 0.17.0

### `@kapiuara/ui/logic`: la librería sin React

- **Entrada nueva**: `import { isValidCuit } from "@kapiuara/ui/logic"`. **90 exports en 41
  módulos**, y el árbol de lo que alcanzan no tiene un solo paquete externo: anda en un script de
  Node, un backend, un worker o la suite de una app que no es de React.
- **Qué resolvía**: el dígito verificador del CUIT, el formato de moneda, el diff, el contraste
  WCAG son reglas que no cambian con el tiempo, pero usarlas obligaba a importar el barrel entero y
  con él React. Salía demasiado caro, así que cada front las reescribía.
- **El conjunto se DERIVA del grafo de imports** y `src/logic.ts` se genera
  (`node scripts/gen-logic-entry.mjs`). Escrito a mano se desincroniza en el primer
  `import { useState }` que alguien agregue a un archivo de lógica, y entonces rompe en el
  consumidor —con un error de módulo que no dice nada de esto— y no acá.
- **Dos gates, en dos niveles.** Sobre el fuente (`pnpm check`): ningún módulo exportado llega a
  React por ningún camino, y el archivo está al día con el grafo. Sobre lo **emitido** (el build):
  el mismo recorrido sobre `dist/logic.js`, porque entre el fuente y `dist` está el bundler y lo que
  el consumidor importa es `dist`. Verificado mutando: React directo y React a dos saltos, los dos
  en rojo.
- Nada se duplica: `/logic` reexporta las MISMAS funciones que `@kapiuara/ui`.

### `useAsyncResource`: cargar un dato sin carreras

- **`useAsyncResource(fetcher, deps, options?)`** — `AbortSignal` por pedido, estados
  `data`/`error`/`loading`, `reload()`, `enabled` y `keepPreviousData`.
- **Lo único que importa de verdad acá**: si cambiás de id y la respuesta del id VIEJO llega
  después que la del nuevo, un `useEffect` escrito a mano deja el dato equivocado en pantalla. Ese
  caso tiene su test, que fuerza ese orden exacto; mutando la protección, cae.
- **No es un motor nuevo.** Por debajo es el mismo `useAsyncLoader` que usan `KapiSelect`,
  `KapiAutocomplete` y `KapiFacetedSearch`. Dos implementaciones de la misma carrera serían dos
  lugares donde arreglar el mismo bug.
- Las dependencias se comparan por **identidad** (`Object.is`), igual que `useEffect`, y NO
  serializando: un `Date`, un `Map` o una referencia circular no sobreviven a `JSON.stringify`, y
  dos objetos distintos con los mismos campos darían la misma cadena, con lo que un cambio real no
  dispararía la carga. `fetcher` no participa de las dependencias, así que puede ir inline sin
  `useCallback`.

### Cinco piezas para documentación y contenido

Las que faltaban para que el front de una wiki se arme con la librería. Las cinco sin
dependencias nuevas: la regla de cero deps de runtime vale también acá.

- **`KapiDiff`** — diferencias entre dos textos, lado a lado o unificadas. El motor es un **Myers
  propio** (`diffLines`, `diffHunks`, `diffRows`, exportadas). Por qué Myers y no la tabla de
  programación dinámica: la tabla es O(n·m) en MEMORIA SIEMPRE, o sea 25 millones de celdas para
  dos archivos de 5.000 líneas aunque sean casi iguales; Myers tarda O((n+m)·D) con D = cantidad
  de diferencias, y con dos versiones parecidas de un documento sale casi lineal. Lo que **no** es
  lineal es la memoria del camino: guardar el frente de ondas de cada paso cuesta O(D²) —medido,
  595 MB y 1,5 s con 4.000 diferencias—, así que pasadas **1.000 diferencias** devuelve el diff
  trivial, que es correcto aunque no mínimo, en vez de colgar la pestaña. Muestra 3 líneas de
  contexto por defecto y resume el resto, al principio Y al final (`context={Infinity}` muestra
  todo).
- **`KapiToc`** — índice de la página con seguimiento del scroll. **Un solo juego de listeners**
  vía `onViewportChange`, no un `IntersectionObserver` por título: con cuarenta títulos serían
  cuarenta observers y además habría que desempatar a mano. Los tres bordes que se sienten rotos
  cuando faltan están en la lógica pura: arriba gana el primero, al fondo gana el último aunque no
  haya llegado al tope, y un scroll exacto sobre un título lo marca a él y no al anterior.
- **`KapiHighlight`** — resalta las apariciones de una consulta con `<mark>`, que es lo que un
  lector de pantalla puede anunciar. La consulta se compara **literalmente, nunca como expresión
  regular**: en una caja de búsqueda se escribe `(` todo el tiempo, y armar un `RegExp` con eso o
  tira `SyntaxError` o matchea otra cosa.
- **`KapiCodeBlock`** — bloque de código con botón de copiar. **Lo que se copia es `code`, no lo
  que se ve**: si la app inyecta su resaltado por `children`, el portapapeles recibe igual el texto
  limpio. El resaltado lo pone la app a propósito —un highlighter adentro sería una dependencia—.
  Y el botón confirma sólo si copió de verdad, porque usa `KapiCopyButton`.
- **`KapiPropsForm`** — formulario generado desde un esquema: el diálogo de "insertar bloque", la
  configuración de un plugin, cualquier formulario que no se conoce al compilar. El esquema puede
  cambiar en vivo y los valores se acomodan solos (`reconcilePropsFormValues`): sin eso, cambiar de
  bloque manda campos del anterior. Un número sin elegir es `null` y no `0`, porque "sin elegir" y
  "eligió el cero" son cosas distintas. `required` **marca, no valida**: quién decide si se puede
  guardar es la app, con `missingPropsFormFields`.

Se componen juntas en el demo, en Fundamentos · "Documentación".

### Familias de tono donde el color es de cada ítem

- **Seis componentes más aceptan una familia propia de la app** en `tone`: `KapiTimeline` (por
  punto), `KapiSegmented` (por opción, en `tone` y en `activeTone`), `KapiAvatar` y
  `KapiAvatarGroup` (por persona), `KapiAccessCard` y `KapiNavBadge`. Con los que ya iban son
  **18**, y la lista del README ya no se mantiene a mano: la fija un gate contra el código.
- **Qué lo destrabó**: estos componentes no tienen UN tono, tienen uno por ítem de una lista, y el
  resolver era un hook, que no se puede llamar dentro de un `map`. Ahora la decisión es pura
  (`resolveToneLook`) y el hook sólo la envuelve, así un componente pide el resolver una vez y lo
  usa por ítem. Cada punto, opción o persona lleva **su** familia, no la del primero, y un nombre
  sin registrar avisa **una vez por nombre**, no una por ítem.
- **Ensanchamiento de tipos** (no es un renombre, así que la política de alias no lo cubre):
  `KapiAccessCardTone`, `KapiAvatarTone` (lo usan `KapiAvatar` y los ítems de
  `KapiAvatarGroup`) y el `tone` de `KapiNavBadge`, `KapiTimelineItem` y `KapiSegmentedItem` ahora incluyen `KapiFamilyTone`. Pasar valores sigue
  igual; un `switch` exhaustivo sobre esos tipos en el consumidor deja de serlo.
- **`auto` pasa a ser un nombre reservado**: es el color por nombre de `KapiAvatar`, así que una
  familia llamada `auto` nunca se podría leer ahí. Registrarla ahora se rechaza con el motivo, en
  vez de funcionar a medias. Si una app tenía una familia `auto`, hay que renombrarla.
- **Tres `tone` que NO aceptan familias, y es definitivo**: `KapiConfirm` (el tono elige ícono y
  texto del botón de confirmar, no sólo color), los ítems de menú (`is-danger` es la acción
  destructiva, no un color de marca) y `KapiChatDivider` (su `tone` es un alias deprecado de
  `variant`: `day` / `unread`). Queda fijado por tipos, con el motivo al lado.

### `error` en los campos: el mensaje, no el booleano

- **`error?: ReactNode`** en `KapiField` y en los doce controles que se envuelven solos (`KapiInput`,
  `KapiTextarea`, `KapiSelect`, `KapiAutocomplete`, `KapiNumberStepper`, `KapiDatePicker`,
  `KapiDateRangePicker`, `KapiTagInput`, `KapiRating`, `KapiSegmented`, `KapiSlider`, `KapiChecklist`).
  Reemplaza a `help` y marca el campo inválido.
- **Por qué**: toda librería de formularios (`react-hook-form`, `@mantine/form`) entrega un mensaje.
  Antes había que traducirlo a `invalid={Boolean(e)} help={e ?? "pista"}` en cada campo, y una
  desincronización dejaba un campo rojo **sin motivo visible** sin que nada fallara. Medido en los
  fronts del ecosistema: ~55 campos con esa traducción a mano.
- **No es un motor de validación**: el DS sigue sin validar; esto es la presentación del resultado, que
  es lo que un design system sí debe poseer.
- La decisión vive en una sola función pura (`resolveFieldMessage`) y la usan el campo, el embudo
  compartido y los controles: no hay una segunda regla en ningún lado.

### `KapiPinInput`: un código en cajas, accesible por defecto

- **Qué**: el segundo factor, el código del SMS, un PIN. `length`, `type` (`numeric` |
  `alphanumeric`), `mask`, `oneTimeCode`, `onComplete`, y el contrato de campo completo (`label`,
  `help`, `error`, `invalid`, `required`, `readOnly`, `name`, `onBlur`, `ref`).
- **Por qué es un componente y no seis inputs compuestos**: nombra **cada caja** («Dígito 3 de 6») y
  el grupo entero. Seis `<input>` seguidos se anuncian como seis campos idénticos, y un front del
  ecosistema escribió **48 líneas de envoltorio** para arreglarlo a mano. Ahora sale por defecto.
- Tres detalles que se reescriben mal cuando esto se compone a mano, y acá están probados: **pegar
  el código funciona desde cualquier caja** (no sólo la primera); **Backspace sobre una caja vacía
  borra la anterior y se mueve ahí** (si no, hay que apretar dos veces por dígito); y un
  **autocompletado que entrega los seis dígitos en un solo evento llena todas las cajas**, en vez de
  dejar uno. `autocomplete="one-time-code"` va sólo en la primera caja, que es como lo espera el
  navegador.
- La lógica es pura y trabaja sobre las **cajas**, no sobre un string: una caja del medio puede
  quedar vacía y un string no tiene huecos.

### `onCopy` de `KapiTable` dice la verdad

- Su JSDoc decía «se llama tras copiar una celda» y se llamaba **siempre**: la escritura salía sin
  esperar y el aviso estaba fuera del `try`. Una app que muestra «¡Copiado!» ahí mentía cada vez que
  el portapapeles no estaba o rechazaba —sin permiso, sin foco, dentro de un iframe—.
- Ahora usa `copyText`, el mismo motor de `KapiCopyButton`: **una sola implementación**, y es la que
  resuelve el portapapeles por el documento dueño (iframe o shadow DOM).
- `copyText` pasó a tener test propio: ese camino no lo cubría nadie y una mutación que borrara el
  argumento no ponía nada en rojo.

### Una familia de color propia anda en 11 componentes, no en 5

- **`KapiTag`, `KapiIconTile`, `KapiStat`, `KapiProgress`, `KapiAnnotation` y `KapiSlider`** aceptan
  ahora un nombre de `toneFamilies`, igual que el badge y el botón.
- **Lo que hacían antes era peor que rechazarla.** Emitían `kapi-<bloque>--<nombre>`, una clase que
  no existe en ningún CSS: la familia se **aceptaba** y no pintaba nada. Un sistema configuraba su
  color de marca, no veía error ni warning, y la etiqueta salía gris.
- Un nombre sin registrar sigue avisando por `console.warn` y se dibuja con el color por defecto.
- El `style` del consumidor gana sobre el de la familia **en la misma variable**. En `KapiSlider` el
  orden es familia < consumidor < posición: el color se puede pisar, el porcentaje no, porque es la
  posición real del control.
- Quedan 11 componentes con `tone` que todavía no las aceptan; cada uno arma su clase por su cuenta,
  así que no hay un atajo compartido.

### Agregado: `KapiCollapse` — plegar contenido sin cabecera propia

La pieza desnuda que faltaba: el formulario de alta que aparece bajo un botón «Nueva aplicación», el
detalle de una fila. `KapiAccordion` y `KapiCollapsiblePanel` traen su disparador y su cabecera; acá
el botón ya existe en la pantalla y sólo falta plegar algo. Es lo que bloqueaba migrar pantallas
reales que usaban el `Collapse` de Mantine.

- `<KapiCollapse open={abierto}>…</KapiCollapse>`. Controlado y **sin `onOpenChange`**: no trae
  disparador, así que nada de adentro puede cambiarlo y un callback sería una prop muerta.
- **El contenido no se desmonta**: un formulario a medio llenar no pierde lo escrito al plegarse.
  Cerrado queda `inert`, fuera del teclado y de los lectores.
- El alto se anima **sin medir** (`grid-template-rows: 0fr → 1fr`): sin JS, sin `ResizeObserver` y
  sin alto fijo, y el contenido puede cambiar de tamaño mientras está abierto. Mismo motor que
  `KapiAccordion` y `KapiPanelGroup`.
- Atarlo al botón es de la app: dale un `id` y poné `aria-expanded`/`aria-controls` en tu disparador.
- Nuevo tipo: `KapiCollapseProps`.

### Agregado: `KapiCopyButton` — copiar diciendo la verdad

Copiar al portapapeles existía sólo metido adentro de las celdas de `KapiTable`, no como pieza
reusable. Y ese helper **avisa que copió aunque haya fallado**: llama a `onCopy` sin mirar el
resultado de la promesa (queda anotado como pendiente aparte, porque cambiarle la semántica a un
callback público es otra decisión).

- `<KapiCopyButton value={token} />` (sólo ícono) o con texto propio como hijo.
- **Confirma sólo si copió.** El portapapeles pide contexto seguro —en http sin TLS
  `navigator.clipboard` ni existe— y puede rechazar por permiso. Un botón que dice «Copiado» pase
  lo que pase es peor que uno que no dice nada: la persona se va creyendo que tiene el valor y lo
  descubre al pegar.
- `onCopy(ok)` avisa el resultado REAL, no un «se intentó».
- La confirmación vuelve sola a los 2 s (`COPY_FEEDBACK_MS`), con el temporizador limpiado al
  desmontar.
- El `window` sale del elemento y no del global, así que anda dentro de un iframe o un shadow root.
- Nuevos: `COPY_FEEDBACK_MS`, `DEFAULT_COPY_BUTTON_LABELS` y los tipos `KapiCopyButtonLabels` y
  `KapiCopyButtonProps`.

### Agregado: `reveal` en `KapiInput` — el ojo de la contraseña

Un campo de contraseña sin forma de ver lo que se escribió era el hueco con más usos reales
medidos (12 en un solo front). `<KapiInput type="password" reveal />`.

- **Se alcanza con Tab**, a diferencia del botón de limpiar. Ese se deja fuera del tabulador porque
  tiene alternativa —seleccionar todo y borrar—; el ojo no tiene ninguna, y quien escribe con el
  teclado y quiere revisar lo que tipeó se quedaría sin forma de hacerlo.
- Anuncia su estado con `aria-pressed` y cambia de nombre (`show` / `hide`, nuevas claves del
  locale `input`).
- **Deshabilitar el campo la tapa.** El ojo se esconde cuando está deshabilitado, y sin esto el
  estado quedaba puesto: un formulario que se deshabilita mientras envía dejaba la contraseña en
  claro y SIN control para taparla. Al volver a habilitarse tampoco reaparece sola.
- Convive con `clearable`, `label`, `help` e `invalid`. La contraseña arranca **siempre** tapada y la
  elección no se guarda: que un campo recuerde estar a la vista es una fuga esperando.
- Y `num` de `KapiInput` aclara en su JSDoc que es **sólo la forma** (angosto y centrado), no el
  comportamiento: para un campo numérico de verdad va `KapiNumberStepper`. El nombre corto ya costó
  un error en una migración real.

### Agregado: `dashed` en `KapiDivider`

Línea punteada para separar grupos DENTRO de una tarjeta, donde la sólida ya separa las tarjetas
entre sí. Está en la librería porque hacerlo desde afuera es una trampa: `.kapi-divider` dibuja con
`background` y `height: 1px`, **no** con un borde, así que el `border-top: dashed` que escribiría
cualquiera se pinta encima de la línea sólida y quedan dos rayas. Pasó en una migración real y sólo
se vio en una captura.

### Agregado: `theme` en `KapiRoot` y `KapiShell` — la app puede imponer el esquema

Hasta ahora el tema lo decidía la raíz sola, con `localStorage` (`kapi:theme`) y
`prefers-color-scheme`, y no había forma de imponérselo desde afuera. Una app host que ya tiene su
propio modo oscuro arrancaba desincronizada, y eso **no es cosmético**: medido en Chromium sobre una
pantalla real de un front de Mantine, con el host en oscuro y la raíz en claro el texto quedaba en
**2,87:1** sobre el fondo del host —por debajo del 4,5:1 de WCAG AA— contra 15,58:1 de la tinta
propia del host. Con el tema sincronizado, **7,00:1**.

- `<KapiRoot theme="dark">` / `<KapiShell theme="dark">`, y `useKapiThemeState({ theme })` si armás
  tu propia raíz. Acepta `"light"` o `"dark"`.
- **Gana sobre lo guardado y sobre el sistema, y NO se guarda**, igual que `density`: es un ajuste de
  la app, no una preferencia de la persona. `preference` sigue siendo la que ella eligió, así que una
  app que fuerza el tema no le pisa la elección que hizo en otra del mismo origen.
- Sin la prop no cambia nada: la raíz sigue decidiendo como siempre.
- Sin tipos ni exports nuevos (`KapiTheme` ya era público).
- El README suma «Convivir con una app que ya tiene su diseño», con las dos cosas que toca envolver
  una app existente —la tipografía, que se corrige con `brandTheme.font`, y el tema— y el dato de que
  importar el CSS de la librería no le mueve **ni un píxel** al host.
- Y «Verificar que se lee bien sobre tu fondo»: `checkThemeContrast` ya permite medir la tinta de la
  librería contra la superficie de la app host, pasándole ese color en lugar del propio. No hace falta
  nada nuevo; lo que faltaba era decirlo. Con el tema desincronizado devuelve 21 pares por debajo de
  4,5:1, el peor en 1,43:1.

## 0.16.0

### Arreglado: tamaño de destino de los chips del calendario de eventos (WCAG 2.5.8)

El chip de un evento que sigue de la semana anterior (`.kapi-evcal__ev--sigue`) y el «+N más» son
botones, y medían **17px de alto**: por debajo de los 24×24 que pide WCAG 2.5.8. Pasaba el gate por
1,2px de margen y cualquier cambio de layout lo empujaba del otro lado.

- Los dos tienen ahora `min-height: 24px`, igual que cualquier chip clickeable del calendario.
- El piso de 24px **no** deriva de `--kapi-ctl-h*` a propósito: es una constante del estándar, no un
  tamaño del design system. Si derivara, `density="compact"` lo bajaría de 24 y rompería el criterio
  justo donde el espacio ya es escaso. Queda registrado como `wcag-target` en `rawHeights.ts`.
- Un chip de sólo lectura no se estira: no es un destino, y crecerlo sólo gastaría alto de la celda.

### Agregado: densidad (`density`)

No había forma de pedirle a la librería una versión más apretada o más holgada de sí misma: una app con
formularios compactos peleaba la altura de cada control a mano.

- `<KapiShell density="compact" | "default" | "comfortable">` y `<KapiRoot density=…>`. Escriben
  `data-density` en la raíz (nada si es `default`) y `@kapiuara/tokens` reasigna `--kapi-ctl-h-sm/-/-lg`:
  `compact` 28/32/40, `default` 32/40/48 (lo de siempre), `comfortable` 36/44/52. Sin estilos inline.
- Con puntero grueso ningún tamaño baja de `--kapi-tap` en ninguna densidad (`touch.css`).
- Nuevo tipo: `KapiDensity`. `KapiTable density="card"` no cambia: es la forma de las filas, y se combina.
- `.kapi-btn--icon`, `.kapi-btn--iconbtn`, el botón de pie de tabla y los de navegación y día del calendario
  dejaron de tener el alto en px y salen de `--kapi-ctl-h*`: en la densidad de base miden lo mismo que antes.
- Gates: `controlHeights.test.ts` (todo `height`/`min-height` en px de más de 2.5px está derivado o declarado
  crudo con motivo en `rawHeights.ts`), `densityFloor.test.ts` (el piso táctil) y `densityScale.test.mjs` en
  tokens (cada densidad mueve los tres tamaños).
- Medido en Chromium con el CSS real: en `pointer: fine`, input/select/botón de 32 / 40 / 44px; en
  `pointer: coarse`, 44px en las tres. Demo: Estructura · Densidad.
- Quedan 5 botones sueltos (strip y cabecera del panel, reabrir el drawer, cierre del panel flotante) con alto
  fijo: viven en columnas de ancho fijo y derivarlos reacomoda el layout; están marcados `follow-up`.

### Agregado: `pnpm migrate-mantine`, el codemod de Mantine y Bootstrap a Kapi

Migrar un front a mano era el costo que decidía todo lo demás. `pnpm migrate-mantine <ruta> [--dry-run] [--diff]
[--verbose]` traduce los call sites de mayor volumen y **reporta con archivo, línea y sugerencia lo que no puede
traducir**, sin tocarlo. No agrega exports ni dependencias: es una herramienta de repo (`scripts/migrateMantine.mjs`,
lógica pura y testeada, más `scripts/migrate-mantine.mjs`) que usa el `typescript` que el paquete ya tiene como devDependency.

- Traduce `Text`/`Title`/`Anchor`/`Box` de Mantine (`fz`→`size`, `fw`→`weight`, `c="dimmed"`→`muted`, `ta`→`align`,
  `lineClamp`→`truncate`, `order`→`level`, `p`/`px`/`py`→`pad`/`padX`/`padY`, `component`→`as`/`render`),
  `Table.*`→`KapiSheet*`, y `Row`/`Col` de reactstrap→`KapiGrid columns={12} viewport`/`KapiCol span={{ … }}`.
- **Sólo traduce lo exacto.** `size="sm"` de Mantine (14px) es `md` en Kapi; `lg` y `xl` no tienen token y se reportan. El
  espaciado con nombre se resuelve a px con la tabla de `gapSource.test.ts` (un test las ata).
- **Atómico:** un elemento se traduce entero o no se toca, y `Table`+`Table.*` / `Row`+`Col` se migran juntos o no se migran.
- Sólo mira identificadores importados de `@mantine/core` o `reactstrap`; la salida se vuelve a parsear antes de escribirse.
- Fuera de alcance, y reportado: márgenes, props de estilo, `classNames`, `Group`/`Stack`/`SimpleGrid`, `Button`, inputs, y
  todo lo demás de Mantine. Ver «Migrar un front de Mantine o Bootstrap» en el README.

### Agregado: familias de tono propias (`toneFamilies`)

`KapiTone` es cerrado: una app podía cambiar cómo se ven los seis tonos, no sumar uno suyo (`ucuBlue`,
`ember`…). Ahora lo declara como datos y lo usa donde un componente acepta `tone`.

- `<KapiShell toneFamilies={…}>` / `<KapiRoot toneFamilies={…}>`. Cada familia es `{ color }` o `{ light, dark }`;
  tinte, borde y tinta se derivan de `color` con la regla de `deriveTheme` o se fijan a mano. Se emiten como
  `--kapi-family-<nombre>*`, concretos (hex) y medidos contra la tarjeta efectiva.
- El esquema no definido se adapta hasta 4.5:1, no se copia; lo definido explícitamente nunca se toca.
- Tipos: `declare module "@kapiuara/ui" { interface KapiCustomTones … }` hace válido `tone="ucuBlue"`; un nombre
  no declarado se rechaza. `KapiTone`, `resolveTone` y `resolveBadgeLook` no cambian.
- Valen en `KapiBadge`, `KapiButton`, `KapiAlert`, `KapiText` y `KapiTitle`; el resto sigue con `KapiTone`.
  `KapiTextTone` y `KapiButtonTone` pasan a ser `KapiToneName` (un ensanche: lo que compilaba sigue compilando).
- Un nombre sin registrar cae al color por defecto y avisa en desarrollo.
- `checkToneFamilyContrast` mide las familias con `checkThemeContrast`.
- Nuevos: `defineToneFamilies`, `checkToneFamilyContrast` y los tipos `KapiCustomTones`, `KapiFamilyTone`,
  `KapiToneName`, `KapiToneColors`, `KapiToneSchemes`, `KapiToneFamily`, `KapiToneFamilies`,
  `KapiToneFamilyContrastFailure`, `KapiToneFamilyContrastOptions`, `KapiToneFamilyProblem`,
  `KapiToneFamilyProblemReason`.

### Agregado: estilar por partes (`data-slot`, `classNames`, `KAPI_SLOTS`)

Sólo se podía retocar la raíz de un componente; las partes internas eran clases sin contrato, y once
fronts sobre la librería se habrían visto idénticos. Ahora cada parte declarada es un contrato con tres
caras: `data-slot="<componente>-<parte>"` (estilable desde CSS puro), la prop `classNames={{ parte }}`
(se suma a las clases propias, nunca estilos en línea) y su clase interna.

- Cubiertos: `KapiCard`, `KapiModal`, `KapiTable`, `KapiSelect`, `KapiShell`, `KapiRail` y
  `KapiPageHeader`. El resto todavía no declara partes; la lista exacta está en `PENDING_BLOCKS` de
  `slotCoverage.test.ts`.
- `KAPI_SLOTS` (el catálogo, exportado) fija componente → parte → clase. Quitar o renombrar una parte es un
  breaking change; agregar una, un cambio menor. Lo sostiene `slotCoverage.test.ts`.
- Sin `classNames` el DOM no cambia, salvo el atributo `data-slot` nuevo en cada parte.
- Tipos nuevos: `KapiClassNames`, `KapiSlotComponent`, `KapiSlotName`, `KapiCardClassNames`,
  `KapiModalClassNames`, `KapiTableClassNames`, `KapiSelectClassNames`, `KapiShellClassNames`,
  `KapiRailClassNames`, `KapiPageHeaderClassNames`. Demo: «Personalizar por partes».

### Agregado: grilla de columnas (`KapiGrid columns` + `KapiCol`)

`KapiGrid` sólo tenía `cols`, `min` y `responsive`: ni span, ni offset, ni order, ni valores por
breakpoint. Es lo que usa el `<Col xs md lg xl>` de Bootstrap, así que sin esto esas apps no podían migrar.

- `<KapiGrid columns={12}>` activa el modo por columnas (gana sobre `cols`, `min` y `responsive`) y
  `<KapiCol span offset order>` dibuja cada columna. Cada prop acepta un número o un objeto por
  breakpoint, mobile-first: `span={{ xs: 6, md: 4, lg: 3, xl: 2 }}`. `order` también admite `"first"` y
  `"last"`. Sin `span` la columna ocupa toda la fila.
- **Los breakpoints miden el ancho de la propia grilla (container query), no el de la ventana**, a
  diferencia de Bootstrap. Los umbrales por defecto son los de Bootstrap: 576 / 768 / 992 / 1200 / 1400.
  Un `<Col md="6">` en un panel lateral angosto se apila antes que en Bootstrap.
- `breakpoints={{ md: 600 }}` fija umbrales propios (px, números). Con esto la grilla se mide con
  `ResizeObserver` y escribe `data-kapi-bp`; sin él no hay JS.
- Todo pasa por custom properties (`--kapi-grid-tracks`, `--kapi-grid-gap`, `--kapi-col-span-md`…), nunca
  por `grid-template-columns`, `grid-column` ni `gap` inline: un inline le gana a cualquier regla de la
  app. Un breakpoint que no se pasó por props se puede fijar con CSS común
  (`.mia { --kapi-col-span-md: 8 }`); uno pasado por props queda inline y sólo se pisa con `!important`.
- `<KapiGrid columns={12} viewport>` es el modo opt-in que mide la **ventana** en vez del contenedor, como
  el `<Col md="6">` de Bootstrap. Existe para migrar código escrito contra el viewport sin que el layout
  cambie en silencio; el default sigue siendo el contenedor. Se declara en la grilla (nunca en la
  columna, así no se mezclan los dos modos). Con los umbrales por defecto lo resuelve un `@media`, sin JS;
  con `breakpoints` propios mide `window.innerWidth` por `onViewportChange` (un listener compartido).
  Sin `columns` no hace nada y avisa en desarrollo. Sin tipos ni exports nuevos.
- `cols`, `min` y `responsive` no cambian.
- Tipos nuevos: `KapiBreakpoint`, `KapiBreakpoints`, `KapiColOrder`, `KapiColProps`, `KapiResponsive`.

### Agregado: `KapiSheet` y, en `KapiTable`, `footer` y `colSpan` por columna

Dos huecos del mismo problema: una tabla de totales y celdas combinadas no se podía dibujar. Un informe
patrimonial —con su renglón de total fijo abajo y rótulos que ocupan varias columnas— no entraba en
`KapiTable`, que no tenía pie ni `colSpan`, ni tampoco había una tabla de marcado propio para lo que no
tiene modelo de columnas.

- **`KapiTable` `footer`**: una o varias filas de totales dentro de un `<tfoot>` que queda fijo abajo del
  área con scroll. Cada celda es `{ content, colSpan?, column?, align?, header? }`; sin `column` siguen una
  a otra de izquierda a derecha, y con `column` quedan bajo esa columna aunque se oculten otras. Con
  `header` la celda es un `<th scope="row">`. Acepta una función que recibe lo que se ve (`rows` ya
  filtradas y ordenadas) para calcular el total de esa vista. No se dibuja mientras carga.
- **`KapiTable` `colSpan` de columna**: `colSpan: (row) => n` hace que la celda de esa columna ocupe `n`
  en esa fila (un renglón de sección que recorre todo el ancho). Las columnas tapadas no dibujan celda. Una
  columna fijada (`sticky`) no se expande ni queda tapada: su `left`/`right` se calcula con una celda por
  columna.
- **`KapiSheet`** (y `KapiSheetHead`, `KapiSheetBody`, `KapiSheetFoot`, `KapiSheetRow`, `KapiSheetCell`,
  `KapiSheetHeaderCell`): una tabla semántica de marcado propio. `<table>`, `<thead>`, `<tr>`, `<th>` y
  `<td>` reales, con `colSpan` y `rowSpan` nativos, encabezado y pie fijos con `maxHeight`, y el aspecto de
  `KapiTable` (cebra, `rowHover`, `density="card"`) porque dibuja **las mismas clases**: no hay una segunda
  hoja de estilos. No ordena, no selecciona, no filtra ni pagina; para eso está `KapiTable`.
  Son siete exports con nombre, no `KapiSheet.Row`: así cada pieza se importa por separado y el bundler
  descarta las que no se usan.
  - **Accesibilidad.** `caption` nombra la tabla y se recorta con `.kapi-sr-only` (no se oculta). Un
    `KapiSheetHeaderCell` toma su `scope` de dónde está (`col` en el encabezado, `row` en el cuerpo y el
    pie). `layout` marca una tabla de maquetación con `role="presentation"`.
  - **Límites.** El encabezado fijo necesita `maxHeight`: con la página scrolleando, la tabla no se fija a
    la ventana (el contenedor con scroll es el de la tabla, como en `KapiTable`).
- `columnAlign` pasó de `tableCells.tsx` a `tableLogic.ts` (sigue exportado desde `tableCells`) para que
  `KapiSheet` no arrastre los íconos y el esqueleto de `KapiTable`.

### Agregado: `KapiText`, `KapiTitle`, `KapiAnchor`, `KapiBox` y `KapiCenter`

La librería no tenía un componente de texto: sólo siete clases sueltas (`.kapi-muted`, `.kapi-strong`,
`.kapi-code`, `.kapi-kbd`, `.kapi-link`, `.kapi-title`, `.kapi-sr-only`). Cada app que migra escribe
texto, títulos, links y cajas en todas partes, y hasta ahora tenía que armarlos a mano con clases.

**Props con nombre, no atajos de CSS, y es a propósito.** No hay `fz`, `c`, `mt`, `p`, `w` ni `bg`:
`KapiText` pide `size` (la escala `--kapi-fs-*`), `tone` (un `KapiTone`), `muted`, `weight`, `align` y
`truncate`. Reproducir los style props de otra librería duplicaría CSS en el API de cada componente y
dejaría a las apps atadas a un dialecto en vez de a React. El costo es que un `<Text fz="sm" c="dimmed">`
se traduce a mano a `<KapiText size="sm" muted>`.

- **`KapiText`**: `<p>` por defecto, `as` entre elementos de texto, `render` para otro elemento. Sin
  `size`, `tone` ni `weight` hereda del contexto. `as="code"` y `as="kbd"` suman `.kapi-code` y
  `.kapi-kbd`. `truncate` corta en una línea (`true`) o en N (`truncate={3}`).
- **`KapiTitle`**: el nivel (`level`, `h1` a `h6`) y el tamaño visual (`size`) son props separadas.
  Elegir `h4` para que un título se vea chico rompe la estructura que leen los lectores de pantalla;
  con `size` un `h2` puede verse chico sin romper nada.
- **`KapiAnchor`**: sobre la primitiva `.kapi-link`, con `render` desde el primer día (`render={<Link
to="/altas" />}`: las clases se unen y los handlers corren los dos, como en `KapiButton`), `newTab`
  con el aviso compartido de la clave `link` del locale y `underline`.
- **`KapiBox`**: un elemento con `as`, `render`, `ref` y passthrough, y relleno con `pad`, `padX` y `padY`
  (número = px, string con unidad: `"var(--kapi-space-8)"`; el gate `gapSource.test.ts` caza el
  `pad="16"` sin unidad, que el navegador descartaría en silencio). No hay márgenes: el espacio entre
  hermanos lo pone el `gap` del contenedor. No es un contenedor de layout: para apilar o alinear están `KapiStack`, `KapiCluster`
  y `KapiGrid`.
- **`KapiCenter`**: es `KapiCluster` con `justify="center"`, `align="center"` y sin salto de línea. No
  hay un motor de layout nuevo, sólo el nombre de un caso que se pide mucho.

Los tipos nuevos: `KapiTextProps`, `KapiTextElement`, `KapiTextSize`, `KapiTextTone`,
`KapiTextWeight`, `KapiTextAlign`, `KapiTitleProps`, `KapiTitleLevel`, `KapiAnchorProps`,
`KapiAnchorUnderline`, `KapiBoxProps`, `KapiBoxElement` y `KapiCenterProps`.

### Agregado: `render` por ítem en los componentes que navegan (SPA sin recargar)

`render` ya existía en `KapiButton`, `KapiIconButton` y `KapiAnchor`, pero los componentes de
navegación sólo sabían de `href`, y un `href` es un `<a>` nativo: **navega con carga completa de página**,
que en una SPA tira el estado de la app y vuelve a bajar todo. Ahora cada ítem de estos componentes acepta
`render` con el `<Link>` del router, con el mismo motor (`renderSlot`) y las mismas reglas de fusión que
`KapiButton`: las clases se unen, los estilos se funden y los handlers corren los dos (primero el tuyo).
La librería **no** le pone `href`: el destino es el `to` de tu router.

```tsx
<KapiRail items={[{ id: "altas", label: "Altas", icon: <Plus />, render: <Link to="/altas" /> }]} />
<KapiTabs value={ruta} items={[{ id: "/altas", label: "Altas", render: <Link to="/altas" /> }]} />
<KapiPanelItem render={<Link to="/listado" />}>Listado</KapiPanelItem>
```

- **`KapiRail`** (`KapiRailItem.render`), **`KapiContextPanel`** (`KapiContextPanelItem.render`, también
  en los ítems «reciente» y con el panel plegado en `mini`), **`KapiPanelGroup`**
  (`KapiPanelGroupItem.render`), **`KapiPanelItem`** (prop `render`, como `KapiButton`), **`KapiTabs`**
  (`KapiTabItem.render`) y **`KapiBreadcrumb`** (`KapiBreadcrumbItem.render`).
- **`KapiBreadcrumb` gana `href`**: una miga ES un enlace y hasta ahora sólo aceptaba `onClick`, así que
  no se podía dibujar como `<a>`. Con `href` o `render` la miga es un enlace; la última (la página actual)
  sigue sin serlo. El `onClick` del ítem ahora recibe el evento.
- **`KapiMenuItem.render`** (menús de acciones, `KapiMenuButton`, `KapiContextMenu`): el ítem conserva
  `role="menuitem"` y el teclado del menú.
- **Es por ítem y no una función a nivel del componente** porque así la traducción desde `component={Link}
to="/x"` es uno a uno (`render={<Link to="/x" />}`), que es lo que necesita el codemod, y porque cada
  ítem conserva sus `fijas` (rol, `aria-current`, `aria-selected`) sin que el consumidor las reparta.
- **El contrato `activeId` + `onSelect(id)` / `value` + `onChange(id)` no cambia.** La app sigue siendo
  dueña del id activo (normalmente desde el router). Un ítem con `render` es un enlace y, como uno con
  `href`, **no llama a `onSelect`** al hacer clic: navega solo, así un `onSelect` que ya navegue para los
  ítems-botón del mismo rail no duplica el viaje. En `KapiTabs` con `value` el clic tampoco llama a
  `onChange`; las flechas sí (no hay clic que navegue). Un ítem apagado con `render` va por `aria-disabled`
  y el clic se frena.

**No es breaking, y `href` no cambió.** `href` sigue siendo un enlace nativo con carga completa, que es lo
correcto para un destino en otro sistema y de lo que dependen las apps que lo usan a propósito. El camino
sin recarga es `render`. Un solo cambio de comportamiento, y es interno: en la barra inferior del celular,
los ítems con `href` que quedan guardados en «Más» eran un `window.location.assign` imperativo (ignoraba
Ctrl/Cmd+clic y el clic del medio) y ahora son un `<a>` real; navegan igual (carga completa) y siguen sin
llamar a `onSelect`.

## 0.15.3

### Agregado: `clamp` en una columna de `KapiTable`

Acota la celda a N líneas y recorta con elipsis lo que sobra.

**Por qué lo decide la TABLA y no cada app.** Una app lo había resuelto con una clase propia en su
CSS, y una limpieza no relacionada se la llevó puesta sin que nada lo cazara: las filas volvieron a
crecer y todo seguía «viéndose normal». Que una celda no pueda estirar su fila sin límite es una
propiedad de la tabla; dejarla afuera obliga a cada consumidor a redescubrirla, y a perderla en
cualquier refactor de su hoja de estilos.

Medido en esa app, con nombres largos y la columna en `flex`: **una fila de 296px al lado de otras
de 62**. Un listado es para recorrer, y una fila que crece sola rompe el recorrido de forma
impredecible, porque el alto de la tabla pasa a depender de qué le tocó a esa página.

**`2` suele ser el número, y no `1`.** Con una sola línea, dos valores que comparten prefijo se
cortan en el mismo punto y se leen idénticos: «Profesorado de Enseñanza Superior- Ciclo de
Complementación Curricular» y «Profesorado de Enseñanza Superior- Especialización en Comunicación
Corporativa». La columna deja de distinguir, que es lo único que tiene que hacer en un listado.

El envoltorio aparece **sólo** con `clamp`: una columna corta no paga un nodo extra por celda, que
en una tabla de 20 filas por 8 columnas no es gratis.

## 0.15.2

### Agregado: una guía de cómo se arma una pantalla, y `fill` en `KapiStack`

El README listaba 126 componentes por nombre y **no decía cómo se componen**. Eso no es un hueco
cosmético: un consumidor que mira la lista vuelve a derivar el chasis de una pantalla a mano y
pierde la tarde en el `min-height: 0` que nadie recuerda. Pasó de verdad, con el front nuevo:
reinventó una cabecera que `KapiPageHeader` ya resolvía mejor —con migas, colapso al scrollear y
acciones que bajan en pantallas angostas— y re-derivó el layout de alto completo que
`demo/views/screens/` ya tenía resuelto.

La sección nueva dice qué pieza resuelve qué, con el ejemplo armado, y apunta a `demo/views/screens/`
como la referencia viva: diez pantallas con su CSS, que es de donde se portan los chasis.

**`KapiStack` suma `fill`**, que es la mecánica que se copiaba a mano en cada consumidor: ocupa el
alto que le deja su padre flex para que UN hijo crezca y scrollee adentro. Es `flex: 1` MÁS
`min-height: 0`, y el segundo es el que se olvida: sin él la pila no puede encogerse y el scroll se
va a la página entera, así que el pie con el total y el paginador se sale de la vista.

`fill` es un contrato de a dos —`KapiStack fill` con `KapiTable fill`—, y con uno solo el síntoma es
mudo: la tabla mide lo que miden sus filas y nada avisa.

Lo que NO entra a la librería, a propósito: el orden vertical de una pantalla (migas, avisos,
perspectivas, filtros, contenido). Es una decisión de producto, y congelarlo acá lo volvería un
cambio que rompe para todos. La guía dice que cada app lo escriba una vez en un chasis propio.

### Arreglado: el estado vacío de `KapiTable` no tenía alto, así que no se podía centrar

Sin filas, la tabla dibuja una fila de estado y nada más. Medido con la tabla en `fill` y sin
resultados: el área de filas medía **657px** y el mensaje ocupaba **45px arriba de todo**, con
600px de blanco debajo.

Lo que esto arruinaba no era el mensaje por defecto —un texto corto queda igual de solo en
cualquier lado— sino la salida correcta: poner un `KapiEmpty`, con su ícono, su título y su acción,
que está pensado para centrarse. Se veía igual de desamparado, porque el problema no era el
contenido sino que la celda no tenía alto.

Ahora la tabla ocupa el alto disponible **sólo cuando dibuja una fila de estado**
(`:has(.kapi-table-staterow)`), y la celda se centra. El acote es la mitad importante: un
`height: 100%` suelto estira las FILAS de una tabla con datos. Medido con tres filas y la regla sin
acotar, cada una se repartía el alto; con el `:has`, se quedan en sus 62px. Hay un test que caza
exactamente esa simplificación.

Con esto, la celda pasa de 45px a 615px —el área menos el encabezado— y un `KapiEmpty` adentro
queda centrado de verdad.

### Arreglado: una etiqueta larga en `KapiSelect` tiraba el menú fuera de la pantalla

Medido con un nombre de carrera real de 206 caracteres, en Chromium a 1440px de ancho:

|                             | antes                                                                | después           |
| --------------------------- | -------------------------------------------------------------------- | ----------------- |
| menú abierto                | **1379px**, borde derecho en x=2161 (721px **fuera** de la pantalla) | 430px, adentro    |
| etiqueta larga              | una línea que se iba del borde                                       | tres líneas       |
| chip con esa opción elegida | **1038px**: toda la fila de filtros, que crecía a 107px de alto      | 320px con elipsis |

Lo del menú no era «queda feo»: una parte del menú quedaba fuera de la ventana y era inalcanzable.

**El techo del menú va en la OPCIÓN, y no es una preferencia.** `min-width` le gana a `max-width`
—el valor usado es `max(min-width, min(max-width, width))`— así que un `max-width` al lado del
`min-width: max-content` del menú no hace NADA: medido, con el techo puesto ahí el menú seguía en
1379px, idéntico a no tener nada. Acotando la opción, el `max-content` del menú queda acotado
también. Hay un test que caza exactamente esa «simplificación».

**El menú envuelve y el chip recorta**, y la asimetría es a propósito. Las etiquetas largas de este
dominio se distinguen por el FINAL —el año del plan, la orientación—, así que una elipsis sobre un
prefijo compartido deja dos opciones que se leen idénticas y el control deja de poder usarse. El
chip, en cambio, es un control compacto de una línea y el texto entero está a un clic: ahí la
elipsis es lo correcto. `.kapisel__single` ya la tenía desde siempre; lo que faltaba era el techo
que la activa.

Los dos techos se corren con `--kapi-select-option-max` (26rem) y `--kapi-select-chip-max` (20rem).

### Arreglado: el esqueleto de `KapiTable` ocupaba cinco filas, vinieran veinte o cien

`loadingRows` venía en 5 fijo, sin mirar cuántas filas estaba por traer la página.

Medido en una app real con 20 filas por página y la tabla en `fill`: el `tbody` pasa de **1240px
con datos a 200px cargando**. La tarjeta mantiene su alto —eso lo sostiene `fill`— pero adentro el
área se vacía, el scroll interno desaparece y vuelve, y al llegar los datos todo salta. Se ve como
«cinco filas grises y después la tabla entera».

El número correcto no es una constante mejor elegida: es el `pageSize`, porque es exactamente lo
que la página va a dibujar, así que el alto antes y después es el mismo. Ahora el default es
`loadingRows ?? pageSize ?? 5`; sin paginado no hay forma de saberlo y queda el 5 de siempre.

`??` y no `||`: `loadingRows={0}` es una opción con sentido —muestra el mensaje de carga en vez del
esqueleto— y con `||` el paginado se la comería.

`KapiDataTable` no cambia: no tiene paginado, así que no puede saber el tamaño.

### Arreglado: el ícono del chip de `KapiSelect` lo pintaba cada pantalla

`KapiSearchChip` pinta su lupa con `--kapi-primary` desde el design system, y su CSS explica por
qué: `color="var(--kapi-primary)"` era un literal que se repetía a mano. El chip de `KapiSelect`
había quedado del otro lado, así que el consumidor tenía que acordarse de pasarlo.

No se acordaban. En el propio demo, 4 de los chips con ícono no lo pasaban, y los dos chips de una
misma fila de filtros —la lupa y el desplegable— se pintaban distinto.

El ícono ahora va envuelto en `.kapisel__icon`, que lo pinta con el token. `lucide-react` pinta con
`currentColor`, así que un consumidor que pase `color=` sigue ganando: eso escribe `stroke` en el
propio svg.

### Agregado: `KapiPanelSearch`, la pieza que le faltaba a la familia del panel

El panel contextual tenía TODAS sus piezas como componente —`KapiPanelList`, `KapiPanelItem`,
`KapiPanelDivider`, `KapiPanelLabel`, `KapiPanelHint`— menos una: el buscador. Ése sólo salía de
`KapiContextSections`, el componente que toma los ítems como DATOS. Quien componía el panel a mano,
que es para lo que existe el resto de la familia, no tenía forma de llegar a él.

Lo que hace un consumidor en esa situación está a la vista en una app real: escribir
`className="kapi-ctxsearch kapi-ctxsearch--input"` a dedo. El síntoma de que falta una pieza es que
el consumidor termina sabiendo el nombre de una clase interna.

`KapiContextSections` ahora dibuja su buscador con este componente, así que hay un solo dueño del
marcado. Su prop `search.onChange` sigue recibiendo el TEXTO —es API publicada y no cambia—;
`KapiPanelSearch` pasa el EVENTO, como el resto de los envoltorios de un control nativo
(`KapiInput`, `KapiSearchChip`).

El nombre accesible se deriva del `placeholder` con la misma regla que `KapiSearchChip`, sin su
elipsis: el marcado a mano escribía la frase dos veces —`placeholder="Buscar persona…"` y
`aria-label="Buscar persona"`— y dos strings que dicen lo mismo se desincronizan en cuanto alguien
edita uno.

### Arreglado: el demo armaba a mano el campo de búsqueda que `KapiSearchChip` ya resuelve

El mismo defecto, tres veces, y la tercera fue la guía escrita para evitarlo.

`KapiSearchChip` se publicó justamente porque ese marcado se repetía —su propio JSDoc cuenta que en
una sola app consumidora eran 31 pantallas con el mismo `<label class="kapi-filterchip">`, la misma
lupa con su tamaño y su color puestos a dedo, y un `<input>` con el placeholder y el `aria-label`
copiados uno del otro. Después de publicarlo, `demo/views/screens/PersonasListView.tsx` siguió
armándolo a mano.

Y eso no se quedó ahí: el demo es la referencia viva, la pantalla de la que se portan los chasis.
El marcado viejo se copió a una app nueva y, de ahí, al ejemplo de la guía de arriba. La única
señal de que algo no cerraba era que los dos íconos no coincidían —`--kapi-muted-2` en el demo,
`--kapi-primary` en la app—, porque el color lo elige quien copia.

Ahora el demo usa el componente, y lo sostiene `cajasAMano.test.ts`, que cubre las dos clases y sus
dos formas: la caja en un envoltorio con el `<input>` adentro (`kapi-filterchip`) y la clase puesta
en el `<input>` mismo (`kapi-ctxsearch`). La caja sola sigue siendo válida: es la que comparten
`KapiSearchChip` y `KapiSelect variant="chip"`.

El detector trabaja sobre el archivo entero con posiciones absolutas y no sobre una ventana de
líneas, y eso no es un detalle: con una ventana que arranca en la línea de la clase, un `<input>`
escrito en varias líneas queda arriba del recorte y el gate pasa en verde con el defecto puesto.
Dos mutaciones lo demostraron antes de llegar a esta forma.

Las capturas de la pantalla de personas se movieron: el componente pinta la lupa con
`--kapi-primary`, que es la decisión del design system, y no con el gris que tenía el marcado a
mano.

### Arreglado: el README nombraba un componente que no existe

Escribir una guía nueva trajo la pregunta de quién la mantiene honesta. `readmeCoverage.test.mjs`
ya exigía que **todo componente público esté en el README**; nadie miraba la dirección contraria, y
esa es la que se pudre sola: un nombre que el README sigue escribiendo después de que se borró o se
renombró no le falta a nadie, miente, y el lector no tiene cómo saberlo.

Medido antes de escribir el gate: de los 145 nombres `Kapi*` del README, uno —`KapiPersonHeader`—
no existía más que en una entrada vieja del CHANGELOG. Sobrevivió a su propio borrado describiendo
el tier `squircle` de los radios, que hoy son el botón flotante y sus acciones y nada más.

El gate nuevo compara los `Kapi*` del README contra lo que `src/index.ts` exporta de verdad, tipos
incluidos, y lleva un piso de nombres encontrados: sin ese piso, un regex roto deja la lista vacía y
el gate pasa en verde sin haber mirado nada.

## 0.15.1

### Corregido: un overlay que se desmontaba enseguida dejaba la pantalla EN BLANCO

`showModal()` sobre un `<dialog>` que ya no está en el documento tira `InvalidStateError`, y el
efecto de montaje de `useNativeDialog` lo llamaba sin mirar la conexión. No es teórico: lo encontró
un consumidor con dos pantallas de carga seguidas —una esperando la sesión y otra los permisos—,
cada una con su propia raíz. El efecto del segundo diálogo corría cuando su nodo ya había salido del
documento, la excepción subía, y lo que quedaba era una pantalla en blanco sin nada que explicara
por qué.

El `setTimeout` de `onClose` ya tenía este guard. Faltaba en el camino que corre siempre.

**Por qué no lo cazaba ningún test:** el doble de `<dialog>` de jsdom era más permisivo que el
navegador — su `showModal()` marcaba `open` y seguía como si nada. Ahora tira igual que el
navegador, así que un `showModal()` sobre un nodo desconectado se ve en `pnpm check` y no en la
pantalla de alguien.

El caso exacto no se reproduce en jsdom: depende del momento de la fase de commit del navegador. Por
eso el test que lo fija llama a `openModal` directamente, y está verificado por mutación — sin el
guard, se pone en rojo.

## 0.15.0

### Agregado: qué `data-*` son ganchos de estilo y cuáles son internos

Los componentes emiten unos 20 atributos `data-*`, pero la mayoría los usa el propio JS para
encontrarse a sí mismo (`data-col`, `data-vindex`, `data-cmd-id`). Sin saber cuál es cuál, estilar
desde afuera es adivinar, y atarse al equivocado se rompe en cualquier versión.

El README suma la tabla de los que **sí** son estables (`data-state`, `data-side`, `data-closing`,
`data-variant`, `data-tone`, `data-motion`), con ejemplos, y dice explícitamente que el resto es
interno y puede cambiar sin aviso.

No se listan los 20 a propósito: un contrato que congela cada atributo del DOM congela también la
implementación. La tabla crece cuando algo lo amerita.

### Agregado: el gate exige que `className` y `style` ESTÉN, no sólo que vayan juntos

La regla anterior comparaba una prop contra la otra, así que "ninguna de las dos" las hacía iguales
y pasaba en verde: un componente nuevo que se olvidara el passthrough entero no lo cazaba nada.

Ahora todo componente que dibuja una caja tiene que aceptar las dos. Los que heredan atributos
nativos ya las traen; los siete que no dibujan ninguna caja —providers, portales, el que devuelve un
Fragment, el que emite un `<script>`— están nombrados con su motivo, y la regla de huérfanas que ya
estaba borra la excepción cuando el componente desaparece.

### Corregido: dos componentes aceptaban `className` pero no `style`

`KapiNavBadge` y `KapiTabPanel` dibujan caja y dejaban poner una clase, pero no un estilo en
línea. Eran los únicos dos así en 126, y el consumidor descubría el hueco recién cuando lo
necesitaba. Ahora aceptan los dos.

El gate de convenciones suma la regla. Nació como "quien acepta uno acepta el otro" y en esta misma
versión se endureció (ver arriba): ahora exige que las dos ESTÉN, porque comparar una contra la otra
dejaba pasar "ninguna de las dos".

### Agregado: `onClose` dice por qué se cerró

Todo overlay descartable es controlado (`open` + `onClose`), así que la app ya podía **vetar** un
cierre: le alcanza con no bajar `open`. Lo que no podía era saber POR QUÉ, y sin eso no se puede
distinguir "el usuario apretó la X" de "se le fue el dedo al fondo". El caso que lo motiva es el
formulario sucio: preguntar "¿descartás los cambios?" sólo tiene sentido ante un descarte
deliberado, no ante un Escape accidental.

Lo pasan **los 12 overlays** que tienen `onClose`: Modal, SplitModal, Offcanvas, Confirm,
CommandPalette, CanvasForm, ContextMenu, Popover, AccountMenu, Tour, Wizard y Alert.

#### Cómo se verificó, y qué encontró

La feature entra entera y correcta, pero no nació así: cuatro overlays reportaban una razón que no
era la que había pasado, y los cuatro pasaban los gates.

- `KapiCanvasForm` recibía la razón de su `KapiOffcanvas` y la **descartaba**, clavando `escape`. La
  X, el fondo y su propio botón Cancelar llegaban todos como un Escape accidental — en el único
  overlay donde eso decide algo, porque es el formulario sucio.
- En `KapiAccountMenu` **toda acción** cerraba con `escape` (era el default de un helper interno):
  elegir «Mi perfil» llegaba igual que un dedo perdido.
- `KapiContextMenu` reportaba un **Tab** como `escape`.
- `KapiTour` reportaba `escape` cuando se cerraba **solo** por no encontrar sus pasos. De ahí salió
  `unavailable`.

Por qué los gates no los veían: la regla mira la **firma**, y el tipo decía la verdad mientras el
cuerpo mentía. Y **7 de los 12 overlays no tenían ninguna aserción sobre la razón**. Las dos cosas
están cerradas: una regla que mira el cuerpo (un overlay emite más de una razón o reenvía la que
recibe) y un test por camino en los doce, cada uno verificado cambiándole la razón y viendo el test
en rojo.

#### Las razones

Las razones son `escape`, `outside`, `backdrop`, `close-button`, `cancel`, `item-selected` y
`unavailable` (abajo).
`escape` y `outside` son las que `useDismiss` ya distinguía puertas adentro: el motor de descarte
sabía por qué cerraba y la razón se perdía en el camino. `outside` y `backdrop` no se unen a
propósito: el fondo es la cortina de un diálogo —existe para ser clickeada— y `outside` es
cualquier lugar fuera de un popover o un menú, que suele ser un clic dirigido a otra cosa.

Es aditivo para quien pasa un handler: un `onClose` declarado como `() => void` sigue siendo
válido, porque en TypeScript es asignable a `(reason: KapiCloseReason) => void`. Hay un test que lo
fija.

Donde sí cambia el tipo es al revés: si extraés el handler y lo re-tipás
(`const cerrar: () => void = props.onClose`), eso ya no compila, porque ahora recibe un parámetro.
Es raro, pero no es "no rompe nada" y conviene decirlo.

#### `unavailable`, la séptima

Un overlay que se cierra solo igual tiene que avisar —si no, el padre lo deja `open` para siempre con
nada dibujado— y reportarlo como `escape` le miente al consumidor: diría que el usuario apretó una
tecla que nadie apretó, justo en la agrupación donde eso decide si se pregunta algo. `unavailable` es
el cierre programático: el overlay no tenía nada que mostrar.

Hoy la usa `KapiTour` con pasos que apuntan a elementos que no están en la página. Es aditiva: un
`switch` sin `default` sobre `KapiCloseReason` es lo único que la nota.

### Agregado: techo de bytes sobre lo que de verdad viaja

`cssRules.test.ts` ya acotaba la BASE del CSS en el fuente, pero nadie miraba el `dist` armado ni
el barrel. Los números eran buenos —`kapi.css` 32,6 kB gzip, `index.js` 8,6 kB— y nada los vigilaba.

`check:package` los mide ahora en gzip, que es lo que paga el consumidor (`kapi.css` pesa 224 kB en
disco y 32 por el cable), y falla si pasan su techo. Los techos dejan ~6% de aire: suficiente para
un componente nuevo sin que moleste, poco para que una familia entera pase sin que alguien lo
decida. Subirlos es una decisión que se escribe en el archivo con la medición nueva.

Esto no arregla nada hoy: impide que empiece a crecer sin que nadie se entere, que es exactamente
cómo crece.

### Agregado: gate de dos criterios WCAG que nada medía

- **1.4.10 Reflow**: el contenido entra a 320px CSS sin scroll horizontal del documento. No es lo
  mismo que el gate de celular, que corre a 390px: 320 es el ancho que fija el criterio, y hay
  layouts que aguantan 390 y se rompen 70px más abajo.
- **2.5.8 Target Size (Mínimo)**: los blancos interactivos miden al menos 24×24 px CSS. La regla
  `target-size` de axe existe pero viene DESACTIVADA por defecto, así que el gate de accesibilidad,
  que corre axe con su configuración normal, nunca la había ejecutado.

Medidos antes de gatearlos: 0 fallos en las rutas cubiertas, salvo uno que el gate encontró al
estrenarse y ya está corregido (una opción del buscador del compendio, en el demo, quedaba apenas
por debajo de 24px). No usa `--kapi-tap` (44px): ése es el 2.5.5 mejorado, para punteros gruesos.

### Agregado: `render` en `KapiButton` — composición por slot

Hasta acá, poner un botón sobre el `<Link>` de tu router obligaba a copiar las clases a mano, y
eso queda desincronizado al primer cambio. La librería ya resolvía "esto es un link" con una prop
`href` (lo hacen seis componentes de navegación), pero un `href` sólo produce un `<a>` nativo: no
alcanza para un COMPONENTE.

```tsx
<KapiButton render={<Link to="/altas" />}>Nueva persona</KapiButton>
```

Acepta un elemento ya armado o una función que recibe las props calculadas. Las clases se unen,
los estilos se funden, y los handlers corren los dos —primero el tuyo; si frenás el evento, el
interno no corre—: son las mismas reglas que el passthrough nativo ya tenía escritas, así que
`render` no estrena una filosofía aparte.

Dos cosas que no viajan al elemento del consumidor, porque fuera de un `<button>` no significan lo
mismo: `type`, que sólo tiene sentido en un botón de verdad, y `disabled`, que no es un atributo
válido en un `<a>` — el estado apagado va por `aria-disabled` y el click se frena.

Lo que el componente necesita para funcionar (rol, estado ARIA) se aplica al final y no se puede
pisar: sin eso, un `render` descuidado convierte un control accesible en algo mudo y nada avisa.

El mecanismo vive en `components/renderSlot.ts` (`mergeSlotProps`, `renderSlot`, tipo público
`KapiRender`). Lo usan `KapiButton` y `KapiIconButton`.

### Agregado: inventario de componentes en el README, con su gate

30 de 126 componentes no se nombraban en ninguna parte del README. No eran sólo primitivas de
layout: faltaban `KapiPopover`, `KapiStat`, `KapiTimeline`, `KapiScrollArea`, `KapiEmpty` y
`KapiLoading`, entre otros. Estaban en la referencia de props del demo, sí, pero ahí se llega
sabiendo el nombre; el README es donde alguien se entera de que existen.

El inventario nuevo los lista a todos por área, con una línea de qué hace cada uno, y
`scripts/readmeCoverage.test.mjs` pone `pnpm check` en rojo si falta alguno. Es a mano a propósito,
como el CHANGELOG: el README se lee en GitHub y en npm, no se genera en el build.

## 0.14.0

### Agregado: avisos de desarrollo para dos formas de usar mal un control

Las dos eran silenciosas: el componente se veía bien y no funcionaba.

- **Dos opciones con el mismo valor** en `KapiSelect`, `KapiTabs` o `KapiSegmented`. Medido: las
  DOS quedan con `aria-selected="true"`, así que un lector de pantalla anuncia dos opciones
  elegidas a la vez y elegir una no distingue cuál.
- **`value` sin `onChange`**: con `value` el estado es del consumidor, así que el componente no
  guarda nada y el control no responde a lo que la persona elige. Es la forma más común de
  escribir mal un componente controlado. `readOnly` y `disabled` son maneras explícitas de pedir
  eso mismo, así que ahí no avisa.

Van por `console.warn`, una vez por instancia y por problema, y no existen en producción. Mismo
molde que el aviso de claves de fila de `KapiTable`.

### Corregido: `KapiNumberStepper` aceptaba números que sus botones no pueden producir

El campo es `type="text"` —necesita mostrar la coma y un borrador a medio escribir— y lo tipeado
se leía con `Number()`, que acepta bastante más que un número decimal: `Number("0x1F")` es 31,
`Number("0b101")` es 5, `Number("Infinity")` es `Infinity` y `Number("1e99")` es 1e+99. Sólo se
descartaba `NaN`, así que esos cuatro entraban como valores válidos.

Y lo tipeado no se ajustaba al escalón: con `step={1}`, escribir `2,5` dejaba el contador en 2,5,
un valor que sus propios botones y flechas no pueden producir.

Ahora lo tipeado pasa por `parseTypedNumber` (signo opcional, dígitos y parte decimal, con coma o
punto) y por `snapToStep`, que cae en el escalón más cercano contando desde `min`. Lo que no es un
número decimal deja el valor como estaba. La coma sigue valiendo como separador.

Cambia el comportamiento de un `step` con valores fuera de la grilla: antes se conservaban, ahora
se ajustan. Es lo que el `step` prometía.

Las flechas también: `stepBy` ajusta el borrador al escalón antes de moverse, igual que al salir
del campo. Sin eso, el mismo contador daba tres resultados según por dónde se lo tocara — tipeando
`2,5` con `step={1}`, salir del campo daba 3, el botón `+` daba 4 (el clic saca el foco, así que el
blur ya ajustaba) y ArrowUp daba 3,5. El teclado era el único camino que terminaba fuera de la
grilla, y es justamente el que usa quien no puede apuntar.

Límite conocido: si `max` no cae en la grilla, un valor ajustado hacia arriba se acota al `max` y
queda fuera de ella. Pasarse del máximo sería peor.

### Corregido: el `reset` nativo de un `<form>` no limpiaba los controles compuestos

Un `<input>` nativo se resetea solo: el navegador le devuelve el valor de su atributo. Un control
compuesto de la librería no, porque su valor vive en estado de React y el `<input type="hidden">`
que lo envía es controlado. Medido antes de arreglarlo: tras `form.reset()`, `KapiSelect`,
`KapiSegmented` y los campos con máscara seguían mandando el valor viejo en el `FormData` y
mostrándolo en pantalla, mientras un `KapiCheckbox` al lado se limpiaba como corresponde. El
formulario quedaba a medias y nada lo avisaba.

Vuelven a su valor inicial con el reset: `KapiSelect`, `KapiSegmented`, `KapiRating`,
`KapiTagInput`, `KapiDatePicker`, `KapiDateRangePicker`, `KapiDniInput`, `KapiCuitInput` y
`KapiCurrencyInput`.

Sólo aplica **sin controlar** (con `defaultValue`, o sin valor). Si pasás `value`, el estado es
tuyo y el componente no puede devolverlo: manejá el `reset` del formulario vos. Es la misma
limitación que tiene un `<input>` controlado de React.

`useControllableState` suma un cuarto elemento, `reset()`, que vuelve al valor del primer render
sin avisar por `onChange` —un reset no es una edición de la persona, y el DOM tampoco dispara
eventos de cambio al resetear—.

### Corregido (rompe): los inputs con máscara enviaban el texto enmascarado

`KapiDniInput`, `KapiCuitInput` y `KapiCurrencyInput` mostraban el valor con máscara —`12.345.678`,
`20-12345678-9`, `$ 1.234,50`— y ése era también el valor que viajaba al formulario, porque `name`
caía en el campo de texto por el passthrough nativo. Un `<form>` con
`<KapiCurrencyInput name="monto" />` mandaba `"$ 1.234,50"` donde el servidor espera un número, en
silencio y sin que la tabla de `FormData` del README lo dijera.

Ahora el `name` va a un `<input type="hidden">` con el valor crudo —los dígitos, o el número en el
caso del importe— y el campo de texto no lo lleva, que es el mismo molde que ya usaban
`KapiSelect`, `KapiDatePicker`, `KapiRating` y `KapiSegmented`. `disabled` se espeja al oculto, así
un campo deshabilitado no envía nada, como uno nativo.

Rompe para quien estuviera leyendo el texto enmascarado del lado del servidor y desarmándolo ahí.
El README suma las tres filas que faltaban en la tabla de `FormData`.

### El paquete publicado, verificado

- Nuevo gate `scripts/check-package.mjs` (`pnpm check:package`, en CI después de `pnpm build`):
  corre `publint --strict` y `attw` sobre el **tarball**, no sobre `src`. Hasta ahora todo el
  pipeline verificaba el fuente —los tests, las baselines visuales y el gate de accesibilidad
  corren contra `src`, y el demo importa la librería por un alias de Vite—, así que nada
  resolvía el artefacto que el consumidor instala. Esa costura ya había dejado pasar dos
  bloqueantes. Verifica el `exports`, que los tipos resuelvan en los cuatro modos
  (`node10`, `node16` desde CJS y desde ESM, `bundler`) y qué entra de verdad al tarball.
- Dos exclusiones, cada una con su motivo en el archivo: las tres entradas `.css` (attw resuelve
  declaraciones de tipos, y una hoja de estilos no tiene ni puede tener) y la regla
  `cjs-resolves-to-esm` (el paquete es ESM puro a propósito). Se excluyen por entrada en vez de
  apagar `no-resolution` en bloque, que taparía también un fallo real en la entrada principal.

### Las reglas del gate de convenciones, probadas

- Las cuatro reglas de `apiConventions.test.mjs` salen a helpers puros y cada una recibe un caso
  sintético que la hace fallar. Antes sólo probaban «la librería cumple», que no es lo mismo que
  «la regla detecta que no cumple»: la de `onChange` nació muerta y pasó en verde hasta que la
  encontró la revisión. Verificado por mutación: rompiendo cada regla de a una, su prueba se pone
  en rojo.

### Convenciones de API, ahora verificadas

- Nuevo gate `scripts/apiConventions.test.mjs`: convierte en error de CI cuatro convenciones que hasta
  ahora sólo estaban escritas. `tone` tiene que ser siempre un color semántico; un overlay usa un solo
  contrato de apertura (`defaultOpen` + `onOpenChange`, o `open` + `onClose`, nunca mezclados); `onChange`
  entrega el valor salvo en los envoltorios de un control nativo, que entregan el evento; y `size` usa un
  único vocabulario. Lee la misma referencia de props generada del JSDoc que ya usa
  `propsDocCoverage.test.mjs`. Las excepciones viven en dos mapas, cada una con su motivo escrito.
- `KapiChatDivider`: la prop `tone` pasa a llamarse `variant`, y el tipo `KapiChatDividerTone` pasa a
  `KapiChatDividerVariant`. Lo que el separador distingue (`"day"` / `"unread"`) nunca fue un color, y
  `tone` está reservado para el color semántico; era el único lugar de la librería donde no lo era, y lo
  encontró el gate nuevo. Los nombres viejos siguen funcionando como alias `@deprecated` hasta 1.0, y si
  vienen los dos gana `variant`. El atributo que emite al DOM pasa de `data-tone` a `data-variant`: si
  estabas estilando `.kapi-chatdiv[data-tone="unread"]` desde afuera, cambialo.

## 0.13.0

### Correcciones de la auditoría de adopción

- Corregido: `KapiTable` con paginación de servidor y `KapiPagination` ya no avisan `onPageChange(1)` cuando
  `total` es 0 (ni `KapiTable` mientras `loading`): un padre que vacía el total al pedir otra página no
  podía salir de la página 1 y perdía una página inicial tomada de la URL. Con datos, una página fuera de
  rango se sigue corrigiendo.
- Corregido: un diálogo dibujado dentro de otro (`KapiConfirm` como hijo de un `KapiModal`): Escape cerraba
  los dos y se perdía el formulario de abajo. Ahora cierra sólo el de arriba.
- Corregido: `KapiDatePicker` y `KapiDateRangePicker` dentro de un modal u offcanvas: Escape en el campo, con
  el calendario abierto, cerraba también el contenedor. Ahora cierra sólo el calendario, como `KapiSelect`:
  ese Escape se consume y no llega a un `onKeyDown` de un ancestro (con el calendario cerrado sí llega).
  `KapiFacetedSearch` sigue cancelando la faceta de fecha con un solo Escape, que tampoco llega ya a un
  `onKeyDown` de un ancestro.
- Corregido: `KapiDatePicker` confirmaba un año a medio escribir (`12/05/202` → año 202). Un año de 3 dígitos
  es texto inválido y se restaura; `parseText` lo devuelve como `undefined`.
- Corregido: «Hoy» de `KapiDatePicker` en modo fecha avisaba dos veces (con la hora actual y, al salir, a
  medianoche). Ahora avisa una vez, a medianoche, igual que un día de la grilla.
- Corregido: `KapiDatePicker` con un `value` o `defaultValue` que es `Invalid Date` rompía el render («Too
  many re-renders»), y `KapiDateRangePicker` mostraba `NaN/NaN/NaN`. Una fecha inválida vale como vacía.
- Corregido: `KapiSelect` con un valor que no tiene opción conocida (`loadOptions` con valor precargado, u
  `options` que todavía no lo traen) se veía vacío y sin botón de limpiar aunque el formulario enviaba el
  valor. Ahora muestra el valor tal cual hasta conocer su label y se puede limpiar; con `loading` sigue
  mostrando el placeholder, y la cadena vacía (`value=""`) sigue siendo «sin valor». `renderValue` recibe
  para ese valor una opción de respaldo sin `data`. Para ver el label de entrada en modo async, pasa la
  opción en `options`.
- Corregido: `useHotkey("/")` y `useHotkey("?")` no disparaban en teclados donde ese carácter se escribe con
  Shift (`/` es Shift+7 en es/latam). Para un carácter sin mayúscula/minúscula el Shift ya no se compara,
  salvo que el combo lo nombre; las letras y la barra espaciadora siguen exigiendo el Shift exacto.
- Corregido: `kapiToast.promise` perdía el resultado si el toast de carga ya no estaba (cerrado a mano o
  desalojado por toasts más nuevos): ahora el éxito o el error salen en un toast nuevo.
- Corregido: `KapiCurrencyInput` perdía el signo de un importe negativo al salir del campo (el formulario
  enviaba el valor en positivo). `parseCurrency` y `maskCurrencyInput` leen y conservan un `-` inicial, así
  que también se puede tipear un importe negativo empezando por `-`.
- Agregado: aviso de desarrollo (una vez, nunca en producción) en `KapiTable` y `KapiDataTable` cuando hay
  filas sin valor en `keyField` o con el mismo valor: sin `keyField` y con filas sin `id`, un clic
  seleccionaba todas las filas y nada lo señalaba.
- Corregido: un overlay con `<dialog>` (`KapiModal`, `KapiSplitModal`, `KapiCommandPalette`, `KapiConfirm`…)
  que ya estaba abierto en el primer render se perdía en cuanto cambiaba su raíz de portales (la raíz
  `.kapi` recién existe después de montar): el nodo nuevo nunca pasaba por `showModal()`. Ahora se vuelve a
  abrir en la raíz nueva; vale también para una raíz que un `KapiPortalRootProvider` fija después.
- Corregido: Node no podía cargar el paquete (`ERR_UNKNOWN_FILE_EXTENSION` por `dist/css/none.css`): fallaban
  el SSR de Vite con el paquete externalizado, los tests de una app y cualquier script. Sin la condición
  `kapi-css`, `#kapi-css/*` resuelve ahora a un módulo JS vacío (`dist/css/none.js`). El build lo verifica
  (`scripts/check-node-import.mjs`). Las dos formas de CSS (`styles.css` y por componente) no cambian.
- Corregido: los tipos no resolvían con `moduleResolution: node16`/`nodenext` (el paquete quedaba sin
  exports, `TS2305`): los `.d.ts` publicados llevan ahora la extensión en sus especificadores relativos y ya
  no importan CSS (`scripts/fix-dts.mjs`, que falla el build si queda alguno sin resolver).
- Agregado: `KapiRoot`, la raíz mínima para embeber unos pocos componentes en una página que ya existe. Es un
  `.kapi` como el de `KapiShell` (tokens, tema, fuente, `dir`, `brandTheme`, `storageNamespace`) sin el marco
  de la app: la clase `.kapi--embed` deshace el layout que `.kapi` trae (fila flex, `100dvh`, recorte y fondo
  de página), así que mide lo que su contenido y deja ver el fondo del host. Sin rail, panel ni clic derecho.
  El `.kapi` de siempre no cambia.
- Corregido: con varias raíces `.kapi` en una página, los overlays sin ancla (modal, offcanvas, confirm,
  paleta de comandos, carga, toasts) se montaban siempre en la primera, con su tema. `KapiShell` y `KapiRoot`
  fijan ahora su propio elemento como raíz de portales: cada raíz se queda con los suyos, y con raíces
  anidadas manda la más cercana. Una app con una sola cáscara los sigue montando en ella, y un
  `KapiPortalRootProvider` de la app sigue ganando. `useKapiRoot()` sin ancla devuelve ahora esa raíz en
  vez del primer `.kapi` del documento, así que `KapiFab` también se monta en la suya; con ancla no cambia.
- Corregido: hijos directos del contenido de `KapiShell` que se aplastaban cuando la página era más alta que
  la ventana (medido en Chrome: `KapiTabs` 40 → 8 px, `KapiAccordion` 145 → 2 px, `KapiCard` 667 → 36 px con
  el contenido saliéndose de la tarjeta). Ahora conservan su alto ahí `KapiTabs`, `KapiAccordion`, `KapiCard`,
  `KapiTable` con `card`, `KapiTree` con `virtual`, `KapiInputGroup`, `KapiInput` y `KapiTextarea` (y las
  máscaras), `KapiFileViewer`, `KapiTruncate`, `KapiSkeleton`, `KapiDivider`, `KapiNotificationBell` y
  `KapiPageHeader`. Lo que está hecho para llenar y encogerse sigue igual: `KapiTable fill`,
  `KapiScrollArea`, `KapiChatThread` y cualquier hijo con `flex: 1; min-height: 0` (las reglas nuevas tienen
  especificidad cero, así que un `flex` de la app gana). Una `KapiCard` que dependía de encogerse sin
  `flex: 1` para que scrollee algo adentro necesita ahora ese `flex: 1`.
- Cambiado: el menú de `KapiSelect` se virtualiza solo cuando tiene más de 200 opciones a la vista (antes
  hacía falta `virtual`). Medido en jsdom con 10.000 opciones: abrir baja de ~650 ms y 20.000 nodos a ~10 ms
  y 32, cada flecha de ~150 ms a ~2 ms y cada tecla de búsqueda de ~300 ms a ~15 ms. Teclado, typeahead,
  `aria-activedescendant`, la opción elegida a la vista al abrir, grupos, `allOption`, «Crear …» y la carga
  async no cambian; las opciones montadas llevan `aria-setsize`/`aria-posinset`. Hasta 200 opciones el menú
  es el de antes, y una búsqueda que deja 200 o menos vuelve a la lista completa. `virtual={false}` lo apaga
  y `virtual` lo fuerza. No se activa solo con `renderOption` (alto de fila desconocido) ni cuando el menú
  toma el ancho de sus opciones (`variant="chip"`, dentro de un `KapiInputGroup`): ahí sigue haciendo falta
  `virtual`. Ojo en tests con jsdom: un Select de más de 200 opciones monta sólo las primeras ~15; para buscar
  una lejana por su texto, filtra o navega con el teclado, o pasa `virtual={false}`.
- Corregido: `KapiSelect` buscaba cada opción en la lista de elegidas (`includes`/`find`), un costo de
  opciones × elegidas en cada render. El estado elegido sale ahora de un conjunto armado una vez por valor,
  también al abrir, en el typeahead y en Shift + click.
- Corregido: en el menú sin virtualizar de `KapiSelect`, cada flecha, cada movimiento del puntero y cada
  elección volvían a dibujar todas las opciones (y a llamar a `renderOption` por cada una). Ahora sólo se
  redibujan las filas cuyo estado cambió; el DOM y el contrato de `renderOption(opt, ctx)` no cambian. Un
  `renderOption` u `options` nuevos (otra identidad) siguen redibujando todo. Medido en jsdom con el menú
  completo (`virtual={false}`) de 10.000 opciones: cada flecha baja de ~150 ms a ~45 ms, y con `multiple` y
  5.000 elegidas (sin contar sus chips) de ~390 ms a ~50 ms. Dibujar miles de chips en el control sigue
  costando lo mismo.
- Corregido: cada `KapiTabs`, `KapiSegmented`, `KapiRail`, `KapiScrollArea` y lista de panel registraba sus
  propios listeners de `window` (200 `KapiTabs`: 200 de scroll y 400 de resize, los del indicador sin
  throttle). `onViewportChange` comparte ahora un solo juego de listeners y un solo frame por ventana entre
  todos sus suscriptores (overlays incluidos): 200 `KapiTabs` son 1 de scroll y 1 de resize. El indicador
  deslizante re-mide una vez por frame y ya no escucha scroll. Cada instancia conserva su `ResizeObserver`
  (mira su propio tamaño). `onViewportChange` suma la opción `events: "resize"`.
- Corregido: `KapiDatePicker` y `KapiDateRangePicker` cerrados seguían suscriptos al clic afuera: con 200 en
  pantalla, cada `pointerdown` de la página costaba ~0,45 ms (ahora ~0,007 ms). Sólo escuchan con el
  calendario abierto; lo tipeado se sigue confirmando al salir del campo.
- Corregido: el contexto del modo mini de `KapiContextPanel` y el handle de panel de `KapiOffcanvasStack`
  (`useKapiOffcanvasPanel`) eran un objeto nuevo en cada render y volvían a dibujar a todos sus lectores.
  Ahora son estables: el handle sólo cambia si cambia el nivel del panel.
- Corregido (tipos): con `exactOptionalPropertyTypes`, un wrapper que desestructura props opcionales y las
  reenvía no compilaba (TS2375): 565 props y campos opcionales no admitían `undefined`. Ahora todo
  miembro opcional de un tipo público se escribe `?: T | undefined` (props, ítems, opciones, columnas,
  opciones de hooks), y un test lo exige. Y las props de colección aceptan arreglos de sólo lectura
  (`as const`): `options` y `value` de `KapiSelect`, `items` de `KapiTabs`, `KapiSegmented`, `KapiFilterChips`,
  `KapiMenuButton`, `KapiContextMenu`, `KapiRail`, `KapiBreadcrumb`, `KapiAccordion`, `KapiPanelGroup`,
  `KapiDescriptionList`, `KapiTimeline`, `KapiNotificationBell` y `KapiAccountMenu`, `nodes` de `KapiTree`,
  `steps` de `KapiSteps` y `KapiWizard`, `sections` de `KapiContextPanel`, `groups` de
  `KapiCommandPalette`, `options` de `KapiDropdown`, `actions` de `KapiFab`, `breadcrumbs` de
  `KapiPageHeader`, `pageSizeOptions`, `toolbarActions`, `contextMenu`, `rowMenu` y `pinnedColumns` de
  `KapiTable` y los valores controlados (`value` de `KapiTagInput`, `openIds`, `expandedIds`,
  `selectedIds`). Los callbacks siguen entregando arreglos mutables (`onChange(value: string[])`,
  `onSelectedIdsChange(ids)`…), así que un setter de `useState<T[]>` sirve igual que antes. Las
  colecciones anidadas de un ítem (`options` de un grupo, `children` de un nodo, `items` de un submenú,
  `commands`, `keywords`, `items` de una sección) no cambian: siguen siendo arreglos mutables en el tipo,
  así que recorrerlas, aplanarlas u ordenarlas compila igual que antes (y un `as const` con colecciones
  anidadas sigue sin aceptarse). Lo único que cambia para quien lee: si un wrapper guarda una de esas
  props en una variable de tipo mutable (`const items: KapiTabItem[] = props.items`), ahora tiene que
  declararla `readonly KapiTabItem[]`. Sin cambios en runtime, salvo que `KapiSelect` múltiple, al crear
  una opción que ya estaba elegida, avisa con una copia del valor en vez del mismo arreglo.
- Corregido (tipos): `dist/hooks/themeDeriveLogic.d.ts` importaba un tipo de `@kapiuara/tokens`, que es sólo
  una dependencia de desarrollo: con `skipLibCheck: false` la app fallaba con TS2307. `deriveTheme` ahora
  devuelve ``Partial<Record<`--kapi-${string}`, string>>`` (las mismas claves, sin el tipo ajeno), y el build
  falla si un `.d.ts` importa un paquete que no es dependencia ni peer.
- Agregado: `@kapiuara/ui/package.json` está en `exports`, para las herramientas que leen el manifiesto
  del paquete (antes: `ERR_PACKAGE_PATH_NOT_EXPORTED`).
- Agregado: `kapiToast(...)` sin ningún `KapiToastContainer` montado avisa una vez por consola (antes el
  toast no se veía y nada lo señalaba), igual que `kapiConfirm` sin `KapiDialogHost`. Un toast mostrado
  justo antes de que monte el contenedor no avisa.
- Agregado: un overlay (menú, diálogo, toast, popover) en una página sin ninguna raíz `.kapi` avisa una vez
  por consola: antes se montaba en `<body>` sin los tokens del tema y se veía sin estilos sin que nada lo
  señalara. Un overlay abierto en el primer render, que resuelve antes de que la raíz esté en el documento,
  no avisa.

### Patrones de la primera app

- Agregado: `KapiPageHeader` acepta `breadcrumbs` (ítems de `KapiBreadcrumb`) y dibuja las migas arriba del
  título; se ocultan con la cabecera colapsada. Sin la prop no cambia nada.
- Agregado: hook `useFieldErrors(errors)` (tipos `UseFieldErrorsResult`, `UseFieldErrorsFieldProps`,
  `KapiFieldErrors`): muestra cada error recién cuando el campo se tocó (`onBlur`) o se intentó enviar
  (`submit()`), con `fieldProps(name, help?)` para esparcir `invalid`/`help`/`onBlur` en un control o un
  `KapiField`.
- Agregado: `KapiSelect` (modo simple) acepta `allOption` (`true` o un texto): una opción «Todas» primera en el
  menú que equivale a `null`; con `value={null}` se muestra en lugar del `placeholder`. Nueva label `all` en la
  clave `select` ("Todas"). Sin la prop no cambia nada.

### Internos: huecos de tests

- Corregido: el popover de «+N» de `KapiEventCalendar` (rol `dialog`) no tenía nombre accesible; ahora se
  nombra con `labels.moreTitle` («Eventos del 10/11»), como ya decía su JSDoc.
- Agregado: tests DOM con axe de `KapiEventCalendar`, `KapiTableToolbar`, `KapiSelectMenu`, `KapiCalendarGrid`
  y de los componentes de display que no tenían axe, y tests de los hooks públicos que ningún test llamaba.

### Internos: avisos de API deprecada y helpers internos

- Agregado: la librería corre `@typescript-eslint/no-deprecated` (lint con tipos) sobre su código y el demo; el
  README suma la receta «Avisos de API deprecada» para que una app vea los alias deprecados en su lint.
- Cambiado: `KapiCanvasForm` tipa `onSubmit` con `SubmitEvent<HTMLFormElement>` (React 19 deprecó `FormEvent`).
  Un handler escrito con `FormEvent` sigue compilando.
- Deprecado: `resolveOpen` y `resolveCollapsed` (internos, se quitan en 1.0: `open ?? internalOpen`).
- Deprecado: 159 helpers de lógica pura que se exportaban sólo para testear. Siguen exportados hasta 1.0 (la
  superficie pública no cambia); el JSDoc dice qué componente o hook usar en su lugar:
  - usa `KapiAccessCard`: `accessCardAffordance`, `accessCardClasses`, `isActivationKey`.
  - usa `KapiAccordion`: `normalizeOpenIds`, `toggleOpenId`.
  - usa `KapiAnnotation`: `annotationClasses`, `annotationRole`.
  - usa `KapiAnnotation` o `KapiAutocomplete` o `KapiSelect`: `resolveKapiRoot`.
  - usa `KapiAutocomplete` o `KapiNumberStepper` o `KapiTextarea`: `inputClasses`.
  - usa `KapiAvatarGroup`: `avatarOverlapPx`, `overflowLabel`, `splitAvatarGroup`.
  - usa `KapiAvatar`: `colorIndexFrom`.
  - usa `KapiAvatar` o `KapiAccountMenu` o `KapiRailAccount`: `initialsFrom`.
  - usa `KapiBarChart`: `barCategoryOrder`, `barStackTotals`, `barValueLabelPredicate`.
  - usa `KapiBarChart` o `KapiLineChart`: `barHeight`, `barScale`, `barTickLabel`.
  - usa `KapiBreadcrumb`: `breadcrumbKinds`.
  - usa `KapiBulkBar`: `selectedCountLabel`.
  - usa `KapiCalendar` o `KapiDatePicker`: `localizedCalendarLabels`.
  - usa `KapiCalendar` o `KapiEventCalendar`: `monthTitle`.
  - usa `KapiCard`: `cardClasses`, `hasCardHeader`.
  - usa `KapiChatThread`: `shouldFollowBottom`.
  - usa `KapiChecklist`: `checklistBulkState`, `filterChecklistItems`, `orderedChecklistValue`, `setChecklistItems`.
  - usa `KapiCommentComposer` o `KapiComposer`: `canSubmitComment`.
  - usa `KapiComposer` o `KapiCommentComposer`: `isSubmitShortcut`.
  - usa `KapiContextPanel`: `canCollapse`, `ctxPanelClasses`.
  - usa `KapiCountdown`: `bucketFor`, `chipText`, `describeCountdown`, `parseTarget`, `resolveTones`.
  - usa `KapiDataTable` o `KapiTable`: `effectiveColumnWidth`, `nextSortState`.
  - usa `KapiDatePicker` o `KapiDateRangePicker`: `datePatternFor`.
  - usa `KapiEventCalendar` o `KapiDateRangePicker`: `calendarNames`.
  - usa `KapiFacetedSearch`: `facetKeyAction`, `facetMenuItems`, `facetOperators`, `toDateRangeValue`, `toDateValue`.
  - usa `KapiFileItem`: `fileItemKind`, `fileMetaParts`.
  - usa `KapiFileViewer`: `fileNameFromUrl`.
  - usa `KapiFilterChips`: `activeChipIndex`, `chipAriaLabel`, `filterChipClasses`, `nextChipIndex`.
  - usa `KapiHeatmap`: `heatLegendRanges`, `heatMax`, `heatStep`.
  - usa `KapiIconTile`: `iconTileClasses`, `iconTileRadiusPx`, `iconTileSizePx`.
  - usa `KapiInputGroup`: `inputGroupAddonClasses`, `inputGroupClasses`.
  - usa `KapiInput`: `hasAdornments`, `inputBoxClasses`.
  - usa `KapiLineChart`: `lineEndpoint`.
  - usa `KapiLineChart` o `KapiSparkline`: `areaPath`, `linePath`, `linePoints`.
  - usa `KapiModal`: `originWithinCard`.
  - usa `KapiNavBadge`: `badgeClasses`, `navBadgeView`.
  - usa `KapiNotificationBell`: `bellTriggerLabel`.
  - usa `KapiOfflineBanner`: `nextOfflineBannerPhase`, `offlineBannerClasses`.
  - usa `KapiPanelGroup`: `formatCount`, `panelGroupClasses`.
  - usa `KapiProgress`: `circleDash`, `clampPercent`, `progressClasses`.
  - usa `KapiRail` o `KapiNavBadge`: `navBadgeA11yText`.
  - usa `KapiShell`: `themeRootStyle`.
  - usa `KapiSparkline`: `sparklineLabel`, `sparklineMax`.
  - usa `KapiStat`: `statClasses`.
  - usa `KapiSteps`: `resolveSteps`, `stepsClasses`.
  - usa `KapiTableFilter`: `filterColumnOptions`, `isFilterActive`.
  - usa `KapiTable`: `clampColumnWidth`, `datasetActionLabel`, `datasetHintLabel`, `datasetNoticeState`, `datasetSelectedLabel`, `pinColumns`, `resizeColumn`, `setColumnPin`, `setSidePins`, `stickyKeysOf`, `toggleColumnVisibility`, `visibleColumnsOf`.
  - usa `KapiTabs`: `nextTabId`, `tabClasses`, `tabPanelId`.
  - usa `KapiTag`: `tagClasses`.
  - usa `KapiTimeline`: `showConnector`, `timelineDotClass`.
  - usa `KapiTruncate`: `isTruncated`.
  - usa `KapiTypingIndicator`: `typingText`.
  - usa `useBottomBarInset`: `bottomBarInset`.
  - usa `useGrowOrigin`: `rectCenter`.
  - usa `useKapiTheme` o `usePersistentState`: `storageKey`.
  - usa `useOnlineStatus`: `createOnlineStore`.
  - usa `usePersistentState`: `parseStored`, `serializeStored`.
  - usa `usePlacement`: `samePlacement`.
  - usa `useRecent`: `addRecentEntry`, `removeRecentEntry`.
  - usa `useScrollCollapse`: `collapsedFromIntersection`, `normalizeRootMargin`.
  - usa `useScrollEdges`: `pageTarget`, `revealTarget`, `sameScrollEdges`, `scrollEdges`.
  - usa `useSlidingIndicator`: `slidingIndicatorBox`.
  - sin reemplazo (se quitan en 1.0): `alertRole`, `applyRangeSelection`, `checkCardClasses`, `checklistItemText`, `compareSortValues`, `countdownBreakdown`, `createDialogStore`, `createToastStore`, `descriptionListClasses`, `dividerClasses`, `fieldClasses`, `filterTerms`, `formatClock`, `headerMenuActions`, `helpClasses`, `iconButtonClasses`, `isOutsidePopover`, `maxScroll`, `ratingClasses`, `readOnline`, `remainingMs`, `rowMatchesFilter`, `selectClasses`, `shiftIntoView`, `sliderClasses`, `sortRows`, `sparklineTrend`, `stepperClasses`, `svgY`, `tagInputClasses`, `textareaClasses`, `unsavedGuardHandler`, `viewportInsetBottom`.
- Siguen públicos (no deprecados) los helpers que el README documenta o el demo usa, y los de uso general:
  formato y validación (`formatCuit`, `formatDni`, `formatCurrency`, `parseCurrency`, `formatPercent`,
  `isValidCuit`, `cuitCheckDigit`), color (`contrastRatio`, `relativeLuminance`, `readableForeground`,
  `mixColors`), movimiento y overlays (`prefersReducedMotion`, `onViewportChange`, `rafThrottle`,
  `placePopover`), locale y dirección (`resolveFormatLocale`, `weekStartForLocale`, `directionOf`,
  `logicalArrowKey`), tabla (`normalizeFilterText`, `buildCsv`, `csvCell`), tema y preferencias
  (`resolveTheme`, `themeStorageKeys`, `tourStorageKey`, `matchesQuery`), `withLabels` y `fieldControlProps`.
- Corregido (docs): JSDoc de `KapiAutocomplete` y de `menuKeyboardLogic` en español; el contador de `KapiTabs` y
  `KapiSegmented` documenta que usa el locale de formato del provider, no siempre el español.

### Internos: rendimiento de `KapiTextarea` y `KapiTable`

- Mejorado: `KapiTextarea autosize` ya no lee el layout (`scrollHeight`) en cada render: mide al montar, al
  cambiar `value`, `rows` o `maxRows`, al escribir y cuando cambia su ancho (`ResizeObserver`, un recálculo por
  frame). Un re-render del padre que no toca el campo no fuerza reflujo.
- Mejorado: las filas de `KapiTable` ya no se redibujan todas cuando la pantalla pasa props inline:
  `onRowClick`, `rowMenu` y `onCopy` llegan a las filas como callbacks estables (siempre la versión del último
  render) y `columns`, `labels` y `columnWidths` inline se comparan por contenido. Tildar una fila redibuja solo
  esa fila. Las render props (`render` de columna, `actions`, `renderSubComponent`, `getRowProps`) siguen
  comparándose por identidad, así un cambio de su resultado se ve siempre.

### Internos: capas, teclado de listas y dirección

- Corregido: `KapiContextMenu`, el panel «Columnas» de `KapiTable` y `KapiAccountMenu` descartan con Escape por la
  pila compartida de capas: dentro de un `KapiModal`, Escape cierra solo la capa de arriba también cuando el foco
  ya salió de ella (antes cerraba el modal y la capa juntos). El foco vuelve al disparador como antes.
- Corregido: con el panel «Columnas» de `KapiTable` cerrado, Escape con el foco en el botón «Columnas» ya no se
  pierde: dentro de un modal lo cierra.
- Corregido: Escape con el foco dentro de un menú o panel abierto (`KapiContextMenu`, `KapiAccountMenu`,
  `KapiMenuButton`, el panel «Columnas» de `KapiTable`, `KapiPopover`, `KapiNotificationBell`, `KapiFab`,
  `KapiShapeSheet` y el popover interactivo de `KapiAnnotation`) cierra solo esa capa y no llega a los `onKeyDown`
  de la app que la envuelven, como antes: un panel de la app que cierra con Escape no se cierra junto con el menú.
  Un submenú sigue volviendo al ítem padre con Escape.
- Corregido: `KapiTextarea autosize` con un valor de varias líneas dentro de un `KapiModal` ya no queda recortado al
  abrir: se medía antes de `showModal()` (sin ancho) y la primera notificación del `ResizeObserver` se ignoraba;
  ahora mide si el ancho difiere del de la medida al montar.
- Corregido: `KapiFab`, `KapiOffcanvas` (`side="start" | "end"`) y `KapiTooltip` toman la dirección del `dir`
  declarado en el DOM antes que la del `KapiLocaleProvider`, como el CSS y el teclado: con `KapiShell dir="ltr"`
  dentro de un provider `dir="rtl"` ya no se dibujan espejados. Sin `dir` en el DOM manda el provider, también
  para `KapiTooltip` al abrir (antes arrancaba con el lado del provider y al medir pasaba al de LTR).

### Menús, cuenta en el rail, alertas y select: piezas que faltaban

- Agregado: `KapiMenuButton` suma `size` (la escala de `KapiButton`), `disabled`, estado `open` / `defaultOpen` /
  `onOpenChange(open)`, disparador solo ícono (`label` omitido: botón cuadrado con `icon` y `aria-label`, que el
  tipo exige) y `chevron` (por defecto visible con texto y oculto solo con ícono). `label` pasa a ser opcional;
  `label={null}` sigue dibujando el botón de antes (ícono y chevron, no cuadrado).
- Corregido: Escape y el clic afuera de `KapiMenuButton` van por la pila compartida de capas (`useDismiss`): dentro
  de un modal Escape cierra solo el menú y el siguiente cierra el modal.
- Agregado: `KapiRailAccount`, el disparador de la cuenta en el `footer` de `KapiRail` (avatar con iniciales +
  «Cuenta», `aria-haspopup`/`aria-expanded` con `open`; en un rail `compact` el texto va a `aria-label` y a un
  tooltip). Reemplaza al botón armado a mano con las clases internas `kapi-rail__item--account` /
  `kapi-rail__avatar`. `KapiRailLabels` suma `account` («Cuenta»).
- Agregado: `KapiAlert` suma `icon` (sin la prop, el del tono; `false` lo oculta; un nodo propio lo reemplaza) y
  `onClose`, que dibuja una X con nombre accesible de la nueva clave de textos `alert` (`DEFAULT_ALERT_LABELS`,
  `KapiAlertLabels`: «Cerrar aviso») y prop `labels`. `className` se une con `joinClasses`.
- Agregado: `KapiSelect` `renderOption(opt, ctx)` recibe `{ selected, active, disabled, query }`
  (`KapiSelectRenderContext`; la forma de un argumento sigue valiendo) y `renderValue(selected)` dibuja el
  disparador cerrado con valor (reemplaza el texto en simple y los chips en `multiple`).
- Corregido: el `<input type="hidden">` de `KapiSegmented` con `name` ya no se envía cuando el control está
  `disabled`, como un campo nativo deshabilitado. Si un formulario contaba con ese valor, habilítalo o léelo del
  estado.

### `KapiTable`: paginación en el cliente

- Agregado: `pagination={{ mode: "client" }}` (`KapiTableClientPagination`): la tabla filtra, ordena y después corta
  la página de `rows`; acota la página si las filas se achican y vuelve a la 1 cuando cambia el filtro o el tamaño
  de página. Estado `page` / `defaultPage` / `onPageChange` y `pageSize` / `defaultPageSize` (10) /
  `onPageSizeChange`, `pageSizeOptions` y `showEdges`. «Seleccionar todo» marca la página visible (como en el modo
  servidor) y el CSV exporta todas las filas filtradas y ordenadas. Sin `mode`, la paginación de servidor no cambia
  (`KapiTablePagination` suma `mode?: "server"` y ahora se exporta del paquete).

### Formularios: un solo `label`, `chipLabel`, `readOnly` y textos de estado

El nombre nuevo es el canónico; el viejo queda como alias `@deprecated` con el mismo dibujo hasta 1.0.

- Agregado: `label`, `help` y `fieldClassName` en `KapiSelect`, `KapiDatePicker`, `KapiDateRangePicker`,
  `KapiTagInput`, `KapiRating` y `KapiSegmented`: con `label` o `help` el control se envuelve solo en un `KapiField`,
  por el mismo camino que `KapiInput` (`KapiTextarea`, `KapiAutocomplete` y `KapiNumberStepper` pasan a usarlo sin
  cambio visible). `KapiSlider` y `KapiChecklist` conservan su título propio en `label` y suman `help`.
- Renombrado: el rótulo del chip es `chipLabel` en `KapiSelect variant="chip"`, `KapiDatePicker` y
  `KapiDateRangePicker`; en el chip, `label` sin `chipLabel` sigue siendo el rótulo (alias deprecado). Los pickers
  suman `variant: "field" | "chip"` (`KapiDatePickerVariant`); sin ella, la regla de siempre (`icon`, `chipLabel` o
  `label` arman el chip). `label` de `KapiSelect` pasa de `string` a `ReactNode`.
- Renombrado: `emptyMessage` / `loadingMessage` (ReactNode) y `loadDelay` (ms) en todos: `KapiSelect`
  (`noOptionsMessage` deprecado; `loadingMessage` pasa a ReactNode), `KapiAutocomplete` (`noResultsText`,
  `loadingText`, `debounceMs`), `KapiCommandPalette` (`emptyLabel`), `KapiChatList` (`empty`) y `KapiTableFilter`
  (`debounce`). Precedencia: canónico > alias > `labels`.
- Agregado: `KapiSwitch` acepta `label`: el texto va dentro de su propio `<label>` (clase `kapi-switchfield`); sin
  `label`, el marcado no cambia.
- Agregado: `readOnly` en `KapiSelect`, `KapiDatePicker`, `KapiDateRangePicker`, `KapiAutocomplete`,
  `KapiNumberStepper`, `KapiTagInput`, `KapiChecklist`, `KapiSegmented`, `KapiSlider` y `KapiRating`, y
  `KapiField readOnly` por contexto: enfocable, valor visible y copiable, sin editar ni abrir, con `aria-readonly`
  donde el rol lo admite y fondo `--kapi-soft`.
- Agregado: `KapiSegmented` suma `disabled` (entero y por ítem; el teclado saltea los deshabilitados con el mismo
  motor que los menús, `nextEnabledIndex`) y `size: "sm" | "md"` (`KapiSegmentedSize`).
- Agregado: `KapiTabs` suma `disabled` (entero y por pestaña) y `size: "sm" | "md"` (`KapiTabsSize`); `KapiFilterChips`
  suma `disabled` (entero y por chip). El teclado saltea los deshabilitados con `nextEnabledIndex`, y si la opción
  activa está deshabilitada el tab stop pasa a la primera elegible. `nextTabId`, `nextChipIndex` y `activeChipIndex`
  aceptan un predicado `isDisabled` opcional (sin él, el resultado de siempre).
- Corregido: si el `value` de `KapiTabs` no coincide con ninguna pestaña, la primera habilitada queda alcanzable con
  Tab (antes ninguna lo estaba).
- Arreglado: el contexto de `KapiField` ya no se recrea cuando `label` es un nodo nuevo en cada render.

### Renombres: color y forma en botones, ítems de menú y acciones de tabla

El nombre nuevo es el canónico; el viejo queda como alias `@deprecated` con el mismo dibujo hasta 1.0.

- `KapiButton` y `KapiMenuButton`: `variant` mezclaba color y forma (`primary`, `outline-danger`,
  `tonal-success`…). Ahora `tone` es el color (`KapiButtonTone`, cualquier `KapiTone`) y `variant` la forma
  (`KapiButtonAppearance`: `solid` · `outline` · `tonal` · `ghost`): `variant="outline-danger"` →
  `tone="danger" variant="outline"`, `variant="primary"` → `tone="primary"`, `variant="tonal"` →
  `tone="primary" variant="tonal"`. Los valores combinados se leen por valor; si llegan con `tone`, gana `tone`.
  `KapiButtonVariant` queda como tipo deprecado. `variant="tonal"` sin `tone` sigue siendo `primary`.
- Agregado: las combinaciones que no tenían valor combinado (`tone="info" variant="outline"`, `tonal` en `info` y
  `neutral`, `ghost` en cada color) tienen su clase (`kapi-btn--outline-info`, `--tonal-info`, `--tonal-neutral`,
  `--ghost-<tono>`).
- Cambiado: el viejo `variant="tonal"` dibuja la clase `kapi-btn--tonal-primary` (mismas declaraciones);
  `.kapi-btn--tonal` sigue en el CSS.
- `KapiMenuItem` y los ítems de `toolbarActions` (`KapiTableActionItem`): `danger: true` → `tone: "danger"`
  (`KapiMenuItemTone`). Misma clase `is-danger`.

### Toasts: forma objeto, persistentes, `update`, `promise` y pausa

- Agregado: `kapiToast.show({ tone, title, description, action, duration, id })` y la misma forma objeto en
  `kapiToast.success|danger|info|warning` (el texto como primer argumento sigue igual).
- Agregado: `kapiToast.update(id, cambios)` (con `duration` reinicia el timer) y `kapiToast.promise(promesa, { loading,
success, error })`: toast de carga persistente con spinner que pasa a `success` o `danger` (textos fijos o funciones
  del valor o del error); devuelve la misma promesa.
- Arreglado: `duration: Infinity` cerraba el toast al instante; ahora `null` o `Infinity` lo dejan hasta que se cierra.
- Cambiado: los timers se pausan con el puntero encima de la pila o el foco adentro.
- Cambiado: los toasts `danger` se anuncian con `aria-live="assertive"` y se muestran arriba de la pila.
- Tipos nuevos: `KapiToastShowOptions`, `KapiToastUpdate`, `KapiToastPromiseMessages`, `KapiToastMessage`;
  `KapiToastItem` suma `description`, `loading` y `duration`.

### `.kapi-subtitle` en la librería

- Agregado: `.kapi-subtitle` (subtítulo de sección, junto a `.kapi-title`) pasa a la base. Antes solo existía en el
  CSS del demo y las apps que la usaban quedaban sin estilo.

### Modal bloqueante: `closeButton` y `dismissible`

- Agregado: `closeButton` y `dismissible` en `KapiModal`, `KapiSplitModal`, `KapiOffcanvas` y `KapiCanvasForm`.
  `closeButton={false}` oculta la X; `dismissible={false}` apaga Escape, el click en el fondo y la X de una vez (cada
  prop explícita gana). Por defecto nada cambia. En desarrollo se avisa si un diálogo sin X ni Escape no trae ningún
  botón para salir. Ver "Modal bloqueante" en el README.

### Corregido: contraste de los días de otro mes en el calendario

Los días de otro mes (`.kapi-dp__day--out`) tenían contraste 2.1:1 por una opacidad de 0.5; son botones elegibles,
así que ahora usan solo `--kapi-muted-2` (AA). Se ven algo más marcados en DatePicker, DateRangePicker y KapiCalendar.

### SSR e hidratación

- Arreglado: con SSR (Next.js, Remix) la hidratación ya no avisa desfasajes por el tema guardado, `useMediaQuery`,
  `usePersistentState` ni el estado inicial de `KapiContextSlot` según el ancho. En el servidor y en la pasada de
  hidratación usan su valor por defecto y el real llega en el render siguiente; una app sólo de cliente sigue
  leyéndolos en el primer render (sin destello). `useKapiThemeState` ya no escribe los defaults del servidor encima
  de lo guardado.
- Agregado: `KapiThemeScript` (`namespace`, `nonce`) y `kapiThemeScript()`: aplican el tema y el movimiento
  guardados a la raíz `.kapi` antes de pintar. La raíz de `KapiShell` lleva `suppressHydrationWarning`. Ver
  "SSR (Next.js, Remix)" en el README.
- Cambiado: `usePersistentState` relee la clave nueva en el mismo render en que cambia (antes, en un efecto).

### iframes y shadow DOM

- Arreglado: dentro de un `<iframe>` o de un shadow root abierto, el clic afuera y Escape cierran los popovers,
  menús, selects y paneles (antes escuchaban solo el `document` principal, y en un shadow root un clic adentro
  del popover lo cerraba porque el evento llegaba retargeteado al host). Cada documento lleva su pila de capas.
- Arreglado: `resolveKapiRoot(ancla)` busca la raíz `.kapi` en el shadow root del ancla y en el documento del ancla
  antes que en el documento principal. Sin ancla, igual que antes.
- Arreglado: el posicionamiento de menús, popovers, tooltips, el Tour y el FAB usa el viewport y el scroll/resize
  de la ventana del ancla; el foco (`activeElement`) atraviesa los shadow roots; el bloqueo de scroll de los
  modales es el del `body` de su documento; `prefersReducedMotion(el)` consulta el `matchMedia` de la ventana de `el`.
- Agregado: `KapiPortalRootProvider` (`root`) fija la raíz de portales de los overlays sin ancla (modales,
  offcanvas, paleta de comandos, carga, diálogos imperativos, Tour, toasts). `useKapiRoot(ancla?)` acepta un ancla.
  Ver "iframes y shadow DOM" en el README.

### Idiomas, primer día de la semana y RTL

- Agregado: `KapiLocaleProvider` acepta `weekStartsOn` (0 = domingo … 6 = sábado) y `dir` (`"ltr"`/`"rtl"`).
  Hooks nuevos: `useKapiFormatLocale()` (locale listo para `Intl`; `"es"` sin provider o con uno inválido),
  `useKapiWeekStart(prop)` y `useKapiDir()`. Helpers nuevos: `resolveFormatLocale`, `weekStartForLocale`,
  `directionOf`, `logicalArrowKey`; constantes `DEFAULT_KAPI_LOCALE` y `DEFAULT_WEEK_START`.
- Agregado: prop `weekStartsOn` en `KapiCalendar`, `KapiDatePicker`, `KapiDateRangePicker` y `KapiEventCalendar`
  (gana sobre el provider). Encabezados, filas y Home/End siguen el día de inicio.
- Cambiado: con un `locale` en el provider, la semana arranca en el día que dice ese locale (`en`/`en-US` →
  domingo). Sin provider, sin locale o con `es`/`es-AR`, sigue en lunes. Para fijar el lunes con otro locale:
  `weekStartsOn={1}`.
- Cambiado: los contadores de `KapiTabs`/`KapiSegmented`, los valores de los gráficos y del mapa de calor, y los
  números del aviso de dataset de `KapiTable` usan el locale del provider (antes siempre `"es"`). `KapiEventCalendar`
  toma los nombres de meses y días del locale del provider.
- Agregado: RTL. Con `dir="rtl"` en la raíz `.kapi` (o vía el provider en `KapiShell`) el CSS se espeja (propiedades
  lógicas; en LTR valen lo mismo), las flechas horizontales se invierten en Tabs, Segmented, FilterChips, Tree,
  Rating, submenús, calendarios y resize de columnas; `usePlacement` toma la dirección del ancla; las fijas de
  `KapiTable` se clavan al inicio/fin lógico y `.kapi-flip-rtl` espeja los íconos con sentido.
- Agregado: `KapiOffcanvas` acepta `side="start" | "end"` (siguen la dirección). Tipo `KapiOffcanvasSide`.
- Agregado: textos que antes no se podían pisar desde el provider: `table.datasetHint`/`datasetHintOne`/
  `datasetAction`/`datasetSelected`/`datasetSelectedOne`, `bulkBar.selectedOne`/`selectedMany`,
  `unsavedBar.changes`/`changesOne`/`changesMany`, y las claves nuevas `avatarGroup` (`overflow`, con `labels`
  en `KapiAvatarGroup`) y `loading` (`message` de `KapiLoading`). Los defaults en castellano no cambian; las
  funciones `countLabel`/`hintLabel`… siguen ganando.
- Interno: las celdas fijas de `KapiTable` usan `insetInlineStart`/`insetInlineEnd` en vez de `left`/`right`.
- Agregado (RTL, segunda parte): `KapiBarChart` y `KapiHeatmap` se espejan (categorías nominales); `KapiLineChart`
  y `KapiSparkline` siguen de izquierda a derecha (series en el tiempo; el plot de líneas lleva `dir="ltr"`).
  `KapiSlider`, `KapiEventCalendar`, `KapiAnnotation`, el borde con scroll (`kapi-fade-x`) y los chevrons de
  `KapiTree`/`KapiPanelGroup` también se espejan.
- Agregado: `KapiTooltip` acepta `prefer="start" | "end"`. Cambiado: el default pasa de `"right"` a `"end"` (igual
  en LTR; en RTL abre a la izquierda). Los tooltips de rail y paneles abren hacia el contenido en RTL.
- Agregado: `KapiFab` acepta `position="bottom-end" | "bottom-start" | "top-end" | "top-start"`. Cambiado: el
  default pasa de `"br"` a `"bottom-end"` (igual en LTR). El contenedor lleva la clase lógica del rincón
  (`kapi-fab-wrap--be`…, la que lo posiciona) y la física (`kapi-fab-wrap--br`…) como gancho. En RTL, un rincón
  físico se dibuja igual que en LTR (contenedor con `dir="ltr"`, texto de acciones y panel en RTL); uno lógico se
  espeja entero.
- Arreglado: `KapiOffcanvas` con `side="left" | "right"` en RTL se dibujaba del lado contrario; ahora es físico (el
  `<dialog>` lleva `dir="ltr"` y cada tarjeta `dir="rtl"`). En LTR no cambia nada.
- Agregado: `align="start" | "end"` en las columnas de `KapiTable`/`KapiDataTable`; `"left"`/`"right"` pasan a ser
  alias de `start`/`end` (en RTL, una columna `right` se alinea al fin). Salen las clases `is-align-start`/
  `is-align-end` además de las viejas.
- Agregado: `KapiDatePicker`/`KapiDateRangePicker` escriben la fecha con el orden y el separador del locale del
  provider (`mm/dd/yyyy` en `en-US`, `dd.mm.yyyy` en `de`…); sin provider o en castellano sigue `dd/mm/aaaa`. El
  placeholder por defecto sale del mismo patrón. `formatValue`/`maskInput`/`parseText` y sus pares de rango
  aceptan el patrón como argumento opcional (`datePatternFor(locale)`).
- Interno: `src/styles/rtlCss.test.ts` pone `pnpm check` en rojo ante una declaración física (`left`, `margin-right`,
  `text-align: left`…) que no esté en la lista de excepciones con su motivo. Se borró el keyframe sin uso
  `kapi-slide-right`.

### Virtualización de alto variable, también en Select y Tree

- Agregado: `KapiTable` acepta `rowHeight="auto"` con `virtual`: cada fila se mide al dibujarse (alto variable),
  con `estimatedRowHeight` (46 por defecto) para las que todavía no se midieron. En ese modo entran las filas
  expandibles (`renderSubComponent`). `virtual` con `rowHeight` numérico (o sin él) sigue igual: alto fijo.
- Agregado: `virtual` en `KapiSelect`: el menú dibuja solo las opciones a la vista. Teclado, typeahead, grupos,
  múltiple con Shift, búsqueda, async y "Crear …" funcionan igual; cada opción lleva `aria-setsize`/`aria-posinset`.
  Es opcional (no se activa por cantidad de opciones) para no cambiar el DOM de quien ya lo usa.
- Agregado: `virtual` y `maxHeight` (400 por defecto) en `KapiTree`: los nodos visibles se dibujan como lista
  plana con `aria-level`/`aria-setsize`/`aria-posinset` y el árbol scrollea; Home/End, flechas y type-ahead llevan
  el foco a un nodo no dibujado.
- Interno: un solo motor de virtualización (`virtualListLogic` + `useVirtualList`) para los tres; el cálculo de alto
  fijo de la tabla (`computeVisibleRange`) ahora delega en él con el mismo resultado.

### Deprecado: `clampMenuPosition`

- `clampMenuPosition` queda `@deprecated` con el mismo resultado hasta 1.0: es un wrapper del motor de
  posicionamiento. Usa `placePopover({ x, y }, size, viewport, { offset: 0, flip: false, shift: "both", margin })`,
  o `usePlacement` con esas opciones dentro de un componente.
- Interno: se borraron los helpers de posición que ya solo usaban los tests (`placeMenu`, `placeAutocompleteMenu`,
  `menuPositionFrom`, `placeActionMenu`, `clampMenuLeft` y `popoverPosition` del tour; ninguno era público). Sus
  casos quedaron fijados contra `placePopover` con las opciones de cada componente.

### Un solo cargador async para Select, Autocomplete y FacetedSearch

- Agregado: los loaders async reciben `signal`. `KapiAutocomplete` llama a `loadOptions(query, { signal })`
  (antes solo `query`); un loader que solo recibe la búsqueda sigue funcionando. El `signal` se aborta cuando el
  pedido queda viejo (otro texto, cerrar el menú o desmontar): pásalo a `fetch` para cancelar la request.
- Corregido: KapiAutocomplete ahora aborta el pedido viejo cuando cambia el texto (antes lo dejaba en vuelo y solo
  descartaba su respuesta), y un `loadOptions` que lanza un error sincrónico ya no escapa del debounce: cuenta como
  sin resultados.
- Corregido: cambiar `reloadKey` de `KapiSelect` mientras una carga está en vuelo la volvía a pedir abortada y el
  menú quedaba en "Cargando…"; ahora se pide de nuevo y muestra el resultado.
- Interno: `KapiSelect`, `KapiAutocomplete` y `KapiFacetedSearch` comparten el mismo motor de carga (debounce,
  último pedido gana, abort). En `KapiSelect` y `KapiFacetedSearch` el pedido anterior se aborta apenas cambia el
  texto, sin esperar al siguiente pedido.

### Posición: Tooltip, panel Columnas y Fab con el motor de `usePlacement`

- El panel Columnas de `KapiTable` elige su lado (arriba o abajo) también si la página se desplaza con el panel
  abierto; antes lo fijaba al abrir.
- Corregido: un `KapiFab` arrastrado vuelve a elegir el lado de su panel cuando la ventana cambia de tamaño.

### Corregido: Escape y clic afuera con capas anidadas

Todas las capas descartables (Popover, NotificationBell, Annotation, Fab, ShapeSheet,
AccountMenu, Tour, Select, MenuButton y los pickers) cierran con un solo mecanismo interno.

- Escape cierra solo la capa de arriba: con un popover dentro de otro, el primer Escape
  cierra el interno (antes se cerraba primero el externo).
- Una Annotation, un Fab o un ShapeSheet dentro de un modal ya no cierran el modal junto
  con ellos al apretar Escape; un tour abierto con un modal deja Escape al modal.
- El clic afuera se detecta con `pointerdown` en captura: responde igual al toque y al
  mouse, y un arrastre que empieza adentro y termina afuera no cierra.

### Unificado: `KapiDropdown` pasa a ser `KapiSelect variant="chip"`; `KapiShapeSheet` controlado

- Agregado: `KapiSelect` suma `variant="chip"` (tipo `KapiSelectVariant`), con `icon` y `label` adentro del chip:
  la misma caja `.kapi-filterchip` de los pickers en modo chip y de `KapiSearchChip`, ancho del contenido y sin
  búsqueda salvo `searchable` explícito. Sin `aria-label` ni `KapiField`, `label` nombra al control.
- Deprecado: `KapiDropdown` (y sus tipos) es un envoltorio de `<KapiSelect variant="chip">` hasta 1.0. Sigue
  aceptando opciones primitivas y `onChange` recibe la opción con su tipo original (un número sigue siendo
  número). Gana el contrato de campo: `name`, `onBlur`, `invalid`/`required` (prop o `KapiField`).
  Cambios a tener en cuenta: el disparador es un `<div role="combobox">` con `aria-activedescendant` (antes un
  `<button>` que movía el foco a las opciones); `id` y `ref` van al combobox (antes, a la raíz `.kapi-dropdown`,
  que sigue recibiendo `className`, `style` y el resto de los atributos); apagado es `aria-disabled`; el menú es el
  de `KapiSelect` (portaleado, se da vuelta solo), así que `drop` y `minWidth` ya no tienen efecto; elegir la
  opción que ya estaba elegida cierra el menú sin llamar a `onChange` (como `KapiSelect`).
- Agregado: `KapiShapeSheet` acepta `open` / `defaultOpen` / `onOpenChange`, los mismos nombres que `KapiFab`.
  Sin ellos se comporta como antes. No se fusionó con el `panel` de `KapiFab`: el Fab flota fijo en un rincón
  (portaleado, arrastrable) y la hoja vive en el flujo de la página.

### Corregido: los toasts quedaban debajo de un modal abierto

Un "Guardado ✓" disparado desde un modal no se veía: `KapiToastContainer` portaleaba a `.kapi` con un
`createPortal` común y un `<dialog>` abierto con `showModal()` vive en la top layer (le gana a cualquier
`z-index`) y deja `inert` todo lo de afuera. Ahora la pila es `popover="manual"` (top layer) y, con un modal
nativo abierto (`KapiModal`, `KapiConfirm`, `KapiOffcanvas`, `KapiSplitModal`, `KapiCommandPalette`, `KapiLoading`,
`KapiDialogHost`), se muda adentro del modal de arriba y se vuelve a subir: se ve encima y su acción y su
botón de cierre se pueden clickear y enfocar. Al cerrarse el modal vuelve al anterior o a `.kapi`. Es siempre
el mismo nodo (la live region no se re-monta; con `moveBefore` tampoco se cortan las animaciones). Sin soporte
de popover, la pila igual se muda al modal (clickeable) y queda `fixed` con su `z-index`, como antes.

### Renombres: nombres sueltos alineados con la convención

El nombre nuevo es el canónico; el viejo queda como alias `@deprecated` con el mismo comportamiento hasta 1.0.
Si llegan los dos, gana el nuevo (en los callbacks solo se llama al nuevo).

- `KapiTabs`: `tabs` → `items` (como `KapiSegmented` y `KapiFilterChips`). El tipo `KapiTabItem` no cambia.
- `KapiTree`: `expanded` → `expandedIds`, `defaultExpanded` → `defaultExpandedIds`,
  `onExpandedChange` → `onExpandedIdsChange`, `selected` → `selectedIds`, `defaultSelected` →
  `defaultSelectedIds` y `onSelectedChange` → `onSelectedIdsChange` (mismos nombres que `KapiTable`; la
  selección ya era una lista de ids, también sin `multiple`).
- `KapiWizard`: `onCancel` → `onClose` (el «Cancelar» del primer paso abandona el flujo, como el `onClose` de
  los overlays; la convención no usa `onCancel`).
- `kapiAlert()` → `kapiAlertDialog()` y `KapiAlertOptions` → `KapiAlertDialogOptions`: abre un diálogo modal y
  se confundía con el banner `KapiAlert`. `kapiAlert` es la misma función. `kapiConfirm`/`KapiConfirm` y
  `kapiLoading`/`KapiLoading` no cambian: cada par es el mismo overlay (imperativo y declarativo).
- Agregado: `KapiTable` suma `defaultSelectedIds` y `defaultExpandedIds` (selección y expansión iniciales sin
  controlar).

### Agregado: modo sin controlar (`defaultValue`) en los controles de valor

- `KapiRating`, `KapiSlider`, `KapiNumberStepper`, `KapiSegmented`, `KapiTabs`, `KapiFilterChips`,
  `KapiDropdown`, `KapiAutocomplete` y `KapiSearchChip` aceptan `defaultValue`, y `value` (y `onChange`) pasan
  a ser opcionales. Con `value` siguen controlados como antes; sin él guardan el cambio y avisan con el mismo
  `onChange` de siempre. Con `name`, un `<form>` nativo envía el valor actual también sin controlar.
- Sin `value` ni `defaultValue`: `KapiSegmented`, `KapiTabs`, `KapiFilterChips` y `KapiDropdown` arrancan en
  la primera opción; `KapiSlider` en `min`; `KapiNumberStepper` en 0 acotado a `min`/`max`; los de texto
  vacíos. `KapiRating` con `defaultValue` es interactivo aunque no tenga `onChange`; con `value` y sin
  `onChange` sigue siendo de sólo lectura.
- `KapiDatePicker` y `KapiDateRangePicker` suman `defaultValue` y dejan explícito el contrato: con `value`
  (incluido `null`, «vacío») son controlados y muestran lo que diga `value`. **Cambio de comportamiento:**
  antes, con un `value` fijo que el padre no actualizaba, el campo se quedaba con la fecha elegida; ahora
  vuelve al `value` del padre (como cualquier control controlado). Para un valor inicial que el campo
  administre solo, usar `defaultValue`.
- Todos usan el mismo hook interno (`useControllableState`) que `KapiSelect`, `KapiChecklist` y las tablas.
  Sin cambios visuales.

### Agregado: `ref` en todos los componentes públicos

- Todo componente con elemento propio declara `ref` en sus props (antes TypeScript lo rechazaba en `KapiCard`,
  `KapiAlert`, `KapiTabs`, `KapiModal`, `KapiOffcanvas` y otros 65). El ref llega al mismo elemento que
  `className`: la raíz en los de raíz plana y la superficie visible en los portaleados o compuestos (la tarjeta
  en `KapiModal`, `KapiSplitModal` y `KapiConfirm`; el `<dialog>` en `KapiOffcanvas`, `KapiCanvasForm` y
  `KapiCommandPalette`; la superficie en `KapiPopover`, `KapiContextMenu` y `KapiTour`; el envoltorio en
  `KapiMenuButton` y `KapiTooltip`). En los controles de formulario sigue en el enfocable (`KapiNumberStepper`:
  el `<input>`). Cada `ref` documenta su elemento en el JSDoc.
- `KapiRootProps` suma `ref` y pasa a ser genérico (`KapiRootProps<El>`, por defecto `HTMLElement`); el uso sin
  argumento sigue igual.
- Componentes que ya usaban un ref interno sobre ese elemento (pestañas, popover, modal, offcanvas, cabecera de
  página…) combinan los dos, así que el ref del consumidor no pisa el comportamiento. Un callback ref recibe el
  nodo al montar y `null` (o corre su limpieza) al desmontar.
- Sin cambios de comportamiento ni visuales. Quedan sin `ref` los que no tienen elemento propio:
  `KapiLocaleProvider`, `KapiDialogHost`, `KapiOffcanvasStack`, `KapiOverlayPortal` y `KapiContextSections`.

### Agregado: ítems propios en `KapiAccountMenu` (`items`, `hideBuiltins`)

- `items?: KapiMenuItem[]`: entradas propias (por ejemplo «Cambiar organización») después de «Configuración» y
  antes del tema y «Cerrar sesión», con el renderer de ítems compartido: enlaces, marcables, separadores,
  encabezados y submenús, con el mismo teclado que los ítems fijos.
- `hideBuiltins?: KapiAccountMenuBuiltin[]` (`"notifications"`, `"profile"`, `"config"`, `"theme"`, `"logout"`):
  oculta ítems fijos; para reordenar uno, se oculta y se agrega en `items`.
- Sin estas props nada cambia: mismos ítems, mismo orden y los mismos callbacks.

### Agregado: ítems de menú para apps grandes (`KapiMenuItem`)

Todo es opcional y vale en todos los menús (`KapiMenuButton`, `KapiContextMenu`, menús de `KapiTable` y
`KapiShell`), que ahora comparten un solo renderer de ítems:

- `href` (+ `target`, `rel`, `download`): el ítem es un enlace `<a role="menuitem">` (clic del medio y pestaña
  nueva nativos). `onClick` recibe el evento: con `preventDefault()` se navega con el router de la app. Con
  `target="_blank"` suma `rel="noopener noreferrer"` y el aviso de pestaña nueva (clave `link`).
- `shortcut`: pista a la derecha y `aria-keyshortcuts` (no registra el atajo).
- `description`: segunda línea, como descripción accesible.
- `checked` y `type: "checkbox" | "radio"`: `menuitemcheckbox` / `menuitemradio` con `aria-checked` y marca.
- `keepOpen`: no cierra el menú al activar el ítem.
- `items`: submenú al costado con teclado completo (ArrowRight/Enter abre, ArrowLeft/Escape vuelve) y hover.
- `label` acepta un `ReactNode`, con `textValue` para el typeahead (nuevo en todos los menús) y el nombre
  accesible; `id` como `key` estable y `data-menu-id`.
- Ojo de tipos: `label` pasó de `string` a `ReactNode`; código que **lea** `item.label` como `string` necesita
  un `typeof` o `textValue`. Pasar ítems no cambia.

### Agregado: fila clickeable en `KapiTable` y `KapiDataTable` (`onRowClick`, `getRowProps`)

- `onRowClick(row, event)`: un clic o Enter sobre la fila la abre (por ejemplo, su detalle). La fila se vuelve
  enfocable con Tab y lleva cursor de mano (clase `is-clickable`). No se dispara desde los controles de la fila
  (checkbox, expansor, ⋯, botones, enlaces, campos) ni mientras se selecciona texto. Con `rowSelect`, el clic abre
  y la selección queda en el checkbox.
- `getRowProps(row, index)`: atributos por fila (`className`, `style`, `data-*`, handlers) que se mezclan con los
  de la tabla; los handlers del consumidor corren antes y su `preventDefault` saltea los de la tabla. Tipo
  exportado `KapiTableRowAttributes` (y `KapiTableRowHooks` con las dos props).
- Sin estas props nada cambia: mismas filas, mismas clases y el mismo `rowSelect`.

### Cambiado: un solo vocabulario de color (`tone` + `KapiTone`)

Nuevo tipo exportado `KapiTone` (`neutral` · `primary` · `success` · `info` · `warning` · `danger`). Todo color
semántico se pide con `tone`, y cada componente acepta `KapiTone` o un subconjunto (`KapiAlertTone`,
`KapiAvatarTone`, `KapiConfirmTone`, `KapiAlertDialogTone`, `KapiToastTone`, `KapiSegmentedTone`). El rojo se llama
`danger` en todos lados: `kapiToast.danger(…)` y `kapiAlert({ tone: "danger" })`. Nada se rompe: los nombres viejos
quedan como alias `@deprecated` con el mismo resultado (mismas clases y CSS) hasta 1.0.

- `KapiBadge`: `tone` es el color y `variant` la forma (`subtle` · `solid`, tipo `KapiBadgeAppearance`). Lo viejo
  (`variant="danger" tone="solid"`) sigue andando: los dos conjuntos de valores no se cruzan y se resuelve por valor.
- `KapiAlert`, `KapiConfirm`, `kapiConfirm()` y `kapiAlert()`: `variant` → `tone`.
- `KapiAvatar` y los ítems de `KapiAvatarGroup`: `color` → `tone` (con `auto`).
- `KapiSegmented`: el `color` de un ítem (color al estar activo) pasa a `activeTone`; `tone` (tinte permanente) no
  cambia.
- `KapiCountdown`: `badgeTone` (la forma del badge) → `badgeVariant`.
- Toasts: `kapiToast.error` → `kapiToast.danger`; `KapiToastItem` suma `tone` y conserva `variant` (con `error`).
- Clases: un toast o un `kapiAlert()` de error ahora llevan el modificador `--danger` (antes `--error`). El CSS
  mantiene los dos selectores con la misma regla, así que solo lo nota un CSS propio que apunte a `--error`.
- `useUnsavedGuard`: `dialogProps` suma `tone` y conserva `variant`.
- Tipos deprecados que siguen exportados: `KapiBadgeVariant`, `KapiBadgeTone`, `KapiAlertVariant`,
  `KapiAvatarColor`, `KapiConfirmVariant`, `KapiAlertDialogVariant`, `KapiToastVariant`, `KapiSegmentedColor`.

### Cambiado: un solo camino de validación (`invalid` + `required`)

`invalid` es el flag de error canónico en todos los controles de formulario y en `KapiField`/`KapiInputGroup`: pone
`aria-invalid` en el enfocable y, donde había borde de error, el mismo borde rojo que daba `status="err"`. La
precedencia no cambia: `aria-*` propios > prop > `KapiField`. Nada se rompe: `status="err"` queda como alias
`@deprecated` de `invalid` (si vienen los dos, gana `invalid`). `status="ok"` y `status="pending"` no son errores y
siguen igual, sin deprecar.

- `invalid` nuevo en `KapiInput` (y las máscaras), `KapiTextarea`, `KapiAutocomplete`, `KapiNumberStepper`,
  `KapiSelect`, `KapiDatePicker`, `KapiDateRangePicker`, `KapiChecklist`, `KapiField` y `KapiInputGroup`.
- `required` como prop directa en `KapiNumberStepper`, `KapiSelect`, `KapiDatePicker`, `KapiDateRangePicker` y
  `KapiChecklist` (`required`/`aria-required` en el enfocable, igual que desde el `KapiField`). `KapiFileUpload`
  sigue sin `required`: `aria-required` no es válido en su zona `role="button"`.
- `KapiNumberStepper` dentro de un `KapiField` ahora toma su id, la ayuda (`aria-describedby`) y el estado, como el
  resto de los controles; con `label`/`help` propios conecta la ayuda y muestra el asterisco de `required`.
- Clase del contenedor: `fieldClassName` es el nombre único; `wrapperClassName` de `KapiNumberStepper` y
  `KapiSlider` queda como alias `@deprecated` (misma caja).

### Agregado: CSS por componente (opcional)

Con la condición de resolución `kapi-css` (en Vite, `resolve.conditions`), cada componente trae solo su hoja y la
app importa `@kapiuara/ui/base.css` en lugar de `styles.css`. En `gestion`: 33,9 → 24,0 kB gzip de CSS, con las
mismas capturas píxel a píxel. Sin la condición el mecanismo no cambia nada: los imports de `dist` resuelven a un CSS vacío y el
JS de la app sale idéntico (en `styles.css` solo se mueve el bloque del checkbox, ver abajo). Ver "CSS por componente" en el README (orden de los imports y
`cssCodeSplit: false` con rutas diferidas).

### Corregido: estilos que dependían de que otro componente estuviera en la app

Con `styles.css` no se notaba porque trae todo; las reglas nuevas de `src/styles/cssRules.test.ts` lo encontraron.
Los estados indeterminado y deshabilitado del checkbox vivían en `KapiTable.css` y pasan a
`inputs/checkControl.css`, que importan `KapiCheckbox`, `KapiRadio` y la tabla. `KapiCalendar` importa
`KapiDatePicker.css`, `KapiAlert` importa `feedback.css`, y `KapiShell` y `KapiPageHeader` importan
`navigation.css` (el botón `kapi-paneltoggle`). En `styles.css` solo cambia de lugar el bloque del checkbox.

### Rendimiento: ordenar y formatear fechas sin recrear objetos `Intl`

Sin cambios de API ni de resultado. `compareSortValues` (y con ella `sortRows`, `sortRowsByColumn` y el orden de
`KapiTable`/`KapiDataTable`) usa un `Intl.Collator` por locale en vez de `localeCompare` con opciones, que arma uno
nuevo en cada comparación. `formatDate` y `formatDayLabel` reusan un `Intl.DateTimeFormat` por locale y opciones.
Medido en gestion con 5000 filas y la CPU frenada 4×: ordenar pasa de ~300 a ~90 ms, limpiar un filtro de ~500 a
~65 ms y cambiar de página con 50 filas de ~610 a ~180 ms.

### Interno: `KapiSelect` partido en piezas

Sin cambios de API ni visuales. `KapiSelect.tsx` pasa de ~920 a ~700 líneas (unas 200 son tipos, JSDoc y textos):
de dónde salen las opciones (`useSelectSource`: estáticas, `loadOptions`, caché de conocidas y `reloadKey`), la fila
de crear (`useSelectCreate`), el teclado (`selectKeyLogic.ts`, una tabla pura tecla → intención con sus tests) y el
menú portaleado (`KapiSelectMenu`) viven aparte; el valor usa `useControllableState`. Dos patrones que estaban
copiados a mano pasan a hooks internos: el typeahead (`useTypeahead`, en `KapiSelect` y `KapiTree`) y el cierre con
click fuera (`useOutsidePress`, en `KapiSelect`, `KapiMenuButton`, `KapiDatePicker` y `KapiDateRangePicker`).

### Interno: `KapiTable` partida en piezas

Sin cambios de API ni visuales. `KapiTable.tsx` pasa de ~1750 a ~790 líneas: la barra de herramientas
(`KapiTableToolbar.tsx`), el redimensionado (`useColumnResize`), la selección (`useTableSelection`, con el aviso del
dataset), el menú del encabezado (`tableHeaderMenu.ts`) y los tipos públicos (`tableTypes.ts`, reexportados desde
`KapiTable`) viven aparte. El estado «controlado si llega la prop, interno si no» pasa por un hook interno,
`useControllableState`, que usan la tabla (siete estados), `KapiDataTable` y la búsqueda de `KapiChecklist`.

### Cambiado (rompe): `styles.css` ya no trae los estilos de las pantallas del demo

Se quitaron de `styles.css` las clases que ningún componente usa: eran las pantallas de ejemplo del demo
(`kapi-personhead`, `kapi-tbl`, `kapi-detail-*`, `kapi-sizes`, `kapi-gal`, `kapi-topnav`, `kapi-optrich`, `kapi-qa`,
`kapi-dot`, `kapi-grid2x2`, `kapi-bulkbar`, entre otras) y restos sin uso (`kapi-persp`, `kapi-carrera__fold`).
Las del demo pasaron a `demo/demoScreens.css`. `styles.css` baja de ~224,9 a ~216,8 kB (de ~32,9 a ~31,8 kB
gzip). Las primitivas documentadas (`kapi-row`, `kapi-cluster`, `kapi-code`, `kapi-kbd`, `kapi-title`, `kapi-pill`,
`kapi-stacklist`, `kapi-filters`, `kapi-pagehead`) no cambian. Rompe solo para una app que usara una de esas clases
del demo; `gestion` no usa ninguna. Un test nuevo (`cssUsage.test.ts`) falla si vuelve a entrar CSS que ningún
componente usa.

### Agregado: `KapiDataTable`, una tabla liviana para mostrar datos

Usa las mismas columnas (`KapiTableColumn<T>`), estilos y textos (clave `table` del locale) que `KapiTable`.
Ordena por encabezado (controlado, sin control o `manualSort`), tiene columnas fijas a izquierda y derecha,
copiar por celda, carga con esqueleto o spinner, mensaje vacío, columna de `actions` y `mobileCards`. No carga
selección, menús, filtro, panel de columnas, paginación, redimensionado, virtualización ni CSV. Medido en una
app mínima: suma ~5 kB gzip y 9 módulos; `KapiTable` sola suma ~25 kB y 45. Un test recorre sus imports y falla
si llega a uno de esos módulos.

`KapiTable` no cambia por fuera. Por dentro, las celdas, los textos, la sombra de los bordes y la fila pasaron
a módulos que comparten las dos tablas (`KapiTable.tsx` bajó de 2186 a ~1750 líneas).

### Corregido: `KapiChatThread` dejaba tapado el último mensaje

Si la zona del hilo se achicaba (el teclado del celular, un panel o una ventana más bajos), el último mensaje
quedaba tapado, porque el hilo solo seguía al fondo cuando crecía el contenido. Ahora, si estaba al fondo,
sigue ahí. Además, decidir si estaba al fondo dependía de un estado que se actualizaba antes de tiempo: al
llegar la fuente, el hilo abría a 42 px del final. Ahora lo lee de los eventos de scroll. Si el usuario subió
a leer, no se mueve.

### Documentación: rendimiento y buenas prácticas

Nueva sección del README, «Rendimiento: cómo usarla liviana». Tiene lo que paga una app real al abrir
(medido en una app de gestión) y por qué el CSS se mantiene en un solo archivo. Además, siete prácticas para
la app: orden de los estilos, un chunk por ruta, íconos por nombre, dependencias pesadas al usarlas, paginar
y filtrar en el servidor, cancelar con `signal`, y medir.

### Demo: carga diferida

Cada vista y las pantallas de ejemplo se bajan al entrar. El JS inicial bajó de ~271 a ~187 kB gzip; el CSS
sigue en un solo archivo y en el mismo orden que antes.

### Cambiado (rompe): la única fuente es Roboto

`--kapi-font` y el default de `useKapiTheme` pasan de Nunito a Roboto (`'Roboto Variable'`), self-hosted con
`@fontsource-variable/roboto` (nueva `peerDependency` opcional). Nunito se quita del todo:

- `KapiFontKey` es `"roboto" | "system"` y `FONTS` pierde `nunito`;
- `@fontsource-variable/nunito` deja de ser peer;
- el menú de cuenta ya no tiene la fila «Fuente» (y `DEFAULT_ACCOUNT_MENU_LABELS` pierde `font`);
- una preferencia guardada como `nunito` se ignora y la persona ve Roboto.

Para migrar, la app cambia `import "@fontsource-variable/nunito"` por `import "@fontsource-variable/roboto"` (y
cambia el paquete). La demo dejó de pedir Roboto a Google Fonts.

### Corregido: `isFontKey` aceptaba nombres del prototipo

`isFontKey("toString")` daba `true`, así que una preferencia guardada con ese texto rompía la pila de fuente.
Ahora solo acepta las claves propias de `FONTS`.

### Cambiado: la barra de `KapiTable` se compacta en angosto

Con 520px o menos de ancho de la barra (container query: vale también para una tabla en un panel), el
filtro ocupa la fila entera y los botones con ícono muestran solo el ícono; la etiqueta queda como nombre
accesible. Antes los botones partían en filas desparejas en el celular. Los botones sin `icon` no cambian.

### Corregido: en el celular, menús y popovers quedaban debajo de la barra inferior

Como barra inferior, `KapiRail` publica su alto en `<html>` (`--kapi-viewport-inset-bottom`). El motor de
posicionamiento (`usePlacement`) lo descuenta, igual que los tooltips, el panel «Columnas» de `KapiTable`,
el arrastre y el panel de `KapiFab` y `KapiOfflineBanner`. Un menú como «Exportar» de la barra de la tabla
abre por encima de la barra en vez de quedar tapado. `KapiRail` acepta `ref`.

Nuevos en la API: `useBottomBarInset(el, enabled)` (para una barra fija propia), `placementViewport()`,
`viewportInsetBottom()`, `bottomBarInset(rect, viewport)` y `VIEWPORT_INSET_BOTTOM_VAR`.

### Corregido: en pantallas táctiles, la tabla en tarjetas tapaba los botones de su barra

Con `mobileCards` y `renderSubComponent`, el área táctil invisible del botón de expandir se anclaba a un
ancestro lejano. Las de todas las filas se apilaban encima de la barra de herramientas, así que un toque en
«Exportar CSV», el filtro o cualquier otro botón de la barra expandía una fila. Además, el panel «Columnas»
ahora abre hacia arriba cuando abajo no entra (en el celular el botón suele quedar al pie), y las filas de
`KapiChecklist` y la X del panel de `KapiFab` tienen el alto táctil mínimo.

### Agregado: `KapiFab` con panel propio

`panel` hace que el botón flotante abra junto a él un panel con contenido propio (un buscador, un formulario
corto). Si es una función, recibe `close`. Con `panelTitle` el panel tiene título y botón de cerrar.
Accesibilidad y cierre:

- es un `role="dialog"`: al abrir lleva el foco adentro, y Escape lo cierra y devuelve el foco al botón;
- un click afuera lo cierra, salvo con `keepOpen`.

Abre desde el rincón de `position`; si el botón se arrastró, abre hacia donde haya lugar. El estado es
`open` / `defaultOpen` / `onOpenChange`, y vale también para el speed-dial. `DEFAULT_FAB_LABELS` suma `close`.

### Agregado: barra de `KapiTable` con recargar y acciones async que reciben el contexto visible

```tsx
<KapiTable
  onRefresh={(ctx, { signal }) => recargar(signal)}
  toolbarActions={[
    { id: "exportar", label: "Exportar", items: [{ id: "pdf", label: "PDF", onAction: exportarPdf }] }
  ]}
/>
```

`onRefresh` muestra «Recargar» en la barra y en el menú contextual de la tabla. `toolbarActions` suma botones
o desplegables (con separadores y títulos), y `toolbar` acepta también una función. Las tres reciben
`KapiTableContext`: columnas visibles en orden, ocultas, anchos, fijadas, orden, filtro, selección, filas
filtradas y ordenadas, y paginación. Una acción que devuelve una promesa deja su botón ocupado (spinner,
`aria-busy`, sin doble disparo) y recibe una señal que se aborta si la tabla se desmonta. El manejo quedó
público como `useAsyncTasks`. Sin estas props la barra no cambia.

### Agregado: `KapiChecklist` y selección por tramo reutilizable

```tsx
<KapiChecklist label="Áreas" items={areas} value={elegidas} onChange={setElegidas} selectAll />
```

Lista tildable con buscador (aparece sola con más de 7 ítems), Shift + click para marcar o desmarcar un
tramo y teclado completo: flechas, Espacio, Shift + flechas y Ctrl + A. La selección por tramo quedó como
pieza pública (`useRangeSelect` + `toggleWithRange`, `extendRange`, `rangeBetween`, `applyRangeSelection`) y
la comparten las filas de `KapiTable`, `KapiChecklist` y `KapiSelect multiple`, que ahora también acepta
Shift + click.

### Cambiado: el menú «Columnas» de `KapiTable` es un panel con listas tildables

Cada grupo (Mostrar · Fijar a la izquierda · Fijar a la derecha) es un `KapiChecklist`. Suma Shift + click,
navegación con flechas (antes solo respondía a Escape) y, con más de 6 columnas, un buscador común a las
tres listas. Al cerrarlo con Escape el foco vuelve al botón. Ahora es un `role="dialog"` con listas
`role="listbox"`, en lugar de un `role="menu"` con `menuitemcheckbox`: los tests que buscaban esos roles
tienen que actualizarse. Los callbacks (`onColumnVisibilityChange`, `onPinnedColumnsChange`) no cambian.

### Agregado: el usuario fija columnas de `KapiTable` a la izquierda o a la derecha

```tsx
<KapiTable
  columns={columnas}
  rows={filas}
  columnToggle
  columnPinning
  pinnedColumns={fijadas} // { left: ["id"], right: ["estado"] }
  onPinnedColumnsChange={setFijadas}
/>
```

Hasta acá la única forma de clavar una columna era `sticky`, solo a la izquierda, y la decidía quien
programa. Con `columnPinning` el menú «Columnas» suma los grupos «Fijar a la izquierda» y «Fijar a la
derecha» (y titula el de siempre como «Mostrar»): el usuario elige qué columnas quedan fijas y en qué
borde, y tildar una en un lado la saca del otro. Estado con la convención de la librería:
`pinnedColumns` / `defaultPinnedColumns` / `onPinnedColumnsChange({ left, right })`; sin control arranca
con las columnas `sticky`, que ahora acepta `"left"` o `"right"` (`true` sigue siendo la izquierda).

Orden de dibujo: fijas a la izquierda · libres · fijas a la derecha · Acciones, cada grupo en el orden
de `columns`, porque `position: sticky` solo puede clavar columnas contiguas a su borde. La columna de
acciones es la última fija de la derecha: las fijas de ese lado se apilan desde el borde empezando
después de ella (su ancho se mide, porque depende de sus botones). El redimensionado mueve en vivo las
fijas de los dos lados.

Nuevo en la API: los tipos `KapiTableColumnPinning`, `KapiTableSticky` y `KapiTableStickySide`, y los
helpers puros `pinColumns`, `stickyKeysOf` y `setColumnPin`; textos `labels.showColumns` («Mostrar»),
`labels.pinColumns` («Fijar a la izquierda») y `labels.pinColumnsRight` («Fijar a la derecha»). **Sin
ninguna de esas props nada se reordena** (una `sticky` queda donde estaba) y el menú «Columnas» sigue
siendo la lista suelta de antes.

### Cambiado: las sombras de las columnas fijas aparecen solo cuando hay contenido debajo

La sombra de la última fija de la izquierda y la de la columna de acciones se dibujaban siempre, aunque
la tabla entrara entera y no pasara nada por debajo. Ahora la de la izquierda se prende al scrollear desde
el inicio y la de la derecha mientras queda contenido a la derecha (clases `is-shaded-start` /
`is-shaded-end` del contenedor, con un fundido corto). Con fijas a la derecha, la sombra la dibuja la
primera de ellas y Acciones no.

### Agregado: menú de click derecho en los encabezados de `KapiTable`

`headerMenu` abre, con click derecho o la tecla de menú sobre un encabezado, atajos de esa columna:
ordenar ascendente/descendente, quitar orden, fijar a la izquierda o a la derecha y desfijar
(`columnPinning`; desde una fijada, un clic la pasa al otro borde) y ocultar (`columnToggle`), con los
mismos estados y callbacks de siempre. Es opcional: sin la prop el
encabezado se comporta como antes. Para no pelear con el arrastre con botón derecho, `useDragScroll`
suma `zoneMenu` (click derecho simple dentro de una zona; si hubo arrastre no abre nada). Lógica pura:
`headerMenuActions`.

### Corregido: el difuminado del borde derecho tapaba la columna de acciones

Cuando la tabla scrollea en horizontal, el borde derecho se difumina para avisar que hay más. Esa
máscara se aplica a toda la caja con scroll, y la columna de acciones (`rowMenu` o `actions`) está clavada
justo en ese borde: la fundía aunque nunca se mueve. Con columna de acciones ya no se difumina; su propia
sombra marca que el contenido pasa por debajo. La decisión vive en `tableWrapClass` (interna, testeada).

### Cambiado: los campos ocupan el ancho de su contenedor

`.kapi-field` tenía `max-width: 340px` (380 con select, 440 la subida de archivos —su caja, la zona y la lista— y 340 el slider): en un formulario
ancho —un modal grande, una columna de dos tercios— los controles quedaban cortos y desparejos con el
resto. Ahora un campo llena su contenedor y el ancho lo decide el layout (grilla, columnas, un
`max-width` propio). Quien dependía del tope lo pone en su contenedor:
`.mi-form .kapi-field { max-width: 340px; }`.

### Cambiado: `KapiModal size="full"` lleva el fondo de la app

El modal a pantalla completa pintaba todo con el color de tarjeta, así que las tarjetas de adentro no
se distinguían y la vista quedaba plana y muy blanca. Ahora el cuerpo usa `--kapi-bg` (como cualquier
vista de la app) y la cabecera y el pie quedan como barras con `--kapi-card` que flotan apenas sobre el
contenido (`--kapi-shadow-header` y el nuevo `--kapi-shadow-footer` de `@kapiuara/tokens`): elevación
suave y no color, como el resto de la librería, y negra neutra en oscuro. Si el contenido no usa
tarjetas y querés el blanco de antes, pisalo con `className` (`background: var(--kapi-card)`).

## 0.12.0

### Agregado: `KapiSearchChip`

```tsx
<KapiSearchChip
  value={q}
  onChange={(e) => setQ(e.target.value)}
  placeholder="Buscar por mesa, materia o fecha…"
/>
```

El campo de búsqueda de una fila de filtros. Entre `KapiFacetedSearch` —potente, para muchos
filtros— y un `<input>` pelado no había nada, así que cada consumidor lo armaba a mano: una app
repetía el mismo marcado en **31 pantallas**, poniendo la lupa y su color en cada una. Eso es
exactamente lo que se desincroniza: en esa app el ícono quedó en `--kapi-muted-2` mientras los
desplegables de al lado usaban `--kapi-primary`, y en una misma fila dos colores se leen como dos
clases de control.

Reusa `.kapi-filterchip`, la caja del disparador de `KapiDropdown`, así que empata con él sin
pedirle nada al consumidor y hereda el alto táctil de 44px. La lupa **no** es configurable, a
propósito: el ícono puesto a mano era justo lo que se desincronizaba.

El nombre accesible se deriva del placeholder cuando no se pasa `aria-label`, porque el marcado a
mano escribía la misma frase dos veces y se separaban. `onSubmit` es opcional y, cuando está, Enter
hace `preventDefault` para que el filtro no envíe el `<form>` que lo contenga. Escape NO limpia: una
fila de filtros vive dentro de modales y offcanvas, donde Escape es «cerrar».

### Agregado: `unit` en `KapiBarChart` y `KapiLineChart`

```tsx
<KapiBarChart categories={paises} series={[montos]} unit={(n) => `$ ${n}`} />
```

Los gráficos abreviaban bien (`740,1 k`) pero no sabían decir de qué era el número. En un reporte de
montos, eso significa que el valor se lee y la moneda no.

**Recibe el texto ya formateado, no el número**, y ésa es la decisión: el eje abrevia porque una
etiqueta compite por lugar, y la tabla no porque es donde el número se lee exacto. Esa diferencia es
del gráfico. Si la función recibiera el número, el consumidor tendría que replicarla —o perderla—, y
un eje con el importe completo deja de leerse. Se aplica en los cuatro lugares donde el gráfico
escribe un número: eje, etiqueta sobre la marca, tooltip y tabla.

### BREAKING: `KapiFacetedSearchLabels.valueOf` pasa a llamarse `valuePrefix`

`valueOf` existe en `Object.prototype`, así que TypeScript lo ve en el tipo aparente de todo objeto
literal: un override parcial —`labels={{ placeholder: "…" }}`— **no tipaba**, porque el compilador
comparaba `() => Object` contra `string` y rechazaba la prop entera. El contrato de
`KapiLabelsOverride` dice que cada clave puede faltar; no se cumplía.

Migración: renombrar la clave si la estabas pisando. El texto por defecto («Valor de») no cambia.

Queda un barrido genérico sobre **todos** los tipos de labels de la librería que falla si alguna
vuelve a usar un miembro de `Object.prototype`, y nombra cuál.

### BREAKING: el default de `KapiConfirm` pasa de `danger` a `question`

`danger` dibuja un tacho de basura y rotula «Eliminar». La mayoría de las confirmaciones no son
borrados: un consumidor confirmando «Rechazar un expediente» —acción reversible— recibía un ícono
que anunciaba destrucción.

Los dos defaults no fallan igual, y por eso se eligió el neutro: un borrado anunciado como pregunta
se arregla pasando `danger` y se nota enseguida; una acción inocua disfrazada de destructiva asusta
y nadie se entera.

Migración: lo que de verdad borra pasa `variant="danger"` explícito.

### Cambiado: el default del argumento de tipo de la clave en `KapiTable`

`KapiTable<T, K>` infiere `K` de `keyField`, pero sólo si no escribís ningún argumento de tipo:
TypeScript no infiere «el resto», y escribir uno es lo natural porque `columns` ya pide el tipo de
la fila. Con el default viejo —`keyof T`— `selectedIds` pasaba a ser la unión de TODOS los campos:
con una fila que tiene un `Date`, los ids quedaban `string | number | Date` y un estado `number[]`
dejaba de tipar sin que se entendiera por qué.

Ahora el default es `KapiTableKeyField<T>`: las claves que valen `string | number`. El peor caso
pasa de «la fila entera» a lo que un id puede ser. De paso, `keyField` deja de aceptar una columna
que nunca pudo ser clave.

## 0.11.0

### Agregado: `disabled` en `KapiDropdown`

```tsx
<KapiDropdown label="Facultad" value={f} options={FACULTADES} onChange={setF} disabled />
```

No la tenía, y eso contradecía dos convenciones propias: «booleanos con estilo nativo: `disabled`,
`multiple`, `clearable`…» y el contrato de campo. Lo encontró el uso real: una pantalla necesitaba
apagar un filtro que otro filtro vuelve inaplicable y **no pudo** — el workaround fue reemplazar el
control por un chip del mismo tamaño, porque sacarlo movía los filtros de al lado y dejarlo activo
ofrecía una combinación que siempre devuelve cero filas.

Es **`disabled` nativo y no `aria-disabled`**, que es la línea de la casa para un enfocable nativo
(`KapiDatePicker` en modo chip, el pariente más cercano, ya lo hace así; `KapiSelect` usa
`aria-disabled` sólo en su variante cuyo enfocable es un `div`). El precio asumido es que sale del
orden de tabulación; a cambio los cuatro caminos de apertura los cierra el navegador, sin depender
de que cada handler se acuerde de chequear.

Se apaga con el mismo tratamiento que `.kapi-input:disabled`, sin token nuevo, así que los dos
chips de una misma fila de filtros se ven igual apagados.

### Cambio incompatible: `.kapi-filterchip` cambia de dueño

La clase tenía **dos**. `styles/kapi.css` la declara como **control de filtro** —fondo de card,
borde de 1.5px, radio de control, peso 700— y la usan a mano el disparador de `KapiDropdown`, los
botones de la barra de `KapiTable` y el buscador de una pantalla del propio demo.
`KapiFilterChips.css` la **redeclaraba entera** como píldora —transparente, 1px, radio de píldora,
peso 600— y le ganaba por orden del bundle.

Medido en el `dist` publicado de `0.10.0`: pos 29094 `background: var(--kapi-card)` contra pos
178986 `background: 0 0`. O sea que esos tres consumidores perdieron su aspecto hace trece
versiones, y nadie lo vio porque el defecto no rompe nada: sólo dibuja otra cosa.

**La píldora pasa a `kapi-filterpill`** (`--sm`, `--primary`, `--danger`, `--warning`, `--success`,
`__count`). Se renombró ella y no la base por dos razones: el componente ya tenía su espacio de
nombres en el contenedor `kapi-filterchips` (plural, **intacto**), y la base la usan tres lugares
contra uno.

**Qué hacer al actualizar.** Si estilabas `.kapi-filterchip` esperando la píldora de
`KapiFilterChips`, cambiá el selector a `.kapi-filterpill`. Si la usabas a mano para que algo se
viera como un control de filtro, no toques nada: vuelve a verse como siempre debió.

**Y entra una guarda para que no se repita.** `src/styles/cssOwnership.test.ts` falla cuando dos
archivos declaran la **base** de la misma clase. El filo importa: en esta librería que dos archivos
declaren la misma clase es el patrón documentado —`kapi.css` tiene la base de todos los componentes
y cada CSS agrega encima—, y un test ingenuo reporta 131 clases y es inservible. Lo que está mal es
que dos archivos fijen la misma **familia de propiedades de identidad** en posición de base
incondicional: con ese criterio las 131 bajan a 1, que era el defecto real.

### Agregado: `KapiEventCalendar`, el calendario de lo que ocurre EN los días

```tsx
<KapiEventCalendar view="month" events={EVENTOS} onEventClick={abrir} />
```

Había `KapiCalendar`, que sirve para **elegir** o mirar una fecha. No había con qué dibujar lo que
pasa en los días, que es lo que un sistema de gestión necesita y lo único que obligaba a cargar
FullCalendar entero por una sola pantalla. Tres vistas: mes, lista y año.

**`end` es INCLUSIVO, y es la decisión que más se nota desde afuera.** La convención de la mayoría
de las librerías de calendario es que el fin sea exclusivo, y el precio lo paga cada llamador: el
código que motivó esto hacía `end.setDate(end.getDate() + 1)` y después `setUTCHours(23,59,59,999)`
sobre las dos puntas, con un comentario en mayúsculas explicando el ritual. Un evento que «va del 3
al 5» ocupa el 3, el 4 y el 5; pedirle al llamador que escriba 6 es trasladarle un detalle de
implementación.

### Agregado: `label` e `icon` en los dos pickers de fecha

```tsx
<KapiDateRangePicker label="Período" icon={<CalendarRange size={14} />} … />
```

`KapiDropdown` ya aceptaba `label` y dibujaba el rótulo dentro de su chip; `KapiDatePicker` y
`KapiDateRangePicker` no tenían ninguna de las dos, así que **una fila de filtros que mezclara los
tres no podía quedar alineada** sin que el consumidor se reimplementara el chip a mano. Eso es
exactamente lo que hubo que hacer en una app real antes de este cambio.

Con cualquiera de las dos props, el campo pasa a llevar **la misma clase** `kapi-filterchip` que el
disparador del dropdown — no una copia de sus declaraciones. La fila queda alineada por
construcción y no por un parecido que se desincroniza en el próximo cambio de token. El rótulo es
un `<label htmlFor>` real, así que además etiqueta el campo —clic enfoca— y lo nombra cuando no hay
`aria-label` ni `KapiField`.

### Corregido: la cáscara y la tabla, cuatro cosas que el uso real destapó

**El botón de reabrir el panel le pasaba el texto por debajo.** En celular el panel plegado dejaba
un botón `position: fixed`, que sobre un contenedor que scrollea **no reserva lugar**: despeja la
primera pantalla con el padding y después el texto le pasa por abajo. Medido a 390px: se comía 34px
del principio de cada renglón que pasaba por esa franja, y una línea que decía «Ordenanza CS N°
1/24» se leía «anza CS N° 1/24». Ahora vive dentro de la cabecera, que es un elemento del flujo y
reserva su propio lugar.

**El panel se pliega solo donde no entra.** Con rail y panel abiertos el contenido quedaba en 484px
a 834 de ancho. Hay tres franjas y no dos: `mobile` (≤768) donde el panel es drawer, `narrow`
(≤1024) donde se pliega a su riel, y ancho completo arriba.

**La tabla avisa cuando sigue hacia la derecha.** `.kapi-tablewrap` scrollea en horizontal y no
había ninguna señal: el gate de celular tampoco lo ve, porque mide que el **documento** no desborde
y un contenedor con `overflow-x: auto` se traga el desborde por dentro. Se resuelve con
`mask-image` sobre la caja, que queda anclada —un `::after` se iría con el contenido—.

**La cabecera de la columna de acciones iba para un lado y sus botones para el otro.**
`.kapi-actcol` declaraba un `text-align` que estaba **muerto** por especificidad: la base lleva
elemento más clase y le gana a una clase sola. Las columnas normales se salvaban porque el
componente les escribe el alineado inline; la de acciones es sintetizada y no lo tiene.

### Agregado: hover, foco y estados de formulario entran a la regresión visual

Las baselines fotografiaban cada ruta **en reposo**, así que de un design system entero **ningún**
estado `:hover` y **ningún** anillo de foco estaban verificados por un solo píxel: 73 reglas
`:hover` y 65 `:focus-visible` que no miraba nada. Ahora ocho familias de controles se fotografían
con un recorte ajustado, en los dos temas, más los estados que ya están en el marcado —deshabilitado,
error y correcto—, que son justo los tres que tienen que distinguirse entre sí.

### Cambio incompatible: las dos puntas de `KapiDateRangePicker` son independientes

```tsx
// Antes: elegías un día, cerrabas, y el componente lo descartaba sin decir nada.
// Ahora: "desde el 10 en adelante" y "hasta el 10" son valores que se pueden expresar.
<KapiDateRangePicker value={rango} onChange={setRango} />
```

Hasta `0.10.0` el control emitía **sólo rangos completos o vacío**, y su tipo decía otra cosa:
`KapiDateRange` siempre fue `{ from: Date | null; to: Date | null }`, o sea cuatro estados. Un
componente que produce dos de los cuatro que declara obliga a todo consumidor a escribir código
defensivo para estados «imposibles», y lo que hacía para sostener esa promesa era peor: **tiraba en
silencio la fecha que la persona ya había elegido**.

La regla «tienen que estar las dos» es **validación**, y en esta librería la validación es de la
app: `required` y `status` de `KapiField` la anuncian, con su asterisco, su `aria-invalid` y su
texto de error. Ningún otro control la impone descartando el input, y éste tampoco debería.

Una punta sola se emite siempre por una acción **explícita** —los dos botones del pie, o el
separador tipeado (`10/03/2026 –`, `– 10/03/2026`)—, porque un primer click no puede saber si querés
una punta o dos. Son dos botones y no uno porque con uno solo «sólo hasta» quedaba inalcanzable por
calendario. Cerrar con un borrador a medias **sigue restaurando** el último rango: ahí la persona no
dijo cuál de las dos puntas dejaba abierta.

**Qué hacer al actualizar.** Si tu pantalla necesita el rango cerrado, validalo como validás
cualquier otro campo y mostralo con `required` + `status="err"`; no dependas de que el control te lo
garantice. Si es un filtro, no hacés nada: ahora funciona como esperabas.

### Agregado: `KapiHeatmap`, y las dos formas de parte-sobre-total

```tsx
<KapiHeatmap rows={DIAS} columns={FRANJAS} values={OCUPACION} />
<KapiBarChart categories={CARRERAS} series={INSCRIPTOS} horizontal sort="desc" />
```

**El mapa de calor usa la rampa secuencial en pasos discretos, no un degradé.** Un gradiente se ve
más fino pero no se puede leer: nadie distingue el 62% del 67%, y su leyenda sería una barra
continua que tampoco se lee. Con pasos, la leyenda son cuadritos con su rango y el ojo compara
contra ella. Y **sin dato no es cero**: una celda sin valor se dibuja hueca, porque un cero es
información —ahí no hubo nada— y un hueco es que no sabemos. `max` fija el techo, que es lo que
permite comparar dos mapas entre sí.

**`horizontal` y `sort` en `KapiBarChart`** cubren lo que una torta intenta responder, y lo hacen
legible: comparamos longitudes sobre una base común mucho mejor que ángulos. Acostadas porque los
nombres largos en vertical se amontonan o se rotan, y una etiqueta rotada no se lee. La barra
segmentada no es un componente nuevo: es `stacked` con una sola categoría.

`sort` no está activo por defecto a propósito: cuando el eje significa algo —meses, pasos de un
trámite— reordenar por tamaño destruye la información que el orden llevaba.

**No hay gráfico de torta, y es una decisión.** Comparamos ángulos y áreas mucho peor que
longitudes: en una torta de cinco porciones parecidas nadie sabe cuál es mayor. Las dos formas de
arriba responden lo mismo y se leen.

### Corregido: el tooltip de las líneas aparecía lejos del punto

`KapiTooltip` ubica su burbuja midiendo el rect de su disparador, y el disparador de cada punto
tenía el tamaño del lienzo entero: la burbuja aterrizaba en el borde izquierdo de la pantalla.
Ahora el disparador es el punto.

### Corregido: los controles de `KapiPagination` no se leían como dos pares

Las cuatro flechas son dos pares —«primera + anterior» y «siguiente + última»—, pero el aire
interno de cada botón hacía que el hueco entre dos flechas y el que las separa del indicador
quedaran casi iguales (18px contra 16px). Ningún `gap` lo arregla, porque el aire es del botón.
Ahora el indicador va encerrado entre dos separadores: el agrupamiento es explícito y no depende de
que el ojo mida proporciones.

### Agregado: `KapiSparkline` y barras apiladas

```tsx
<KapiStat label="Sesiones" value="1380" note={<KapiSparkline values={sesiones} />} />
<KapiBarChart categories={SEDES} series={CARRERAS} stacked />
```

**El sparkline se nombra solo.** No tiene eje ni leyenda, así que su nombre accesible es lo único
que un lector de pantalla recibe: se arma del dato («Tendencia: sube, de 820 a 1380») en vez de
obligar a escribirlo, que es el camino seguro a que quede sin nombre. Se pisa con `aria-label`.
Su eje llega al máximo **sin redondear**: no tiene ticks que alinear, y estirar hasta un número
redondo sólo achataría la forma, que es lo único que tiene para decir.

**Apilado es una prop, no otro componente**: los mismos datos, la misma API. El eje pasa a llegar
a la **suma** de cada categoría —con el mayor valor suelto, la pila más alta se saldría del plot—
y el valor deja de escribirse por defecto, porque una etiqueta por segmento se pisa con la de
arriba y no hay forma de saber si entra sin medir.

### Agregado: `KapiLineChart`, para tendencia en el tiempo

```tsx
<KapiLineChart title="Sesiones por mes" categories={MESES} series={UNA} area />
```

Comparte paleta, vista de tabla y accesibilidad con las barras. Tres decisiones propias:

**El área se rellena sólo con una serie.** Dos rellenos encima se tapan y dejan de poder
compararse, así que con más de una se ignora y quedan las líneas.

**El nombre de cada serie va escrito en su extremo**, hasta cuatro series: ahí aterriza el ojo, y
evita ir y volver a la leyenda comparando colores.

**SVG para los trazos, HTML para todo lo demás.** El `viewBox` va de 0 a 100 con
`preserveAspectRatio="none"`, así el trazo se estira a cualquier caja sin medirla, y el grosor lo
salva `vector-effect`. Los puntos y cada texto son HTML posicionado en porcentajes, porque dentro
de ese SVG un círculo saldría ovalado y la tipografía deformada.

La cáscara que comparten los gráficos —título, selector de vista, leyenda, tabla y estado vacío—
vive en un solo lugar, así que la tabla no se le puede olvidar a una forma nueva. Por eso los
textos pasaron de la clave `barChart` a `chart`, y `DEFAULT_BAR_CHART_LABELS` es ahora
`DEFAULT_CHART_LABELS` (con `KapiChartLabels` y `KapiChartView`). Nada de eso llegó a publicarse.

### Agregado: `KapiBarChart` y la paleta de datos

Los gráficos entran al design system, sin dependencias: el gráfico de barras agrupadas se dibuja con
CSS, y los colores salen de una familia de tokens nueva.

```tsx
<KapiBarChart
  title="Movimiento del semestre"
  categories={["Marzo", "Abril", "Mayo"]}
  series={[
    { id: "insc", label: "Inscriptos", values: [1240, 1680, 1430] },
    { id: "egr", label: "Egresados", values: [320, 280, 410] }
  ]}
/>
```

**Los colores de gráfico son familia propia y no reusan los de estado.** Una serie pintada de
`--kapi-danger` diría «esto está mal» cuando no lo está. Entran `--kapi-series-1..8` (categórica, de
orden fijo: la serie N toma siempre el slot N, así filtrar series no repinta a las que quedan),
`--kapi-seq-1..5` (secuencial, un solo matiz) y `--kapi-chart-surface`. El slot 1 es
`var(--kapi-primary)`, así que **sigue al acento del tema**, y `KapiCustomTheme` suma `series` para
tomar el control del resto.

**La vista de tabla no es un extra.** Tres slots de la paleta clara quedan abajo de 3:1 contra la
card, así que el color solo no alcanza para leer el gráfico: el selector de vista está siempre y la
tabla trae los mismos datos. Es también el canal que recorre un lector de pantalla, porque el plot
es `role="img"` con un resumen.

**El valor no va en todas las barras.** Una etiqueta al lado de cada marca deja de leerse: funcionan
porque son escasas. `values` controla cuáles llevan número — `auto` (default) las escribe todas
mientras entren pocas y arriba de seis sólo la más alta, y están `all`, `max` y `none`.

**El eje redondea para arriba y siempre arranca en cero.** Una barra que no arranca en cero miente
sobre la razón entre barras, que es lo único para lo que sirve un gráfico de barras; por lo mismo un
valor negativo se lee como cero en vez de inventar dirección hacia abajo.

Un gate de `pnpm check` verifica la paleta publicada: los pares adyacentes se separan ΔE ≥ 8 en
OKLab sobre la peor de protanopía y deutanopía. La tritanopía se reporta y no se exige por la paleta clara, que queda en 5,8; la oscura pasa el
piso con 8,7.

Nuevos en la superficie pública: `KapiBarChart`, `DEFAULT_BAR_CHART_LABELS`, `barScale`,
`barHeight`, `barTickLabel` y los tipos `KapiBarChartProps`, `KapiBarChartSeries`,
`KapiBarChartLabels`, `KapiBarChartView` y `KapiBarScale`.

### Corregido

- **En celular, la barra inferior deja de cortar destinos: los que no entran van a un «Más».** Los ítems
  del rail tenían `flex-shrink: 0`, así que desbordaban y la zona del medio los mandaba a un scroll
  horizontal. Medido en Chromium a 390×844 con 9 destinos: la zona mide 235px, los ítems 64px, y **se
  veían 3 enteros de 9** — el cuarto quedaba cortado a la mitad de la etiqueta, pegado al grupo de la
  derecha y sin ninguna señal de que hubiera más. No es sólo estética: un scroll horizontal en 235px no
  tiene affordance (el usuario no sabe que existe) y ninguna barra inferior nativa lo usa — iOS y
  Material muestran 3-5 destinos y mandan el resto a un «más».

  Ahora el ancho de ítem en celular es el piso táctil `var(--kapi-tap)` (44px) con la etiqueta truncada
  con puntos suspensivos, y la cantidad visible **se mide**, no se fija: 320px → 2 + «Más», 375px → 3,
  390px → 4, 430px → 5, y arriba de 768px el rail vuelve a ser vertical y no esconde nada. Sólo afecta
  a la zona del medio: `pinned: "start"`, `pinned: "end"` y el `footer` no se tocan.

  Tres detalles del «Más»: abre hacia arriba (`drop="up"`), marca el destino activo dentro del menú, y si
  el activo quedó guardado adentro su **nombre accesible lo dice** (`Más · sección actual: X`, que empieza
  con el texto visible para cumplir el «Label in Name» de WCAG 2.5.3) además de mover la píldora. Si algún
  escondido tiene aviso, el «Más» muestra un punto. `KapiRailLabels` suma `moreCurrent`, y `KapiMenuItem`
  suma `current` para marcar el ítem activo de cualquier menú.

### Agregado

- **`KapiMasonry`: tarjetas de alto distinto en columnas sin huecos verticales, con el orden del DOM
  igual al visual.** Es el layout tipo Pinterest, y la decisión que importa es cómo NO se hizo. El
  `columns` de CSS y las «N columnas en JS» ordenan por columna: el DOM queda 1, 3, 5 / 2, 4, 6, así
  que el tabulador y el lector de pantalla recorren las tarjetas en un orden que no es el que se ve.
  Acá es **una sola grilla** con los ítems en orden como hijos directos, y el alto de cada uno se mide
  y se traduce en `grid-row-end: span N` — el orden visual por filas (1, 2, 3 / 4, 5, 6) es el del
  DOM. Props: `cols` o `min` (ancho mínimo de columna, default 220px, `auto-fit`), `gap` (default
  12px) y `rowUnit`, el grano del empaque en px (default 8).

  El masonry nativo de CSS **todavía no se puede usar**: la propuesta se movió a `display: grid-lanes`
  y a hoy sólo Safari 26.4 lo trae sin flag; Chrome, Edge y Firefox siguen detrás de una bandera.

  Tres cosas que no se deducen leyendo el código:
  - **`row-gap` es 0 a propósito** y la separación vertical la pone cada ítem con `margin-bottom`. Con
    un `row-gap` de verdad, cada una de las N filas que abarca un ítem sumaría su separación y el grano
    del empaque pasaría de `rowUnit` a `rowUnit + gap`. Se descubrió porque el test del desperdicio
    máximo falló con 19 contra un techo de 7.
  - **Se observa cada ítem, no el contenedor.** Cuando entra la webfont o carga una imagen cambia el
    alto de ESE ítem y el contenedor no cambia de tamaño (su ancho lo fija la columna), así que un
    `ResizeObserver` en el contenedor no se enteraría y el ítem quedaría mal empacado para siempre.
  - **Antes de medir es una grilla normal.** `grid-auto-rows: 8px` sólo se aplica con la clase
    `is-measured`; sin eso un ítem de `span 1` en una fila de 8px se desbordaría sobre los de abajo.
    Cubre jsdom, `display: none` y un entorno sin `ResizeObserver`.

- **El texto seleccionado usa el primario del sistema.** Sin regla propia mandaba el azul del navegador
  (`#3297FD` en Chromium), que no es de este sistema y además no cambia con el tema oscuro. Ahora
  `.kapi::selection` usa la pareja de «fondo primario sólido», `--kapi-primary` con `--kapi-primary-fg`
  encima: la misma del botón primario, así que se da vuelta sola con el tema y la recolorea `useKapiTheme`
  o un `--kapi-primary` propio. Medido en Chromium: 5,50:1 en claro y 5,93:1 en oscuro, las dos AA.
  Queda acotado a `.kapi`, así que no le repinta la selección al resto de la página del host.
  No se usó el tinte suave (`--kapi-primary-soft`), que da mejor contraste de texto (10,8:1) pero deja el
  fondo a **1,18:1 de la tarjeta**: la selección dejaría de verse, y acá el contraste que importa es el del
  fondo contra la superficie.

## 0.10.0

### Agregado

- **`useWheelZoom`: zoom con Ctrl + rueda (y pellizco de trackpad) sobre un elemento.** Existe porque `onWheel`
  de React no sirve para esto: React registra `wheel` como listener pasivo en la raíz, `preventDefault()` se
  ignora sin avisar y el navegador zoomea la página entera además del control. El hook ata el listener a mano
  con `{ passive: false }`. Un paso por evento según el signo de `deltaY` (los mismos pasos que unos botones
  +/−), acotado a `min`/`max` y pegado a la grilla de `step`; sin Ctrl/Cmd no toca el scroll. Exporta también
  el tipo `UseWheelZoomOptions`.

### Cambiado

- **`KapiPageHeader` vuelve a animar el colapso, sin el salto de scroll.** Al sacar la transición de tamaño
  (para que la reserva de alto cayera en el mismo frame) el cambio se veía instantáneo. Ahora el alto es una
  longitud explícita en px (el componente mide los dos altos naturales) y `height` y la reserva
  (`margin-bottom`) transicionan con la misma curva y duración: la suma es en todo frame el alto expandido,
  así que el largo del documento no cambia, el rango de scroll no se achica y el navegador no recorta nada,
  incluso si la animación se interrumpe a mitad. `padding` y el tamaño del título también animan. Mientras anima
  el header recorta su contenido (`kapi-pageheader--animating`); en reposo no, así un menú abierto desde
  `actions` no queda cortado. Con movimiento reducido sigue siendo instantáneo.
  **La barra colapsada baja de 50,6px a 39px**: ahora es su alto real. Antes se medía con el título todavía
  grande, porque la transición del `font-size` vive en el `<h1>` y apagarla en el header no la alcanzaba.
  La medición además se repite cuando terminan de cargar las tipografías, que es cuando el alto real aparece.
- **La barra de acciones masivas documenta su densidad.** Su botón «Limpiar» siempre fue `size="sm"` (32px), pero
  nada lo decía: un control en el tamaño por defecto queda 8px más alto y la barra muestra tres alturas. El JSDoc
  de `bulkActions` (`KapiTable`) y de `children` (`KapiBulkBar`) ahora lo dice, y el demo pasa sus tres acciones a
  `sm`. No cambia ningún comportamiento: es documentación y el ejemplo que la sigue.
- **Los saltos a extremo de la paginación usan `ChevronFirst`/`ChevronLast`.** Eran `ChevronsLeft`/`ChevronsRight`:
  dos chevrones apretados en 16px, una mancha al lado de los chevrones simples de paso. El ícono nuevo es un
  chevron con su barra de tope, que además es lo que significa el botón (ir al primero, ir al último).
- **La casilla y el textarea salen del tier de controles: la perilla de radios `box`.** Con `control: "999px"`
  la casilla pasaba a 599px sobre una caja de 19px (un círculo idéntico a un radio sin marcar) y el textarea a
  una pastilla de 999px. Ahora `KapiThemeRadii` suma `box` (px, ancla de 10px) y `deriveTheme` la deriva en
  `--kapi-radius-box` (el textarea) y `--kapi-radius-check` (la casilla, el 60% de la perilla). `control` sigue
  emitiendo `--kapi-radius-xs` y las demás esquinas chicas (`.kapi-code`, `.kapi-kbd`, tablas, selects…), pero
  la casilla ya no la sigue: quien fijaba `control` y esperaba que cambiara la casilla debe fijar `box`. Sin tema no cambia ningún píxel: casilla 6px, textarea 10px. `.kapi-input--sm` y `--lg` no
  cambian la forma de un textarea.
- **Dos tokens nuevos en `@kapiuara/tokens`** (147 → 149): `--kapi-radius-box` (10px) y `--kapi-radius-check` (6px), sin override oscuro, así que
  los 83 que cambian con el tema no se mueven.
- El editor de temas del demo suma el control «Cajas» a la tarjeta «Radios del tema», y el JSON exportado
  incluye `radii.box`. Un archivo exportado antes sigue siendo válido. Los dos controles del shell del demo
  (rail y panel derecho) y la lista de materias de Personas pasan de un `<input>` crudo a `KapiCheckbox`.

## 0.9.0

### Agregado

- **Un tema personalizado puede fijar los radios.** `KapiCustomTheme` gana `radii?`, hermano de `colors`, con
  el tipo nuevo `KapiThemeRadii`, y `useKapiThemeState` expone `radii` y `setRadii`. Son **tres perillas**, no
  los doce radios sueltos: `control` (campos, botones, insignias, casillas), `surface` (tarjetas, tablas,
  modales y avisos) y `squircle` (avatares y botones flotantes de lado fijo, en porcentaje: `50%` los vuelve
  círculos). `deriveTheme` deriva la escala entera desde ellas, igual que ya deriva los tokens de color desde
  diez valores base. Una perilla sin setear o con un valor inválido no emite nada y su tier se queda con el
  tema base; `--kapi-radius-pill` nunca se deriva. Los radios se guardan en una clave nueva, `kapi:radii`, así
  que un `kapi:customTheme` ya guardado sigue cargando sin migración.
  Son dos tiers y no uno a propósito: `--kapi-radius-xl` y `--kapi-radius` los usan contenedores, no
  controles, así que unos controles en pastilla **no** vuelven redondas las tarjetas ni las tablas.
- **Dos tokens nuevos en `@kapiuara/tokens`** (145 → 147): `--kapi-radius-surface` (18px) para las superficies
  flotantes y `--kapi-radius-squircle` (32%) para los controles cuadrados de lado fijo. Ninguno lleva override
  oscuro, así que los 83 que cambian con el tema no se mueven.
- El editor de temas del demo (`config/apariencia`) suma la tarjeta «Radios del tema», con un preset por
  perilla, y los incluye en el JSON que exporta e importa bajo la clave `radii`. Un tema exportado antes, sin
  esa clave, sigue siendo válido.
- **`selectionPresets` de `KapiTable` admite condiciones remotas: `count`, `onSelect` y `pending`.** Una
  condición es de una de dos formas, y el tipo (`KapiTableSelectionPreset`) impide mezclarlas. La **local**
  (`match`) cuenta y resuelve con las filas que la tabla conoce, como siempre. La **remota** (`count` +
  `onSelect`) muestra el número que le pasas tal cual y delega el clic en `onSelect`, sin tocar
  `selectedIds`. Son excluyentes porque un número que no sale de las filas de la tabla tampoco puede
  resolverse con ellas: si `count` dice 1240 y el clic seleccionara las 12 filas visibles, el menú mentiría.
  `pending` significa que el número todavía no llegó: deshabilita el ítem, lo muestra cargando y lo dibuja
  **sin** contador (el único momento en que se ve es con el menú abierto; elegir un ítem lo cierra). La tabla no hace pedidos ni
  espera nada (no hay `Promise` ni estado de carga): el `await` es del consumidor. No rompe nada: toda
  condición con `match` sigue igual.
- **`KapiContextSlot` se puede redimensionar: `resizable`, `minWidth` (200), `maxWidth` (420) y el ancho como
  estado `width` / `defaultWidth` / `onWidthChange(width)`.** Reusa la misma lógica que `KapiContextPanel`
  (separador con `role="separator"`, flechas con paso de 16px). El separador solo aparece en desktop y con el
  panel desplegado; el drawer móvil no cambia. El ancho base (258px) sale ahora de una sola variable
  (`--kapi-ctxslot-w`), y la label nueva `resize` de la clave `contextSlot` nombra el separador (con un
  `KapiLocaleProvider` en otro idioma hay que sumarla, o se ve en español).
- **`KapiContextSlot` suma `collapsedMode="none"`: plegado no queda nada** (ni tira de 44px ni botón de
  reabrir; ancho y borde en 0). Los valores describen qué queda al plegar: `hidden` deja el botón, `mini` la
  tira, `none` nada. **Con `none` y `open` sin controlar el panel no se puede volver a abrir**: exige `open` +
  `onOpenChange` y un gesto propio del consumidor (el demo del panel derecho usa su botón «Mostrar resumen»).
  En móvil el drawer no cambia. `KapiContextPanel` no lo acepta.

### Cambiado

- **Siete radios que estaban hardcodeados ahora salen de un token, y tres de ellos cambian de valor.** El
  toast pasa de 13 a 18px, el modal y el panel lateral del modal con desglose de 20 a 18px, y el avatar de
  `KapiPersonHeader` de 15 a 16px. La caja de carga, el botón flotante y sus acciones no se mueven. Eran
  cuatro valores distintos (20/20/18/13) para el mismo tier sin ninguna razón; unificarlos es lo que permite
  que un tema los cambie de una. Las filas en modo card de `KapiTable` siguen en 14px, pero ahora derivan de
  `--kapi-radius-xl` en vez de declararlo.
- **El modal con `growFrom` arranca la animación en `scale(0.88)` y no en `scale(0.35)`**, así que el gesto
  se ve notablemente más corto aunque la duración no cambió (`--kapi-dur-base`, 280ms). Se reportó como
  «lag»; medido en Chromium, apertura y cierre no pierden **ningún** frame (gaps de 16,7ms clavados, 0,4ms
  de JS bloqueante) ni en dev ni en el build de producción. Lo que se veía era el recorrido: escalar el card
  escala también su texto, y al 35% la primera mitad del gesto es un borrón ilegible estirándose. Además el
  scrim (`kapi-fade`, `--kapi-dur-fast`) termina a los ~170ms y el card seguía otros ~130ms reptando de
  `0.917` a `1.0`, que la curva de ease estira al final; con `0.88` ese reptar queda en `0.978`→`1.0`. Para
  referencia, `kapi-pop` —la animación estándar del sistema— arranca en `scale(0.96)`: `0.35` era el outlier.
  No hay que cambiar código, pero una captura de regresión visual que tome un modal con `growFrom` a mitad
  de la animación se mueve.

- **El pie de paginación de `KapiPagination` y de `KapiTable` suma dos botones: «Primera página» y «Última
  página».** Se ven por defecto, así que **cambia lo que se dibuja en toda tabla con `pagination` y en todo
  `KapiPagination`**: el pie queda más ancho (dos botones de 16px más) y un test que cuente los botones del pie
  deja de coincidir. No hay que cambiar código para tenerlos; para volver al pie de antes,
  `showEdges={false}` en `KapiPagination` o `pagination: { showEdges: false }` en la tabla. Siguen la misma
  regla que anterior y siguiente: en el extremo quedan `aria-disabled`, enfocables, e ignoran la activación,
  así el foco no se pierde al llegar. Los textos son las labels nuevas `firstPage` y `lastPage` (en la clave
  `pagination` y en la `table`); con un `KapiLocaleProvider` en otro idioma hay que sumarlas, o se ven en
  español.
- El indicador `página / total` del pie de `KapiTable` ahora se anuncia (`aria-live="polite"`), como ya hacía
  el de `KapiPagination`: eran dos copias del mismo pie que habían divergido, y ahora es una sola.

### Corregido

- **El contenido de un `KapiContextSlot` plegado ya no queda en el orden de tabulación.** Con el panel plegado
  en 44px, sus controles seguían recibiendo el foco: el tabulador caminaba por 19 controles invisibles antes
  de llegar al contenido. Estaba así desde que existe el plegado, en los dos modos que ocultan (`hidden`, el
  valor por defecto, y `none`). En `mini` no cambia nada, porque ahí el interior **es** la tira visible y sus
  ítems tienen que seguir siendo navegables con el teclado.
  Se arregla con el atributo `inert` sobre el interior del panel, no con CSS. `visibility: hidden` heredado no
  alcanza: la visibilidad se hereda pero cualquier descendiente que declare `visibility: visible` la pisa, y
  el design system tiene tres reglas que lo hacen (el cuerpo de un `KapiPanelGroup` abierto, la región de un
  acordeón abierto y el botón de reabrir). Medido en Chromium sobre el build de producción, con el intento de
  arreglo por CSS puesto, los 19 controles seguían recibiendo foco.
  Lo cubre un gate nuevo, `visual/collapsedFocus.spec.ts`, que corre con `test:visual`: ningún test de jsdom
  podía verlo, porque jsdom no aplica hojas de estilo externas ni implementa `inert`.

## 0.8.0

### Cambiado

- **Los ítems del menú de `selectionPresets` de `KapiTable` cambian de texto**: ahora dicen «Presentada (12)»
  en vez de «Presentada». No es un cambio de API, pero sí de lo que se ve y de lo que lee un test: un test que
  busque el ítem por su nombre exacto deja de encontrarlo. En este repo rompió dos tests del demo, que pasaron
  a buscar por expresión regular. El detalle de qué cuenta el número está abajo, en Agregado.

### Agregado

- `KapiTruncate`: texto de una línea con ellipsis que muestra el texto completo en un tooltip **sólo cuando de
  verdad quedó cortado**. Sin esa condición el tooltip repetiría algo que ya se lee, que es ruido. El texto
  completo está siempre en el DOM, así que un lector de pantalla lo lee entero aunque se vea cortado, y por eso
  **no** entra al orden de tabulación salvo que se pida con `focusable` (uno por celda inundaría el Tab de una
  tabla). Mide con `ResizeObserver` y la decisión vive en el helper puro `isTruncated(contentWidth,
availableWidth)`, con un píxel de tolerancia porque `scrollWidth` y `clientWidth` llegan redondeados. El
  truncado multilínea (`-webkit-line-clamp`) queda afuera a propósito: necesita medir altura y otro modo de CSS.

- `KapiSegmentedItem` acepta `tone`: tiñe el label y el contador de la opción **siempre**, sin tocar el fondo,
  para que una opción que necesita atención («Demorados 41») se vea sin tener que elegirla. Es la pieza que
  faltaba al lado de `color`, que sólo se aplica cuando la opción está activa y por lo tanto no sirve para
  avisar. Los dos componen: si una opción con `tone` además está activa y tiene `color`, gana el tratamiento
  de `color`; con sólo `tone`, el tono se mantiene estando activa. Mismos cuatro valores que `color`
  (`success`, `warning`, `danger`, `info`) y ningún token nuevo.

- `KapiShell` acepta `panelRight`: un panel contextual a la derecha del contenido, para tener panel izquierdo
  y derecho a la vez (hasta ahora el shell sólo tenía `panel`). No hizo falta CSS nuevo: `KapiContextSlot` ya
  tenía `side="right"`. Dos cosas que no se deducen del código y están en el JSDoc: al slot hay que pasarle
  `side="right"` (la cáscara no puede ponérselo, es un componente del consumidor; sin eso el borde, los íconos
  de plegar y el drawer móvil apuntan al lado equivocado), y con dos paneles cada `<aside>` necesita un nombre
  accesible distinto (`aria-label` o `labels.region`), porque los dos usan «Panel contextual» por defecto y
  dos landmarks con el mismo nombre no se distinguen con un lector de pantalla.

- Los ítems del menú de `selectionPresets` de `KapiTable` muestran cuántas filas cumple cada condición:
  «Presentada (12)». El número es el de las filas que la tabla tiene (ya filtradas y seleccionables), no el del
  dataset completo, porque es exactamente el conjunto que el clic va a seleccionar: un número que no
  describiera lo que hace el clic sería engañoso. Con `manualFilter`, paginación o filas del servidor, cuenta
  la página o el resultado recibido. Una condición sin filas muestra «(0)» y sigue deshabilitada, porque saber
  que no hay coincidencias también es información. Se formatea con `formatCount`, así que cinco cifras salen
  agrupadas («14.760») y cuatro no («4760»). No hizo falta tocar `KapiMenuItem`: el número va en el `label`.

- `KapiTable` acepta `dataset`: ofrece «seleccionar todo el dataset» sin romper el contrato de `selectedIds`.
  Una tabla que recibe sólo una página no tiene los ids del resto, así que «todas» no se puede representar en
  esa lista sin mentir. La tabla ofrece el gesto y el número, y el consumidor es dueño del significado (el
  modelo de Gmail): al seleccionar todo lo que la tabla tiene y haber más filas afuera aparece una franja
  «Seleccionaste las 10 de esta página» con la acción «Seleccionar las 1.234 del total». Aceptar llama a
  `dataset.onSelect` y **nada más**: `selectedIds` no cambia, y el estado «todas» es un modo que resuelve el
  servidor del consumidor y que éste devuelve con `dataset.selected` (más `dataset.onClear` para deshacer). Una
  selección parcial nunca ofrece nada, porque no se puede extrapolar. Es una prop objeto, como `pagination`, y
  `total` es requerido en vez de leerse de ella para que funcione con o sin la paginación propia. Los textos son
  funciones (`hintLabel`, `actionLabel`, `selectedLabel`) con default en los helpers puros exportados
  `datasetHintLabel`, `datasetActionLabel` y `datasetSelectedLabel`, igual que `countLabel` de `KapiBulkBar`:
  un número dentro de una oración necesita plural y concordancia. Sólo «Deshacer» va al registro de textos
  como `datasetClear`, porque es fijo. También se exporta `datasetNoticeState`, que decide qué aviso toca.

## 0.7.0

### Cambiado

- `KapiConfirm` y `KapiCanvasForm` usan el nuevo `loading` de `KapiButton` en vez de armar `disabled`,
  `aria-busy` y el spinner a mano. Cambia lo que se ve mientras cargan: el texto del botón deja de leerse (queda
  oculto bajo el spinner) en lugar de convivir con él, y el botón ya no crece al empezar a cargar. Sigue siendo
  accesible por su nombre. `KapiCanvasForm` ya no deja `aria-busy="false"` cuando no guarda: el atributo se omite.

- Los contadores de `KapiTabs` y `KapiSegmented` se formatean según el español. Se dibujaban crudos, así que
  un `count` de `14760` salía «14760». Ahora sale «14.760». Ojo con lo que NO cambia: el español agrupa recién
  desde cinco cifras (CLDR `minimumGroupingDigits: 2`, igual que la RAE), así que `4760` sigue siendo «4760» y
  no «4.760». Redondea a entero (un contador no muestra decimales) y un `NaN` o un infinito no dibujan nada en
  vez de la palabra «NaN». El helper `formatCount` es interno, con el mismo formateador cacheado que
  `formatFileSize`. Cambia lo que se ve en una app que use `count` con cinco cifras o más.

### Agregado

- `KapiButton` acepta `loading`. Deshabilita el botón con `disabled` nativo (no `aria-disabled`: un `type="submit"`
  cargando tampoco envía el formulario con Enter), marca `aria-busy` y dibuja un spinner centrado sobre el
  contenido, que conserva su caja con `opacity: 0`: el botón no cambia de ancho y mantiene su nombre accesible.
  Un `disabled` propio sigue ganando al salir de la carga. El navegador saca el foco del botón al
  deshabilitarlo, así que el anuncio del estado pertenece a una región viva de la app. `KapiIconButton` no lo
  recibe todavía.
- `KapiTable` acepta `toolbar`: contenido propio en la zona de herramientas, después del filtro y antes de los
  botones de CSV y columnas. Una tabla con solo `toolbar` también dibuja la zona. Sin la prop, la tabla queda igual.

- Temas propios cableados al shell. `KapiShell` acepta `brandTheme` (los colores de la identidad del producto:
  `primary`, `bg`, `card`, `line`, `ink`, `success`, `info`, `warning`, `danger`, `font`) y `useKapiThemeState`
  suma `customTheme` / `setCustomTheme(colors | null)`, persistido como JSON en `kapi:customTheme` (o el
  namespace propio). Un JSON roto o inválido se ignora y vale como "sin tema". Precedencia, color por color: el
  tema de marca es la base, el acento va encima y lo que la persona personalizó gana. Todo se deriva con
  `deriveTheme` sobre el tema claro u oscuro que se ve, así que alternar el tema recalcula lo derivado.
  `themeRootStyle(state, brand?)` suma un segundo parámetro opcional y ahora emite `--kapi-font` más lo que
  derive el tema; sin tema ni acento sigue emitiendo sólo la fuente. `KapiThemeStorageName` suma `"customTheme"`.
  La fuente se resuelve así: default < `font` de la marca < la que eligió la persona con `setFont` (`fontChosen`,
  que es "hay `kapi:font` guardada") < `font` del tema propio. `kapi:font` ya no se escribe al montar, sólo
  tras un `setFont`. Quien ya tenía la app instalada conserva la clave escrita aunque nunca haya elegido, así que
  para esa gente `fontChosen` es `true` y la fuente de una marca nueva no se aplica hasta que elija una o limpie
  el storage (no hay migración a propósito: borrar la clave cuando coincide con el default también borraría una
  elección deliberada del default). Aviso para quien edite el tema propio: gana sobre el acento, así que al fijar un `primary`
  propio conviene limpiar el acento con `setAccent(null)`, y un `font` propio no debería contradecir el selector.
- `checkThemeContrast(tokens, { threshold })` recibe un mapa de tokens ya resuelto y devuelve los pares de texto
  sobre fondo que no llegan al umbral (4.5:1 por defecto), cada uno con su razón medida, del peor al mejor. Es lo
  que permite avisar que una paleta propia es ilegible: la regresión de accesibilidad de CI sólo cubre los dos
  temas que entrega el repo. Salta los pares con tokens ausentes o que no son un color plano (`color-mix()`,
  `var()`). Tipos nuevos: `KapiThemeContrastFailure` y `KapiThemeContrastOptions`.
- `deriveTheme({ base, colors })` calcula, a partir de hasta diez valores (`bg`, `card`, `line`, `primary`, `ink`,
  `success`, `info`, `warning`, `danger` y `font`), el mapa de overrides de tokens de un tema propio: superficies,
  rampa de tinta, `-bg`/`-border`/`-fg` de los cuatro estados y del neutro, `--kapi-primary-fg`, tooltip y scrims.
  Un color que falta o no se entiende cae al del tema base para el cálculo, pero lo derivado se emite por familia, sólo si el usuario fijó alguna de sus entradas (fijar sólo el primario da `--kapi-primary` y `--kapi-primary-fg`, nada más), para no pisar los valores afinados a mano. La rampa de tinta se frena por contraste: nunca baja
  de 4.5:1 contra las superficies con texto. No emite los doce tokens que ya derivan solos del primario por
  `color-mix()` ni toca sombras, radios, espaciado o tipografía, y **no reproduce** el tema claro del repo, que
  está hecho a mano. `tokens.css` no cambia. Tipos nuevos: `KapiCustomTheme` y `KapiThemeColors`.
- Matemática de color pura, sin DOM y sin dependencias, para validar paletas propias: `parseColor` (hex de 3, 6 y
  8 dígitos, `rgb()` y `rgba()`; devuelve `null` si no entiende), `relativeLuminance` y `contrastRatio` (WCAG
  2.1), `mixColors` (mezcla en sRGB), `readableForeground` (el candidato de mayor contraste) y `formatHex`.
  Tipo nuevo: `KapiRgbColor`. Es la base de los temas personalizables.
- `KapiFacetedSearch` puede dejar elegir **cómo comparar** antes del valor, de forma opcional. `KapiFacet`
  acepta `operators` (`KapiFacetOperator`: `eq`, `ne`, `contains`, `startsWith`, `endsWith`, `gt`, `gte`,
  `lt`, `lte`); con dos o más, el menú suma el paso de elegir la comparación, y con una sola o ninguna no
  pregunta nada. `apply` recibe la comparación como segundo parámetro (`apply(value, operator)`; `"eq"` si la
  faceta no declara `operators`), así que un `apply: (value) => …` anterior sigue compilando. `KapiFacetChip`
  acepta `operator` y el chip lo dice con palabras, en pantalla y en el botón de quitar ("Fecha mayor que:
  2026-01-01"); con `eq` o sin operador queda igual que antes. Backspace con el campo vacío suelta primero la
  comparación y después la faceta. Textos nuevos en `labels` (`pickOperator`, `operatorEq`, `operatorNe`,
  `operatorContains`, `operatorStartsWith`, `operatorEndsWith`, `operatorGt`, `operatorGte`, `operatorLt`,
  `operatorLte`). Exports nuevos: `facetOperators` y el tipo `KapiFacetOperator`; `facetMenuItems` suma un
  quinto parámetro opcional (`operator`). `between` e `in` quedan afuera a propósito.
- `KapiFacetedSearch` permite **buscar texto libre sobre un campo elegido**. `KapiFacetKind` suma `"text"`: una
  faceta de texto se elige como cualquier otra, se escribe el valor y Enter (o el click en «Buscar “…”») llama a su
  `apply(texto, operator)` y deja el chip; el texto sin faceta elegida sigue saliendo por `onText`, sin cambios.
  Acepta `operators` como las demás (`"eq"` si no declara). Un `apply` de un solo parámetro sigue compilando.
  `facetKeyAction` suma el campo opcional `pendingText` a su estado (sin él, igual que antes) y `facetMenuItems`
  devuelve el ítem de texto para una faceta de texto pendiente. Texto nuevo en `labels`: `typeValue` («escribir
  texto…», la pista junto a la faceta). Con una faceta de texto pendiente y el campo vacío el menú queda cerrado, y
  una faceta de texto nunca llama a `loadOptions`. No hay exports de valor nuevos.
- `KapiFacetChip` acepta `value?: string`. Con valor, el chip dibuja `label: value` (y el botón de quitar lo
  anuncia igual: "Quitar Carrera: Abogacía"); sin valor, o vacío, dibuja `label` solo, exactamente como antes.
  Sin esto, dos chips de la misma faceta decían lo mismo en pantalla y en el lector de pantalla. Compatible
  hacia atrás: un chip con el texto armado a mano en `label` sigue funcionando. La construcción vive en
  `facetChipText` (lógica pura, no exportada).

- `KapiTable` acepta `selectionPresets`: condiciones con nombre («Presentada», «Demorados»…) en un menú junto al
  checkbox de la cabecera, para seleccionar por condición en vez de todo o nada. Cada una es un
  `KapiTableSelectionPreset<T>` (`id`, `label`, `icon?`, `match(row)`), tipo nuevo exportado. Elegir una deja
  seleccionadas exactamente las filas que la cumplen entre las que la tabla recibe; lo que estaba seleccionado
  fuera de ellas (otra página, otra búsqueda del servidor) se conserva, porque la tabla sólo conoce las `rows` que
  le pasan. Una fila que `isRowSelectable` rechaza no se selecciona aunque cumpla `match`, y una condición sin
  coincidencias queda deshabilitada y el teclado la saltea. `match` no participa de la inferencia de `T`
  (`NoInfer`): un preset escrito para otro tipo de fila no compila. Texto nuevo en `labels`: `selectMatching`
  («Seleccionar por condición», el nombre accesible del menú). Sin la prop la cabecera queda como estaba. Con
  ella, la columna de selección pasa de 46px a 80px (clase `kapi-cbcol--presets`). No hay exports de valor nuevos.

### Corregido

- El contador de `KapiSegmented` ya no se pega al label en el nombre accesible. Los dos `<span>` eran hermanos
  sin separador, así que una opción con `count` se anunciaba «Alumnos4760» en vez de «Alumnos 4760», y un lector
  de pantalla la lee como una sola palabra. `KapiTabs` ya separaba con un espacio a propósito (el comentario
  está en el código desde que existe la prop); `KapiSegmented` era el que faltaba. No cambia lo que se ve.

- **Cambio de comportamiento visible:** fijar un acento ya no deja `--kapi-primary-fg` en `#fff`. Ahora se calcula
  por luminancia, así que un acento claro (amarillo, lima) da texto oscuro sobre el botón en vez de blanco
  ilegible. Un `primary` que `parseColor` no entiende (`red`, `hsl()`) sigue funcionando, venga del acento o de un tema
  (regla en el JSDoc de `themeRootStyle`).

- `KapiComposer` es una sola superficie. Antes dibujaba el adjuntar, el campo y el emoji como cajas sueltas con
  su borde cada una, y se leía como una barra de herramientas. Ahora `leading`, el textarea y `trailing` viven
  dentro de un único campo (`kapi-chatcomposer__field`, con el borde, el radio y el fondo de `.kapi-inputbox`) y
  el botón de enviar queda afuera. El anillo de foco pasa a la superficie (`:focus-within`), los botones de las
  acciones se ven fantasma (sin borde ni fondo en reposo) y el estado `invalid` y `disabled` también se
  marcan en la superficie. Sin cambios de props.
- `KapiRail` avisa que hay más contenido. Su zona del medio scrolleaba sin barra visible, así que con
  suficientes grupos (o una pantalla baja) los últimos quedaban cortados al medio y sin ninguna pista de que
  existían. Ahora usa el fade compartido del design system (`kapi-fade-y`, `mask-image`, que maneja
  `useScrollEdges`): desvanece los ítems hacia el borde que tiene más contenido, así que se lee igual sobre
  cualquier fondo y en los dos temas. En la barra inferior móvil, donde la zona scrollea en horizontal,
  usa `kapi-fade-x`.
- Los botones de `leading` y `trailing` de `KapiComposer` ya no se levantan al pasar el mouse. Dentro de la
  superficie son fantasma (sin borde ni fondo), así que el `translateY(-1px)` de `.kapi-btn:hover` movía un
  botón que no tenía nada que levantar. Se anulan el `transform` y la sombra del hover; el cambio de fondo
  sigue siendo el feedback y el foco visible no cambia.

## 0.6.0 — Familia de chat

Sin rupturas: todo lo nuevo es aditivo. Lo único que cambió de lo existente es que `isSubmitShortcut` acepta
un segundo parámetro opcional (retrocompatible: sin él se comporta exactamente igual), y
`KapiCommentComposer` **no cambia de comportamiento** (sigue enviando con Ctrl/⌘ + Enter).

### Agregado: familia de chat (categoría `chat`)

Seis componentes que se componen, sin nada atado a un módulo de negocio:

- `KapiMessageBubble`: burbuja entrante o saliente, agrupada por corrida del mismo autor, con hora, estado de
  entrega, cita de respuesta y slot de adjunto.
- `KapiChatThread` y `KapiChatDivider`: el hilo que scrollea, con separadores de día y de no leídos. Sigue al
  fondo si el usuario estaba al fondo, no le mueve el scroll si subió a leer (lo avisa con una píldora de
  mensajes nuevos) y baja siempre al cambiar `followKey`.
- `KapiComposer`: el campo de escritura al pie. Textarea que crece, acciones a los lados y envío con promesa.
  **Enter envía y Shift + Enter salta de línea** (`submitOn="enter"`); `submitOn="modifier"` lo pasa a
  Ctrl/⌘ + Enter.
- `KapiChatList`: lista de conversaciones con avatar, hora, preview y contador de no leídos
  (`KapiNavBadge`); `activeId` + `onSelect(id)`.
- `KapiTypingIndicator`: «Fulano está escribiendo…», con `aria-live="polite"`. Sus puntos son un loop que no se
  congela con movimiento reducido: están en las dos listas de excepción del gate de `kapi.css`.

```tsx
const entries = groupChatMessages(messages, { meId: "yo" });
<KapiChatThread followKey={sent}>{/* KapiChatDivider y KapiMessageBubble por renglón */}</KapiChatThread>
<KapiTypingIndicator names={["Lucía"]} />
<KapiComposer onSubmit={(texto) => enviar(texto)} />
```

Lógica pura exportada: `groupChatMessages`, `shouldFollowBottom`, `typingText` y `formatDayLabel`
(«hoy», «ayer», el día de la semana). Sus tipos llevan prefijo `Kapi` como el resto (`KapiChatMessage`,
`KapiChatEntry`, `KapiChatStatus`, `KapiChatGrouping`, `KapiChatConversation`…). Textos en las claves
`messageBubble`, `chatThread`, `composer`, `chatList` y `typingIndicator`, con sus `DEFAULT_*_LABELS`.

`groupChatMessages` tipa `firstUnreadId` con `NoInfer`, así que el id sale de los mensajes y no hace falta
escribir el argumento de tipo. Lo mismo vale para `activeId` en `KapiChatList`.

Sin cambios en tokens: los colores salen de los que ya tienen override oscuro.

### Cambiado: `isSubmitShortcut` acepta el modo de envío (sin ruptura)

`isSubmitShortcut(evento, modo?)` recibe `"modifier"` (default, Ctrl/⌘ + Enter) o `"enter"` (Enter envía y
Shift + Enter no). El evento suma `shiftKey?` opcional. Sin el segundo parámetro el resultado es el de siempre.

### Agregado: pantalla de chat en el demo (sin ruptura)

Pantallas · «Chat · mensajería» compone toda la familia, y la sección «Está escribiendo» muestra el indicador.

### Arreglado: el `autosize` de `KapiTextarea` ya no muestra el agarre de redimensionar

`.kapi-textarea--auto { resize: none }` no hacía nada. `textarea.kapi-input` declara
`resize: vertical` y, por llevar el tipo en el selector, gana por especificidad (0,2,1) a cualquier
clase suelta (0,2,0); como `textareaClasses` envuelve a `inputClasses`, el elemento siempre lleva
`kapi-input`. El resultado era un campo que crece solo y además se podía estirar a mano.

La regla ahora se escribe `textarea.kapi-textarea--auto`. Alcanza a todo `KapiTextarea` con
`autosize`, incluido el `KapiCommentComposer`.

## 0.5.0 — Lo que el componente carga solo, ahora se puede recargar

### Agregado: `reloadKey` para volver a pedir lo que el componente cargó solo

`KapiSelect` y `KapiFacetedSearch` suman `reloadKey`. Cambiarlo tira el resultado cacheado y vuelve
a pedir:

```tsx
// Alguien creó una carrera: que el select la traiga sin desmontarlo.
<KapiSelect loadOptions={buscarCarreras} reloadKey={version} />
```

Hace falta **sólo** para lo que cargó `loadOptions`, porque ese estado vive adentro del componente y
el consumidor no lo puede alcanzar: hasta ahora la única forma de refrescarlo era desmontarlo.

**Lo que el consumidor ya tiene no lo necesita.** Las filas de una tabla, las opciones estáticas o
los datos de un stat se refrescan pasando props nuevas; de volver a pedirlos se encarga la capa de
datos de la app (RTK Query, React Query), no el design system.

Un re-render con la misma clave **no** vuelve a pedir: se compara con `Object.is`, así que sólo un
valor distinto invalida.

### Agregado: una faceta puede traer sus valores del servidor

`KapiFacet` suma `loadOptions`, con la misma forma que `KapiSelect`:

```ts
{
  key: "carrera",
  label: "Carrera",
  kind: "list",
  loadOptions: (query, { signal }) => fetch(`/carreras?q=${query}`, { signal }).then((r) => r.json())
}
```

Antes `options` tenía que venir entero de antemano, así que una faceta con cientos de valores no se
podía hacer.

**Reemplaza al filtro local**: lo que devuelve se muestra tal cual, porque el que filtró fue el
servidor. Reusa el mismo secuenciador que `KapiSelect`, así que trae lo mismo sin reimplementarlo:

- espera tras la última tecla (`loadDelay`, 300 ms por defecto),
- aborta el pedido anterior al empezar otro, al cerrar el menú y al desmontar,
- **una respuesta que llega tarde no pisa a la nueva**,
- un `throw` sincrónico cuenta como rechazo, en vez de escaparse del timer.

Si la carga falla, el menú **lo dice** en vez de quedar como "sin opciones", que es lo que haría
pensar que no hay valores. Al cerrar se olvida el error, así que volver a abrir reintenta.

### Breaking menor: `KapiFacetedSearchLabels` suma `loading` y `loadError`

Sólo afecta a quien declare el tipo completo a mano.

## 0.4.0 — Validación asíncrona de formularios, de punta a punta

Un formulario que consulta al servidor ya se puede armar entero con la librería: el paso del wizard
espera la respuesta y el campo cuenta que está esperando.

Las dos rupturas son de tipos y sólo afectan a quien los declare completos a mano; pasar `labels`
o usar `KapiField` no cambia.

### Arreglado: `expandable` hacía más altas TODAS las filas de la tabla

El botón de expandir mide 32px y una línea de texto ~18px, así que la fila tomaba el alto del botón:
la misma tabla con `expandable` quedaba 8px más alta por fila que sin él. Medido en el catálogo:
58px contra 50px con los mismos datos.

Ahora el botón se centra fuera del flujo, así que conserva su tamaño —hace falta para poder
apuntarlo, y en puntero grueso `touch.css` le da los 44px— pero no empuja la fila.

### Agregado: `KapiField` tiene un estado para mientras valida

`status` suma `"pending"`, al lado de `"ok"` y `"err"`:

```tsx
<KapiField label="Documento" status="pending" help="Comprobando contra el padrón…">
```

Mientras una validación asíncrona resuelve, el control queda **`aria-busy`** y la ayuda se anuncia
**sin interrumpir** (`aria-live="polite"`). Lo que NO hace es marcarlo inválido: pintar un campo en
rojo antes de saber el resultado le miente a quien lo está usando.

Antes la única opción era dejarlo neutro, y la persona no tenía forma de saber que algo estaba
pasando.

El `aria-busy` sale de `fieldControlProps` y `nativeFieldProps`, así que lo heredan **todos** los
controles del sistema sin tocar ninguno. Un control puede declararse ocupado por su cuenta pasando
`busy`, y lo propio le gana al campo, igual que con `invalid` y `required`.

### Breaking menor: `KapiFieldContextValue` suma `busy`

Sólo afecta a quien construya ese objeto a mano. `KapiField` lo arma solo.

### Agregado: cada paso de `KapiWizard` puede validar contra el servidor

`validate` de un paso ahora puede devolver una promesa:

```tsx
{
  title: "Identidad",
  validate: async () => {
    if (!local()) return false;          // lo que se sabe acá, se resuelve acá
    return documentoDisponible(dni);     // esto sólo lo sabe el servidor
  }
}
```

Es **por paso**, así que un mismo wizard puede mezclar pasos sincrónicos con otros que consultan.
Mientras una promesa resuelve, el wizard:

- cambia el botón de avanzar por "Validando…", lo deshabilita y le pone `aria-busy`,
- deshabilita también "Atrás"/"Cancelar",
- **ignora un segundo click**, así que no se dispara dos veces,
- y **descarta un resultado que llega tarde** si el usuario ya se movió de paso.

Una promesa **rechazada** se trata como `false`: no avanza y el botón vuelve a estar usable, en vez
de quedar colgado.

**El camino sincrónico no cambia:** un `validate` que devuelve `boolean` sigue avanzando en el mismo
tick, sin pasar por una promesa. Hay un test que lo fija.

### Breaking menor: `KapiWizardLabels` suma `validating`

Si declarabas el tipo completo a mano, hay que agregar la clave. Pasarlo por `labels` no cambia:
sigue siendo parcial.

## 0.3.1 — Arreglo de accesibilidad en `KapiAvatar`

### Arreglado: `KapiAvatar` sin `name` era una imagen muda

Con `initials` y sin `name`, el avatar quedaba con `role="img"` y **sin nombre accesible**. Ese rol
saca el texto del árbol de accesibilidad, así que las iniciales se veían pero no se leían: para un
lector de pantalla era un elemento mudo, y para axe una violación seria (`role-img-alt`).

Ahora el rótulo es el nombre completo; si no hay, las iniciales que se muestran; y si no hay nada
que decir, el avatar **no se declara imagen** y su texto se lee como texto.

Lo encontró el gate de accesibilidad al sumar una pantalla nueva al catálogo, no una revisión a
mano.

## 0.3.0 — Tres rupturas de nombres y dependencias, antes del primer consumidor

Normalización de la API pública mientras todavía es gratis: la librería tiene un solo consumidor y
sigue en pre-1.0. Las tres rupturas van juntas para que la migración sea un solo paso.

Qué hay que hacer al actualizar:

```sh
pnpm add @kapiuara/ui react react-dom lucide-react
```

Y migrar los nombres de las tres secciones de abajo. No hay alias deprecados a propósito:
TypeScript marca cada uso.

### Breaking: `lucide-react` pasa a `peerDependency`

La app consumidora la instala explícitamente:

```sh
pnpm add @kapiuara/ui react react-dom lucide-react
```

Era una `dependency`, así que `@kapiuara/ui` arrastraba su propia copia: con eso el consumidor
heredaba el major que eligiéramos nosotros y, si ya usaba `lucide-react` en otra versión, terminaba
con **dos copias de los íconos** en el árbol. Como peer, la versión la decide la app.

No es opcional: la usan 45 archivos de la librería. La de Nunito sigue siendo peer **opcional**.

Con esto el `package.json` ya no tiene bloque `dependencies`: **cero dependencias de runtime**.

### Breaking: los 25 tipos públicos sin prefijo `Kapi` lo llevan

La convención del repo es que todo tipo exportado lleve prefijo `Kapi`, con una sola excepción
documentada: los `Use…Options` / `Use…Result`, que siguen el nombre de su hook. Veinticinco tipos no
la cumplían y quedaban en la API pública con nombres demasiado generales para el espacio de nombres
de un consumidor: `Stored`, `ScrollEdges`, `GrowRect`, `OnlineStatus`, `TourStep`…

| Antes                     | Ahora                         |
| ------------------------- | ----------------------------- |
| `BeforeUnloadLike`        | `KapiBeforeUnloadLike`        |
| `FrameScheduler`          | `KapiFrameScheduler`          |
| `GrowOrigin`              | `KapiGrowOrigin`              |
| `GrowRect`                | `KapiGrowRect`                |
| `OnlineEventTarget`       | `KapiOnlineEventTarget`       |
| `OnlineStatus`            | `KapiOnlineStatus`            |
| `OnlineStore`             | `KapiOnlineStore`             |
| `OnlineStoreOptions`      | `KapiOnlineStoreOptions`      |
| `PersistentStateOptions`  | `KapiPersistentStateOptions`  |
| `RafThrottled`            | `KapiRafThrottled`            |
| `RecentEntry`             | `KapiRecentEntry`             |
| `ResolvedSteps`           | `KapiResolvedSteps`           |
| `ScrollCollapseOptions`   | `KapiScrollCollapseOptions`   |
| `ScrollCollapseResult`    | `KapiScrollCollapseResult`    |
| `ScrollEdges`             | `KapiScrollEdges`             |
| `ScrollMetrics`           | `KapiScrollMetrics`           |
| `SlidingIndicatorBox`     | `KapiSlidingIndicatorBox`     |
| `Stored`                  | `KapiStored`                  |
| `TourStep`                | `KapiTourStep`                |
| `UnsavedGuard`            | `KapiUnsavedGuard`            |
| `UnsavedGuardDialogProps` | `KapiUnsavedGuardDialogProps` |
| `UnsavedGuardLabels`      | `KapiUnsavedGuardLabels`      |
| `UnsavedGuardOptions`     | `KapiUnsavedGuardOptions`     |
| `ViewportChangeOptions`   | `KapiViewportChangeOptions`   |
| `ViewportEventTarget`     | `KapiViewportEventTarget`     |

El prefijo va **en la salida del barril**, con `as`: adentro de sus módulos los tipos se siguen
llamando corto, que ahí se lee bien, y ni un archivo de lógica se tocó. Son tres barriles
modificados (`hooks`, `navigation`, `feedback`).

Queda en cero la lista de tipos sin prefijo: 341 públicos = 330 con `Kapi` + 11 de hooks.

### Breaking: dos helpers de countdown se renombran en la superficie pública

Siguen la política pre-1.0 de esta librería: se renombra directo, sin alias deprecado, y TypeScript
marca cada uso a migrar.

| Antes       | Ahora                |
| ----------- | -------------------- |
| `describe`  | `describeCountdown`  |
| `breakdown` | `countdownBreakdown` |

`describe` chocaba con el global del runner de tests: el auto-import de un editor lo ofrecía desde
`@kapiuara/ui` dentro de un archivo de tests. `breakdown` no decía de qué hablaba. Los nombres
cambian **sólo en la salida del barril**; dentro de `feedback/` la lógica sigue llamándose igual, y
`countdownLogic.ts` no se toca.

Los otros siete helpers de countdown (`bucketFor`, `chipText`, `formatClock`, `formatDuration`,
`parseTarget`, `remainingMs`, `resolveTones`) **no** se tocan: que un helper público lleve o no el
dominio en el nombre es una decisión de estilo abierta en esta librería, no un defecto. La propia
convención está mezclada a propósito (`formatDate`, `formatRelativeTime` y `formatFileSize` son
genéricos y documentados como tales).

## 0.2.0 — Accesibilidad: contraste AA y controles alcanzables

Primera versión con el gate de contraste puesto. Los tokens de texto se movieron para llegar al
4.5:1 de AA, así que **el texto secundario cambia de color en todos los consumidores**: no rompe la
API, pero se ve.

### Tokens de texto a AA

- Claro: `--kapi-ink-3` `#6b688a` → `#585577`, `--kapi-muted` `#8b88a3` → `#5f5c7e`,
  `--kapi-muted-2` `#9a97b3` → `#666385`, `--kapi-neutral` `#6b688a` → `#666385`. La rampa queda
  monótona y cada valor se midió contra el PEOR fondo donde aparece, no contra el blanco.
- Oscuro: `--kapi-muted` `#9a95b5` → `#a29dbd`, `--kapi-muted-2` `#807b9c` → `#9c97b8`.
- 12 reglas que usaban `--kapi-primary` crudo como color de texto sobre un fondo soft pasan a
  `--kapi-primary-ink`, que es la tinta que ese fondo tiene designada. Ojo con el prefijo
  compartido: `--kapi-primary-fg` NO es la pareja de `--kapi-primary-bg`, y juntarlos daba 1.18:1.

### Agregado

- Primitiva `.kapi-sr-only` para texto sólo de lectores de pantalla. Recorta a 1px en vez de
  `display: none`, que lo sacaría también del árbol de accesibilidad.
- `labels.region` en `KapiTable` (lo reenvía al filtro sin renombrarlo), `KapiTableFilter` y
  `KapiFacetedSearch`, para nombrar su región `role="search"`. Dos tablas filtrables en la misma
  página necesitan nombres distintos para que sus regiones se distingan.

### Arreglado

- `main.kapi-content` y `.kapi-tablewrap` son alcanzables por teclado (`tabIndex={0}`): una región
  que scrollea sin nada enfocable adentro dejaba a un teclado sin forma de recorrerla (WCAG 2.1.1).
  El costo es una parada de tabulación por página, que además sirve de destino de salto.
- Las cabeceras de las columnas de acciones y de expansión de `KapiTable` tienen nombre accesible.
- El `aria-valuenow` de los tiradores de redimensionado informa el ancho medido cuando la columna
  no tiene uno fijado, en vez del mínimo.

### Interno

- `visual/a11y.spec.ts`: corre axe con `color-contrast` ACTIVADA sobre todas las rutas del catálogo
  en los dos temas. Es el único lugar del pipeline con Chromium real y los estilos aplicados; los
  tests DOM no pueden medir contraste porque jsdom no resuelve colores computados.
- `src/publicApi.test.ts` fija la superficie pública del barrel nombre por nombre.

## 0.1.0 — Breaking (pre-1.0)

Normalización de la API pública antes del primer consumidor. Se renombra directamente, sin alias
deprecados: TypeScript marca cada uso a migrar.

> Todo lo de esta sección se publicó en `0.1.0`. La `0.1.1` sólo agregó el `LICENSE` al tarball y
> corrigió documentación: no cambió código.

### Agregado: panel plegado en modo mini

- `collapsedMode?: "hidden" | "mini"` en `KapiContextSlot` y `KapiContextPanel` (default `"hidden"`, sin cambios).
  En mini, plegado en desktop, el panel queda como tira de íconos con tooltip (título · aviso) y avisos en la
  esquina; el clic navega sin desplegar y la cabecera de un `KapiPanelGroup` despliega el panel y abre el grupo.
  `useKapiPanelMini()` y los tipos `KapiPanelMiniState`/`KapiPanelCollapsedMode` para contenido propio.
- `KapiTooltip`: la burbuja abre en la top layer (`popover="manual"`) con coordenadas medidas al abrir
  (`tooltipAnchor`) y sigue al disparador si algo scrollea. Antes era `position: absolute` dentro del disparador:
  la recortaba cualquier contenedor con overflow (el tooltip del rail `compact` quedaba cortado desde que su zona
  del medio scrollea) y la corría el `transform` del panel de un offcanvas.
- Demo: el panel de Trámites usa `collapsedMode="mini"`.

### Agregado: avisos de atención en la navegación

- `KapiNavBadge` (navigation) y `navBadgeView`/`navBadgeA11yText`: contador o `"dot"`, color por rol de
  `KapiBadge`, tope configurable y texto accesible que se suma al nombre del ítem; un 0 no dibuja nada.
- `badge`, `badgeTone` y `badgeLabel` en `KapiRailItem` (burbuja sobre el ícono; en `compact` el aviso va en el
  `aria-label` y el tooltip), `KapiPanelItem`, `KapiContextPanelItem` y `KapiPanelGroup` (cabecera y subítems,
  junto a `count`). Sin ruptura: todo opcional.
- Demo: los avisos de Trámites (`avisos.ts`) alimentan el rail (Pantallas, demorados), el panel y "Mi trabajo"
  desde una sola fuente.

### Agregado: zonas fijas en el rail

- `KapiRailItem.pinned` (`"start" | "end"`): el ítem queda fijo arriba (bajo `brand`) o abajo (sobre `footer`); el
  resto va en `.kapi-rail__scroll`, la única zona que scrollea cuando los ítems no entran en el alto (scrollbar
  oculta). `brand` y `footer` siempre quedan fijos. Antes los ítems se comprimían (el logo quedaba como una
  píldora) y los últimos, como «Cuenta», quedaban fuera de la pantalla. En móvil la barra inferior scrollea solo la
  zona del medio, en horizontal. La píldora deslizante recorre la zona del medio; un ítem fijo activo pinta su
  fondo.
- Estructura del `<nav>`: los ítems ya no son hijos directos (van en `.kapi-rail__start`, `.kapi-rail__scroll` o
  `.kapi-rail__end`) y se quita `.kapi-rail__spacer`. Un selector del host como `.kapi-rail > .kapi-rail__item`
  deja de aplicar.

### Agregado: pantallas de Trámites en el demo, KapiSteps y huecos que mostraron

- Demo: grupo «Pantallas» suma «Trámites · mi trabajo», «Trámites · listado» y «Trámites · detalle», basadas en el
  sistema real (tipos con su circuito, áreas, adjuntos, actividad, firmas). Un test DOM recorre los flujos clic a
  clic (`vitest` ahora incluye `demo/**/*.test.tsx`).
- `KapiSteps` (navigation): pasos de solo lectura de un circuito, vertical u horizontal, con `aria-current="step"` y
  clave de textos `steps`.
- `KapiMenuItem.disabled`, `KapiTabItem.count`.
- `KapiFacetedSearch`: `count` por opción, faceta `kind: "dateRange"` (`toDateRangeValue`/`parseDateRangeValue`) y
  `onClearAll` («Limpiar todo»).
- `KapiTable`: se exportan `sortRowsByColumn`, `paginateRows`, `sortRows`, `compareSortValues` y `nextSortState`;
  `exportCsv.rows` exporta el conjunto completo. La exportación usa `downloadBlob`.
- `KapiCheckCard type="radio"` (radio nativo) e `invalid`; dentro de `KapiField` toma ayuda, `invalid` y
  `required`, y ahora muestra anillo de foco.
- `KapiInput shortcut` (`<kbd>` + `aria-keyshortcuts`).
- `KapiFileItem`/`KapiFileList`, `KapiComment` y `KapiCommentComposer` (clave de textos `commentComposer`).
- `kapiToast.*(mensaje, { duration, action })`: toast con un botón de acción (dura 6 s por defecto).
- `hooks`: `formatFileSize`, `formatRelativeTime`, `formatDate`, `isoDateTime`. `KapiNotificationBell now`,
  `KapiPanelItem icon`.
- `exactOptionalPropertyTypes` activado en los tres paquetes: las props opcionales que se reenvían aceptan
  `undefined` explícito (solo amplía tipos). Nuevo tipo `KapiLabelsOverride<L>` para `labels`.

### Agregado: diálogos imperativos, select async/creatable y renombre de marca

- `kapiConfirm(options)` → `Promise<boolean>`, `kapiAlert(options)` → `Promise<void>` y `kapiLoading(message?)`
  (`{ update, close }`, más `kapiLoading.run(tarea, message?)`), mostrados por `KapiDialogHost` (se monta una vez;
  cola FIFO; la carga se oculta mientras haya un diálogo visible; `console.warn` si se encola sin host). El aviso
  usa `acceptLabel`. Nueva clave de textos `dialog`. `KapiConfirm.css` suma los íconos `info` y `error`.
- Diálogos a la par de SweetAlert: abrir `kapiConfirm`/`kapiAlert` cierra las cargas de `kapiLoading()` (las de
  `kapiLoading.run` se ocultan y vuelven al responder); `kapiConfirm({ onConfirm })` corre una acción asíncrona con spinner en el botón y deja el
  error adentro para reintentar; `kapiCloseDialogs()` resuelve la cola como cerrada y cierra las cargas;
  `KapiConfirm` suma las variantes `info` y `question` (labels "Aceptar" / "Sí"), las props `loading` y `error`, y
  el label `error` ("No se pudo completar la acción"). Ruptura: `KapiConfirmLabels` suma claves requeridas
  (`error` y las de las variantes nuevas) y `KapiConfirmVariant` suma `info` y `question`; un tipo propio que los
  enumere de forma exhaustiva tiene que sumarlos.
- `KapiSelect`: `loadOptions(query, { signal })` + `loadDelay` (búsqueda remota con debounce y aborto de pedidos
  viejos; un error se reintenta al reabrir) y `onCreate(text)` (opción "Crear", sin reentradas mientras su promesa
  corre). `options` pasa a ser opcional. Labels nuevos: `loadError`, `createError`, `create`.
- `KapiNotificationBell` (layout): campana con badge de no leídas (`max`, "9+") y panel portaleado con la lista
  (resaltado de no leídas, fecha relativa, enlaces con `href`), "Marcar todas como leídas", "Ver todas", estados
  vacío y de carga, y teclado con flechas. Nueva clave de textos `notificationBell`; se exportan `bellTriggerLabel`
  y `NOTIFICATION_BELL_PLACEMENT`. Una fecha inválida no rompe el panel (el ítem se muestra sin fecha).
- `pnpm rename-brand <nuevo> [--dry-run]` renombra la marca (`kapiuara`/`Kapiuara`/`KAPIUARA`: scope, dominio,
  organización y repo) y `pnpm rename-prefix <nuevo> [--dry-run]` el prefijo de código (`kapi`/`Kapi`/`KAPI`:
  componentes, clases y tokens CSS, claves de localStorage, archivos), en contenido y rutas de todo el repo; un test
  exige que ninguno de los dos aparezca con otra capitalización.
- `KapiFileViewer` (PDF, imagen, texto u otro con descarga; acepta URL o Blob, clave de textos `fileViewer`),
  `useObjectUrl(blob)` y los helpers `downloadBlob`, `fileNameFromContentDisposition` (RFC 6266), `fileKind` y
  `fileNameFromUrl`, sin dependencias nuevas. El visor rechaza URLs con esquemas no permitidos (`javascript:`…).

### Cambiado: API de selección, ids genéricos y tipos con prefijo (ruptura)

Estado controlado con el patrón `X`/`defaultX`/`onXChange(x)`; el valor principal de un control de elección
sigue siendo `value`/`onChange(value)`; las listas de navegación usan `activeId` + `onSelect(id)` (la app es
dueña del activo, normalmente desde el router). Sin alias deprecados: TypeScript marca cada uso a migrar.

| Componente / tipo                                                                                     | Antes                              | Ahora                                                                                                                     |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `KapiTabs`                                                                                            | `active`                           | `value`                                                                                                                   |
| `KapiTabs`                                                                                            | `ariaLabel`                        | `aria-label` (nativo)                                                                                                     |
| `KapiFilterChips`                                                                                     | `ariaLabel`                        | `aria-label` (nativo)                                                                                                     |
| `KapiBreadcrumb`                                                                                      | `ariaLabel` (deprecada)            | `aria-label` (nativo)                                                                                                     |
| `KapiProgress`                                                                                        | `ariaLabel`                        | `aria-label` (nativo; nombra al `progressbar`, no al contenedor)                                                          |
| `KapiAnnotation`                                                                                      | `ariaLabel`                        | `aria-label` (nativo; nombra al término)                                                                                  |
| `KapiModal`, `KapiSplitModal`                                                                         | `ariaLabel`, `ariaLabelledBy`      | `aria-label`, `aria-labelledby` (nativos; `aria-label` nombra al diálogo aunque haya título visible)                      |
| `KapiAutocomplete`                                                                                    | `inputRef`                         | `ref` (llega al `<input>`)                                                                                                |
| `KapiTree`                                                                                            | `onSelect(selected, node)`         | `onSelectedChange(selected, node)`                                                                                        |
| `KapiTable`                                                                                           | `onSelectionChange(ids)`           | `onSelectedIdsChange(ids)`                                                                                                |
| `KapiTable`                                                                                           | `onExpandedChange(ids)`            | `onExpandedIdsChange(ids)`                                                                                                |
| `KapiAccordion`                                                                                       | `onChange(openIds)`                | `onOpenIdsChange(openIds)`                                                                                                |
| `KapiPanelGroup`                                                                                      | `active` y `onSelect` en cada ítem | `activeId` y `onSelect(id)` en el componente                                                                              |
| `KapiContextPanel` / `KapiContextSections`                                                            | `active` y `onSelect` en cada ítem | `activeId` y `onSelect(id)` en el componente                                                                              |
| `Column<T>`                                                                                           | `Column<T>`                        | `KapiTableColumn<T>`                                                                                                      |
| `SortDirection` · `SortState` · `SortValue`                                                           | sin prefijo                        | `KapiTableSortDirection` · `KapiTableSortState` · `KapiTableSortValue`                                                    |
| `ColumnVisibility` · `ColumnWidths`                                                                   | sin prefijo                        | `KapiTableColumnVisibility` · `KapiTableColumnWidths`                                                                     |
| `TableFilter`                                                                                         | `TableFilter`                      | `KapiTableFilterState` (`KapiTableFilter` es el componente)                                                               |
| `PaginationInfo` · `PaginationInput`                                                                  | sin prefijo                        | `KapiPaginationInfo` · `KapiPaginationInput`                                                                              |
| `ToastItem` · `ToastStore` · `ToastStoreOptions` · `ToastVariant`                                     | sin prefijo                        | `KapiToastItem` · `KapiToastStore` · `KapiToastStoreOptions` · `KapiToastVariant`                                         |
| `CountdownBucket` · `CountdownLabels` · `CountdownTarget` · `CountdownToneMap` · `CountdownUnitForms` | sin prefijo                        | `KapiCountdownBucket` · `KapiCountdownLabels` · `KapiCountdownTarget` · `KapiCountdownToneMap` · `KapiCountdownUnitForms` |
| `OfflineBannerPhase`                                                                                  | sin prefijo                        | `KapiOfflineBannerPhase`                                                                                                  |
| `TagClassesInput`                                                                                     | sin prefijo                        | `KapiTagClassesInput`                                                                                                     |
| `AnnotationUnderline` · `AnnotationTone` · `AnnotationRole`                                           | sin prefijo                        | `KapiAnnotationUnderline` · `KapiAnnotationTone` · `KapiAnnotationRole`                                                   |
| `FacetKeyAction` · `FacetMenuItem`                                                                    | sin prefijo                        | `KapiFacetKeyAction` · `KapiFacetMenuItem`                                                                                |
| `AccessCardTone` · `AccessCardAffordance`                                                             | sin prefijo                        | `KapiAccessCardTone` · `KapiAccessCardAffordance`                                                                         |
| `BreadcrumbItemKind` · `ContextPanelSide`                                                             | sin prefijo                        | `KapiBreadcrumbItemKind` · `KapiContextPanelSide`                                                                         |

- **Ids genéricos** (`Id extends string = string`, inferido de los ítems, sin escribir el argumento de tipo):
  `KapiTabs`, `KapiFilterChips`, `KapiRail`, `KapiPanelGroup`, `KapiContextPanel`/`KapiContextSections`,
  `KapiAccordion` y `KapiTree` (y sus tipos de ítem: `KapiTabItem<Id>`, `KapiFilterChipItem<Id>`,
  `KapiRailItem<Id>`, `KapiPanelGroupItem<Id>`, `KapiContextPanelItem<Id>`, `KapiAccordionItem<Id>`). Con un
  setter tipado (`(v: View) => void`) un id ajeno no compila.
- **`KapiTreeNode<T, Id>`** suma `data?: T`: el árbol no lo lee y lo devuelve tipado en `onSelectedChange`,
  `onExpand` y `renderLabel`.
- **`KapiTableColumn<T>`**: sin `render`, `key` es `keyof T & string` (un error de tipeo no compila); con
  `render`, `key` es libre. `copyValue`/`filterValue`/`csvValue` devuelven `KapiTableCellValue`
  (`string | number | boolean | null | undefined`) en vez de `unknown`.
- Con un solo `activeId`, `KapiContextPanel` marca un único ítem activo entre todas sus secciones.

### Cambiado: abrir y cerrar overlays y paneles (ruptura)

Un solo contrato: los overlays descartables son controlados con `open: boolean` + `onClose()` (Escape, fondo,
X y Cancelar llaman a `onClose`; es requerido donde el usuario puede cerrar). Los paneles persistentes usan
`X` / `defaultX` / `onXChange(x)`.

| Componente / tipo               | Antes                                                                                     | Ahora                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------- |
| `KapiModal`                     | montaje condicional (`{open && <KapiModal …/>}`)                                          | `open` (requerido)                            |
| `KapiSplitModal`                | montaje condicional                                                                       | `open` (requerido)                            |
| `KapiContextMenu`               | montaje condicional                                                                       | `open` (requerido)                            |
| `KapiConfirm`                   | `onCancel`                                                                                | `onClose`                                     |
| `useUnsavedGuard().dialogProps` | `onCancel`                                                                                | `onClose`                                     |
| `KapiPopover`                   | `onClose?` (opcional)                                                                     | `onClose` (requerido)                         |
| `KapiCollapsiblePanel`          | `onToggle(collapsed)`                                                                     | `onCollapsedChange(collapsed)`                |
| `KapiContextPanel`              | `onToggle(collapsed)` y `onCollapse()` (deprecado)                                        | `onCollapsedChange(collapsed)`                |
| Ítem de menú                    | `MenuItem` (data) y `KapiContextMenuItem` (overlays)                                      | `KapiMenuItem` (overlays)                     |
| Portal                          | `OverlayPortal`, `OverlayPortalProps`                                                     | `KapiOverlayPortal`, `KapiOverlayPortalProps` |
| Posicionamiento                 | `PlacePopoverOptions` y `Popover{Align,Anchor,Flip,Placement,Point,Rect,Side,Size,Width}` | `KapiPlacePopoverOptions` y `KapiPopover…`    |

- Sin cambios (ya cumplían): `KapiOffcanvas`, `KapiCanvasForm`, `KapiCommandPalette`, `KapiTour`,
  `KapiAccountMenu` (`open` + `onClose`), `KapiContextSlot` y `KapiPanelGroup`
  (`open`/`defaultOpen`/`onOpenChange`). `KapiOffcanvasStack` es imperativo (`push`/`close`) y conserva el
  `onClose` opcional de cada panel como aviso.
- Cada apertura de `KapiModal`, `KapiSplitModal` y `KapiContextMenu` monta el contenido de cero, igual que el
  montaje condicional de antes (foco inicial, estado interno).
- `KapiCollapsiblePanel` sigue omitiendo el `onToggle` nativo: un `onToggle` sin migrar es error de tipos (no se ignora en silencio).

### Agregado: `"use client"` en `dist` (sin ruptura)

- Los módulos que importan `react` abren con `"use client"`: se pueden usar desde React Server Components. La lógica pura queda sin directiva. Verificado en cada build (`scripts/check-use-client.mjs`).
- TypeScript: `noImplicitOverride` y `noImplicitReturns` activados en ui; `@kapiuara/access` y `@kapiuara/tokens` suman `noUncheckedIndexedAccess` y `noImplicitReturns` (0 cambios de código en los tres; `typecheck` verde). `@kapiuara/access` abre su raíz con `"use client"`; `./core` y `./nav` no, y comparten el mismo chunk (una sola instancia).

### Corregido: indicador deslizante al cargar la fuente (sin ruptura)

- `useSlidingIndicator` (rail, tabs, segmented, ctxlist) vuelve a medir cuando termina de cargar una fuente web (`document.fonts`: `ready` y `loadingdone`). Antes, si medía con la fuente de respaldo, el indicador quedaba corrido unos px hasta el próximo resize.

### Agregado: referencia de props en el demo (sin ruptura)

- Vista **Referencia de props** en el playground (`#/referencia/props/<Componente>`): tabla de props de cada
  componente exportado (tipo, requerida, default, descripción, `@deprecated`) y resumen de los atributos
  nativos. Se genera desde el código TypeScript con el compilador (`scripts/propsDoc.mjs`, módulo virtual de
  Vite); no hay archivos generados en el repo.
- JSDoc nuevo en props que no lo tenían: `KapiRootProps` (`className`/`style`/`id`), `KapiSelect` y `KapiTable`.
- JSDoc en todas las props propias de los componentes exportados (no queda ninguna "Sin descripción"); lo exige
  el test `scripts/propsDocCoverage.test.mjs`.

### Agregado: `KapiTagInput` (sin ruptura)

- Campo de varios valores de texto (inputs) que produce `string[]` (`value`/`defaultValue`,
  `onChange(values)`): cada valor queda como un `KapiTag` quitable. Confirma con Enter, coma, pegando una
  lista (comas o renglones) o al salir del control; Retroceso con el texto vacío quita la última etiqueta.
- `validate(text) => string | null` por etiqueta (sólo un mensaje no vacío rechaza; `""` cuenta como válido), `maxTags`, duplicados rechazados sin distinguir
  mayúsculas (`allowDuplicates`, `caseSensitive`): lo rechazado queda en el texto con el mensaje en un
  `role="alert"` enlazado por `aria-describedby`.
- Contrato de campo: `name` (un `<input type="hidden">` por valor), `onBlur` cuando el foco sale de todo el
  control, `ref` al input de texto, `invalid`/`required` y `KapiField`. Textos en la clave `tagInput`
  (`DEFAULT_TAG_INPUT_LABELS`; el × se nombra "Quitar {etiqueta}"). Lógica pura en `tagInputLogic.ts`
  (interna: sus helpers no se exportan).

### Agregado: `KapiTree` (sin ruptura)

- Árbol jerárquico (navigation) con el patrón WAI-ARIA APG Tree View: `tree`/`treeitem`/`group`,
  `aria-level`/`aria-setsize`/`aria-posinset`, `aria-expanded` en los padres, `aria-selected` y tabindex
  itinerante. Teclado: Arriba/Abajo, Derecha abre o baja al primer hijo, Izquierda cierra o sube al padre,
  Home/End, Enter/Espacio seleccionan, `*` expande los hermanos y escribir salta por type-ahead.
- Datos por props (`nodes: { id, label, children?, hasChildren?, loading?, disabled? }[]`), `expanded` y
  `selected` controlados o no (`defaultExpanded`/`defaultSelected`, `onExpandedChange`, `onSelect(ids, node)`),
  `multiple` (`aria-multiselectable`), `renderLabel` para contenido rico y carga diferida con `onExpand` +
  `hasChildren`/`loading` (spinner y `aria-busy`): `onExpand` se llama sólo para un nodo sin `children`
  cargados que no esté `loading` (para seguir cada expansión, `onExpandedChange`). Si la carga falla, el
  consumidor vuelve a poner `loading: false` (sin `children`) para que el nodo pueda reintentar. Enter/Espacio
  sobre controles dentro de `renderLabel` se activan de forma nativa. Textos en la clave `tree` (`DEFAULT_TREE_LABELS`).
  Lógica pura en `treeLogic.ts` (interna: sus helpers no se exportan; sólo el tipo `KapiTreeNode`).

### Corregido: accesibilidad detectada por los tests DOM (sin ruptura)

- `KapiDropdown`: el `listbox` no tenía nombre accesible (axe `aria-input-field-name`). Ahora toma el del chip
  (`aria-labelledby`) y el chip apunta al menú abierto con `aria-controls`.
- `KapiCollapsiblePanel` y `KapiContextPanel`: al plegar o desplegar, el botón que se tocaba se reemplaza
  por su contraparte y el foco se perdía (quedaba en `body`). Ahora el foco pasa al botón nuevo
  (Desplegar/Plegar). Si un padre controlado rechaza el toggle, el pedido de foco se descarta: un cambio
  programático posterior de `collapsed` no mueve el foco.
- `KapiSlider`: con `formatValue`, el valor formateado ahora se anuncia (`aria-valuetext` en el range); antes
  el lector leía el número crudo.
- `KapiPagination`: anterior/siguiente pasan de `disabled` nativo a `aria-disabled="true"` en los extremos
  (siguen enfocables e ignoran la activación), así el foco no se pierde al llegar a la primera o la última
  página. El aspecto inactivo se mantiene (`.kapi-tablefoot__btn[aria-disabled="true"]`).
- `KapiTable`: el mismo arreglo en los botones anterior/siguiente de su paginación (`aria-disabled` + se ignora
  la activación): el foco no se pierde al llegar a la primera o la última página.

### Agregado: teclado entre cabeceras de `KapiAccordion` (sin ruptura)

- Flechas Arriba/Abajo (con vuelta) y Home/End mueven el foco entre las cabeceras habilitadas del acordeón
  (patrón APG); no abren ni cierran. Con Alt/Ctrl/Meta/Shift no hacen nada (quedan para atajos del
  navegador o del host) y en acordeones anidados cada uno recorre sólo sus propias cabeceras.

### Cambiado: handlers del consumidor encadenados con `preventDefault`

- `KapiTabs` (`onKeyDown`) y `KapiFacetedSearch` (`onMouseDown`): el handler del consumidor corre primero;
  si llama a `preventDefault()`, el componente saltea su comportamiento interno (navegar entre pestañas /
  enfocar y abrir el campo). Sin `preventDefault` no cambia nada.

### Agregado: los textos restantes pasan por el locale (sin ruptura)

- Nuevas claves de `KapiLabelRegistry`, cada una con su `DEFAULT_<X>_LABELS` exportado: `tag` (`remove`),
  `confirm` (`cancel` + confirmar por `variant`), `canvasForm` (`submit`/`cancel`), `toast` y `modal`
  (`close`), `commandPalette` (`placeholder`/`empty`/`footerHint`), `autocomplete` (`noResults`/`loading`),
  `filterChips` (`group`), `collapsiblePanel` (`collapse`/`expand`/`region`) y `unsavedGuard` (`title`/
  `message`/`leave`/`stay`; export desde `hooks`).
- Campos nuevos en claves existentes: `bulkBar.clear`, `unsavedBar.discard`/`save`, `table.empty`/`loading`
  (`DEFAULT_TABLE_LABELS` ahora se exporta), `shapeSheet.open`, `splitModal.close`, `offcanvas.close`,
  `fileUpload.hint`, `select.placeholder`/`noOptions`/`loading`, `contextPanel.collapse`/`expand`/`region` y
  `contextSlot.region`.
- Las props viejas siguen ganando (`removeLabel`, `clearLabel`, `closeLabel`, `placeholder`, `aria-label`…);
  en las de contenido (`emptyMessage`, `loadingMessage`, `footerHint`) solo `undefined` cae al locale y `null`
  no muestra nada. `KapiCanvasForm` y `useUnsavedGuard` no suman prop `labels`: se configuran desde el
  provider. Los textos por defecto en español no cambian.

### Agregado: passthrough verificado en el resto del DS (sin ruptura)

- `passthrough.test.tsx` cubre ahora tabla, grupos, acordeón, chips, tabs, paleta, offcanvas (y su pila),
  popover, modal, select, selectores de fecha, inputs enmascarados, las piezas solo de props de
  display/layout y los wrappers de inputs.
- Raíz plana con resto de atributos nativos: `KapiInputGroup` (antes solo `aria-label`/`aria-labelledby`/
  `className`/`style`), `KapiAccordion`, `KapiFilterChips` y `KapiTabs` (en ambos `aria-label` nativo gana
  sobre `ariaLabel`; el `onKeyDown` de `KapiTabs` se encadena), `KapiPanelLabel`/`KapiPanelDivider`/
  `KapiPanelHint`/`KapiPanelList` (antes solo `children`) y `KapiCollapsiblePanelStripItem` (en el `<button>`).
- `KapiRootProps`: `KapiTable` (en `.kapi-table-shell`) y `KapiCommandPalette` (en el `<dialog>`) suman
  `style`/`id`.
- `style` nuevo: `KapiPopover` (la posición calculada gana), `KapiSelect`, `KapiDatePicker` y
  `KapiDateRangePicker` (en el envoltorio; `id` sigue siendo el del control). `KapiSlider` ya no descarta
  el `style` del consumidor (se combina con `--kapi-slider-pct`).
- **Cambio de comportamiento:** `KapiPanelItem` esparce el resto de atributos antes de sus props propias,
  así que un `aria-current` pasado por el consumidor ya no pisa el que sale de `active` (`"page"` o nada):
  manda `active`, como en el resto del DS (el ARIA propio gana).
- `KapiContextSections` queda fuera: es un fragmento sin elemento raíz.

### Agregado: passthrough nativo en los componentes que faltaban (sin ruptura)

- Raíz plana (`Omit<HTMLAttributes<…>, …>` + resto de atributos nativos, sin pisar rol/ARIA/handlers
  propios): `KapiPagination` (en el `<nav>`; `aria-label` gana sobre `labels.nav`), `KapiTableFilter` y
  `KapiFacetedSearch` (en la región `role="search"`; el `onMouseDown` del consumidor se encadena),
  `KapiField` (en el contenedor), `KapiPageHeader` (en el `<header>`) y `KapiShell` (en la raíz
  `.kapi`; las variables del tema ganan sobre `style`).
- `KapiFileUpload`: nueva prop `style` en el envoltorio (como `className`); `id` sigue siendo el de la
  zona enfocable, así que el passthrough de la raíz no lo incluye.
- `KapiOffcanvas` (y `KapiCanvasForm`, que lo envuelve): `style` e `id` (`KapiRootProps`) en el
  `<dialog>`, donde ya caía `className`; las variables calculadas (tamaño, empuje) ganan sobre `style`.
- `KapiSplitModal`: `id` llega a la tarjeta principal (ya aceptaba `className`/`style`).

### Agregado: contrato de campo en controles de selección (sin ruptura)

- `KapiCheckbox`, `KapiSwitch` y `KapiRadio` leen el `KapiField` que los envuelve: ayuda
  (`aria-describedby`), `aria-invalid` (con `status="err"`) y `aria-required`; el checkbox y el switch
  también toman su id, así el label del campo los nombra. El radio no toma el id (los de un grupo
  comparten el campo) y se nombra con su `label`.
- Nueva prop `invalid?: boolean` en los tres. Precedencia: `aria-*` propios > `invalid`/`required` >
  `KapiField`. `name`, `onBlur` y `ref` siguen yendo al `<input>` nativo.

### Cambiado: `onBlur` y `name` en Select y selectores de fecha

- `KapiSelect`, `KapiDatePicker` y `KapiDateRangePicker` aceptan `onBlur`, que se dispara solo cuando
  el foco sale del control (pasar a su menú portaleado o a su calendario no cuenta). Si el foco estaba
  dentro del calendario, cerrarlo con un click afuera lo libera y dispara `onBlur`; si estaba en el campo
  de texto, el componente no toca el foco: `onBlur` llega solo si el click afuera mueve el foco (igual
  que un input nativo).
- **Ruptura:** `name` de `KapiDatePicker` ya no va al campo de texto (enviaba `dd/mm/aaaa`): ahora es un
  `<input type="hidden">` con el valor como lo serializa el input nativo (`yyyy-mm-dd`, `hh:mm` o
  `yyyy-mm-ddThh:mm` según `mode`). `KapiDateRangePicker` envía `name.from` y `name.to` en `yyyy-mm-dd`.
  Ambos se deshabilitan con el componente. La serialización vive en `formDateValue(date, mode)` (`datePickerLogic`, interno).
- `KapiSelect` ya enviaba su valor por `name` (un input por valor con `multiple`); no cambia.

### Agregado: contrato de campo en controles de valor (sin ruptura)

- `KapiSlider`, `KapiSegmented`, `KapiRating` y `KapiFileUpload` leen el `KapiField` que los envuelve
  (id, nombre, ayuda, `aria-invalid`; `aria-required` salvo en `KapiFileUpload`, donde no es válido en
  `role="button"`) y suman `invalid?: boolean`. `onChange(value)` no cambia.
- `name` con participación en formularios nativos: `KapiSlider` lo pasa al range nativo; `KapiSegmented`
  y `KapiRating` renderizan un `<input type="hidden">` con el valor (el de `KapiRating` se deshabilita con
  el componente); `KapiFileUpload` lo pone en su `<input type="file">` y lo sincroniza con la lista
  (también lo arrastrado) vía `DataTransfer`; sin `DataTransfer` el host arma el `FormData` desde `onChange`.
- `onBlur`: `KapiSegmented` lo dispara solo cuando el foco sale del grupo; `KapiRating` y
  `KapiFileUpload` cuando sale del elemento enfocable.
- `ref`: `KapiSegmented` (al `radiogroup`), `KapiRating` (a la raíz) y `KapiFileUpload` (a la zona
  enfocable). `KapiFileUpload` también acepta `id` y `aria-describedby`.
- `KapiFileUpload`: el `<input type="file">` sale de la zona `role="button"` (era un control interactivo
  anidado) y lleva `hidden`.
- `KapiSlider` y `KapiRating` también aceptan `required`.

### Agregado: `KapiLocaleProvider` (sin ruptura)

- `KapiLocaleProvider` (`locale`, `labels`), `useLabels`, `useKapiLocale` y los tipos `KapiLabelRegistry`,
  `KapiLabelOverrides` y `KapiLocaleProviderProps`. Un solo lugar para localizar o pisar el copy del DS.
  Precedencia: defaults < provider < prop `labels`. Sin provider, nada cambia.
- Los 22 componentes con `labels` resuelven sus textos con `useLabels`. `KapiDatePicker` y
  `KapiDateRangePicker` comparten la clave `calendar`.
- Corrección: en `KapiTable`, `KapiTableFilter`, `KapiPagination`, `KapiTour` y `KapiCountdown` una
  clave de `labels` en `undefined` ya no borra el default.
- `compareSortValues` y `sortRows` aceptan un `locale` opcional; `KapiTable` usa el del provider.

### Agregado: plurales y nombres por locale (sin ruptura)

- `KapiCountdown`: las unidades (`day`, `hour`, `minute`, `second`, con formas por categoría de
  `Intl.PluralRules`: `one`/`other` y opcionales `few`/`many`…), la conjunción (`conjunction`) y
  `lessThanSecond` se suman a `labels` (clave `countdown`) como claves opcionales: un objeto con las
  tres claves de antes sigue compilando y lo que falta sale de los defaults. El plural usa el `locale`
  del provider (`es` sin provider), salvo para las unidades por defecto en castellano, que siempre usan
  las reglas de `es`. `formatDuration(ms, labels?, locale?)` y `describe(ms, labels?, locale?)` suman
  parámetros opcionales; la salida en español no cambia. Nuevos exports: `DEFAULT_COUNTDOWN_LABELS`,
  `DEFAULT_COUNTDOWN_LOCALE` y el tipo `CountdownUnitForms`.
- `KapiDatePicker`: meses y días (`months`, `weekdays`, `weekdayNames`) salen de
  `Intl.DateTimeFormat` con el `locale` del provider (cacheado por locale). Sin provider se usan los
  nombres en castellano de siempre; en castellano los meses quedan en minúscula. Siempre calendario
  gregoriano y dígitos latinos (`calendar: "gregory"`, `numberingSystem: "latn"`), aunque el locale
  use otro (fa-IR, ar-SA). Nuevas funciones en
  `datePickerLogic`: `calendarNames(locale?)` y `localizedCalendarLabels(locale?)`.
- `KapiDateRangePicker` también toma meses y días del `locale` del provider. `calendarNames`,
  `localizedCalendarLabels` y el tipo `KapiCalendarNames` se exportan desde el paquete.
- `calendarDayLabel(date, labels?, locale?)`: con un locale no castellano el nombre accesible de cada
  día sale de `Intl.DateTimeFormat` ("Monday, October 19, 2026"); en castellano o sin locale sigue el
  molde "lunes 19 de octubre de 2026". `KapiCalendarGrid` le pasa el locale del provider.

### Agregado: entrada CSS con capa (opt-in, sin ruptura)

- `@kapiuara/ui/styles.layered.css` (`dist/kapi.layered.css`): todo `kapi.css` dentro de `@layer kapi`
  (`@charset`/`@import` quedan fuera de la capa), generado en `build` por `scripts/layer-css.mjs` (transformación pura y testeada en
  `scripts/layerCss.mjs`).
  Las reglas sin capa del host le ganan sin importar la especificidad, y los `!important` se invierten
  (el gate de movimiento y las reglas móviles de `KapiTable` dejan de imponerse a `!important` sin
  capa). `styles.css` sigue sin capa y sin cambios.

### Cambiado: el acento recolorea los derivados del primario (sin ruptura)

- `--kapi-primary-ink`, `--kapi-primary-soft` (y `--kapi-primary-bg`) y `--kapi-primary-border` dejan de
  ser hex fijos: se derivan de `--kapi-primary` con `color-mix`, en claro y en oscuro. Lo mismo las
  sombras teñidas en claro (`--kapi-shadow-primary`, `-primary-hover`, `-fab`, `-fab-main`, `-shape`).
  Un acento propio (`setAccent` o `--kapi-primary` en la raíz) ya no deja texto, fondos ni bordes en
  violeta. Con el violeta por defecto la diferencia queda por debajo de ΔE OKLab 0,02.
- Quien pisaba esos tokens a mano puede seguir haciéndolo; quien dependía de que no siguieran al
  acento tiene que fijarlos.

### Cambiado: Nunito pasa a peer opcional

- `@fontsource-variable/nunito` sale de `dependencies`: ahora es `peerDependency` opcional (y
  `devDependency` del demo). La app que use Nunito la instala e importa ella misma, como ya pedía el
  README; sin ella `--kapi-font` cae a `system-ui`. Las dependencias de runtime quedan en `lucide-react`.

### Agregado: más textos por locale y copy neutro (sin ruptura)

- Nuevas claves en `KapiLabelRegistry`, cada una con su `DEFAULT_<X>_LABELS` y tipo exportados:
  `link` (`newTab`, compartida por `KapiPanelGroup`, `KapiContextPanel`/`KapiContextSections`,
  `KapiRail` y `KapiAccessCard`), `wizard` (`finish`, `cancel`, `back`, `next`), `fab` (`action`),
  `rail` (`navigation`), `rating` (`rating`, `of`) y `cuitInput` (`invalid`). Esos componentes suman
  la prop `labels` (salvo `KapiCuitInput`, cuyo `labels` es el de `KapiInput`: por instancia se usa
  `invalidMessage`). Las props de texto previas (`finishLabel`, `label`, `aria-label`, `invalidMessage`…)
  siguen ganando; ya no tienen default propio. En `KapiWizard` un `null` explícito sigue sin renderizar
  texto: sólo `undefined` cae a `labels`.
- `KapiRating` deja de tener el "de" fijo en su nombre accesible: sale de `labels.of`.
- Copy por defecto en español neutro (tuteo en vez de voseo): "Arrastra archivos o elige"
  (`KapiFileUpload`), "Elige la fecha de inicio/fin" (`KapiDateRangePicker`), "CUIT inválido: revisa el
  dígito verificador" (`KapiCuitInput`) y "Tienes cambios sin guardar" / "Si sales ahora…"
  (`useUnsavedGuard`). Si un test del host buscaba el texto viejo, hay que actualizarlo.

### Cambiado: `KapiBreadcrumb` y rezagados del passthrough (sin ruptura)

- `KapiBreadcrumb`: `ref` (al `<nav>`) y rest completo de atributos nativos (`id`, `style`, `data-*`,
  `aria-*`…) aplicado antes de las props propias. Su nombre accesible sale de `labels.navigation`
  (clave `breadcrumb`, `DEFAULT_BREADCRUMB_LABELS`, default "Ubicación") o del `aria-label` nativo.
  `ariaLabel` sigue andando pero queda deprecado.
- Rest completo también en `KapiDivider` y `KapiRating`; `className`/`style`/`id` en la raíz de
  `KapiPanelGroup` y en el enlace o botón de `KapiAccessCard`.

### Exports

- Se eliminan todos los `export default` (componentes y hooks). Importar siempre por nombre:
  `import KapiButton from …` → `import { KapiButton } from "@kapiuara/ui"`. Lo impone ESLint
  (`no-restricted-syntax`).

### Booleanos con estilo nativo

- `KapiSelect`: `isMulti` → `multiple`, `isSearchable` → `searchable`, `isClearable` → `clearable`,
  `isDisabled` → `disabled`, `isLoading` → `loading`.
- `KapiTable`: `isLoading` → `loading`.

### Identificadores en inglés

- `KapiDatePicker`: `tipo` → `mode`, con valores `"fecha"` → `"date"`, `"hora"` → `"time"` y
  `"datetime"` igual. El tipo `KapiDatePickerTipo` pasa a `KapiDatePickerMode`.
- `KapiConfirm`: `variante` → `variant`. También `UnsavedGuardDialogProps.variante` → `variant`
  (las props que `useUnsavedGuard` le pasa a `KapiConfirm`).
- `KapiLoading`: `mensaje` → `message`.

### `KapiSelect` tipado por modo

- `KapiSelectProps` es ahora una unión según `multiple`: en modo simple `value`/`defaultValue` son
  `string | null` y `onChange(value: string | null)`; con `multiple` son `string[]` y
  `onChange(value: string[])`. Un `onChange` que esperaba `string | string[] | null` debe tiparse
  según el modo (y ya no hacen falta casts). Genérico opcional `V extends string` para estrechar el
  valor a una unión literal: `KapiSelectProps<T, V>`. Nuevos tipos `KapiSelectSingleProps`,
  `KapiSelectMultiProps` y `KapiSelectBaseProps`.

### `ref` como prop (React 19)

- `KapiButton`, `KapiIconButton`, `KapiInput`, `KapiTextarea`, `KapiSwitch`, `KapiSlider`,
  `KapiCheckCard`, `KapiCheckbox` y `KapiRadio` dejan `forwardRef`: `ref` es una prop más, declarada
  en cada `XxxProps`. El uso en JSX no cambia; sí el tipo del componente (ya no es un
  `ForwardRefExoticComponent`).

### Passthrough de atributos nativos (sin ruptura)

- Todo componente acepta `className`, `style` e `id`. Los de raíz plana aceptan además el resto de
  los atributos nativos (`data-*`, `aria-*`, handlers), que se aplican antes de las props propias:
  nunca pisan el rol, el ARIA ni los handlers que el componente necesita, y `className` se suma a las
  clases base.
- Rest completo: `KapiAnnotation`, `KapiDescriptionList`, `KapiTimeline`, `KapiAlert`,
  `KapiBulkBar`, `KapiCountdown`, `KapiProgress`, `KapiUnsavedBar`, `KapiSkeleton`,
  `KapiOfflineBanner`, `KapiSegmented`, `KapiRail`, `KapiCollapsiblePanel`, `KapiWizard` y
  `KapiDropdown`.
- `className`/`style`/`id` en la superficie visible (cada JSDoc dice en qué elemento): `KapiFab`,
  `KapiToastContainer`, `KapiTour`, `KapiAccountMenu`, `KapiContextSlot`, `KapiContextPanel`,
  `KapiConfirm`, `KapiContextMenu`, `KapiLoading`, `KapiMenuButton`, `KapiPhotoView`,
  `KapiShapeSheet` y `KapiTooltip`. `KapiModal` suma `id` (en la tarjeta).
- `aria-label` nativo queda fuera del tipo donde el componente es dueño del nombre: `KapiAnnotation`
  (usar `ariaLabel`), `KapiCountdown` (lo da `detail`), `KapiBulkBar` y `KapiUnsavedBar` (usar
  `labels.region`) y `KapiProgress` (usar `label` o `ariaLabel`, que nombran al `progressbar`; el
  resto de `aria-*` va al contenedor). En `KapiAnnotation`, un `aria-describedby` propio se suma al
  del popover en vez de perderse.
