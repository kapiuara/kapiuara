# @kapiuara/ui

Design system para aplicaciones de gestión. React 19 + TypeScript + Vite.
CSS nativo propio scopeado bajo `.kapi` (tokens como custom properties). Sin Radix / Bootstrap /
Tailwind / Mantine. Iconos: sólo `lucide-react`. Fuente: Roboto.

> Paquete público. El tarball lleva sólo `dist`: ni el demo ni el código fuente se publican.
>
> ```sh
> pnpm add @kapiuara/ui react react-dom lucide-react
> ```
>
> **Cero dependencias de runtime:** los cuatro paquetes de arriba son `peerDependencies`, así que la
> app controla sus versiones y nunca termina con dos copias de React ni de los íconos.
> `lucide-react` es obligatoria (la usan 45 archivos de la librería); los tres paquetes de fuentes
> son opcionales, y cada uno tiene su entrada CSS para no instalarlo a mano (ver **Fuentes**).

### Fuentes

La librería **sirve todas las fuentes que nombra** (sólo Roboto), self-hosteadas y sin pedidos a
terceros. Otra tipografía (la de una institución) la instala y la importa la app, con su paquete de
`@fontsource`:

| Import                   | Qué trae        | Para                                    |
| ------------------------ | --------------- | --------------------------------------- |
| `@kapiuara/ui/fonts.css` | Roboto Variable | la familia por defecto de `--kapi-font` |

```ts
import "@kapiuara/ui/styles.css";
import "@kapiuara/ui/fonts.css";
```

Los paquetes de `@fontsource` son peers **opcionales**: traen los woff2 al `node_modules` y los
sirve tu propio build, así que una app con otra tipografía no instala ninguno. **Nunca un `<link>` a
Google Fonts**: eso manda la IP de cada persona que entra a un servidor ajeno, y deja la tipografía
dependiendo de que un tercero responda.

Sin la entrada, el stack cae a `system-ui` **en silencio** — el navegador no avisa y la pantalla se
ve «bien». Por eso `src/styles/standaloneCss.test.ts` exige que toda familia nombrada por un preset
de institución, y la de `--kapi-font`, tengan su hoja publicada.

## Comandos

| Comando                         | Qué hace                                                                               |
| ------------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm dev`                      | Playground (demo/) en dev server, usa `src/` directo vía alias `@kapiuara/ui`          |
| `pnpm build`                    | Build de la LIBRERÍA: un `.js` + `.d.ts` por módulo (`dist/index.js`), `dist/kapi.css` |
| `pnpm build:demo`               | Build estático del playground → `dist-demo/`                                           |
| `pnpm test` / `pnpm test:watch` | Vitest (lógica pura, no markup)                                                        |
| `pnpm typecheck`                | `tsc --noEmit` sobre src + demo + configs                                              |
| `pnpm test:visual`              | Regresión visual del catálogo (Playwright, en Docker); ver abajo                       |
| `pnpm test:visual:update`       | Regenera las baselines de la regresión visual (en Docker)                              |
| `pnpm migrate-mantine <ruta>`   | (desde la raíz) Codemod Mantine/Bootstrap → Kapi; ver «Migrar un front»                |

### Regresión visual

`pnpm test:visual` compara capturas del demo compilado (`build:demo` + `vite preview`) contra las
baselines de `visual/__screenshots__/`: Chromium, viewport 1280×800, tema claro en cada sección del
catálogo (`demo/catalog.tsx`, una sección nueva entra sola) y oscuro en la cáscara, inputs, tabla,
diálogos y feedback. Reloj fijo, sin animaciones y con las fuentes cargadas. Tolerancia: ningún píxel
distinto (`maxDiffPixels: 0`) con umbral por píxel `0.005`, que alcanza para ver un gris corrido 2–3
niveles; `0` no es estable (el antialiasing varía entre corridas).

- Corre **siempre dentro de la imagen** `mcr.microsoft.com/playwright:v1.63.0-noble` (la misma del
  job `visual` del CI). `visual/run.sh` la levanta con Docker con tu uid, instala las dependencias
  dentro del contenedor y devuelve el reporte a `playwright-report/` (gitignored). Requiere Docker.
- Si un cambio visual es intencional, `pnpm test:visual:update` regenera las baselines; revisá los
  PNG en el diff y commitealos junto al cambio. Borra las baselines huérfanas (de secciones que ya
  no existen), reescribe solo las que cambiaron y, si Playwright falla, no toca las del repo. El
  script no acepta otros argumentos. **Nunca** las regeneres fuera de la imagen (otro SO
  rasteriza distinto y el CI fallaría).
- No forma parte de `pnpm check`. Si el job `visual` falla, el artefacto `visual-report` trae el
  reporte con las diferencias. Un test de vitest (`visual/catalogRoutes.test.ts`) verifica que la
  lista de rutas leída de `demo/catalog.tsx` coincida con `CATALOG`.

## Estructura

```
src/components/{inputs,overlays,data,feedback,navigation,layout,chat}/   # un index.ts por tema
src/hooks/        # mecánicas: drag-scroll, click derecho global, tema, media query
src/styles/       # kapi.css (componentes; importa los tokens de @kapiuara/tokens), shell.css, fonts.css
src/index.ts      # barrel: re-exporta todo
demo/             # playground: index.html, main.tsx, App.tsx, catalog.tsx, views/
```

## Convenciones

- Props tipadas explícitas (`XxxProps` exportado: los tipos SON el contrato). Defaults en los parámetros.
- Cada prop pública lleva una línea de JSDoc (con `@default` si el default no se ve en la desestructuración):
  es la fuente de la [referencia de props](#referencia-de-props).
- JSX runtime automático: no hace falta `import React`.
- Nada hardcodeado inline: clases `.kapi-*` en `src/styles/` usando tokens `--kapi-*`. Inline sólo si es dinámico
  (p. ej. la posición `left/top` del menú contextual).
- Componentes de comportamiento sobre `<dialog>` nativo cuando aplique.
- Tests: lógica pura exportada (ej. `buttonClasses`), colocados como `Xxx.test.ts`.
- Todo CSS nuevo va anidado bajo `.kapi { … }`. Es CSS plano: comentarios `/* */` (nunca `//`).
- Los overlays se montan DENTRO de `.kapi` (hijos del `KapiShell` o vía su prop `overlays`) para heredar tokens.
- Overlays controlados: `open` + `onClose(reason)` (Escape, fondo, X y Cancelar piden cierre); paneles plegables:
  `collapsed`/`defaultCollapsed`/`onCollapsedChange`. Ej.: `<KapiModal open={open} onClose={() => setOpen(false)}>…</KapiModal>`.
- **El cierre viene con su razón** (`KapiCloseReason`), porque el veto ya lo da el modo controlado: si no bajás
  `open`, el overlay no se cierra. Lo que la razón agrega es saber QUÉ pasó. `onClose` se puede seguir declarando
  sin parámetros (un `() => void` es asignable), así que nada de lo que ya tenés escrito cambia.

  | Razón           | Qué fue                                                                         |
  | --------------- | ------------------------------------------------------------------------------- |
  | `close-button`  | la X del encabezado                                                             |
  | `cancel`        | un botón explícito de cancelar o descartar                                      |
  | `escape`        | la tecla Escape                                                                 |
  | `backdrop`      | clic en el fondo oscurecido de un diálogo                                       |
  | `outside`       | clic (o foco que se va) fuera de un popover o un menú                           |
  | `item-selected` | se eligió un ítem y el overlay se cierra como consecuencia                      |
  | `unavailable`   | el overlay se cerró solo: no tenía nada que mostrar, no hubo acción del usuario |

  Para decidir conviene agrupar: `close-button` y `cancel` son **deliberados**; `escape`, `outside` y `backdrop`
  pueden ser accidentales; `item-selected` no es un descarte sino el final normal del flujo; `unavailable` no es
  del usuario. El caso típico es el formulario sucio:

  ```tsx
  <KapiCanvasForm
    open={open}
    title="Nueva persona"
    onClose={(reason) => {
      const deliberado = reason === "cancel" || reason === "close-button";
      if (sucio && deliberado) return setConfirmando(true); // "¿descartás los cambios?"
      setOpen(false);
    }}
    onSubmit={guardar}
  >
  ```

- `.kapi-row` ya existe (space-between); para filas con gap usá `.kapi-cluster`.
- Color semántico: siempre la prop `tone`, con valores de `KapiTone` (`neutral` · `primary` · `success` · `info` ·
  `warning` · `danger`) o un subconjunto. El rojo se llama `danger` en todos lados. En `KapiBadge`, `tone` es el
  color y `variant` la forma (`subtle` · `solid` · `plain`): `<KapiBadge tone="danger" variant="solid">`. En `KapiButton`
  y `KapiMenuButton`, igual: `tone` es el color y `variant` la forma (`solid` · `outline` · `tonal` · `ghost`). Los
  ítems de menú y de acciones de tabla piden el rojo con `tone: "danger"`. En los ítems de `KapiSegmented`, `tone`
  tiñe siempre y `activeTone` colorea el ítem activo.
- Renombres: no hay alias de compatibilidad. El nombre nuevo es el único y el viejo se borra; el reemplazo,
  nombre por nombre, está en el CHANGELOG bajo «Quitado (rompe)».
- Para sumar un componente al playground: una sección en `demo/catalog.tsx`.

## Accesibilidad: nombrar lo que se repite

Los componentes que emiten un **landmark** traen un nombre por defecto. Si ponés **dos del mismo tipo
en la misma página**, dejan de distinguirse para un lector de pantalla y hay que nombrarlos:

| Componente                      | Landmark | Nombre por defecto     | Cómo se pisa                       |
| ------------------------------- | -------- | ---------------------- | ---------------------------------- |
| `KapiRail`                      | `nav`    | "Navegación principal" | `aria-label` o `labels.navigation` |
| `KapiContextSlot`               | `aside`  | "Panel contextual"     | `aria-label` o `labels.region`     |
| `KapiBreadcrumb`                | `nav`    | "Ubicación"            | `aria-label` o `labels.navigation` |
| `KapiPagination`                | `nav`    | "Paginación"           | `aria-label` o `labels.nav`        |
| `KapiTableFilter`               | `search` | "Filtro de la tabla"   | `aria-label` o `labels.region`     |
| `KapiFacetedSearch`             | `search` | "Búsqueda"             | `aria-label` o `labels.region`     |
| `KapiTable` (su filtro interno) | `search` | "Filtro de la tabla"   | `labels.region`                    |

```tsx
<KapiTable columns={columns} rows={alumnos} filterable labels={{ region: "Filtro de alumnos" }} />
<KapiTable columns={columns} rows={cursos} filterable labels={{ region: "Filtro de cursos" }} />
```

Para texto que sólo tienen que leer los lectores de pantalla (la cabecera de una columna de acción,
por ejemplo) está la clase `.kapi-sr-only`:

```tsx
{ key: "abrir", label: <span className="kapi-sr-only">Abrir</span>, width: 90, align: "right", render: … }
```

### Paradas de tabulación de las regiones con scroll

`main.kapi-content` (el contenedor que scrollea de `KapiShell`) y `.kapi-tablewrap` llevan
`tabIndex={0}`. Es deliberado: una región que scrollea y no tiene nada enfocable adentro deja a un
teclado sin forma de recorrerla. El costo es **una parada de tabulación por página** en el `main`,
que además sirve de destino de salto.

El contraste de los tokens de texto se verifica en `visual/a11y.spec.ts` (axe en Chromium real); los
tests DOM no pueden hacerlo porque jsdom no resuelve colores computados.

## Cómo se arma una pantalla

El inventario de abajo dice QUÉ hay. Esta sección dice cómo se componen, que es lo que no se deduce
de una lista de nombres: un consumidor que mira 126 componentes sueltos vuelve a derivar el chasis a
mano, y pierde la tarde en el `min-height: 0` que nadie recuerda.

**La referencia viva es `demo/views/screens/`.** Ahí hay trece pantallas armadas —listado, detalle,
chat, portal, trámites, compendio— con su `screens.css`. No es un ejemplo de juguete: es el mismo
juego de pantallas del que se portan los chasis. Cuando algo de acá quede viejo, esas pantallas son
la verdad.

### Una pantalla de listado

Nada de esto lo pone la app: todo lo de abajo está en la librería.

```tsx
<KapiShell rail={<KapiRail … />} panel={<KapiContextSlot …>…</KapiContextSlot>}>
  <KapiStack fill gap="var(--kapi-space-7)">
    <KapiPageHeader title="Personas" breadcrumbs={[{ label: "Gestión" }]} actions={<KapiButton …/>} />

    <div className="kapi-filters">
      <KapiSearchChip placeholder="Buscar por nombre o apellido…" onChange={…} />
      <KapiSelect variant="chip" label="Sede" icon={<MapPin size={15} />} … />
    </div>

    <KapiTable card fill columns={…} rows={…} pagination={{ … }} />
  </KapiStack>
</KapiShell>
```

| Pieza             | Qué resuelve                                                                                                                                                                                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `KapiPageHeader`  | Migas como navegación de verdad, título y acciones; las acciones quedan siempre en el mismo lugar, sea corto o largo el título: arriba al final y, bajo 560px, en un renglón propio encima del título. **No la escribas a mano**: una cabecera propia es un `<h1>` y texto pegado con puntos |
| `KapiStack fill`  | La pantalla ocupa el alto y deja crecer a UN hijo (`flex: 1; min-height: 0`)                                                                                                                                                                                                                 |
| `KapiTable card`  | Envuelve tabla **y** paginación en una tarjeta. Sin esto el total y el paginador flotan sobre el fondo                                                                                                                                                                                       |
| `KapiTable fill`  | El área de filas se estira y scrollea adentro, así el pie queda SIEMPRE a la vista                                                                                                                                                                                                           |
| `kapi-filters`    | La fila de filtros: alinea y baja de línea lo que no entra                                                                                                                                                                                                                                   |
| `KapiSearchChip`  | El campo de búsqueda de esa fila. **No lo armes a mano**: trae botón de limpiar, foco en la caja y el nombre accesible derivado del placeholder                                                                                                                                              |
| `kapi-filterchip` | La caja cruda que comparten `KapiSearchChip` y `KapiSelect variant="chip"`. Se usa directo sólo para un filtro que no sea ninguno de los dos                                                                                                                                                 |
| `KapiEmpty`       | Lo que va en `emptyMessage` cuando no hay filas: ícono, título, descripción y acción, centrados. La tabla le da el alto; un string queda solo arriba de todo                                                                                                                                 |

**Antes que nada, el host no puede tener márgenes.** `KapiShell` monta una raíz `.kapi` de
`100dvh`, así que el `margin: 8px` que el navegador le pone al `<body>` por defecto la empuja 16px
fuera de la ventana: el documento entero scrollea y se ve un reborde alrededor de la app. Medido en
Chromium a 1440×900: `documentElement.scrollHeight` 916 contra 900 de `clientHeight`, exactamente
los dos márgenes. Es desconcertante porque adentro no desborda nada, así que la barra de scroll no
corresponde a ningún contenido. La librería no pisa los estilos del host a propósito (ver «Sin
`@layer`»), así que esto es **opt-in**: la app que ES la página entera lo importa una vez, al lado
de la hoja de estilos.

```ts
import "@kapiuara/ui/styles.css";
import "@kapiuara/ui/host.css";
```

**No lo importa** una app que monta la librería como isla dentro de otra página: le pisaría el
margen a su host. Ese caso escribe el reset a mano, acotado a su propio contenedor. Con una raíz que
no sea `#root`, la app agrega su línea de alto; el margen ya queda resuelto.

### `prose.css`: la capa de documento

La otra entrada **opt-in**. Estiliza un bloque de Markdown ya renderizado —elementos desnudos:
`<h2>`, `<p>`, `<ul>`, `<table>`— con la medida, el interlineado y el ritmo vertical de un
documento. La importa la app que muestra documentos (wiki, docs, centro de ayuda, changelog); una
app de UI densa no la importa y no paga sus bytes.

```ts
import "@kapiuara/ui/styles.css";
import "@kapiuara/ui/prose.css";
```

```tsx
<div className="kapi-prose" dangerouslySetInnerHTML={{ __html: htmlDelMarkdown }} />
```

**El `#` de cada título:** el renderizador de Markdown escribe `<a class="kapi-anchorlink" href="#alta">#</a>`
dentro del título (con un `aria-label`), y en React va `<KapiHeadingAnchor target="alta" />`. Aparece al pasar
por el título o al enfocarlo, se ve siempre en pantallas táctiles y no se imprime. Al saltar a un título (un
enlace `#alta`, `KapiToc`) queda el aire de `--kapi-scroll-offset` (12px); una app con cabecera pegajosa lo
sube a su alto en el tema.

**`KapiText` no sirve para esto, y está bien que no sirva.** Fija sólo `margin: 0` y hereda tamaño,
color y peso como un `<span>`, que es justo lo que permite meterlo dentro de cualquier cosa. Una
primitiva que hereda y una capa que impone ritmo son dos trabajos distintos. Medido en la primera
app real antes de que esta hoja existiera: `line-height: normal` (≈1.2), líneas de 108 caracteres y
8 de 9 párrafos con margen 0.

**Usa una escala de lectura propia, no los `--kapi-fs-*`.** Los tokens del sistema son una escala de
UI densa (`--kapi-fs-body` es 13.5px): correcta para chrome de aplicación, chica para leer. La
prosa arranca en `1rem` sobre la base del navegador, que es el tamaño que el usuario puede cambiar
en su configuración.

Las tres cifras se pisan con variables, sin pelear selectores:

| Variable               | Default | Por qué                                                                                                   |
| ---------------------- | ------- | --------------------------------------------------------------------------------------------------------- |
| `--kapi-prose-measure` | `68ch`  | El rango que repiten las fuentes de tipografía es 50-75 caracteres por línea.                             |
| `--kapi-prose-lh`      | `1.65`  | 1.5 es el piso citado; 1.6-1.7 lo recomendado cuando la columna es ancha. Los títulos van en 1.25 aparte. |

**En un bloque de prosa, emití elementos desnudos.** `KapiTitle` deriva un `size` del `level` y su
modificador `.kapi-text--Nxl` tiene especificidad (0,3,0), que le gana a la capa (0,2,1): el título
se queda con la escala de UI en vez de la de lectura. Los componentes son para el chrome de la app;
el documento lo ordena `kapi-prose`.

**Tablas.** Por defecto una tabla del documento sigue siendo tabla y ocupa el ancho entero; suma
un borde de marco y el encabezado tintado. Una tabla ancha tiene dos salidas:

- **`<div class="kapi-prose-table">` alrededor** (la recomendada, siempre funciona): el div es el
  marco de scroll y la tabla sigue ocupando el ancho.
- **`kapi-prose--scroll-tables` en el contenedor**, para Markdown pelado que no se puede envolver:
  el marco pasa a ser la propia tabla (`display: block` + `overflow-x: auto`). Es opt-in porque una
  tabla angosta deja de estirarse y mide lo que su contenido.

Otros dos modificadores del contenedor, también opt-in: `kapi-prose--striped` (filas alternadas) y
`kapi-prose--dense` (celdas más apretadas).

**Una tabla que scrollea tiene que poder tomar foco**, o con teclado no se llega a las columnas de
la derecha (axe: `scrollable-region-focusable`). El CSS no puede poner un `tabindex`: el renderer
de Markdown de la app agrega `tabindex="0"` y un `aria-label` al wrapper `kapi-prose-table` (o a
la tabla, con `kapi-prose--scroll-tables`). La hoja dibuja el anillo de foco.

```tsx
<div className="kapi-prose kapi-prose--scroll-tables kapi-prose--striped kapi-prose--dense">{documento}</div>
```

**Notas.** `KapiCallout` adentro de la prosa toma el ritmo y el tamaño del texto que la rodea.

```tsx
<KapiCallout tone="warning" title="Antes de migrar">
  <p>Haz una copia de la base.</p>
</KapiCallout>
```

**Secciones subrayadas.** `kapi-prose--ruled` en el contenedor pone una línea fina bajo cada `h2`
y esconde el `hr` que quede pegado a uno.

**Listas de tareas y tablas.** Un `<li>` que empieza con una casilla (`- [x]` de GFM) pierde la
viñeta y la casilla toma el color primario, con cualquier renderizador (se reconoce por estructura,
no por clase). La alineación por columna de una tabla de Markdown (`:---:`, `---:`) llega como
atributo `align` y se respeta; a la derecha, con cifras tabulares.

**Bloques que no son Markdown.** Un hijo directo `div`, `section`, `article`, `aside`, `details` o
`nav` (una grilla de tarjetas, unas pestañas) lleva el margen de abajo de un párrafo, y dentro de un
contenedor anidado (un panel de pestañas, una tarjeta) el primer y el último bloque no dejan aire
contra su borde.

**Impresión.** Con `@media print` el documento sale en negro sobre blanco, sin fondos ni sombras
(también lo que tiene color propio, como tarjetas o código resaltado, aunque la página esté en tema
oscuro);
los enlaces externos (`http…`) muestran su URL entre paréntesis; títulos, bloques de código, filas,
figuras y notas no se parten entre páginas; el código se parte en renglones en vez de cortarse; y
el chrome interactivo no se imprime: el botón de copiar de `KapiCodeBlock`, `KapiToc` y todo lo que
la app marque con la clase `kapi-noprint`. Las reglas que miran fuera del bloque se activan sólo
en una página que tiene un `.kapi-prose`.

**El marco impreso, con o sin prosa.** `KapiAppFrame` y `KapiShell` traen su propio `@media print`:
la raíz, el marco y el contenido dejan de medir una pantalla y crecen con lo que tienen; la
cabecera, el rail, los paneles y sus botones no se imprimen; y el contenido va a todo el ancho, sin
el engaste de `surface="inset"`, sin el relleno de `layout="fixed"` y sin el tope de
`contentWidth`. Sin `!important`: no hace falta pisar `.kapi-frame*` desde la app. Lo demás que no
deba salir en papel lleva `kapi-noprint`.

**Ojo con lo que se dice de WCAG.** El criterio 1.4.12 **no** exige un `line-height` de 1.5 de base:
exige que el contenido no se pierda cuando el usuario **fuerza** 1.5×. Varias guías lo citan mal.
Esta hoja cumple lo segundo por usar valores sin unidad y `em`.

**`fill` es un contrato de a dos.** El padre tiene que tener alto y el hijo que crece tiene que
pedirlo: `KapiStack fill` + `KapiTable fill`. Con uno solo no pasa nada, y el síntoma es mudo — la
tabla mide lo que miden sus filas y el pie se va de la pantalla.

**Ojo con `collapseOnScroll`, que viene en `true`.** Colapsa la cabecera a una barra compacta cuando
scrollea su `scrollRoot`, que por defecto es el viewport. En una pantalla `fill` como ésta el
viewport NO scrollea —scrollea la tabla, adentro—, así que no se dispara nunca. Y si tu pantalla
apila contenido y scrollea de verdad, quien scrollea suele ser el contenedor del shell y no el
viewport, así que hay que pasarle `scrollRoot` (y `sticky`, o colapsa mientras se va de la vista).
Dejarlo en su default es decirle al próximo que algo pasa cuando no pasa: en un listado conviene
`collapseOnScroll={false}` explícito.

**La lista vacía es parte de la pantalla, no un caso borde.** `emptyMessage` acepta `ReactNode`, así
que ahí va un `KapiEmpty` y no un string: un texto corto en medio de 600px de blanco se lee como un
error, no como un resultado. Y conviene que diga QUÉ hacer —con filtros puestos, lo accionable es
sacarlos— porque «no hay nada» y «no hay nada con esto puesto» son dos cosas distintas.

**La búsqueda sobre una lista grande necesita dos valores, no uno.** El campo muestra lo tecleado y
la consulta usa lo comprometido tras una pausa. Con un solo valor, cada tecla es un pedido: medido
en una app real, diez teclas eran diez pedidos sobre una tabla de 35.244 registros. Y ojo, demorar
sólo la dirección no alcanza: si la consulta se arma con el valor tecleado, los diez pedidos siguen
saliendo igual.

### Dónde va cada cosa

Tres niveles, y el reparto importa más de lo que parece:

- **El riel** agrupa y ordena las ÁREAS (`KapiRail`). Es lo más estable de la app.
- **El panel** lleva lo de ADENTRO del área: a qué pantalla ir, a quién abrir. Se compone con
  `KapiPanelList` + `KapiPanelItem`, con `KapiPanelSearch` arriba y `KapiPanelHint` al pie; o de
  una sola vez con `KapiContextSections`, que toma las secciones como datos.
- **Los filtros** van en una FILA SOBRE LA TABLA, nunca en el panel.

Un filtro en el panel se disfraza de navegación: parece algo que elegís ANTES de mirar, cuando es
algo que ajustás MIENTRAS mirás. Y uno solo allá deja a los otros huérfanos del otro lado de la
pantalla, lejos de los datos que achican.

**Los dos buscadores no son el mismo y no se parecen a propósito.** El del panel
(`KapiPanelSearch`) es NAVEGACIÓN: busca a alguien para ABRIRLO, con su propia consulta corta, y no
arrastra los filtros de la lista. El de la fila (`KapiSearchChip`) ACHICA lo que ya estás mirando y
se combina con los otros filtros. Confundirlos es el error que hace que buscar en el panel cambie
la tabla, o que el buscador de la tabla parezca un ir-a.

### Lo que la pantalla pone de su lado

El ORDEN vertical —migas, avisos, perspectivas, filtros, contenido— **no está en la librería a
propósito**: es una decisión de producto, y congelarlo acá lo volvería un cambio que rompe para
todos. Lo que sí conviene es que cada app lo escriba UNA vez en un chasis propio y lo reusen sus
pantallas; si cada una elige su orden, dos listados que se abren uno después del otro se leen
distinto. `demo/views/screens/` muestra uno armado.

## Personalizar

Tres puertas, de la más barata a la más cara: **tokens** `--kapi-*` (o `brandTheme`, que los
escribe inline), **`classNames`** para ponerle tu clase a una parte, y **CSS propio**.

Si vas por el CSS propio, leé [`docs/personalizar.md`](./docs/personalizar.md) ANTES de escribir
una regla: el CSS base se escribe entero bajo `.kapi`, así que cada regla base pesa (0,2,0) y una
regla tuya de una sola clase **pierde siempre**, esté escrita después o no. Hay que escribir
`.kapi .mi-clase`. Es lo primero que necesita saber quien quiera personalizarla y es lo que más
tiempo hace perder cuando no se sabe.

## Inventario de componentes

Todos los componentes que exporta el paquete, por área. Las props de cada uno están en la vista
«Referencia de props» del demo, generada desde el código (ver la sección siguiente); acá sólo está
qué existe y para qué sirve, que es lo que no se puede buscar si no se sabe que está.

`scripts/readmeCoverage.test.mjs` pone `pnpm check` en rojo si un componente público falta de esta
lista, así que agregar uno obliga a nombrarlo acá en el mismo commit.

### Campos (44)

- **`KapiAccentPicker`** — La persona elige el color del sistema: el del sistema, uno de los doce presets o uno propio. En una raíz ocupa el lugar del `accent`: tiñe el fondo y se ajusta a AA; se guarda por `storageNamespace`.
- **`KapiAutocomplete`** — Texto libre con sugerencias (combobox + listbox ARIA).
- **`KapiButton`** — Botón base: color (`tone`), forma (`variant`: `solid`, `outline`, `tonal`, `ghost` o `link`, que se lee como un link dentro de un texto), tamaños, sólo ícono, borde y `fullWidth` (todo el ancho del contenedor). Con `loading` el El texto de un botón no se parte en dos renglones; `wrap` lo permite.
  texto baja y se desvanece mientras el spinner entra desde arriba (y al revés al terminar), sin cambiar el ancho.
- **`KapiCopyButton`** — Copia un valor al portapapeles y **confirma sólo si copió de verdad**: el portapapeles pide contexto seguro y permiso, así que puede no existir o rechazar, y un botón que dice «Copiado» pase lo que pase deja a la persona creyendo que tiene el valor. Avisa el resultado real con `onCopy(ok)`.
- **`KapiCalendar`** — Calendario de un mes, siempre visible.
- **`KapiCheckbox`** — Checkbox (`.kapi-check`).
- **`KapiCheckCard`** — Selección tipo caja (`.kapi-checkcard`): checkbox o radio dentro de una tarjeta clickeable.
- **`KapiChecklist`** — Lista tildable con buscador, selección por tramo y teclado completo (patrón listbox múltiple): flechas/Home/End mueven, Espacio…
- **`KapiCuitInput`** — CUIT/CUIL con máscara `20-12345678-9` y validación del dígito verificador.
- **`KapiCurrencyInput`** — Importe en pesos con formato es-AR (`$ 1.234,56`): puntos de miles automáticos y coma decimal mientras se tipea; al salir del c…
- **`KapiDatePicker`** — Date picker propio (sin librería): calendario + hora, dark-aware. `onInputReject(text, reason)` avisa cuando un texto tipeado no se acepta (`invalid` o `out-of-range` con `min`/`max`); `onInvalidChange(invalid)`, mientras ese texto siga a la vista.
- **`KapiDateRangePicker`** — Rango de fechas propio (sin librería), con el mismo look que `KapiDatePicker`. `onInputReject(text, reason)` avisa cuando un rango tipeado no se acepta; `onInvalidChange(invalid)`, mientras ese texto siga a la vista.
- **`KapiDniInput`** — DNI argentino con máscara `12.345.678` (7 u 8 dígitos).
- **`KapiFacetedSearch`** — Búsqueda facetada (patrón Gmail/Jira): un solo campo donde se tipea texto libre (Enter) o se elige una faceta y su valor; cada…
- **`KapiField`** — Wrapper de formulario: label + control + ayuda (con ícono si hay estado). En una fila de filtros, `width` y `minWidth` toman el ancho del dato con nombre: `xs` 120 (un número), `sm` 160 (una fecha, un rol), `md` 240 (un nombre), `lg` 360px (una búsqueda), `full`; nunca pasan el ancho disponible. `labelSize` (`xs`…`xl`, `md` de entrada) escala juntos la etiqueta, el espacio hasta el control y la ayuda; lo aceptan también `KapiFieldset` y todo control con `label` o `legend` propio, salvo `KapiSlider` y `KapiChecklist`. Un campo anidado no lo hereda.
- **`KapiFileUpload`** — Dropzone de archivos: click, teclado (Enter / Espacio) o arrastrar; lista con tamaño y quitar. Con `files`/`onFilesChange` la lista es de la app: cada ítem (`KapiFileUploadItem`) puede no tener `File` (restaurado de un borrador, con `href`) y llevar `status` (`uploading` con `progress`, `done`, `error` con su mensaje); `onRetry` agrega «Reintentar» a los que fallaron.
- **`KapiIconButton`** — Botón cuadrado de ícono (`.kapi-btn--icon`), p.
- **`KapiDragHandle`** — El asa para arrastrar y reordenar (dnd-kit o cualquier librería de orden): un botón de ícono grip sin fondo, con nombre accesible («Reordenar», `labels.label` o `aria-label`), cursor de agarrar y `touch-action: none` para que un dedo reordene en vez de scrollear. Los `attributes` y `listeners` de la librería se esparcen tal cual: `<KapiDragHandle ref={setActivatorNodeRef} {...attributes} {...listeners} />`.
- **`KapiInput`** — Campo de texto (`.kapi-input`). Con `reveal` (y `type="password"`) suma el ojo para ver y tapar lo escrito: se alcanza con Tab —el botón de limpiar no, porque ése tiene alternativa— y anuncia su estado con `aria-pressed`. `mono` pone letra monoespaciada (una clave, un JSON), también en `KapiTextarea`.
- **`KapiInputGroup`** — Junta varios controles en UNA caja: borde y radio por fuera (sólo las esquinas externas), separadores entre segmentos y un solo…
- **`KapiNumberStepper`** — Campo numérico con botones − / +. Lo que se escribe queda libre mientras tiene el foco y se confirma (acotado a los límites) al salir o con Enter; los botones y las flechas saltan al instante. Con `allowEmpty` el campo puede quedar vacío: borrarlo y salir confirma `null` (por ejemplo, «sin límite»), `value` acepta `null` y `onChange` recibe `number | null`; − / + desde vacío llevan al valor de partida (0 acotado a `min`/`max`). Sin la prop, `onChange` sigue recibiendo `number`.
- **`KapiPinInput`** — Un código en cajas (segundo factor, SMS, PIN). Nombra cada caja («Dígito 3 de 6») y el grupo; pegar funciona desde cualquier caja y Backspace retrocede.
- **`KapiPropsForm`** — Formulario generado desde un esquema que puede cambiar en vivo (el diálogo de «insertar bloque», la configuración de un plugin). Los valores se acomodan solos al esquema nuevo. `required` **marca, no valida**.
- **`KapiRadio`** — Radio (`.kapi-check`).
- **`KapiRating`** — Calificación con estrellas o, con `icon="face"`, con caritas del mismo color (no se tiñen por valor, para no sesgar la respuesta). `valueLabels` nombra cada valor («Muy insatisfecho»…) y muestra el del valor elegido o señalado.
- **`KapiScale`** — Escala de encuesta: NPS (0–10), Likert o diferencial semántico. Un grupo de radios nativos: rótulo por punto o sólo en los extremos (`startLabel`/`endLabel`), sin color por valor ni por rango. Con rótulo por punto pasa a lista vertical en un ancho angosto (consulta de contenedor). `stack="wrap"` es para una escala larga (0–10) en un teléfono: las cajas envuelven en renglones en vez de apilarse.
- **`KapiChoiceList`** — Elección simple o múltiple en tarjetas (`KapiCheckCard`), con imagen opcional (alt obligatorio), opción «Otro» con su campo de texto, `min`/`max` en la múltiple (al llegar al máximo se bloquea el resto) y `columns`. `validateChoice` devuelve el motivo tipado (`required`, `too-few`, `too-many`, `other-empty`).
- **`KapiNumberInput`** — Número que se escribe libre (importes, cantidades): coma o punto decimal, miles al salir del campo, sin flechas ni rueda, y selecciona todo al enfocar. Valor `number | null`. `decimals="auto"` conserva los decimales como se escribieron (sin ceros de relleno ni redondeo) y `clamp={false}` deja un número fuera de `min`/`max` como está, para mostrar el rango como error en vez de cambiar lo escrito. `align="start"` pone el número a la izquierda y `width` (`xs`…`full`, los anchos de `KapiField`) angosta sólo la caja, para una cantidad suelta en un formulario.
- **`KapiMatrix`** — Grilla de preguntas: una fila por enunciado y una columna por opción, con una respuesta por fila o varias (`multiple`). Es una tabla real con radios o casillas nativos; en ancho angosto cada fila pasa a ser un bloque con sus opciones a la vista. `invalidRows` marca las filas que faltan. Cada columna acepta `description`, un texto bajo su rótulo (los extremos de una escala), que también se lee con cada opción; parte `columnDescription`.
- **`KapiSettingsMatrix`** — Matriz de preferencias: filas (tipos de aviso) por columnas (canales), con un interruptor en cada celda. Filas por grupo con descripción, bloqueadas con su explicación o con un interruptor general, casillas para prender o apagar una columna o un grupo entero y celdas propias (`renderCell`). Ver «Matriz de preferencias».
- **`KapiBlockEditor`** — Editor de una lista de bloques: agregar, abrir y editar, reordenar, duplicar y quitar con deshacer, con errores por bloque. La app define los tipos y dibuja los campos de cada uno. Ver «Editor de bloques».
- **`KapiVariableText`** — Campo de texto con variables `{{nombre}}` dibujadas como fichas: se insertan desde una lista con buscador o escribiendo `{{`, y las desconocidas quedan marcadas. Entra y sale texto plano. Ver «Texto con variables».
- **`KapiRepeater`** — Filas repetibles con totales: agregar y quitar filas con los mismos campos, foco y anuncios resueltos, y un pie alineado con su columna. Es la cáscara; los campos los dibuja `renderRow`.
- **`KapiRepeaterCell`** — Celda de una fila de `KapiRepeater`: un campo cuyo rótulo es el de la columna.
- **`KapiRepeaterTotal`** — Un total del pie de `KapiRepeater`, alineado con su columna cuando hay ancho.
- **`KapiRankList`** — Ordenar opciones por preferencia: arrastre, botones de subir y bajar, y flechas del teclado, con cada movimiento anunciado. `max` cuenta sólo las primeras N. El valor queda vacío hasta el primer movimiento o hasta confirmar el orden dado.
- **`KapiConstantSum`** — Repartir un total entre opciones: un campo numérico por opción y una línea con la suma y lo que falta o sobra. No bloquea la escritura; la validación sale de `validateConstantSum`.
- **`KapiSearchChip`** — Campo de búsqueda de una fila de filtros, con la MISMA caja que el chip de `KapiSelect variant="chip"`.
- **`KapiSegmented`** — Segmentado: elección única (patrón WAI-ARIA radio group: `radiogroup`/`radio`, roving tabindex, flechas con vuelta, Home/End; l…
- **`KapiSelect`** — Select: búsqueda, grupos, modo múltiple con chips, teclado y typeahead de WAI-ARIA.
- **`KapiRangeSlider`** — Deslizador de dos pulgares para un rango «desde–hasta»: `value={[20, 60]}`, `onChange([desde, hasta])`. Se toca cualquier punto de la pista y va el pulgar más cercano; no se cruzan. `onChangeEnd` avisa al soltar: ahí va la consulta a la API. Con `name` viajan `name.from` y `name.to`. `step`, `marks`, `formatValue`, `startLabel` y `endLabel` son los de `KapiSlider`.
- **`KapiSlider`** — Deslizador. `step={10}` lo mueve de 10 en 10 y `marks` muestra cada paso con su número (`marks={20}`, uno cada 20). `startLabel`/`endLabel` rotulan los extremos; con `value`/`defaultValue` en `null` queda **sin responder** (sin valor marcado, `aria-valuetext` «Sin responder») hasta la primera interacción.
- **`KapiSwitch`** — Interruptor (`.kapi-switch`).
- **`KapiTagInput`** — Campo de varios valores de texto (correos, códigos): cada valor queda como una etiqueta.
- **`KapiTurnstile`** — CAPTCHA de Cloudflare Turnstile (modo Managed). Carga `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` una sola vez por página, dibuja el widget y entrega el token con `onToken(token)`; `onExpire()` avisa que el token ya no vale y `onError(code?)` que falló. `theme="auto"` (default) sigue al tema de kapi; `language` es `"es"` por defecto. El widget ocupa todo el ancho del contenedor (`widgetSize="flexible"` por defecto, mínimo 300px; también `normal` y `compact`). Reserva el alto del widget (65px) para que la página no salte, y muestra un mensaje con «Reintentar» si el script no carga y otro si la verificación venció (`labels`: `region`, `loadError`, `retry`, `expired`). Para empezar otro desafío (un token se usa una sola vez): `handleRef.current.reset()` o cambiar `resetKey`; ambos limpian el mensaje de vencida o error. **La página necesita una CSP que permita `script-src` y `frame-src` para `https://challenges.cloudflare.com`**, y el token sólo prueba algo cuando tu servidor lo valida con Cloudflare (`siteverify`). Para probar sin red usa las claves de prueba de Cloudflare (`1x00000000000000000000AA` siempre pasa, `2x00000000000000000000AB` siempre falla, `3x00000000000000000000FF` fuerza el desafío interactivo).
- **`KapiTextarea`** — Multiline text field of the design system (`.kapi-input` + `.kapi-textarea`). `mono`: letra monoespaciada.
- **`KapiFieldset`** — Agrupa campos en un `<fieldset>` con `legend` del peso de un rótulo; `disabled` apaga todo el grupo (un formulario en sólo lectura).
- **`KapiPasswordRequirements`** — Lista de requisitos de una contraseña con su estado en vivo mientras se escribe (ícono, color y texto para lectores de pantalla), con reglas listas (`passwordMinLengthRule`, `passwordUppercaseRule`…) que también sirven para validar en el envío.
- **`KapiSearchTrigger`** — El botón que abre una búsqueda («Buscar en la wiki») con el atajo de teclado a la vista, con forma de campo.
- **`KapiUnstyledButton`** — Un `<button>` sin aspecto propio para hacer clickeable un contenido rico (un ítem de una lista para elegir), con foco visible y `fullWidth`.

### Datos (21)

- **`KapiBarChart`** — Gráfico de barras agrupadas.
- **`KapiDataTable`** — Tabla que sólo muestra datos: encabezado ordenable, columnas fijas, copiar por celda, carga, vacío, acciones por fila y tarjeta… `striped={false}` saca la cebra; `loading` avisa `aria-busy` y anuncia la carga aunque las filas de esqueleto no se lean; para una tabla que es la página, `maxHeight="none"` (por defecto `58vh`, una caja con scroll propio; en tarjetas, ninguno). En la columna de acciones un `KapiButton`/`KapiIconButton` conserva su `tone` y `variant`. Igual que `KapiTable` (2.24.0), si la tabla desborda su área sus celdas de datos y sus encabezados parten líneas para entrar (`kapi-table2--fit`), así la columna de acciones no sale de cuadro; en tarjeta, la misma cabecera que `KapiTable`.
- **`KapiEventCalendar`** — Calendario de eventos: un mes con lo que pasa cada día, y una lista del mismo mes.
- **`KapiHeatmap`** — Mapa de calor: magnitud en una grilla de dos dimensiones.
- **`KapiPivot`** — Tabla dinámica: los campos se reparten en Filas, Columnas, Medidas y Filtros, arrastrando o con el teclado, y la tabla suma con subtotales y total. Tocar un encabezado ordena, y un botón esconde los campos. `pivotData` hace la misma cuenta sin la tabla.
- **`KapiColumnPicker`** — Elegir las columnas de un listado, ordenarlas y filtrarlas en el mismo lugar, con un chip por columna. `applyColumnFilters` aplica el resultado a las filas. `addPlacement="start"` deja «Agregar columna» en su propia línea, arriba.
- **`KapiConditionBuilder`** — Filtro avanzado por filas: columna, comparación y valor, unidas con «y» u «o». Las comparaciones y el control del valor salen del tipo de la columna (`text`, `number`, `date`, `options`, `boolean`). `applyConditions(filas, condiciones, columnas)` devuelve las filas que cumplen y `completeConditions(condiciones, columnas).length` cuántas están filtrando, para el botón que lo abre. Las condiciones son objetos planos: se guardan como JSON.
- **`KapiLineChart`** — Gráfico de líneas, para tendencia en el tiempo.
- **`KapiPagination`** — Paginador standalone (rango, primera/anterior/siguiente/última y tamaño de página). En `variant="numbered"`, sin `siblings` la tira suelta sola los vecinos de la página actual en una pantalla angosta (≤767px).
- **`KapiPieChart`** — Gráfico de torta o anillo (`variant="donut"`, con el total al centro): cómo se reparte un total entre pocas partes. Cada porción toma `--kapi-series-N` en orden y de la novena en adelante se suman en «Otros»; los porcentajes suman 100 y la vista de tabla es la misma de los otros gráficos. `legend={false}` saca la leyenda cuando la pantalla ya lista las partes.
- **`KapiSeriesSwatch`** — Muestra de color de una serie de gráficos (`series`, desde 1), para armar una leyenda propia fuera de un gráfico.
- **`KapiScatterChart`** — Gráfico de dispersión: dos ejes numéricos, una nube de puntos. Su eje no arranca en cero a propósito.
- **`KapiSheet`** — Tabla semántica de marcado propio: `<KapiSheet>` envuelve a `KapiSheetHead`, `KapiSheetBody` y `KapiSheetFoot`, con `colSpan` y `rowSpan` nativos.
- **`KapiSheetBody`** — Cuerpo de la tabla (`<tbody>`).
- **`KapiSheetCell`** — Celda de datos (`<td>`). `colSpan` y `rowSpan` son los nativos.
- **`KapiSheetFoot`** — Pie de la tabla (`<tfoot>`, totales): queda fijo abajo cuando `KapiSheet` tiene `maxHeight`.
- **`KapiSheetHead`** — Encabezado de la tabla (`<thead>`): queda fijo arriba cuando `KapiSheet` tiene `maxHeight`.
- **`KapiSheetHeaderCell`** — Celda de encabezado (`<th>`) de una columna o de una fila.
- **`KapiSheetRow`** — Fila de la tabla (`<tr>`).
- **`KapiSparkline`** — Línea de tendencia en miniatura, sin ejes ni leyenda, para meter al lado de un número.
- **`KapiTable`** — Tabla: header y columnas sticky, selección (controlada o interna), ordenamiento por header, columna de acciones fija, copiar po… Con `stale` las filas a la vista se atenúan (y la tabla avisa `aria-busy`) mientras llega una recarga en segundo plano, sin el esqueleto de `loading`. **`dockTools` (2.22.0, default `true`):** sin `filterable` y con un `KapiFilterBar` justo antes (hermano anterior), las herramientas de la tabla van al final de la fila de la barra en vez de quedar solas en un renglón; `dockTools={false}` las deja arriba. Si la tabla desborda su área, sus celdas de datos y sus encabezados parten líneas (entre palabras) para entrar (la columna fija ya no tapa a la de al lado). En tarjeta (`mobileCards`), una celda con sólo botones (`KapiButton`, `KapiIconButton`, `KapiMenuButton`) va a la cabecera de la tarjeta sin rótulo; una columna `shrink` de datos («ID», «Estado») queda en el cuerpo como campo con su rótulo (2.24.0). La cabecera es el título de la tarjeta: la primera celda de datos, sin rótulo y alineada al inicio. La toma con expansor (`renderSubComponent`) y, sin expansor, cuando la fila tiene un botón en una celda, así el botón nunca queda solo en un renglón vacío. El «seleccionar todo» comparte renglón con «Ordenar por».
- **`KapiTableFilter`** — Barra de filtro de tabla: un `KapiInputGroup` con el selector de columna compacto adelante ("Todas" por defecto) y el texto con…

### Navegación (18)

- **`KapiAccordion`** — Acordeón: cada ítem es un botón (`aria-expanded`) que controla su región; flechas y Home/End recorren las cabeceras.
- **`KapiBreadcrumb`** — Migas de pan: `Inicio · Personas · Ana Pérez`.
- **`KapiCollapsiblePanel`** — Panel lateral plegable con tira (expandido ~320 / tira ~58).
- **`KapiCollapsiblePanelStripItem`** — Ícono de la tira con tooltip.
- **`KapiContextPanel`** — Panel de contexto genérico: todo el contenido llega por props (nada atado a un módulo).
- **`KapiContextSections`** — Cuerpo del panel (buscador + secciones + hint).
- **`KapiFilterTable`** — `KapiTable` con buscador y filtros arriba: `filters` (`{ id, label, value? }`), cuyas opciones salen de las filas, o las del servidor con `manual`, `options` y `onQueryChange`. Ver «Tabla con buscador y filtros».
- **`KapiFilterBar`** — Barra de filtros de un listado en UNA superficie: `search` adelante, los filtros principales a la vista (`children`), el resto detrás de «Más filtros» (`more`, se abre dentro de la misma barra), `activeCount` + `onClear` para el contador y «Limpiar filtros», y `actions` al final. En un teléfono quedan a la vista la búsqueda y el botón «Filtros». **`pinned`** lleva los filtros obligatorios de contexto (p. ej. Carrera y Plan, sin los que el listado no muestra nada): van después de la búsqueda y se ven en todo ancho, también en el teléfono, fuera de «Filtros». **Regla de prioridad de la fila (2.20.0):** la búsqueda conserva un ancho mínimo (16rem, lo que pide un placeholder largo) y crece; siguen los `pinned`; «Limpiar filtros» y las `actions` quedan al final de la primera fila, alineadas a la derecha; los `children` entran en orden mientras quepan y los que no caben pasan al panel de «Más filtros» (el botón aparece aunque no haya `more`), en vez de bajar a un segundo renglón desordenado. La barra se mide a sí misma (no la ventana), así que vale igual en un panel angosto. Si bajar de renglón es inevitable (una barra más angosta que búsqueda + acciones), los renglones se apilan desde arriba y cada uno centra lo suyo. Un filtro que pasa al panel se vuelve a montar ahí: con filtros controlados no se pierde nada. **2.21.0:** cada `pinned` toma el ancho de su rótulo y su valor y nunca se encoge hasta perderlo (antes un `KapiField minWidth` al lado dejaba otro select en «Plan: |»); en ancho de escritorio el contenedor `pinned` no tiene caja propia (`display: contents`), así que su parte de `classNames` no pinta fondo ni borde ahí. Una barra dentro de otra avisa en desarrollo: usa una sola y pásale `search`, `more` y `actions`. **2.22.0:** en un teléfono la barra es UNA fila: la búsqueda, «Filtros» en su ícono con el contador, y de las `actions` la última (pon la principal al final) en su ícono, con las demás detrás de un menú ⋯ («Más acciones»). Una `KapiTable` sin filtro propio puesta justo después de la barra acopla sus herramientas («Columnas», CSV, `toolbar`) al final de la fila (`dockTools`, ver `KapiTable`). Un chip mide su rótulo y su valor (un `KapiField minWidth` alrededor ya no lo ensancha) y lleva el valor entero en `title`. **2.25.0:** un filtro con valor no se esconde detrás de «Más filtros»: los `children` activos piden su lugar en la fila antes que los vacíos (una sede que la app restauró al volver queda a la vista, no como «Más filtros 1»). La fila y el panel conservan el orden dado; la prioridad sólo decide quién queda afuera. «Activo» se lee de las props, sin cambiar la app: el elemento (o uno adentro, hasta tres niveles, como un `KapiField` alrededor del select) trae `value` puesto (no `undefined`, `null`, `""`, `false`, `[]` ni un rango `{ from: null, to: null }`) o `checked`. Un control con un valor por defecto siempre puesto (un segmentado en «Todos») cuenta como activo. **2.25.2:** el primero en prioridad, si tiene valor, queda siempre a la vista: si no entra junto a la búsqueda a su mínimo, la búsqueda cede su mínimo (`kapi-filterbar--tight`) en vez de dejar la fila sin filtros; poner o vaciar un filtro vuelve a medir la fila sin montar la pantalla. **2.28.0:** la barra no oscila: para un mismo ancho cada disposición de la fila se prueba una vez, y si las mediciones vuelven a una ya probada queda fija en la que entra hasta que cambie el ancho, los filtros o las fuentes. Un fragmento en los `children` cuenta como un filtro por hijo. **2.29.0 · `layout="grid"`** (opt-in; `"row"` sigue siendo el default): la anatomía es arriba la búsqueda (crece) y las `actions` al final, cada una en su zona; abajo TODOS los filtros a la vista (`pinned` primero, después los `children`) en columnas del mismo ancho (`repeat(auto-fill, minmax(min(100%, var(--kapi-filterbar-col, 14rem)), 1fr))`), cada control al ancho de su celda con el valor cortado con «…»; y al final de los filtros «Más filtros» (sólo con `more`, que se abre en las mismas columnas) y «Limpiar». Nada se mide ni se esconde por ancho, y el botón de filtros nunca queda entre los filtros y las acciones. Partes nuevas `grid` y `gridEnd`. En los dos `layout`, el panel abierto de «Más filtros» es una grilla del mismo ancho de columna, y en un teléfono cada filtro va en su renglón, a lo ancho (como un `row`/`col` de una columna). Las acciones van como botones sueltos: la barra ya junta en el ⋯ del teléfono las que no entran; un `KapiMenuButton` entre ellas es un error de uso (dentro del ⋯ se aplana en sus ítems y avisa en desarrollo).
- **`KapiFilterBarGroup`** — Agrupa filtros de un `KapiFilterBar` que no se separan (un rango de fechas): se mueven juntos entre la fila y «Más filtros».
- **`KapiFilterChips`** — Fila de chips-filtro con contador opcional.
- **`KapiMiniNavItem`** — Ítem de la tira del panel plegado: píldora con la inicial (o un ícono),
  tooltip, aviso en la esquina y nombre accesible. Es la pieza para dibujar contenido propio en
  modo mini, junto con `useKapiPanelMini`. **`KapiMiniNav`** es la tira entera: una columna centrada
  sin viñetas que pone cada ítem en su `<li>` y queda a la vista en el modo mini (lleva
  `kapi-mini-keep`).
- **`KapiNav`** — Barra de enlaces (superior o lateral) con aspecto elegible: `variant="underline" | "pills" | "tabs"`,
  como el `nav` de Bootstrap. Contenedor de `KapiNavItem` + `KapiNavLink` (o `items` como forma corta). El activo lleva `aria-current="page"` y la barra o la píldora se desliza. Con `groups` es un menú lateral agrupado: grupos plegables (`collapsible`) con su número de enlaces y un buscador (`searchable`); ver «Menú agrupado: `KapiNav groups`».
- **`KapiNavBadge`** — Badge de atención para navegación (rail, ítems de panel, grupos).
- **`KapiNavItem`** — El `<li>` de un `KapiNav` compuesto, como el `NavItem` de reactstrap.
- **`KapiNavLink`** — Lo accionable de la navegación (`href`, `render` o botón) con `active`, `icon` y `badge`;
  va en un `KapiNavItem` o suelto en otro contenedor.
- **`KapiBottomNav`** — Barra inferior del celular: ícono arriba y etiqueta corta, área segura y `hideFrom`; mientras se ve, la raíz expone `--kapi-bottomnav-space` para que el contenido reserve su lugar.
- **`KapiPanelGroup`** — Grupo plegable para el panel contextual: cabecera (ícono + etiqueta + contador + chevron) que muestra u oculta subítems. Sin controlar, se abre solo cuando el activo entra a sus subítems.
- **`KapiNavRail`** / **`KapiNavPanel`** — Rail y panel dibujados desde un solo árbol de navegación (`KapiNavNode`) y el id actual; con `useKapiNav` el rail recuerda el último subítem y en el celular abre y cierra el drawer. Ver «Navegación desde un modelo».
- **`KapiSkipLink`** — «Saltar al contenido», visible sólo con foco; mueve el foco al destino (o al primer `<main>`).
- **`KapiSteps`** — Pasos de un circuito; de solo lectura, o apretables con `onSelect` (p.
- **`KapiTabPanel`** — Panel de una pestaña (`role="tabpanel"`), nombrado por su tab vía `aria-labelledby` y enfocable (`tabIndex=0`) para llegar al c…
- **`KapiTabs`** — Pestañas segmentadas (controladas con `value` o sin controlar con `defaultValue`), con navegación por teclado (activación autom… Las que no entran pasan a un botón «Más ▾» al final, y la activa siempre queda en la fila; con `wrap` bajan de renglón, y con `overflow="scroll"` la tira scrollea de costado con un botón de chevrón en cada borde con más pestañas (ver «Pestañas que no entran: `overflow`»).
- **`KapiEdgeTab`** — Marcador anclado al borde de la ventana, siempre visible. `side` lógico (`start`/`end`), resuelto por el CSS con `inset-inline-*`. No se desplaza en hover: lo prohíbe el invariante de `motionLifts.test.ts`; cambia la sombra.
- **`KapiToc`** — Índice de la página con seguimiento del scroll. Un solo juego de listeners (`onViewportChange`), no un observer por título; `activeId` lo deja controlado para que mande el router. `sticky` lo pega a `offset` px del borde con scroll propio si es largo; con puntero grueso cada enlace llega a `--kapi-tap`.
- **`KapiTree`** — Árbol (WAI-ARIA APG, Tree View): `tree` / `treeitem` / `group` con nivel, posición y tabindex itinerante. Con `searchable`, un buscador arriba.
- **`KapiWizard`** — Form por pasos, inline (para modal, metelo dentro de un modal). En un contenedor angosto (menos de 560px en horizontal, por container query; el celular en vertical) la lista de pasos se reemplaza por una cabecera compacta: «Paso 2 de 6 · Datos personales» y una barra de avance. La plantilla sale de `labels.stepOf` (`"Paso {current} de {total}"`).
- **`KapiPrevNext`** — Enlaces a la página anterior y la siguiente al pie de un documento, con el título de cada una.

### Capas (20)

- **`KapiCanvasForm`** — Formulario dentro de un `KapiOffcanvas`: cuerpo con scroll, footer fijo con Cancelar / Guardar y manejo del envío asíncrono.
- **`KapiCommandPalette`** — Paleta de comandos ("Buscar o ir a…", típicamente con Ctrl/Cmd+K — ver `useHotkey`).
- **`KapiConfirm`** — Confirmación (envuelve a KapiModal `sm` sin header).
- **`KapiContextMenu`** — Menú contextual custom.
- **`KapiDialogHost`** — Montalo una vez en la app: muestra los diálogos imperativos (`kapiConfirm`, `kapiAlertDialog`) de a uno, en orden de llegada, y…
- **`KapiLoading`** — Overlay bloqueante con spinner + mensaje.
- **`KapiMenuButton`** — Button that opens an action menu anchored to its left or right edge (whichever has room).
- **`KapiModal`** — Modal genérico sobre `<dialog>` nativo (`showModal()`): focus trap, Escape, `inert` del fondo y restauración de foco gratis, má…
- **`KapiOffcanvas`** — Offcanvas: tarjeta flotante que entra desde un borde (`side`, default la derecha; también izquierda, arriba o abajo), sobre `<d…
En el celular (≤768px) la tarjeta lateral ocupa todo el ancho; `fullWidthBelow` cambia el corte (`"sm"`, ≤480px) o lo apaga (`false`: `width`manda también ahí, por ejemplo un menú`width="80%" fullWidthBelow={false}`). `sheetBelow="sm"`(o`"md"`) la abre desde abajo, como una hoja de 85 % de alto, en una pantalla angosta, y desde `side` en una ancha.
- **`KapiOffcanvasStack`** — Provider de paneles encadenados.
- **`KapiOverlayPortal`** — Portal fino hacia el nodo `.kapi`.
- **`KapiPhotoView`** — Visor de foto/avatar con animación "que viaja" (FLIP): el thumbnail vuela al centro y crece.
- **`KapiPopover`** — Popover anclado: se portalea a la raíz `.kapi` (o al `<dialog>` abierto), se posiciona con `usePlacement` (motor `placePopover`…
- **`KapiShapeSheet`** — «Container transform»: el FAB circular se TRANSFORMA en panel (tamaño, radio y color). Diálogo no modal, en el flujo de la página; cierra con el botón, con click fuera y con Escape, y el foco vuelve al FAB.
- **`KapiSplitModal`** — Modal con un panel lateral opcional ("Desglose").
- **`KapiShortcutsHelp`** — La ayuda «?» que lista los atajos registrados con `useHotkey` que declararon `description`.
- **`KapiViewport`** — Marco con zoom y arrastre: rueda, doble clic, pellizco, ajustar y pantalla completa. La matemática vive en `viewportLogic.ts`. Llena el alto de su contenedor; `height="26rem"` le da uno propio (para encuadrar un diagrama dentro de una card).
- **`KapiImageViewer`** — Galería a pantalla completa sobre `KapiViewport`: navegar, contador y pie.
- **`KapiTooltip`** — Tooltip para íconos sueltos.

### Estructura (40)

- **`KapiAppFrame`** — Marco de app: cabecera arriba, panel(es) al costado y el contenido en el medio. No es dueño del panel —le pasás un `KapiContextSlot`, un `KapiRail` o tu propia navegación—, que es la diferencia con `KapiShell`. El `<main>` es el único que scrollea; con `scrollKey={location.pathname}` vuelve arriba al cambiar de pantalla. `footer` es el pie del contenido: queda abajo de todo en una página corta y al final del scroll en una larga.
- **`KapiAccessCard`** — Card de acceso directo: ícono + título + bajada y, a la derecha, un indicador de destino (chevron = navega dentro de la app, fl…
- **`KapiAccountMenu`** — Menú de cuenta: popover que nace del botón "Cuenta" del rail, o anclado a un disparador propio (`triggerRef`) fuera del rail (`placement`).
- **`KapiAccountButton`** — Disparador de cuenta (avatar + nombre + chevron) que abre `KapiAccountMenu` anclado a sí mismo, fuera del riel; en el celular queda el avatar solo.
- **`KapiAppBar`** — Cabecera de app de la familia: `leading` (el botón que reabre el panel), marca y título, `nav`, `actions` y `account`. Va en el `header` de `KapiAppFrame`; un `KapiNav` adentro toma el alto de la barra. `navAlign="center"` centra lo que va en `nav` (unas migas); `search` es la zona de búsqueda antes de las herramientas (con tope de ancho, sigue en el celular); `shortTitle` es el nombre corto que se ve sólo con la barra compacta, cuando el `title` se esconde.
- **`KapiAppFooter`** — Pie de app: `copyright`, `links` y `version`, en tinta apagada.
- **`KapiAppLauncher`** — Lanzador de apps: botón de grilla que abre los tiles de los productos, con la app actual marcada, «no disponible» y teclado por la grilla. Si la lista se pide al abrir, `loading` muestra la carga (o marca la grilla `aria-busy` si ya hay apps) y `error` + `onRetry` el error con «Reintentar», sin cerrar el panel.
- **`KapiAuthLayout`** — Marco de las pantallas de acceso (ingresar, 2FA, elegir cuenta): banda de marca y formulario en dos columnas; en el celular, la banda compacta arriba.
- **`KapiBox`** — Caja neutra con `as`, `render`, `ref` y relleno por `pad`/`padX`/`padY` (número = px, string con unidad); no es un contenedor de layout. `maxWidth` pone la medida con un nombre (`"form"`, `"reading"`, `"narrow"`, `"sm"` … `"xl"`); `grow` / `shrink={false}` reparten el ancho dentro de un `KapiCluster`. `padTop`/`padBottom` pisan a `padY` en su lado y `minHeight` (px o largo CSS) reserva el alto de algo que llega después.
- **`KapiCard`** — Card; con `render` es un enlace, el `<Link>` del router, un `<article>` o un `<section>`. Con `render={<button type="button" />}` la tarjeta entera se toca, y `selected` la marca como la elegida de un grupo (el estado va en `aria-current`). `titleAs="h3"` pone el título en el esquema de la página (sin él es un `<span>`, sin nivel). `tone` marca el estado con un punto delante del título (`toneMark="outline"` o `"stripe"` cambian la marca); el estado también va en el contenido. En el header, título y `actions` van en un renglón mientras entran; si no, las acciones bajan enteras al renglón de abajo (al final) y el título sólo se parte si ni solo entra.
- **`KapiCardAction`** — La acción principal de una `KapiCard`, con el área de clic estirada a toda la card; los otros controles de adentro siguen clickeables.
- **`KapiCardBody`** — Cuerpo de card (ocupa el alto restante).
- **`KapiCardFooter`** — Pie de card, con separador superior y acciones alineadas a la derecha.
- **`KapiCardHeader`** — Cabecera de card: título a la izquierda, acciones a la derecha.
- **`KapiCardList`** — Lista de tarjetas que carga de a partes, con «Cargar más» o al llegar al final (`autoLoad`). Anuncia cuántas llegaron, lleva el foco a la primera nueva y vuelve a donde estaba (`positionKey`). Ver «Lista de tarjetas por partes».
- **`KapiCenter`** — Centra su contenido en los dos ejes: es `KapiCluster` con `justify` y `align` en `center` y sin salto de línea. `fullScreen` ocupa la ventana entera, para una página suelta como el ingreso.
- **`KapiCluster`** — Fila horizontal que envuelve (flex row wrap). `as` dibuja otro contenedor (`"ul"`, `"nav"`, `"footer"`…). `minHeight` (px o largo CSS) le da piso a la fila y sus hijos quedan centrados en él. Con `justify="between"` y `wrap={false}` es un renglón título/detalle: el detalle mide su contenido hasta la mitad del renglón (corto, no se parte) y el título toma el resto.
- **`KapiCol`** — Columna de un `KapiGrid` con `columns`: `span`, `offset` y `order` por breakpoint, resueltos por custom properties.
- **`KapiContextSlot`** — Panel contextual plegable, OPCIONAL en el shell: en escritorio colapsa su ancho y en celular pasa a hoja (se cierra con el fondo, el botón de plegar o Escape). Funciona con o sin rail. `wrapLabels` pasa a dos líneas el texto largo de todos sus `KapiPanelItem`.
- **`KapiCollapse`** — Pliega y despliega contenido con una animación de alto, sin cabecera ni disparador propios (ésos ya los tiene tu pantalla). El contenido **no se desmonta**, así que un formulario a medio llenar no pierde lo escrito; cerrado queda `inert`, fuera del teclado y de los lectores. Para uno con cabecera va `KapiAccordion`; para el panel lateral, `KapiCollapsiblePanel`.
- **`KapiDivider`** — Separador horizontal (opcionalmente con texto) o vertical. Con `dashed`, la línea puntea: sirve para separar grupos DENTRO de una tarjeta, donde la sólida ya separa las tarjetas entre sí.
- **`KapiGrid`** — Grilla responsive: columnas fijas (`cols`), fluidas por ancho mínimo (`min`) o por columnas con `span` por breakpoint (`columns` + `KapiCol`). Con `cols` (sin `responsive`) o `columns` de 2 a 4, **bajo 576px de ancho de la grilla cada hijo ocupa la fila entera** (`stackOnNarrow`, encendido por defecto desde la 2.20.0): un formulario en dos columnas pasa a una en un teléfono o una caja angosta en vez de recortar sus selects. Mide la grilla, no la ventana; un `KapiCol` conserva sus `span`; `stackOnNarrow={false}` mantiene las columnas. Con `cols` + `responsive` pone hasta `cols` columnas y menos cuando cada una quedaría por debajo de `--kapi-grid-col-min` (20rem): una grilla de 530px con `cols={2}` va en una columna en vez de apretar dos tarjetas de 260px. **`rowGap` y `columnGap`** (2.41.0, también en `KapiCluster`) separan los ejes cuando no significan lo mismo —filas apretadas, columnas con aire—: pisan a `gap` sólo en su eje y sin ellas nada cambia.
- **`KapiMasonry`** — Masonry: tarjetas de alto distinto que se acomodan en columnas sin dejar huecos verticales, con el orden del DOM igual al orden…
- **`KapiNotificationBell`** — Campana de notificaciones: botón con badge de no leídas que abre un panel no modal (`role="dialog"`) portaleado a `.kapi` y pos…
- **`KapiNotificationList`** — Bandeja de notificaciones a página completa: el ítem de la campana por día, con selección múltiple, «Cargar más» y los estados vacío, cargando y error con reintento. Ver «Bandeja de notificaciones».
- **`KapiPageHeader`** — Cabecera de página que colapsa a barra sticky compacta al hacer scroll. `back` dibuja la flecha de volver alineada con el título y `leading` algo antes del título (un avatar). Las `actions` van en una sola fila: las que no entran (las primeras; la principal va al final) pasan a un menú ⋯ («Más acciones», `labels.moreActions`), y en un teléfono queda sólo la última y el ⋯ (2.22.0). `variant="plain"` es la misma disposición sin la banda (sin fondo, borde ni relleno lateral), para una cabecera dentro de una hoja o tarjeta; arranca sin `sticky` ni `collapseOnScroll`.
- **`KapiPanelDivider`** — Separador del panel.
- **`KapiPanelHint`** — Texto de ayuda al pie del panel.
- **`KapiPanelItem`** — Ítem de navegación del panel contextual.
- **`KapiProductCard`** — Tile de producto o app sobre `KapiCard`: logo, ícono o inicial, nombre, insignias, acciones y acción principal estirada; el nombre accesible es sólo el del producto; `logoOnly` o `hideName` lo ocultan a la vista cuando el logo ya lo trae escrito, sin tocar la acción. **`KapiProductCardSkeleton`** es la misma tarjeta en silueta mientras cargan las apps.
- **`KapiPanelLabel`** — Etiqueta de sección dentro del panel (mayúsculas chicas).
- **`KapiPanelList`** — Lista vertical de ítems del panel.
- **`KapiPanelSearch`** — Buscador del panel contextual, con la misma caja que el de `KapiContextSections`. Su nombre accesible sale del `placeholder`.
- **`KapiRail`** — Rail de navegación (Nav A): ícono + nombre debajo.
- **`KapiRailAccount`** — Disparador de la cuenta en el `footer` de `KapiRail`: avatar con iniciales + «Cuenta», con el estilo de los ítems del rail.
- **`KapiRoot`** — Raíz mínima para embeber componentes en una página que ya existe (una isla en un sitio hecho con otra cosa, un formulario dentr…
- **`KapiScrollArea`** — Contenedor que scrollea en un eje y desvanece sólo el borde con más contenido (`mask-image`, sin chevrons).
- **`KapiShell`** — Marco de la app.
- **`KapiSplit`** — Columna lateral de ancho acotado (`side`, `sideWidth="narrow" | "normal" | "wide"`; `mainWidth="reading"` acota el contenido a la medida de lectura, al inicio o al final con `sidePosition`) y contenido fluido, alineados arriba; se apila cuando su CONTENEDOR baja de `collapseBelow` (container query). Sin `side`, el contenido ocupa todo el ancho. Con `stickySide` el lado queda a la vista mientras scrollea el contenido, con el alto visible del contenedor que scrollea, y trae a la vista su ítem actual (`aria-current` o `aria-selected`) cuando cambia.
- **`KapiStack`** — Pila vertical (flex column). `as` dibuja otro contenedor: `as="ul"` es una lista con el espaciado de la pila. `minHeight` reserva un alto mínimo (gana sobre el `min-height: 0` de `fill`).
- **`KapiThemeScript`** — Aplica el tema y el movimiento guardados a la raíz `.kapi` ANTES de pintar, en apps con SSR (Next.js, Remix).
- **`KapiSplitFallback`** — Lo que se muestra dentro del contenido de un `KapiSplit` cuando la columna lateral se apiló (el botón «Filtros» que la abre).
- **`KapiToolbar`** — Fila de controles (`role="toolbar"`); con `floating`, una píldora encima de lo que controla; con `sticky`, queda fija arriba al scrollear.
- **`KapiToolbarSeparator`** — Línea vertical entre grupos de una `KapiToolbar`.
- **`KapiVisible`** — Muestra u oculta algo según el ancho (`below`/`above` un breakpoint) o en papel (`print="only"`/`"hide"`), sin CSS en la app.

### Contenido (32)

- **`KapiActionList`** — Lista de acciones agrupada (las opciones de una ficha, una pantalla de ajustes): `groups` con un título y una superficie con borde por grupo (o `items`, una sola superficie); cada fila es un botón entero con ícono en recuadro suave, título, bajada, un estado opcional (`tag`) y chevrón, y `onSelect(id)`. `searchable` suma un buscador que filtra por título y bajada sin distinguir acentos ni mayúsculas. Ver «Lista de acciones: `KapiActionList`».
- **`KapiAnchor`** — Link de texto con `render` para el `<Link>` del router, `newTab` con el aviso del locale y `underline` (`"hover"`, el default: sólo al pasar el mouse; `"always"`; `"never"`, ni al pasar); hereda tamaño y peso del párrafo.
- **`KapiAnnotation`** — Término anotado: texto resaltado que revela info al hover/foco y, opcionalmente, es clickeable.
- **`KapiAvatar`** — Avatar circular: imagen, ícono o iniciales (en ese orden) sobre el color subtle del rol.
- **`KapiAvatarGroup`** — Overlapping avatars capped at `max`, with a trailing "+N" tile.
- **`KapiBadge`** — Pastilla de estado/etiqueta, con los tokens semánticos por rol. `variant="plain"` (sin pastilla: el tono sólo en el `dot` o en el `icon`) es un estado en línea con su etiqueta: `<KapiBadge variant="plain" tone="success" dot>Vigente</KapiBadge>`. `pulse` hace latir el punto de algo que está pasando ahora: `<KapiBadge tone="success" dot pulse>En curso</KapiBadge>`.
- **`KapiCallout`** — Nota destacada de un documento (`info`, `success`, `warning`, `danger`): borde de acento, fondo suave del tono, ícono y título opcionales. Es `role="note"`, contenido estático que no se anuncia; para estado de la app va `KapiAlert`.
- **`KapiCodeBlock`** — Bloque de código con botón de copiar. `size="sm"` compacta la barra. **Lo que se copia es `code`, no lo que se ve**: el resaltado lo inyecta la app por `children` (un highlighter adentro sería una dependencia) y el portapapeles recibe igual el texto limpio. Las clases de Prism y highlight.js toman solas la paleta `--kapi-code-*` de `@kapiuara/tokens` (AA en los dos temas); con un resaltador propio, que emita esas mismas clases (`<span class="token keyword">`, `token string`, `token number`, `token comment`, `token function`, `token class-name`, `token property`, `token punctuation`, `token variable`; también `attr-value`, `regex`, `atrule`, `symbol`, `namespace`, `entity` y sus pares de highlight.js) y no hace falta CSS. En un documento (`prose.css`), los bloques de código del Markdown se dibujan con `KapiCodeBlock` (el renderizador de la app mapea `pre > code` a `<KapiCodeBlock code={texto}>{resaltado}</KapiCodeBlock>`) y así toman la paleta, la barra y el copiar. El `<pre>` es enfocable, para scrollear una línea larga con el teclado.
- **`KapiComment`** — Un comentario de un hilo: avatar, autor, fecha relativa, cuerpo, acciones y respuestas anidadas.
- **`KapiCommentComposer`** — Compositor de comentarios: textarea que crece con el texto + botón de envío.
- **`KapiDescriptionList`** — Lista de pares etiqueta/valor (`<dl>`), en una o varias columnas.
- **`KapiDiff`** — Diferencias entre dos textos, lado a lado o unificadas, con un **Myers propio** y sin dependencias. Muestra 3 líneas de contexto y resume el resto; `context={Infinity}` muestra todo.
- **`KapiMailPreview`** — Vista previa de un correo: asunto, remitente y el HTML aislado, en ancho de escritorio o de celular, claro u oscuro, con su versión en texto. Ver «Vista previa de un correo».
- **`KapiVersionHistory`** — Historial de versiones: quién, cuándo y qué cambió, con ver, comparar dos y restaurar con confirmación. Ver «Historial de versiones».
- **`KapiFileItem`** — Una fila de adjunto: ícono según el tipo, nombre, metadatos (detalles · tamaño · fecha), estado y acciones.
- **`KapiFileList`** — Lista de adjuntos (`<ul>` sin viñetas, filas separadas por una línea).
- **`KapiFileViewer`** — Visor de archivos: PDF (`<object>`, con aviso y descarga si el navegador no tiene visor, p.
- **`KapiHighlight`** — Resalta las apariciones de una consulta con `<mark>`, que un lector de pantalla puede anunciar. La consulta se compara **literalmente, nunca como regex**: en una caja de búsqueda se escribe `(` todo el tiempo. Ignora mayúsculas y **tildes** por defecto («tramite» marca «Trámite»; `accentSensitive` las vuelve a exigir) y con `words` marca cada palabra de la consulta por separado, en cualquier orden. Un `<mark>` suelto de la app (coincidencias que marca a mano, sin `KapiHighlight`) se ve igual, sin CSS propio.
- **`KapiIconTile`** — Rounded square holding an icon.
- **`KapiList`** — Lista simple (`<ul>`/`<ol>`) sin viñetas ni relleno; con `divided`, filas con relleno y una línea `--kapi-border` entre ellas. `marker="disc"` (o `"decimal"` con `as="ol"`) dibuja la viñeta con su sangría. Con `divided`, `density` da el alto de las filas con nombre: `relaxed` 12px arriba y abajo (una fila con avatar y dos renglones), `compact` 4px, `none` sin relleno; sin `density`, 8px.
- **`KapiStat`** — Tarjeta de KPI.
- **`KapiTag`** — Chip de etiqueta (filtros, categorías).
- **`KapiText`** — Texto con tamaño de la escala `--kapi-fs-*`, `tone`, `muted`, `weight`, `align` y `truncate` por props con nombre (sin atajos de CSS); hereda del contexto lo que no se pide. `break="all"` parte una URL o un hash en cualquier carácter (en una celda de tabla, donde `overflow-wrap` no baja el ancho mínimo); `break="word"` sólo la palabra que no entra. `mono` lo pasa a la familia monoespaciada sin el fondo ni el recuadro de `as="code"` (una cita normativa, un hash). `keepLineBreaks` respeta los saltos de línea del texto (`white-space: pre-line`), para un texto publicado con sus renglones. `leading` toma el interlineado de la escala `--kapi-lh-*`: `tight`, `normal`, `relaxed` o `loose` (1.8, la lectura larga de un texto normativo).
- **`KapiTimeline`** — Línea de tiempo vertical (historial). Si la lista puede cambiar por arriba, pasale `id` a cada ítem: así no se vuelven a crear los que ya estaban.
- **`KapiTitle`** — Encabezado `h1`–`h6` con el tamaño visual (`size`) separado del nivel (`level`), para no romper la estructura que leen los lectores de pantalla. `as` (`"p"`, `"div"`, `"span"`, `"legend"`) da el aspecto de título a algo que no es un encabezado. `size="5xl"` (36px, `--kapi-fs-5xl`) es el tamaño de exhibición de una portada; ningún nivel lo trae por defecto.
- **`KapiTruncate`** — Texto de una línea con ellipsis que muestra el texto completo en un tooltip **sólo si de verdad quedó cortado**: sin esa condic…
- **`KapiVisuallyHidden`** — Texto que sólo recibe quien usa un lector de pantalla. No es esconderlo: `display: none` y `visibility: hidden` lo sacan también del árbol de accesibilidad, así que nadie lo recibe; esto lo recorta a un píxel y lo deja en el árbol. Para lo contrario —decoración que el lector NO debe anunciar— va `aria-hidden`, no esto.
- **`KapiFlowFrame`** — Marco para un diagrama de React Flow con los tokens (fondo, asas, controles); la librería no depende de React Flow.
- **`KapiFlowNode`** — Nodo de un diagrama: tarjeta chica con franja del color del estado, título y subtítulo.
- **`KapiFlowEdgeLabel`** — Etiqueta de una arista de React Flow: una píldora centrada en el punto que calcula la arista.
- **`KapiHeadingAnchor`** — El «#» que enlaza a un encabezado, con nombre accesible.
- **`KapiImageFrame`** — Una imagen entera en un marco de medida fija con borde y fondo de tarjeta (vista previa de un logo o una miniatura).
- **`KapiPdfPage`** — Una página de un visor de PDF: el `<canvas>` donde dibuja pdf.js y su capa de texto seleccionable.
- **`KapiPerson`** — Una persona en una celda o una lista: avatar con iniciales (propias con `initials`), nombre y un detalle en gris.

### Avisos (15)

- **`KapiAlert`** — Banner inline (neutral / info / success / warning / danger) para formularios, modales y pantallas. `neutral` es una nota que no es una novedad. `action` va en su caja (`.kapi-alert__action`) al lado del texto, y baja bajo el texto en un aviso de menos de 480px de ancho.
- **`KapiErrorSummary`** — Resumen de errores al intentar avanzar en un formulario o un paso: un `alert` con un enlace por error que lleva el foco al campo (o al primer control de su grupo). Toma el foco al aparecer, así el lector de pantalla lo lee; sin errores no dibuja nada.
- **`KapiPushNotice`** — Estado de las notificaciones push en este navegador (sin activar, activadas, bloqueadas con cómo desbloquearlas y no compatibles), con su acción, el progreso y el error. Recibe el estado: nunca pide el permiso. Ver «Notificaciones push».
- **`KapiSaveStatus`** — Estado del guardado automático de un borrador: guardando, guardado (con el tiempo relativo), error con «Reintentar» y sin conexión. Es una región `status` con ícono y texto, y no toma el foco.
- **`KapiBrandLoader`** — Espera con la marca: el logo respirando sobre la banda de marca o sin fondo, a pantalla completa o con un alto mínimo. Es un `role="status"`.
- **`KapiBulkBar`** — Barra sticky de acciones masivas: a la izquierda el conteo, después las acciones que pase el consumidor y un botón "Limpiar" (g…
- **`KapiCountdown`** — Live countdown chip: ticks every second and changes color as the deadline approaches.
- **`KapiEmpty`** — Estado vacío: ícono, título, descripción y acción opcionales, centrados. Con `tone="danger"` y `onRetry` es el **error con reintento** de una lista o una sección que no cargó (se anuncia como `alert`, dibuja «Reintentar» y `retrying` lo deja ocupado sin perder el foco): no hace falta armarlo con un `KapiAlert` y un botón.
- **`KapiFab`** — Botón flotante: único o speed-dial; arrastrable con clamp al viewport; cierra al click afuera / Escape.
- **`KapiOfflineBanner`** — Barra flotante y discreta que avisa cuando se pierde la conexión (eventos `online`/`offline` vía `useOnlineStatus`).
- **`KapiProgress`** — Progreso lineal (por defecto) o circular (`variant="circle"`) sobre tokens semánticos. Su texto sale de `formatPercent(valor)` (también en `@kapiuara/ui/logic`): sin opciones, entero y pegado (`94%`), como siempre; con opciones (2.25.0) lo arma `Intl.NumberFormat` con `style: "percent"`: `formatPercent(93.94, { maximumFractionDigits: 1 })` da `93,9 %` (locale `"es"` por defecto, con espacio duro), y `locale` / `minimumFractionDigits` ajustan el resto. El espacio antes del signo lo decide el CLDR de cada locale.
- **`KapiRangeBar`** — Rangos sobre una misma pista (jornada, reserva, turno): segmentos `soft`/`solid`/`open` con tono; **`KapiRangeLegend`** y **`KapiRangeAxis`** dibujan la leyenda y las marcas del eje para la cabecera de una columna.
- **`KapiFormSkeleton`** — El lugar de un formulario que está cargando: una etiqueta y un control por campo (`fields`, `cols`).
- **`KapiSkeleton`** — Placeholder con shimmer (quieto con movimiento reducido): `{cargando ? <KapiSkeleton width="60%" height={16} /> : <Contenido />}`. Con `inline` va en el lugar de un texto sin cambiar el alto del renglón. `KapiStat`, `KapiDescriptionList` y `KapiPagination` tienen su propio `loading`.
- **`KapiSpinner`** — Indicador de carga en línea: el disco solo, con `role="status"` y nombre accesible, entre la clase suelta `.kapi-spinner` y el overlay `KapiLoading`.
- **`KapiToastContainer`** — Montalo una vez en la app: apila los toasts (nunca se enciman) en `.kapi`.
- **`KapiTour`** — Tour guiado genérico: spotlight + popover, recalcula en resize/scroll, Escape cierra.
- **`KapiUnsavedBar`** — Barra sticky de "cambios sin guardar": a la izquierda el conteo, a la derecha Descartar (ghost) y Guardar (primary).

### Chat (6)

- **`KapiChatDivider`** — Separador de un hilo de chat: una línea con el texto centrado en una cápsula (día o "no leídos").
- **`KapiChatList`** — Lista de conversaciones de dos líneas (nombre y hora arriba; preview y no leídos abajo) con avatar.
- **`KapiChatThread`** — Hilo de chat que scrollea: sigue al fondo cuando entra contenido (salvo que el usuario haya subido a leer), baja siempre al cam…
- **`KapiComposer`** — Campo de escritura de un chat: una barra al pie del hilo con una superficie (textarea que crece y acciones a los lados) y, afue…
- **`KapiMessageBubble`** — Burbuja de un mensaje de chat: entrante o saliente, agrupable en corridas, con hora, estado, cita y adjunto.
- **`KapiTypingIndicator`** — Aviso de "está escribiendo…": tres puntos que laten y el texto.

### Locale (1)

- **`KapiLocaleProvider`** — Un solo lugar para localizar o pisar el copy del DS.

### portalRoot.tsx (1)

- **`KapiPortalRootProvider`** — Fija la raíz de portales de los overlays sin ancla de su subárbol (iframes y shadow DOM).

## Primitivas de layout: tres huecos conocidos

Medidos sobre el CSS del demo el 2026-11-27, contando sólo reglas de **layout puro** (sin padding,
fondo ni borde: ésas no son trabajo de una primitiva). Son los casos donde hoy hay que escribir CSS
a mano aunque el resto de la pantalla use primitivas. Están acá, y no en un issue, porque si estás
componiendo una pantalla los vas a encontrar.

| Hueco                                  | Reglas que lo piden | Hoy se resuelve                                               |
| -------------------------------------- | ------------------- | ------------------------------------------------------------- |
| **`KapiGrid` no tiene `align`**        | 7                   | Una clase propia con `align-items`, o `style`                 |
| **Ninguna primitiva es `inline-flex`** | 3                   | Una clase propia; `KapiCluster` es `display: flex`, de bloque |
| **`fill` existe sólo en `KapiStack`**  | 2                   | `flex: 1; min-height: 0` a mano sobre un cluster o una grilla |

Un poco más de cada uno:

- **`align` en `KapiGrid`.** Las celdas de una grilla se estiran por default (`align-items: stretch`).
  Cuando la fila mezcla alturas —un ícono al lado de dos líneas de texto— hace falta `center`, y la
  prop no existe. `KapiStack` y `KapiCluster` sí la tienen, así que la asimetría sorprende.
- **Un cluster en línea.** `KapiCluster` es `display: flex`, o sea de bloque: ocupa el ancho y corta
  la línea. Para un grupo que tiene que fluir DENTRO de un párrafo o de una celda —un valor con su
  ícono, una nota con su chip— hace falta `inline-flex`, y entonces la primitiva no sirve.
- **`fill` fuera de `KapiStack`.** `KapiStack fill` emite `flex: 1; min-height: 0`, que es lo que
  deja que un hijo crezca y scrollee adentro. Un `KapiCluster` o un `KapiGrid` que tiene que hacer
  lo mismo dentro de una columna flex no puede pedirlo.

Ninguno es urgente: los tres se tapan con una clase de una línea. Se anotan porque **el demo los
tapó así 12 veces**, y una librería cuyo consumidor escribe la misma clase doce veces tiene un
hueco, no un caso particular.

## Mostrar u ocultar según el ancho: `KapiVisible`

```tsx
<KapiVisible from="md"><BarraDeBusqueda /></KapiVisible>
<KapiVisible below="lg" as="span">Buscar</KapiVisible>
```

- `from` muestra desde ese ancho de VENTANA (inclusive) y `below` sólo por debajo; se combinan. Umbrales de
  `DEFAULT_BREAKPOINTS`: `sm` 576 · `md` 768 · `lg` 992 · `xl` 1200 · `xxl` 1400.
- Es CSS: sale bien del servidor y no parpadea al hidratar. El envoltorio no arma caja (`display: contents`).
- Oculto es `display: none`, así que tampoco se lee. Para decidir en JS, `useMediaQuery`.

### En papel: `print`, `.kapi-printonly`, `.kapi-noprint` y `KapiTabPanel printTitle`

```tsx
<KapiVisible print="only">Copia impresa de {url}, {fecha}</KapiVisible>
<KapiVisible print="hide"><KapiTabs … /></KapiVisible>
<KapiTabPanel idBase="t" tabId="baja" active={false} printTitle="Baja">…</KapiTabPanel>
```

- `print="only"` se ve sólo al imprimir y `print="hide"` no se imprime. Son las clases `.kapi-printonly` y
  `.kapi-noprint`, que sirven sueltas (en el HTML de un Markdown).
- `KapiTabPanel printTitle` imprime el panel aunque no esté activo, encabezado por ese título, que sólo se ve
  en papel: en una hoja no hay pestañas para hacer clic.
- La raíz trae un `@page` con márgenes de 18 × 16 mm; una app que quiera otros escribe el suyo.

## Tile de producto sólo con el logo (`KapiProductCard logoOnly`)

Cuando el `logo` ya trae el nombre escrito, `logoOnly` deja sólo el área de medios: el nombre no se repite a la
vista (sigue nombrando la acción para lectores de pantalla), `meta` y `description` no se dibujan y las
`actions` flotan en la esquina de abajo del medio.

```tsx
<KapiProductCard name="Agenda" logo={logoAgenda} href="/agenda" logoOnly actions={<KapiIconButton … />} />
```

## Una persona en una celda: `KapiPerson`

Avatar, nombre y una línea de detalle (correo, cargo), para la celda de una tabla o una lista. El avatar es
decorativo (el nombre ya está al lado) y el texto parte en cualquier punto en vez de ensanchar la columna.

```tsx
<KapiPerson name="Ana Pérez" detail="ana.perez@example.org" />
```

## Lo que se usa SIN componentes

La librería no es sólo componentes: exporta **lógica pura y hooks** que un front reescribe en cada
proyecto y que no cambian con el tiempo.

Esta lista existe porque estaban publicados y nadie lo sabía: quedaban sueltos entre más de
doscientos nombres de un inventario que se lee como catálogo de componentes.

### `@kapiuara/ui/logic`: sin React en el medio

```ts
import { isValidCuit, formatCurrency, diffLines } from "@kapiuara/ui/logic";
```

Esta entrada **no necesita React ni ninguna otra dependencia**. Sirve en un script de Node, en un
backend, en un worker o en la suite de tests de una app que no es de React: la parte pública sin
React, y el árbol completo de lo que alcanza no tiene un solo paquete externo.

Acá había una cuenta a mano («90 exports en 41 módulos») y decía 90 cuando eran 108, en 41 cuando
eran 67. Es el mismo error que ya se corrigió en el CHANGELOG con la lista de versiones: un número
mantenido a mano al lado de una fuente que se mantiene sola sólo puede mentir. **El `pnpm build` lo
dice en cada corrida** (`Node carga dist/logic.js (N exports, M módulos, sin React)`), que es la
medición de verdad porque la hace sobre `dist`, que es lo que importa el consumidor.

No es una promesa de la documentación: `src/logic.ts` se **genera** desde el grafo de imports
(`node scripts/gen-logic-entry.mjs`) y hay dos gates. Uno sobre el fuente, en `pnpm check`, que
exige que ningún módulo exportado llegue a React por ningún camino y que el archivo esté al día con
el grafo. Otro sobre lo **emitido**, en el build, porque entre el fuente y `dist` está el bundler y
lo que el consumidor importa es `dist`.

Lo que necesita React —todo lo que empieza con `use` y todo componente— sale del paquete normal
(`@kapiuara/ui`), y es la misma función: no hay dos copias.

### Estado de la app: `useDisclosure`, `useDebouncedValue`, `useElementSize`

Tres cosas que cada pantalla venía escribiendo a mano, con el detalle que a mano se olvida.

```tsx
// Lo que se abre y se cierra. Los handlers NO cambian de identidad entre renders (van como prop a
// componentes memoizados y como dependencia de efectos), y onOpen/onClose avisan sólo cuando el
// estado cambia de verdad, así que registrar aperturas no cuenta de más.
const [abierto, { open, close, toggle }] = useDisclosure(false, { onOpen: registrar });

// Demorar un valor: el último que se quedó quieto. Cada cambio reinicia la espera, así que tipear
// rápido publica UNA vez. `cancel` corta la espera pendiente; desmontar también.
const [buscado, cancel] = useDebouncedValue(texto, 300);
const [primero] = useDebouncedValue(texto, 300, { leading: true }); // reacciona al primer tecleo

// Medir un elemento, no la ventana: un `resize` de ventana no se entera cuando el que cambió fue
// un panel lateral. No vuelve a renderizar si el tamaño no cambió (el observador avisa también
// cuando el elemento sólo se movió) y desconecta al desmontar.
const { ref, width, height } = useElementSize<HTMLDivElement>();
```

`KapiSelect` con `loadOptions`, `KapiAutocomplete` y `KapiFacetedSearch` **ya traen su propio
debounce** (`useAsyncLoader`, que además descarta los pedidos que quedaron viejos):
`useDebouncedValue` es para el estado del lado de la app, no para re-implementar aquello.

### Identidad y documentos

- **`isValidCuit(raw)`** / **`cuitCheckDigit(first10)`** — validación real del CUIT con su dígito
  verificador. La regla no cambió nunca y cada front la reescribe.
- **`formatCuit(raw)`** / **`formatDni(raw)`** — formato mientras se escribe.

### Dinero y números

- **`parseCurrency(text)`** / **`formatCurrency(value)`** — el ida y vuelta entre lo que se tipea y
  el número.
- **`formatCount(n, locale)`** — separadores de miles del locale, con el criterio del DS (desde
  cinco cifras).

### Fechas y archivos

- **`formatRelativeTime(date, now?)`** / **`formatDate(date)`** / **`isoDateTime(date)`** — el `now?`
  existe para que los tests y las capturas sean deterministas.
- **`formatFileSize(bytes)`** — tamaño legible.

### Datos asíncronos

Estos dos son hooks, así que salen de `@kapiuara/ui`, no de `/logic`.

- **`useAsyncResource(fetcher, deps, options?)`** — carga con `AbortSignal` donde **sólo el pedido
  vigente escribe**. Si cambiás de id y la respuesta vieja llega después que la nueva, un
  `useEffect` a mano deja el dato equivocado; acá no.
- **`useAsyncTasks()`** — varias tareas en vuelo por clave, cada una con su señal.

### Color y contraste

- **`contrastRatio(a, b)`** / **`checkThemeContrast(tokens, opts?)`** / **`checkToneFamilyContrast()`**
  — miden WCAG sobre un mapa de tokens ya resuelto, sin abrir un navegador. Sirven en la suite de
  la app, no sólo en la de la librería: `checkThemeContrast({ ...tokensDark, "--kapi-bg": "<el tuyo>" })`
  mide contra el fondo del host.

### Entorno del DOM

- **`onViewportChange(fn, opts?)`** — un solo juego de listeners de scroll/resize por ventana, con
  un recálculo por frame. Es lo que evita cuarenta observers en una página con cuarenta títulos.

Los helpers del documento dueño (`docOf`, `winOf`, `computedStyleOf`) **no se exportan a propósito**:
son la plomería que los componentes usan para andar dentro de un iframe o un shadow root, y
exponerlos invitaría a reimplementar por fuera lo que el DS ya hace por dentro.

## Referencia de props

El playground trae una vista **Fundamentos → Referencia de props** (`#/fundamentos/props/KapiButton`): elige un
componente y ves la tabla de sus props (nombre, tipo, si es requerida, valor por defecto y descripción) más un
resumen de los atributos nativos que pasa al elemento.

La tabla se genera desde el código TypeScript en cada `pnpm dev` / `pnpm build:demo` (`scripts/propsDoc.mjs`,
servido como módulo virtual `virtual:kapi-props-doc` por `scripts/vitePropsDoc.mjs`); no hay nada generado en
el repo, así que no se desactualiza. **La fuente es el JSDoc de cada prop** en el tipo `XxxProps`:

```ts
export type KapiFooProps = {
  /** Escala del control. */
  size?: "sm" | "md" | "lg";
  /**
   * Cuántos ítems se muestran antes de "Ver más".
   * @default 5
   */
  limit?: number;
  /** Versión compacta. */
  compact?: boolean;
};
```

- El valor por defecto sale de `@default` o, si no hay, del default en la desestructuración del componente.
- Las props que vienen de `HTMLAttributes` y compañía no se listan una por una: se resumen en una línea.
- El JSDoc tiene que ir en un tipo de varias líneas: TypeScript no asocia el comentario a miembros de un tipo
  escrito en una sola línea (`{ /** … */ a: string }`).

## Estilar por partes (`data-slot` y `classNames`)

Antes, lo único que se podía retocar de un componente era su raíz (`className`/`style`). Para pintar
distinto el encabezado de una `KapiCard` o la barra de herramientas de una `KapiTable` había que apuntar a
clases internas (`.kapi-panelcard__head`) que no eran contrato. Esto lo reemplaza por un contrato: cada
**parte** declarada tiene tres caras estables.

1. **`data-slot="<componente>-<parte>"`** en el DOM (la raíz es sólo `data-slot="<componente>"`). Funciona
   desde una hoja de estilos normal, sin API de React.
2. **`classNames={{ <parte>: "mi-clase" }}`** en el componente: para CSS modules, Tailwind o la
   traducción de `classNames` de Mantine. Se **suma** a las clases propias, nunca las reemplaza.
3. La **clase interna** de la parte (`kapi-panelcard__head`), mientras figure en `KAPI_SLOTS`.

```css
/* Sólo CSS: ninguna prop. `.kapi` + tu clase de ámbito da especificidad (0,3,0): gana sin depender del
   orden en que cargan las hojas (el CSS de la librería vive bajo `.kapi`). */
.kapi .mi-app [data-slot="card-header"] {
  text-transform: uppercase;
}
.kapi .mi-app [data-slot="table-toolbar"] {
  background: var(--kapi-primary-soft);
}
.kapi .mi-app [data-slot="select-option"][aria-selected="true"] {
  font-weight: 800;
}
```

```tsx
<KapiCard classNames={{ header: "text-sm uppercase", footer: "justify-start" }} title="Ficha" />
<KapiTable columns={cols} rows={rows} classNames={{ toolbar: "mi-barra", table: "mi-tabla" }} />
```

El catálogo completo (componente → partes → clase) es `KAPI_SLOTS`, exportado, y los tipos son
`KapiClassNames<"card">` o el alias por componente (`KapiCardClassNames`…). Una parte mal escrita es un
error de compilación. El demo «Personalizar por partes» muestra el mismo componente con tres identidades.

**Cubiertos hoy: los 98 componentes con partes retocables**, entre ellos `KapiCard`, `KapiModal`, `KapiTable`, `KapiSelect`,
`KapiTree`, `KapiTabs`, `KapiAccordion`, `KapiSteps`, `KapiWizard`, `KapiInput`, `KapiButton`,
`KapiSegmented`, `KapiFileUpload`, `KapiChecklist`, `KapiShell`, `KapiRail` y `KapiPageHeader`. **La lista de verdad no está acá: es
`KAPI_SLOTS`**, que se exporta y lleva componente → parte → clase. Una lista a mano en un README se
queda vieja sin que nada lo note; el catálogo no puede, porque `slotCoverage.test.ts` lo fija nombre por
nombre.

**Ya no queda ningún bloque sin declarar**: `PENDING_BLOCKS` en `slotCoverage.test.ts` está vacío, y el
gate lo mantiene así —esa lista sólo puede achicarse, nunca crecer—. Si agregás un componente con partes
retocables, el gate te va a pedir su tabla antes de dejarte mergear.

Lo que sí hay son dos listas de excepciones, cada entrada con su motivo escrito: `NOT_A_SLOT` para
elementos que no son una parte que alguien quiera retocar (envoltorios estructurales, texto sólo para
lectores de pantalla, clases vestigiales que ningún CSS estiliza, y elementos que ya llevan el
`data-slot` de otro componente), y `DEFERRED_ELEMENTS` para los pocos que esperan un arreglo aparte.
Las dos también sólo pueden achicarse.

**Qué cuenta como cambio de API.** Quitar o renombrar una parte, o cambiar su clase interna, es un
breaking change: `slotCoverage.test.ts` fija `KAPI_SLOTS` nombre por nombre y no se conserva el nombre
viejo. Agregar una parte
es un cambio menor y va al CHANGELOG. `className` y `style` siguen siendo de la raíz.

**Contra la cascada.** El mecanismo sólo agrega clases y atributos: no escribe estilos en línea, así que
cualquier regla tuya puede pisar a la librería. Lo que no hace es ganar solo: una clase suelta
(`.mi-header`, 0,1,0) pierde contra `.kapi .kapi-card__body` (0,2,0). Prefijá con `.kapi` y tu clase de
ámbito, o cargá tu hoja después. Con la entrada `styles.layered.css` tus reglas sin capa ganan siempre.

## Ganchos `data-*` para estilar

Algunos componentes exponen su estado en un atributo `data-*` del elemento, para que puedas
estilarlo sin depender de una clase interna ni de un `:has()` frágil.

**Estos son estables** y podés targetearlos:

| Atributo       | Dónde                                         | Valores                                        |
| -------------- | --------------------------------------------- | ---------------------------------------------- |
| `data-state`   | `KapiOffcanvas`, `KapiCountdown`              | `open` / `closed`; el countdown usa su tramo   |
| `data-side`    | `KapiPopover`, `KapiTooltip`, `KapiOffcanvas` | el lado resuelto después del flip              |
| `data-closing` | `KapiModal`, `KapiPopover`, `KapiOffcanvas`   | presente mientras corre la animación de salida |
| `data-variant` | `KapiChatDivider`                             | `day` / `unread`                               |
| `data-tone`    | `KapiSegmented` (ítems)                       | un `KapiTone`                                  |
| `data-motion`  | la raíz `.kapi`                               | `reduced` con el switch de movimiento          |

```css
/* El popover, con el triángulo del lado que le tocó */
.mi-popover[data-side="top"] {
  --flecha: rotate(180deg);
}

/* Nada se anima mientras sale, si vos ya lo manejás */
.mi-modal[data-closing] {
  transition: none;
}
```

Mientras sale, el overlay (`KapiModal`, `KapiConfirm`, `KapiSplitModal`, `KapiOffcanvas`, `KapiPopover`) dibuja lo
último que mostró abierto: si al cerrar limpiás lo que mostraba (`{item && …}`, `title={item?.nombre}`), la
salida no se vacía en pleno fade.

**Todo lo demás que veas en el DOM es interno.** `data-col`, `data-vindex`, `data-cmd-id`,
`data-kapisel-index` y compañía los usa el propio JS del componente para encontrarse a sí mismo, y
pueden cambiar de nombre o desaparecer sin que eso sea un cambio que rompe. Si necesitás uno que no
está en la tabla, es mejor pedirlo que atarse a él.

La razón de no listarlos todos: un contrato que congela cada atributo del DOM congela también la
implementación, y después no se puede mover nada. La tabla crece cuando algo lo amerita, no por
defecto.

## Consumo de estilos

Todo el CSS (los tokens de `@kapiuara/tokens`, el shell y el CSS co-locado de cada componente:
`KapiSelect.css`, `KapiModal.css`, `KapiOffcanvas.css`, `KapiAlert.css`, `KapiTabs.css`, `KapiTable.css`,
etc.) se emite en UN solo archivo: `dist/kapi.css`, expuesto como `@kapiuara/ui/styles.css`. El build
inlinea el `@import` de los tokens, así que la app host **no** instala `@kapiuara/tokens`. Se importa
una vez en la app host:

```ts
import "@kapiuara/ui/styles.css";
import "@fontsource-variable/roboto"; // opcional: la fuente NO viene en la lib (ver "Fuente")
```

Los componentes también importan su CSS (por eso `sideEffects: ["**/*.css"]`). En `dist/` cada módulo lo
importa como `#kapi-css/<ruta>.css`, que por defecto resuelve a un módulo vacío: sin configurar nada, todo el
CSS sale de `styles.css` y nada más.

### CSS por componente (opcional)

Con la condición `kapi-css`, `#kapi-css/*` resuelve a la hoja real de cada componente y la app baja solo el CSS
de lo que importa, más una base fija (`@kapiuara/ui/base.css`: tokens, reset, gate de movimiento, primitivas y
los estilos compartidos). Medido en `gestion`: 33,9 → 24,0 kB gzip de CSS, con las mismas capturas píxel a
píxel (escritorio y celular, claro y oscuro, menús y modales abiertos). Con Vite:

```ts
// vite.config.ts
import { defaultClientConditions, defineConfig } from "vite";

export default defineConfig({
  resolve: { conditions: ["kapi-css", ...defaultClientConditions] }
  // Con rutas diferidas (`lazy`), un solo CSS con orden fijo:
  // build: { cssCodeSplit: false }
});
```

```ts
// main.tsx: la base en lugar de styles.css, y el CSS de la app después de App
import "@fontsource-variable/roboto";
import "@kapiuara/ui/base.css";
import { App } from "./app/App";
import "./app/global.css";
```

Qué cambia y por qué esas dos líneas:

- **El orden sigue al grafo de imports.** Cada hoja entra donde se importa por primera vez su componente. El CSS
  de la app va después de `App` para que sus reglas sigan ganando a igual especificidad, como con `styles.css`.
- **Rutas diferidas.** Sin `cssCodeSplit: false`, el CSS de un chunk diferido entra recién al cargarlo, después
  del resto, y una regla de igual especificidad puede cambiar de ganador según qué pantalla se abrió primero
  (pasó en la demo). Con `cssCodeSplit: false` sale un único CSS en orden fijo, sin los componentes que no se usan.
- **Solo con un bundler que descarta el CSS de los módulos que no usa.** Verificado con Vite (rolldown). esbuild
  incluye la hoja de todo módulo al que llega por el barrel aunque descarte su JS: ahí no ahorra nada.
- **Una u otra, no las dos.** Con la condición, `styles.css` duplicaría lo que ya trae cada componente.

## Embeber componentes en una página existente

`KapiShell` es el marco de una app entera: su raíz `.kapi` ocupa la ventana (`100dvh`), es una fila flex,
recorta y pinta el fondo de página. Para poner unos pocos componentes dentro de una página que ya existe (una
isla en un sitio hecho con otra cosa, un formulario dentro de un CMS) va `KapiRoot`: la misma raíz `.kapi`
(tokens, tema, fuente, `dir` y `useKapiTheme()`) sin el marco. Es un bloque normal que mide lo que su
contenido, no recorta y deja ver el fondo de la página; no trae rail, panel ni la mecánica de clic derecho.

```tsx
import { KapiButton, KapiModal, KapiRoot, KapiToastContainer } from "@kapiuara/ui";
import "@kapiuara/ui/styles.css";

<KapiRoot brandTheme={{ primary: "#0f766e" }}>
  <KapiButton tone="primary" onClick={() => setOpen(true)}>
    Inscribirme
  </KapiButton>
  <KapiModal open={open} title="Inscripción" onClose={() => setOpen(false)}>
    …
  </KapiModal>
  <KapiToastContainer />
</KapiRoot>;
```

- Acepta `className`, `style`, `id`, `ref` y el resto de los atributos de un `<div>`, más `brandTheme` y
  `storageNamespace`, que valen lo mismo que en `KapiShell`.
- **Varias raíces en una página: cada una se queda con sus overlays.** `KapiRoot` y `KapiShell` fijan su propio
  elemento como raíz de portales, así que un modal, offcanvas, confirm, paleta de comandos, carga, tour, botón
  flotante (`KapiFab`) o toast que se abre desde adentro se monta en ESA raíz, con su tema y su marca, y no en el
  primer `.kapi` del documento. Con raíces anidadas manda la más cercana, y un `KapiPortalRootProvider` tuyo
  (arriba o adentro) sigue ganando. Los overlays con ancla (popover, menús, select) ya encontraban su raíz
  desde el ancla, y `useKapiRoot()` sin ancla devuelve la misma raíz para un portal propio.
- `KapiToastContainer` y `KapiDialogHost` leen un store global: monta uno solo por página, en la raíz donde
  quieres que aparezcan. Con dos, cada toast se dibujaría en los dos.
- Una raíz `.kapi` puesta a mano (`<div className="kapi">`) sigue siendo el marco de la app y no fija nada: para
  embeber usa `KapiRoot`.

### Convivir con una app que ya tiene su diseño

Envolver una app existente en `KapiRoot` —que es lo que pide una migración gradual, con componentes de Kapi
desperdigados por muchas pantallas— toca dos cosas del host, y las dos se arreglan en la misma línea. Medido en
un front real de Mantine, con capturas y contraste:

```tsx
const MARCA = { font: "'Public Sans', system-ui, sans-serif" }; // fuera del componente: un objeto nuevo
// por render recalcula el tema entero
<KapiRoot brandTheme={MARCA} theme={esquemaDelHost}>
  <App />
</KapiRoot>;
```

- **La tipografía.** `.kapi` declara `font-family: var(--kapi-font)` y eso **hereda a toda la app**, así que sin
  hacer nada el menú y las tablas del host pasan a la fuente de Kapi. Se corrige con `brandTheme.font`, que es la
  puerta prevista. Si la identidad tiene **dos** familias —una de titulares y otra de texto, que es lo habitual—,
  la de titulares va en `brandTheme.fontHeading`: emite `--kapi-font-heading`, que leen los `h1`–`h6` de adentro
  de la raíz, incluidos los que escribe la app. Sin declararla cae en `font` y nada cambia. Si la persona eligió
  su propia fuente, la marca pierde las dos: elegir familia suele ser una decisión de accesibilidad y dejarle los
  titulares a la marca la dejaría a medias. La monoespaciada (código, teclas, `KapiText mono`, campos `mono`) va en
  `brandTheme.fontMono` y emite `--kapi-font-mono`; la elección de fuente de la persona no la quita. **No alcanza con `style`**: las variables del tema se escriben inline y ganan sobre el `style`
  que le pases (ver el JSDoc de `KapiRootProps`), así que por ahí sólo saldría con un `!important`.
- **El tamaño de texto base.** La raíz hereda el tamaño y el interlineado de la página. Para fijarlos sin CSS en
  `body`, van en el tema: `brandTheme={{ textSize: "0.9375rem", lineHeight: "1.6" }}` (con `{ light, dark }`, en
  los dos). Emiten `--kapi-text-size` y `--kapi-text-lh`; la escala de los componentes (`--kapi-fs-*`) no se
  mueve. Usá `rem` o `px`: un `em` se multiplicaría en cada raíz anidada.
- **El tema.** Si la app ya tiene su propio modo oscuro, pasale `theme` y la raíz lo sigue. Con
  `theme` puesto, el interruptor de tema pasa a ser de la app: un `setTheme()` de un componente de
  adentro guarda la preferencia pero no mueve nada, así que un botón propio parecería roto. Sin eso cada una
  decide por su lado —la librería con `localStorage` y `prefers-color-scheme`— y quedan desincronizadas: el host
  en oscuro y los componentes de Kapi en claro. **No es cosmético:** medido en Chromium sobre una pantalla real,
  el texto quedaba en **2,87:1** sobre el fondo oscuro del host, por debajo del 4,5:1 de WCAG AA, mientras la
  tinta propia del host daba 15,58:1. Con `theme` sincronizado, **7,00:1**.
- Lo que **no** hace falta tocar: el CSS de la librería no se mete con los estilos del host. Medido con capturas
  antes y después sobre tres pantallas: **0 píxeles** de diferencia al importar `styles.css`.

#### Verificar que se lee bien SOBRE TU fondo

`checkThemeContrast` mide pares de tokens de un mapa ya resuelto, así que para comprobar la tinta de Kapi
contra la superficie de tu app **le pasás tu color en lugar del suyo**. No hace falta nada nuevo:

```ts
import { checkThemeContrast } from "@kapiuara/ui";
import { tokensDark } from "@kapiuara/tokens";

// El fondo real de tu app en oscuro, en vez del de la librería.
const fallas = checkThemeContrast({ ...tokensDark, "--kapi-bg": "#0b1626", "--kapi-card": "#0b1626" });
expect(fallas).toEqual([]); // en tu suite, no en la nuestra: el fondo lo conocés vos
```

Vale la pena tenerlo como test de la app. Con el tema desincronizado —la librería en claro y el host en
oscuro— esto devuelve 21 pares por debajo de 4,5:1, el peor en **1,43:1**, y lo dice antes de que alguien
abra el navegador. El gate de contraste de esta librería mide SUS tokens contra SUS superficies, que es lo
único que puede saber: el fondo de tu app lo conocés vos.

## iframes y shadow DOM

Kapi se puede renderizar dentro de un `<iframe>` del mismo origen (portal de React a `iframe.contentDocument`, o
`createRoot` sobre un nodo de ese documento) o dentro de un shadow root **abierto**. Todo lo que depende del
documento sale del documento dueño del componente, no del `document`/`window` globales: el clic afuera y Escape
(una pila por documento, con `composedPath()` para ver a través del shadow root), la raíz de los portales, el
viewport y el scroll/resize que reubican menús y popovers, el foco (`activeElement` atraviesa los shadow roots),
el bloqueo de scroll de los modales (el `body` del iframe), `matchMedia` de movimiento reducido y los arrastres.

Lo que hace la app:

1. **Una raíz `.kapi` en ese árbol.** Dentro del iframe o del shadow root, como en el documento principal. Los
   overlays con ancla (Popover, Select, MenuButton, Autocomplete…) encuentran la raíz desde su ancla: primero el
   `.kapi` ancestro, después el primero de su shadow root, después el de su documento.
2. **`KapiPortalRootProvider` para los overlays sin ancla.** Modal, Offcanvas, SplitModal, CommandPalette,
   Loading, los diálogos imperativos, el Tour y los toasts no tienen de dónde deducir el documento: sin provider
   van al primer `.kapi` del documento principal. Si la raíz de ese árbol es un `KapiShell` o un `KapiRoot`, ya
   está resuelto (cada uno fija su propio elemento, ver «Embeber componentes en una página existente»); el
   provider hace falta cuando la raíz `.kapi` la pones a mano o cuando quieres mandarlos a otro nodo.

   ```tsx
   <KapiPortalRootProvider root={kapiRootDentroDelIframe}>
     <App />
   </KapiPortalRootProvider>
   ```

3. **Los estilos dentro del shadow root.** Un shadow root no hereda las hojas del documento. Todo el CSS de Kapi
   está bajo `.kapi` (nada en `:root` ni `body`), así que alcanza con cargarlo adentro:

   ```ts
   import css from "@kapiuara/ui/styles.css?inline"; // Vite: el CSS como texto

   const sheet = new CSSStyleSheet();
   sheet.replaceSync(css);
   shadowRoot.adoptedStyleSheets = [sheet];
   // o: un <link rel="stylesheet" href=".../kapi.css"> dentro del shadow root
   ```

   Usar `styles.css` completo: el modo de CSS por componente (`#kapi-css`) inyecta las hojas en el documento
   principal y no llegan al shadow root. En un iframe, cargar `styles.css` en el `<head>` de ese documento. La
   fuente (`@font-face`) va en el documento principal: dentro de un shadow root no se registra.

Límites: shadow roots cerrados no (el clic afuera necesita ver el camino del evento), y la librería no inyecta CSS.
`useHotkey`, `useGlobalRightClick`, `useOnlineStatus`, `useMediaQuery`, `useUnsavedGuard` y las preferencias
guardadas siguen en la ventana principal a propósito: son de la app, no de un componente.

## React Server Components

Cada módulo que usa React abre con `"use client"` en `dist`, así que los componentes se pueden importar desde un Server Component (Next.js App Router) sin envolverlos. La lógica pura (los módulos `*Logic` y los que no importan React: `formatDate`, `formatRelativeTime`, `formatCurrency`, `parseCurrency`…) no lleva la directiva y se puede usar en el servidor. Ojo con los helpers que viven en el mismo archivo que un componente (`buttonClasses`, `badgeClasses`, `inputClasses`, `resolveTheme`, `themeRootStyle`…): ese módulo es `"use client"`, así que llamarlos desde un Server Component falla («Attempted to call … from the server»); úsalos en un componente cliente. El build falla si un módulo que importa `react` queda sin la directiva.

En Node (SSR con el paquete externalizado, tests de la app, scripts) el paquete se carga tal cual: no hace falta `ssr.noExternal` ni inlinearlo en vitest.

## Arranque sin destello

Mientras la app carga su JS (o si falla) no hay raíz `.kapi` que pinte el fondo, y la página se ve
blanca aunque la persona haya elegido el tema oscuro. Un script inline en el `<head>` lo resuelve antes
del primer cuadro: lee `kapi:theme` (`light` o `dark`; si no, `prefers-color-scheme`) y escribe
`data-theme` en el `<html>`, y `@kapiuara/tokens` pinta la página con el mismo fondo y `color-scheme`
que la raíz. Con Vite, una línea:

```ts
// vite.config.ts
import { kapiThemeBoot } from "@kapiuara/ui/vite";

export default defineConfig({ plugins: [react(), kapiThemeBoot({ namespace: "miapp" })] });
```

- `namespace`: el mismo `storageNamespace` de `KapiShell` (default `kapi`).
- El plugin también escribe `data-theme="system"` en el `<html>` del `index.html`: si el script no
  llega a correr, la página sigue al SO por CSS. Un `data-theme` que ya traiga no se toca.
- Sin Vite (u otro HTML), pega el script a mano: `KAPI_THEME_BOOT_SCRIPT` (desde `@kapiuara/ui` o
  `@kapiuara/ui/logic`) es el código con el namespace por defecto, y `kapiThemeScript({ namespace })`
  el mismo con otro. Va en un `<script>` inline lo más arriba posible del `<head>`, con
  `<html data-theme="system">`. Con una CSP, el script inline necesita su hash o un nonce.
- Sólo se pinta un `<html>` con `data-theme`: una isla montada dentro de otra página no le cambia el
  fondo a su host. Al cambiar el tema en la app, el `<html>` marcado lo sigue.
- Con el fondo por defecto no hay salto al montar. Un `institution` o un `accent` que tiñen el fondo
  se ven recién cuando monta la raíz.
- En SSR (abajo), `KapiThemeScript` hace lo mismo.

### Claro por defecto (`defaultThemePreference`)

Sin una elección guardada el tema sigue al SO (`"system"`): con el SO en oscuro, la app arranca
oscura. Si la app quiere arrancar en claro hasta que la persona elija, lo dice en los dos lugares que
deciden el tema, con el mismo valor:

```tsx
// vite.config.ts: el primer cuadro, antes de montar
kapiThemeBoot({ defaultPreference: "light" });
// la raíz de la app
<KapiShell defaultThemePreference="light">…</KapiShell>;
```

- Sólo vale mientras no hay nada válido guardado en `kapi:theme`, y **nunca se guarda**: el selector
  de tema muestra `preference: "light"` con `themeChosen: false`. Lo que la persona elige (claro,
  oscuro o `"system"`) sí se guarda y desde ahí gana.
- Es distinto de `theme`, que impone el tema siempre y no deja elegir.
- Los nombres: `defaultThemePreference` en `KapiShell`/`KapiRoot`, `defaultPreference` en
  `useKapiThemeState`, `kapiThemeBoot`, `kapiThemeScript` y `<KapiThemeScript>`, y el segundo
  parámetro de `readThemePreference(namespace, defaultPreference)`. El default de la librería sigue
  siendo `"system"`.
- El plugin marca el `<html>` con el default (`data-theme="light"`) en vez de `"system"`.

## SSR (Next.js, Remix)

Los componentes se renderizan en el servidor sin `window` ni `document` (lo fija `src/ssr/ssrSmoke.ssr.test.tsx`).
Lo que depende del navegador (tema y preferencias guardadas, `useMediaQuery`, `usePersistentState`, el estado
inicial de `KapiContextSlot` según el ancho) se dibuja en el servidor y en la pasada de hidratación con su valor por
defecto, así el HTML coincide y React no avisa desfasajes; el valor real llega en el render siguiente a hidratar. En
una app sólo de cliente (`createRoot`) no cambia nada: se lee en el primer render, sin destello.

Para que una app oscura no se vea clara un instante antes de hidratar, pon `KapiThemeScript` en el `<head>`. Lee
`kapi:theme` y `kapi:motion` (con el namespace que le pases) y escribe `data-theme`/`data-motion` en la raíz `.kapi`
antes de pintar (y `data-theme` en el `<html>`, para el fondo de la página: ver «Arranque sin destello»). La raíz de `KapiShell` lleva `suppressHydrationWarning` para esa diferencia:

```tsx
// app/layout.tsx (Next.js App Router)
import { headers } from "next/headers";
import { KapiThemeScript } from "@kapiuara/ui";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined; // si usas CSP con nonce
  return (
    <html lang="es">
      <head>
        <KapiThemeScript nonce={nonce} namespace="miapp" />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

- `namespace`: el mismo `storageNamespace` de `KapiShell` (default `kapi`).
- `nonce`: para una CSP `script-src 'nonce-…'`. Sin nonce, la CSP tiene que permitir el script inline.
- Si el `<head>` no lo arma React (Remix con plantilla, HTML propio), `kapiThemeScript({ namespace })` devuelve el
  mismo código como string.
- Alcance: sólo tema y movimiento. El acento, la fuente y los colores propios guardados se aplican al hidratar.
- Fechas relativas y contadores dependen de la hora: con SSR pasa `now` donde el componente lo acepta
  (`KapiComment`, `formatRelativeTime`) para que servidor y cliente dibujen lo mismo.

## Tree-shaking

El build de la librería emite un módulo por archivo fuente (`preserveModules`, raíz `src/`), con su `.d.ts`
al lado. El bundler de la app descarta lo que no importa: una app que sólo usa `KapiButton` suma ~0,6 kB
minificados en lugar de ~11 kB con el archivo único anterior.

## Grilla de columnas: contenedor o ventana

`<KapiGrid columns={12}>` con `<KapiCol span offset order>` reemplaza al `<Row><Col xs md lg>` de
Bootstrap. Cada prop acepta un número o un objeto por breakpoint, mobile-first.

```tsx
<KapiGrid columns={12}>
  <KapiCol span={{ xs: 6, md: 4 }}>…</KapiCol>
</KapiGrid>
```

**Por defecto los breakpoints miden el ancho de la propia grilla** (container query), no el de la
ventana: una columna responde al espacio que de verdad tiene. Bootstrap mide la ventana, así que un
`<Col md="6">` dentro de un panel angosto apilaba después y acá apila antes. Para código migrado que se
escribió contra la ventana existe el modo opt-in `viewport`:

```tsx
<KapiGrid columns={12} viewport>
  <KapiCol span={{ xs: 6, md: 4 }}>…</KapiCol>
</KapiGrid>
```

- Se declara **en la grilla**, no en cada columna: una grilla no puede mezclar los dos modos.
- Con los umbrales por defecto (576 / 768 / 992 / 1200 / 1400) lo decide un `@media`: no hay JS ni
  listeners. Con `breakpoints` propios se mide `window.innerWidth` con un único listener compartido por
  todas las grillas.
- Sin `columns` no hace nada, y por eso avisa por consola en desarrollo.
- El default no se invierte a propósito: el código nuevo se queda con el contenedor, y el codemod escribe
  `viewport` explícito en cada grilla migrada, así se ve en el diff y se quita archivo por archivo.

## Columnas que parten líneas, angostas y de dos líneas (`wrap`, `tight`, `secondary`)

Las celdas de `KapiTable` son `nowrap`: una columna de texto largo empuja la tabla más ancha que su
caja. Estas opciones de columna deciden cómo entra una tabla ancha:

- `wrap` deja que la celda y el encabezado partan líneas SIN absorber el ancho sobrante (eso es
  `flex`, pensada para una sola columna). Varias columnas pueden llevarlo y se reparten el lugar; con
  `width`, ese ancho pasa a ser el mínimo.
- `flex` con `minWidth` (px) no baja de ese ancho aunque las demás lleven `width`: si no entra, la tabla se
  desplaza a lo ancho.
- `tight` recorta la sangría horizontal: para una columna de un ícono o un estado corto.
- `secondary` dibuja una segunda línea apagada debajo del valor (el documento bajo el nombre). Una
  fila que devuelve `null` se dibuja como siempre.

```tsx
<KapiTable
  columns={[
    { key: "nombre", label: "Alumno", wrap: true, width: 140, secondary: (r) => `Doc. ${r.documento}` },
    { key: "titulo", label: "Título", wrap: true },
    { key: "listo", label: "Listo", tight: true, render: (r) => <Check size={15} /> },
  ]}
  …
/>
```

Medido en Chrome con nueve columnas en 860px: 437px de desborde sin `wrap`, 0 con `wrap` en tres
columnas; una columna `tight` de un ícono mide 27px contra 63.

## Columnas que se ajustan a su contenido (`shrink`)

Una tabla de `KapiTable` o `KapiSheet` mide el 100% de su contenedor y reparte el ancho sobrante entre
las columnas. `shrink` saca a una columna del reparto (`width: 1%`, sin partir líneas): las acciones de
una fila o un código corto quedan del ancho de lo que muestran.

```tsx
<KapiTable columns={[{ key: "titulo", label: "Título" }, { key: "acciones", label: "Acciones", shrink: true, render: … }]} … />
<KapiSheetHeaderCell shrink>Acciones</KapiSheetHeaderCell> … <KapiSheetCell shrink>…</KapiSheetCell>
```

El área con scroll de la tabla ya no reserva el carril de la barra vertical cuando no desborda
(`scrollbar-gutter` queda en `auto`): no hace falta pisarlo desde la app.

## Totales y celdas combinadas

Dos herramientas, según si lo que tenés es una tabla de columnas o un informe.

**Con columnas y filas** (`KapiTable`): `footer` suma filas de totales fijas abajo del área con scroll, y
`colSpan` de una columna deja que su celda ocupe varias en una fila (un renglón de sección).

```tsx
<KapiTable
  columns={[
    { key: "cuenta", label: "Cuenta", colSpan: (r) => (r.seccion ? 3 : 1) },
    { key: "debe", label: "Debe", align: "end" },
    { key: "haber", label: "Haber", align: "end" }
  ]}
  rows={asientos}
  maxHeight={420}
  footer={({ rows }) => [
    [{ content: "Total", header: true }, { content: suma(rows, "debe") }, { content: suma(rows, "haber") }]
  ]}
/>
```

Una celda del pie con `column="debe"` queda bajo esa columna aunque la persona oculte otras. Una columna
fijada (`sticky`) no se expande ni queda tapada por un `colSpan`.

**Sin modelo de columnas** (`KapiSheet`): el marcado de una tabla HTML a mano, con el aspecto de `KapiTable`
y sin su lógica (no ordena, no selecciona, no pagina). Para un informe con celdas combinadas, un cuadro de
dos filas o una tabla que viene de Markdown. `colSpan` y `rowSpan` son los nativos.

```tsx
<KapiSheet caption="Estado de situación patrimonial" maxHeight={420}>
  <KapiSheetHead>
    <KapiSheetRow>
      <KapiSheetHeaderCell>Cuenta</KapiSheetHeaderCell>
      <KapiSheetHeaderCell align="end">Saldo</KapiSheetHeaderCell>
    </KapiSheetRow>
  </KapiSheetHead>
  <KapiSheetBody>
    <KapiSheetRow>
      <KapiSheetCell colSpan={2}>ACTIVO</KapiSheetCell>
    </KapiSheetRow>
  </KapiSheetBody>
  <KapiSheetFoot>
    <KapiSheetRow>
      <KapiSheetHeaderCell>Total activo</KapiSheetHeaderCell>
      <KapiSheetCell align="end">1.250.000</KapiSheetCell>
    </KapiSheetRow>
  </KapiSheetFoot>
</KapiSheet>
```

Accesibilidad: `caption` es el nombre de la tabla y sólo lo leen los lectores de pantalla. Un `<th>` toma su
`scope` de dónde está (`col` en `KapiSheetHead`, `row` en el cuerpo y el pie). Si la tabla es de
**maquetación** y no de datos, `layout` le saca el `role` de tabla.

## Migrar un front de Mantine o Bootstrap (`pnpm migrate-mantine`)

Migrar a mano es el costo que cuenta, así que hay un codemod. Se corre desde la raíz del monorepo sobre **cualquier**
carpeta (no necesita git ni esta estructura, y sólo escribe dentro de la ruta que le des):

```bash
pnpm migrate-mantine ../mi-front/src --dry-run --diff   # qué cambiaría, sin escribir
pnpm migrate-mantine ../mi-front/src                    # escribe
```

`--dry-run` no escribe, `--diff` muestra el diff de cada archivo y `--verbose` lista cada uso sin cubrir. Después, correr el
formateador del front y su suite: el codemod edita rangos del texto original (comentarios y formato quedan), pero una
lista de imports que estaba en una línea sigue en una línea.

Usa el parser de `typescript` que el paquete ya trae como devDependency (cero dependencias nuevas). Un `Text` local, el `Box`
de MUI, `Typography.Text`, un string o un comentario no se tocan: sólo se miran los identificadores que vienen de
`@mantine/core` o `reactstrap` (con alias).

**Lo que traduce**

| Origen                                                                 | Destino                                                                                            |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `Text`: `size`/`fz`, `fw`, `c="dimmed"`, `ta`, `lineClamp`, `truncate` | `KapiText`: `size`, `weight`, `muted`, `align`, `truncate={n}`; `span` y `component="span"` → `as` |
| `Title`: `order`, y los mismos                                         | `KapiTitle level` (sin `order` escribe `level={1}`: Mantine usa h1, Kapi h2 por defecto)           |
| `Anchor`: `size`, `fw`, `underline`, `href`, `target`                  | `KapiAnchor`                                                                                       |
| `component={Link} to="/x"` (react-router, `NavLink`, `next/link`)      | `render={<Link to="/x" />}`; las props de ruteo viajan al elemento                                 |
| `Box`: `p`, `px`, `py`, `component`                                    | `KapiBox`: `pad`, `padX`, `padY`, `as`                                                             |
| `Table`, `Table.Thead/Tbody/Tfoot/Tr/Th/Td`                            | `KapiSheet`, `KapiSheetHead/Body/Foot/Row/HeaderCell/Cell`; `colSpan`/`rowSpan` quedan nativos     |
| reactstrap `Row` y `Col` (`xs`…`xxl` numéricos)                        | `<KapiGrid columns={12} viewport>` y `<KapiCol span={{ md: 6 }}>`, con el número y no el string    |

**No traduce a ciegas: la escala no es la de Mantine.** `size="sm"` de Mantine mide 14px y es `md` en Kapi (el `sm` de Kapi
mide 12,5px). Sólo se traduce lo que tiene token **exacto**; `lg` (18px) y `xl` (20px) no lo tienen y se reportan con el
vecino más cercano. `size="md"` (16px, el default de `Text`) se expresa como heredar. El espaciado con nombre se resuelve a
px (`p="md"` → `pad={16}`, `xl` → `pad={32}`): la escala `--kapi-space-N` no tiene token para 32px, pero el número es exacto.
Las dos tablas (espaciado y escala de letra) están atadas por test a `gapSource.test.ts` y a `tokens.css`, así que no hay una
segunda verdad que se desactualice. **Asume el tema por defecto de Mantine**: si el front sobrescribe `fontSizes` o
`spacing`, los valores salen mal y el codemod no puede saberlo.

**Reglas de atomicidad.** Un elemento se traduce entero o no se toca (una prop sin traducir pasaría al DOM como atributo
desconocido, en silencio). Y una familia también: un `Table` con sus `Table.*`, y un `Row` con sus `Col`, se migran juntos o
no se migran, porque un `KapiSheetRow` suelto dentro de un `<Table>` de Mantine no tiene estilo. Un `Col` sin su `Row` a la
vista en el mismo archivo se reporta.

**Lo que reporta y no toca** (archivo, línea, columna y qué hacer):

- Márgenes (`m`, `mt`, `mb`…): no existen; el espacio entre hermanos es el `gap` del contenedor.
- Props de estilo de Mantine (`w`, `h`, `bg`, `hiddenFrom`, `visibleFrom`, `lh`, `tt`…), `classNames`/`styles`, `variant`, un
  `c` que no sea `dimmed`, `{...spread}`, valores dinámicos (`size={x}`), cualquier cosa que nombre `--mantine-*`.
- `Table` con `verticalSpacing`, `withTableBorder`, `withColumnBorders`, `stickyHeader`, `striped="odd"`; `Table.Caption`.
- `Col` sin tamaños (columnas iguales), `md` sin valor, `"auto"`, `{ size, offset }`, valores fuera de 1–12.
- `component` que no es un string conocido ni el `Link` de un router conocido; un nombre redeclarado en un scope interno.
- **Todo componente que el codemod no cubre** (`Group`, `Stack`, `Button`, `TextInput`, `Card`, `Modal`, `Select`…): se cuentan
  por componente al final, con el reemplazo de Kapi cuando existe. `Stack`/`Group`/`Center` quedan fuera a propósito: sus
  defaults (gap 16px en Mantine contra 12px; alineación al centro en `Group`) cambian el layout si se traducen sin mirar.

**Avisos de lo que sí traduce.** El gutter de Bootstrap (24px horizontal, 0 vertical) no es el `gap` por defecto de
`KapiGrid` (12px); el `className`/`style` de un `Table` cae ahora en el contenedor con scroll y no en el `<table>`; Mantine
pinta la cebra en las filas impares y `KapiSheet` en las pares; sin `size`, `Text` de Mantine pone 16px y `KapiText` hereda.
Son diferencias visuales, no de significado. Un archivo que no parsea se deja como estaba, con un error; la salida siempre se
vuelve a parsear antes de escribirse.

## Rendimiento: cómo usarla liviana

Qué paga una app real y qué conviene hacer. Los números salen de medir `gestion` (Licencias: tabla, filtros,
modal, rail y panel) con `vite build`, comprimidos con gzip.

| Al abrir la app | gzip    | Qué es                                                                     |
| --------------- | ------- | -------------------------------------------------------------------------- |
| JS              | ~125 kB | react-dom ~53%, `@kapiuara/ui` ~35% (solo lo que se usa), código de la app |
| CSS             | ~33 kB  | casi todo `styles.css`, un costo fijo que no crece con la app              |
| Fuente          | ~40 kB  | Roboto variable, alfabeto latino, una sola vez                             |

### Lo que la librería ya resuelve

- **JS por módulo.** Se importa del barrel (`import { KapiTable } from "@kapiuara/ui"`) y el bundler deja
  afuera lo que no se usa: `gestion` arrastra 107 módulos de la librería, todos de componentes que usa. No hace
  falta importar rutas internas.
- **Una tabla liviana para mostrar datos.** `KapiTable` trae selección, menús, filtro, columnas, paginación,
  redimensionado, virtualización y CSV, y los importa aunque no se usen: sola suma ~25 kB gzip (45 módulos).
  La barra (filtro, «Columnas», checklist) es lo más grande que importa sin usar (~14 kB minificado de los
  ~94 kB); no se carga diferida porque con `React.lazy` aparecería después del primer pintado (salto de layout)
  y necesitaría `Suspense` también en el servidor.
  Para una tabla que solo muestra datos está `KapiDataTable`: mismas columnas (`KapiTableColumn<T>`) y estilos,
  con orden, columnas fijas, copiar, carga, vacío, acciones por fila y tarjetas en celular. Suma ~5 kB gzip
  (9 módulos), y un test falla si llega a importar algo de lo pesado. Si después hace falta seleccionar o
  filtrar, se cambia el nombre del componente y las columnas sirven igual.

  ```tsx
  <KapiDataTable columns={columns} rows={inscriptos} keyField="legajo" card mobileCards />
  ```

- **Solo el CSS de los componentes.** `styles.css` trae las reglas que usa algún componente y las primitivas
  documentadas (`.kapi-row`, `.kapi-cluster`, `.kapi-code`, `.kapi-kbd`, `.kapi-title` / `.kapi-subtitle`…). Los
  estilos de las pantallas del demo van en `demo/demoScreens.css`: antes vivían en la librería y cada app bajaba ~8 kB (~1 kB gzip) sin usarlos.
  `src/styles/cssUsage.test.ts` falla si vuelve a entrar una clase que ningún componente usa.
- **Un solo CSS por defecto, por componente si la app lo pide.** `styles.css` pesa ~32 kB gzip y se baja una vez
  (queda en caché), con un orden de reglas que no depende de la app. Con la condición `kapi-css` (ver "CSS por
  componente") la app baja solo lo que usa: en `gestion`, ~10 kB gzip menos. El costo es que el orden pasa a
  seguir el grafo de imports, por eso esa sección pide el CSS de la app al final y `cssCodeSplit: false` con
  rutas diferidas.

### Listas grandes: `virtual`

Con miles de filas, opciones o nodos, el costo es dibujar el DOM. `KapiTable`, el menú de `KapiSelect` y
`KapiTree` aceptan `virtual`: dibujan solo lo que está a la vista (más un margen) y un relleno arriba y abajo
que conserva el alto total. Los tres usan el mismo motor (`src/hooks/virtualListLogic.ts`, puro y testeado):
alto estimado + alto medido por fila (con `ResizeObserver`, guardado por clave, así ordenar o filtrar no pierde
lo medido), sumas prefijas, búsqueda binaria de la primera fila y "llevar a la fila N" para el teclado.

| Componente   | Cómo se activa                                    | Qué cambia                                                                               |
| ------------ | ------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `KapiTable`  | `virtual` (alto fijo `rowHeight`, 46 px)          | igual que antes: filas de alto fijo, sin expandibles ni tarjetas                         |
| `KapiTable`  | `virtual rowHeight="auto"` (`estimatedRowHeight`) | cada fila se mide: contenido de varias líneas y filas expandibles (`renderSubComponent`) |
| `KapiSelect` | solo con más de 200 opciones, o `virtual`         | el menú dibuja solo las opciones visibles; cada una lleva `aria-setsize`/`aria-posinset` |
| `KapiTree`   | `virtual` (+ `maxHeight`, 400 px)                 | lista plana de `treeitem` con `aria-level`/`aria-setsize`/`aria-posinset`, scroll propio |

Teclado, typeahead, selección (también con Shift), grupos del Select y carga async no cambian: navegar a una
opción o nodo que no está dibujado lo trae a la vista antes de nombrarlo (`aria-activedescendant`) o enfocarlo.
En `KapiTable` y `KapiTree`, `virtual` es opcional y no se activa solo: sin la prop el DOM es el de siempre
(todas las filas existen, lo que importa a tests que las buscan y a la búsqueda del navegador). Medido en jsdom:
abrir un Select de 5.000 opciones pasa de ~400–1.300 ms y 5.000 nodos a ~15–100 ms y 15; montar un Tree con
10.000 nodos abiertos, de ~1.200 ms a ~16 ms y 23 nodos.

**`KapiSelect` se virtualiza solo.** Sin la prop `virtual`, el menú pasa a virtual cuando tiene **más de 200
opciones a la vista** (contando la fila "Crear …"): con 10.000 opciones, abrir
baja de ~650 ms y 20.000 nodos a ~10 ms y 32, y cada flecha de ~150 ms a ~2 ms. Hasta 200 opciones el menú es
exactamente el de antes (todas montadas, sin `aria-setsize`); la cuenta es de lo que se muestra, así que una
búsqueda que deja 200 o menos vuelve a la lista completa y borrarla la virtualiza de nuevo.

- `virtual={false}` lo apaga: todas las opciones en el DOM con cualquier cantidad (un test que busca una opción
  lejana por su texto, la búsqueda del navegador sobre el menú abierto).
- `virtual` lo fuerza con cualquier cantidad, como antes.
- No se activa solo donde el menú virtual no equivale a la lista completa, y ahí hay que pedirlo con `virtual`:
  con **`renderOption`** (el alto de las filas no se conoce de antemano; el motor las mide, pero hasta medirlas
  el alto total es una estimación y la barra de scroll se corre al arrastrarla) y cuando **el menú toma el ancho
  de sus opciones** (`variant="chip"` o dentro de un `KapiInputGroup`: con solo una ventana montada, el ancho
  cambiaría al scrollear).

En un test con jsdom, un Select de más de 200 opciones monta solo las primeras ~15: para llegar a otra, navega
con el teclado o filtra como haría el usuario, o pasa `virtual={false}` en ese test.

### Lo que hace la app

1. **Estilos una vez, en la entrada y en este orden:** la fuente, la librería y después los de la app, así una
   regla de la app con la misma especificidad gana siempre.

   ```ts
   import "@fontsource-variable/roboto";
   import "@kapiuara/ui/styles.css";
   import "./app.css";
   ```

   El CSS que pisa estilos de la librería va en la entrada, no en un módulo que se carga diferido: si viaja
   con un chunk, entra más tarde y el resultado cambia según el recorrido. Para no pelear por especificidad
   está `styles.layered.css` (ver "Consumo de estilos").

2. **Una ruta, un chunk.** Cada módulo de la app se carga al entrar, con `lazy` y un `Suspense`; la librería
   queda en un chunk compartido y se baja una sola vez.

   ```tsx
   const LicenciasPage = lazy(() =>
     import("./modules/licencias/ui/LicenciasPage").then((m) => ({ default: m.LicenciasPage }))
   );

   <Suspense fallback={<KapiSkeleton height={320} />}>
     <LicenciasPage />
   </Suspense>;
   ```

3. **Íconos por nombre.** `import { FileHeart } from "lucide-react"` suma solo ese ícono. Nunca
   `import * as Icon from "lucide-react"` con `Icon[nombre]`: el nombre se decide en tiempo de ejecución y
   entran los ~1.500 íconos (medido en otra app: 161 kB gzip por unos pocos). Si el ícono llega como texto
   (de un menú que viene del backend), un mapa chico con los que existen:

   ```ts
   const ICONOS = { licencias: FileHeart, personas: Users } as const;
   ```

4. **Las dependencias pesadas, al usarlas.** Una exportación a Excel o PDF carga su librería en el click, no
   al abrir la app:

   ```ts
   toolbarActions={[{
     id: "xlsx",
     label: "Excel",
     onAction: async (ctx, { signal }) => {
       const { exportarExcel } = await import("./exportarExcel"); // exceljs adentro
       await exportarExcel(ctx.rows, { signal });
     }
   }]}
   ```

5. **Que el servidor haga el trabajo con muchos datos.** Con `pagination`, `manualSort` y `manualFilter`, la
   tabla pide la página, el orden y el filtro en vez de recibir miles de filas para resolverlos en el
   navegador. `KapiSelect` con `loadOptions` busca en el servidor mientras se escribe, con espera
   (`loadDelay`) y cancelación.

6. **Cancelar lo que ya no sirve.** `onRefresh`, las `toolbarActions` y los `loadOptions` (de `KapiSelect`,
   `KapiAutocomplete` y las facetas de `KapiFacetedSearch`) reciben un `signal` que se aborta al desmontar o al
   pedir de nuevo: pásalo a `fetch` (`fetch(url, { signal })`). En `KapiAutocomplete` es un segundo argumento
   opcional: `loadOptions={(query, { signal }) => …}`, y un loader que solo recibe `query` sigue sirviendo. Para botones
   propios, `useAsyncTasks` da el mismo manejo (sin doble disparo, error a la consola, abort al desmontar).

7. **Medir antes de optimizar.** `vite build` muestra el peso de cada archivo; con `build.sourcemap` y una
   herramienta de análisis (por ejemplo `rollup-plugin-visualizer`) se ve qué paquete ocupa cada parte. Si
   un chunk inicial supera lo de la tabla de arriba, lo primero a buscar son los puntos 2, 3 y 4.

## Marco institucional: lo común y lo propio de cada sistema

Los sistemas de una institución se reconocen como de la misma familia porque comparten el marco, y se
distinguen por el color. Todo se arma con piezas que ya existen, y **todas son opcionales**: cada sistema
elige la navegación que le resulte cómoda.

- **Lo común** va en la raíz, con una prop: `institution` recibe un `KapiInstitutionPreset` que escribe la
  app (la librería no trae instituciones: no es de ninguna) y fija los neutros de los dos esquemas, la
  tipografía y los radios. Los neutros son opcionales: si se omiten, cada sistema tiñe los suyos con su
  `accent` (ver abajo) y el preset sólo fija tipografía y radios. Las fuentes que nombre las carga la app; sin ellas cae en Roboto. Un preset
  vive en el código de la institución (un paquete propio si lo comparten varios sistemas) y se pasa
  igual a todas sus raíces.
- **Lo propio de cada sistema** es `accent`: un preset de `KAPI_ACCENTS` (`red`, `orange`, `amber`,
  `lime`, `green`, `teal`, `cyan`, `blue`, `indigo`, `violet`, `pink`, `slate`) o cualquier color. Se
  ajusta solo en cada esquema hasta leerse con AA (4,5:1) sobre el fondo y la tarjeta; de él salen el
  hover, el tinte, el borde y la tinta encima. Capas: institución < `brandTheme` < `accent`, y lo que
  elija la persona (`setAccent`) le sigue ganando. `resolveAccent` y `composeBrandTheme` dan lo mismo
  sin React (`@kapiuara/ui/logic`).
- **El fondo también es del sistema:** `accent` tiñe los neutros (fondo, tarjeta, bordes y tinta de los
  dos esquemas) con su tono, conservando la luminosidad de los de kapiuara: un sistema violeta queda
  con el fondo lila de siempre, uno naranja con uno durazno, uno azul con uno celeste. La familia la
  dan los componentes, no el fondo. **Se pisa clave por clave**: un `bg`, `card`, `line` o `ink` de la
  institución o del `brandTheme`, o un `tokens: { "--kapi-bg": … }`, le gana al teñido. Para que un
  sistema conserve otro fondo, fijalo ahí.
- **El color de cada persona:** `KapiAccentPicker` deja elegir el color del sistema («Por defecto»),
  uno de los doce presets o uno propio (selector de color nativo; `custom={false}` lo oculta). Escribe
  `setAccent` de `useKapiTheme`, y en una raíz ese color **ocupa el lugar del `accent` del sistema**:
  tiñe el fondo y se ajusta a AA igual que él, y lo que el sistema fijó a mano le sigue ganando. Se
  guarda en el `storageNamespace` de la raíz, así que para que cada usuario tenga el suyo, el namespace
  lleva su id: `<KapiShell accent="indigo" storageNamespace={`wiki:${usuario.id}`}>`. Las otras
  preferencias (tema, fuente, movimiento) quedan por usuario con el mismo namespace. `onChange` avisa
  el valor elegido (`"teal"`, un hex o `""`) por si la app lo quiere guardar también en el servidor.
- **Un color por esquema:** `accent={{ light: "#0b2545", dark: "#f2b705" }}` (`KapiAccentSetting`)
  cuando la marca usa otro color en cada uno: un dorado que en claro habría que oscurecer a ocre para
  llegar a AA, por ejemplo, queda azul en claro y dorado en oscuro. Cada uno pasa igual por
  `resolveAccent`; un solo color sigue valiendo para los dos.
- **Acción y marca, dos roles:** `accent={{ action, mark }}` (`KapiAccentRoles`, cada uno un color o
  `{ light, dark }`). `action` es el color de acción (`--kapi-primary`: botones, enlaces, texto del
  activo) y se ajusta a AA. `mark` es el de marca (`--kapi-mark`): la franja de
  `KapiAppBar accent="stripe"` y los indicadores del activo (`--kapi-indicator`: subrayado de
  `KapiNav`, barra de `KapiToc` y de `KapiTree markSelected`, mosaico actual de `KapiAppLauncher`).
  Va tal cual, sin oscurecer: es decoración al lado de un texto que ya se lee. Un indicador, en
  cambio, es información de estado y pide 3:1 contra la página (WCAG 1.4.11): donde la marca no llega
  (un dorado sobre blanco da 1,8:1) el indicador queda en el color de acción y sólo la franja lleva la
  marca. Un color solo, o `{ light, dark }`, es la acción y la marca la sigue, como siempre. En un
  `brandTheme` los mismos roles son `primary` y `mark`.

  ```tsx
  <KapiShell accent={{ action: { light: "#0b2545", dark: "#f2b705" }, mark: "#f2b705" }}>
  ```

- **El marco** es `KapiAppFrame`: `header` (una `KapiAppBar`), `panel` (lateral), `bottomNav` (una
  `KapiBottomNav`, fuera del `<main>`) y `contentWidth`, el ancho máximo de la columna en la escala
  compartida `"sm" | "md" | "lg" | "xl"` (tokens `--kapi-width-*`), `"full"` o un valor propio.
  Con un router, pasale `scrollKey={location.pathname}`: al cambiar de pantalla el marco lleva su
  contenido arriba. Sin eso, como el `<main>` es el que scrollea y el router sólo resetea la
  ventana, la página nueva se abre a la altura en que quedó la anterior.
- **Qué barra inferior usar en el celular.** Con `KapiRail` o `KapiNavRail`, ninguna: el rail ya se vuelve barra
  inferior solo. `KapiBottomNav` es para una app **sin rail** (un portal con las secciones arriba). Nunca las dos.
- **`institution` es opcional.** Sin ella la app usa el marco de la librería, y es una elección válida: un sistema con
  su propio `brandTheme`, o que todavía no tiene marco institucional. Pasala cuando varios sistemas tengan que verse
  de la misma familia.
- **La barra superior** es `KapiAppBar`: escudo y nombre del sistema en `brand`/`title`, navegación
  opcional en `nav`, herramientas en `actions` (`KapiNotificationBell`, `KapiAppLauncher`) y la cuenta en
  `account` (`KapiAccountButton`, con el menú anclado). `accent="stripe"` (franja) o `"tonal"` (fondo en
  tono) le pone el color del sistema; `maxWidth` acepta la misma escala que `contentWidth`.
- **Sin barra superior**, el color del sistema va en el rail: `KapiRail` y `KapiNavRail` aceptan el mismo
  `accent`. `"stripe"` es una franja en el borde (arriba en la barra inferior del celular) y `"tonal"` tiñe
  el fondo. Con barra superior alcanza con el de ella. Se ajustan con `--kapi-rail-accent`,
  `--kapi-rail-accent-size` y `--kapi-rail-tonal-bg`.

```tsx
<KapiRoot fullscreen institution={MI_INSTITUCION} accent="teal">
  <KapiAppFrame
    before={<KapiSkipLink />}
    header={
      <KapiAppBar
        brand={<Escudo />}
        title="Gestión académica"
        accent="tonal"
        nav={<KapiNav aria-label="Módulos" items={modulos} activeId={modulo} onSelect={irA} />}
        account={<KapiAccountButton user={usuario} menu={{ onLogout: salir }} />}
      />
    }
    panel={<KapiNavPanel {...nav.panel} aria-label="Secciones" />}
    bottomNav={<KapiBottomNav items={modulos} activeId={modulo} onSelect={irA} />}
    scrollKey={location.pathname}
  >
    <Outlet />
  </KapiAppFrame>
</KapiRoot>
```

Las combinaciones que se pueden armar, y que el demo muestra a pantalla completa (`?marco=portal`,
`gestion`, `digesto`, `tramites`, `biblioteca`; vista «Estructura › Marco institucional»):

| Sistema    | Arriba                | Al costado                                                       | Abajo (celular)            | Columna                     |
| ---------- | --------------------- | ---------------------------------------------------------------- | -------------------------- | --------------------------- |
| Portal     | barra con secciones   | —                                                                | pestañas (`KapiBottomNav`) | `lg`, alineada con la barra |
| Gestión    | barra con módulos     | `KapiNavPanel` (cajón en el celular)                             | módulos                    | `full`                      |
| Digesto    | barra                 | `KapiNavPanel collapsedMode="mini"` (se pliega a tira de íconos) | —                          | `md`                        |
| Trámites   | barra, sin navegación | —                                                                | —                          | `md`                        |
| Biblioteca | —                     | `KapiRail` con `accent`                                          | el mismo rail              | `full`                      |

En el celular la barra se compacta sola (`compact="auto"`: queda el escudo, las herramientas y el avatar)
y su `nav` se esconde: si el sistema la necesita ahí, va en `bottomNav`. El lateral pasa a cajón, que se
cierra con Escape, con el fondo o al elegir.

## Tamaños: una escala para todo

Para que todos los sistemas se vean de la misma institución sin elegir números, cada prop de tamaño usa
**los mismos nombres**, y cada una acepta además un valor propio por si hace falta. Demo: «Estructura ›
Tamaños».

| Prop                        | Nombres                                                                                                                     | Valor propio                             | Dónde                                                                                                                                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size` de un control        | `xs` · `sm` · `md` · `lg` · `xl` (24 · 32 · 40 · 48 · 56 px)                                                                | un número: el alto en px                 | `KapiButton`, `KapiMenuButton`, `KapiInput`, `KapiAutocomplete`, `KapiSelect`, `KapiTagInput`, `KapiInputGroup`, `KapiNumberStepper`                                                                          |
| `size` de un indicador      | `xs` · `sm` · `md` · `lg` · `xl`                                                                                            | `className`/`classNames`                 | `KapiBadge`, `KapiCountdown`, `KapiTag`, `KapiTabs`, `KapiSegmented`, `KapiSpinner`, `KapiProgress`, `KapiRating`, `KapiSteps`, `KapiNav`, `KapiFilterChips`                                                  |
| `size` de un avatar o ícono | `xs` · `sm` · `md` · `lg` · `xl`                                                                                            | un número: el lado en px                 | `KapiAvatar`, `KapiAvatarGroup`, `KapiIconTile`                                                                                                                                                               |
| `gap` / `pad`               | `xs` · `sm` · `md` · `lg` · `xl` (10 · 12 · 16 · 20 · 32 px) · de sección `2xl` · `3xl` (48 · 88 px)                        | un número (px) o un largo CSS            | `KapiStack`, `KapiCluster`, `KapiGrid`, `KapiCenter`, `KapiMasonry`, `KapiBox`, `contentPadding` de `KapiAppFrame`                                                                                            |
| `width`                     | `sm` · `md` · `lg` · `xl` (640 · 880 · 1180 · 1440 px) · de uso `narrow` · `form` · `reading` (420 · 620 · 720 px) · `full` | un número (px) o un largo CSS, en desuso | `width` de `KapiModal`, `KapiSplitModal` (y su `aside`), `KapiOffcanvas` (y su acompañante), `contentWidth` de `KapiAppFrame`, `maxWidth` de `KapiAppBar` y `KapiPageHeader`, `formWidth` de `KapiAuthLayout` |
| `minHeight` / `height`      | de uso `row` · `card` · `panel` · `viewer` (64px · 160px · `min(52vh, 460px)` · `min(70vh, 640px)`)                         | un número (px) o un largo CSS, en desuso | `minHeight` de `KapiBox`, `KapiStack` y `KapiCluster`; `height` de `KapiViewport`, `KapiFlowFrame` y `KapiFileViewer`                                                                                         |

```tsx
<KapiButton size="xs">Ver</KapiButton>
<KapiInput size="xl" aria-label="Buscar" />
<KapiStack density="compact">…</KapiStack>
<KapiModal open={abierto} onClose={cerrar} title="Ficha" width="lg">…</KapiModal>
```

### El espacio lo decide el contexto (2.0)

Desde la 2.0 una app no escribe números de espaciado: cada primitiva toma el gap de **dónde está**.

| Contexto                                                   | Gap                        |
| ---------------------------------------------------------- | -------------------------- |
| Hijo directo de la columna de `KapiAppFrame` (la página)   | 20px (16px en un teléfono) |
| `<form>` o `KapiFieldset` (y una pila o grilla adentro)    | 16px                       |
| Una pila dentro de otra pila (rótulo y valor, un subgrupo) | 8px                        |
| Una pila en el cuerpo de `KapiModal` u `KapiOffcanvas`     | 8px                        |
| `KapiStack` sin contexto                                   | 12px                       |
| `KapiCluster` (una fila: acciones, filtros, ícono y texto) | 8px                        |
| `KapiGrid`                                                 | 16px                       |
| Entre las columnas de `KapiSplit`                          | 24px (16px apiladas)       |

Cuando el mismo componente sirve a otro contexto, `density="none"` pega (dos renglones de un mismo dato: el nombre y su documento en una celda, una cifra y su rótulo), `density="compact"` junta (pila 6px, fila 4px, grilla 8px) y
`density="relaxed"` separa (pila 20px, fila 16px, grilla 20px). `gap` con número sigue andando y gana sobre
todo, pero está **en desuso**. Las variables de contexto no se heredan (`@property … inherits: false`): el
contenedor afecta sólo a sus hijos directos.

**Lo responsive también es de la librería.** En un teléfono (≤575px) los títulos `3xl`–`5xl` bajan un
paso, los pasos `lg` … `3xl` de la escala de espacio se aprietan (20 → 16, 32 → 20, 48 → 32, 88 → 48px; los de sección son para el relleno de una portada: `<KapiBox padY="3xl">`) y la columna de la
página pasa de 20 a 16px. Las tarjetas (`KapiCard`) también: 18/20px de relleno en escritorio, 12/16px en un teléfono. El avatar `xl` baja a 48px. `KapiGrid min` también tiene nombres: `"sm"` 220px (el default), `"md"` 280px, `"lg"` 340px. `KapiSplit collapse="hide"` saca el lado bajo `collapseBelow` y muestra
`sideFallback` arriba del contenido (o `KapiSplitFallback` donde la app lo ponga dentro del contenido: debajo del título, junto al conteo); `KapiOffcanvas sheetBelow="sm"` se abre desde abajo en un teléfono. La
app no necesita `useMediaQuery` para nada de esto.

- **`sm`, `md` y `lg` se ven igual que antes**: `xs` y `xl` son los extremos nuevos. `md` sigue siendo el
  default.
- **Los tokens** son `--kapi-ctl-h-xs` … `--kapi-ctl-h-xl` (alto de control, con `--kapi-ctl-h-md` como
  alias de `--kapi-ctl-h` que se resuelve en la raíz: para un alto local se escribe `--kapi-ctl-h`, no el alias), `--kapi-space-xs` … `--kapi-space-xl` (alias de la escala numérica, que sigue)
  y `--kapi-width-sm` … `--kapi-width-xl`. Los altos de control se mueven con `density` y, con puntero
  grueso, `xs` sube a `--kapi-tap` igual que `sm`.
- **Los espacios con nombre miden lo mismo que en Mantine**, así un `gap="md"` copiado de un front migrado
  no cambia de tamaño.
- **Un número en el `size` de un control** fija `--kapi-ctl-h` en ese control: el alto cambia y el relleno
  y la letra quedan los de `md`. Es exacto, así que no sube al piso táctil.
- **Sin tocar props:** `--kapi-ctl-h` en el `style` (o en una clase) de un contenedor ajusta todos los
  controles `md` de adentro; los demás pasos se ajustan con su token (`--kapi-ctl-h-sm`…).
- `KapiModal size` (`sm` 460 · `md` 760 · `lg` 980 · `full`) sigue como estaba; `width` gana sobre él y
  usa la escala compartida.
- Quedan fuera, a propósito: `KapiText`/`KapiTitle`/`KapiAnchor` (su `size` es un cuerpo de la escala
  tipográfica, `3xs` a `4xl`) y `KapiCodeBlock` (`sm` es la barra compacta, no un tamaño).

## Shell composable (con y sin rail)

`KapiShell` es la raíz `.kapi` (tema, acento, fuente, click derecho global) y compone
`[rail?] [panel?] <main.kapi-content> [panelRight?]`. Rail, panel y panel derecho son props OPCIONALES e
independientes.

```tsx
import { KapiShell, KapiRail, KapiContextSlot, KapiPanelItem, KapiPanelList } from "@kapiuara/ui";
import "@kapiuara/ui/styles.css";            // + importá la fuente: @fontsource-variable/roboto

// 1) Con rail + panel contextual
<KapiShell
  rail={<KapiRail brand="S" items={items} activeId={activeId} onSelect={go} />}
  panel={
    <KapiContextSlot title="Personas">
      <KapiPanelList><KapiPanelItem active>Listado</KapiPanelItem></KapiPanelList>
    </KapiContextSlot>
  }
>
  <Pagina />
</KapiShell>

// 2) Sin rail, con panel (otra navegación va en el contenido)
<KapiShell panel={<KapiContextSlot title="Sección">…</KapiContextSlot>}>
  <MiTopNav />
  <Pagina />
</KapiShell>

// 3) Sólo contenido
<KapiShell><Pagina /></KapiShell>

// 4) Panel a cada lado
<KapiShell
  panel={<KapiContextSlot aria-label="Secciones" title="Personas">…</KapiContextSlot>}
  panelRight={<KapiContextSlot side="right" aria-label="Detalle" title="Detalle">…</KapiContextSlot>}
>
  <Pagina />
</KapiShell>
```

- `panelRight` se dibuja después del contenido. Dos cosas que no se deducen del código: al `KapiContextSlot` de
  ahí hay que pasarle `side="right"` (la cáscara no puede, es un componente tuyo; sin eso el borde, los íconos
  de plegar y el drawer móvil apuntan al lado equivocado), y con dos paneles cada uno necesita un nombre
  accesible distinto (`aria-label` o `labels.region`), porque ambos usan por defecto «Panel contextual» y dos
  landmarks con el mismo nombre no se distinguen con un lector de pantalla.

- **Hijos directos del contenido.** `main.kapi-content` es una columna flex que scrollea. Los componentes de la
  librería conservan ahí su alto aunque la página sea más alta que la ventana (antes los que recortan o
  scrollean por dentro, como `KapiTabs`, `KapiAccordion` o `KapiCard`, se encogían hasta casi desaparecer).
  Para que un hijo llene el alto que queda y scrollee por dentro, dale `flex: 1; min-height: 0` (es lo que pide
  `fill` en `KapiTable`): ese `flex` gana siempre. Un elemento tuyo con `overflow` distinto de `visible`, o con
  alto fijo y sin contenido, se sigue encogiendo cuando la página desborda: ponle `flex-shrink: 0`.
- `KapiRail` es presentacional: la app le pasa `activeId` + `onSelect` (deriva el activo de su router). `footer` para cuenta/tema.
- Zonas fijas del rail: `brand` (arriba) y `footer` (abajo) no se mueven nunca. Cada ítem decide con `pinned`:
  `"start"` lo fija arriba bajo la marca, `"end"` abajo sobre el footer, y sin `pinned` va a la zona del medio, la
  única que scrollea cuando no entra en el alto. Los divisores (`{ separator: true, pinned }`) siguen la misma regla.
- **En celular el rail es una barra inferior y la zona del medio NO scrollea: los destinos que no entran van a
  un «Más».** Se ven **a lo sumo `bottomBarMax` destinos (4 por defecto) y el «Más»**: la guía de las barras
  inferiores es de 3 a 5 pestañas, y con ocho en 390px cada etiqueta se cortaba («Perso…», «Acadé…»). Con
  `bottomBarMax + 1` destinos o menos van todos (un «Más» que guarde uno solo no ayuda). Si el ancho no alcanza
  se ven menos (el ancho de un ítem nunca baja del piso táctil `--kapi-tap`).
  **El destino activo siempre se ve:** si le tocaba el «Más», toma el último lugar y el que lo ocupaba pasa al
  menú. **Una etiqueta nunca se parte:** si las de los destinos a la vista no entran enteras en una línea (se mide
  su ancho natural), se ven menos y el resto va al «Más»; sólo si ni uno entra entero se corta con «…». Arriba de 768px el rail
  vuelve a ser vertical y no esconde nada. Es intrínseco, no hay prop para apagarlo: scrollear de costado en
  235px no tiene affordance y ninguna barra inferior nativa lo hace. Las zonas fijas y el `footer` no se tocan.
  El «Más» abre hacia arriba y, si algún escondido tiene aviso, muestra un punto. El texto sale de
  `labels.more` (y `labels.moreCurrent`, que nombra al activo si alguna vez queda adentro).
- **Como barra inferior, el rail publica su alto** en `<html>` como `--kapi-viewport-inset-bottom`
  (`VIEWPORT_INSET_BOTTOM_VAR`). Menús, popovers, tooltips, el panel «Columnas» de la tabla y el FAB la
  descuentan: no quedan debajo de la barra. En escritorio la variable no existe. Para posicionar algo propio
  contra la ventana usa `placementViewport()` (ancho × alto útil) o, en CSS,
  `bottom: calc(16px + var(--kapi-viewport-inset-bottom, 0px))`. Si la app tiene su propia barra fija al pie,
  `useBottomBarInset(elemento, activo)` publica la misma variable.

  ```tsx
  <KapiRail
    brand="S"
    items={[
      { id: "inicio", label: "Inicio", icon: <Home size={21} />, pinned: "start" },
      { id: "tramites", label: "Trámites", icon: <Inbox size={21} /> },
      { id: "config", label: "Configuración", icon: <Settings size={21} />, pinned: "end" }
    ]}
    activeId={activeId}
    onSelect={go}
    footer={<KapiRailAccount user={usuario} open={open} onClick={toggle} />}
  />
  ```

- `KapiContextSlot`: plegable. Controlado (`open`/`onOpenChange`) o no (`defaultOpen`; por defecto abierto en desktop y cerrado en móvil).
  Animación: el ancho colapsa 258px ↔ 44px (`.kapi-ctxslot`), el panel entra con `kapi-slide-in`.
- `contextMenuItems` en `KapiShell` habilita el menú del sistema (doble click derecho). El arrastre con click derecho scrollea siempre.
- Avisos de atención (vencimientos, pendientes): `KapiRailItem`, `KapiPanelItem`, los ítems de
  `KapiContextSections` y `KapiPanelGroup` (cabecera y subítems) aceptan `badge` (número o `"dot"`), `badgeTone`
  (un `KapiTone`: `danger` para vencidos, `warning` para por vencer) y `badgeLabel` (lo que lee un lector
  de pantalla: "3 trámites vencidos"). Un 0 no dibuja nada; en el rail es una burbuja sobre el ícono (tope "99+") y
  en los paneles va al final (tope "999+"). En `KapiPanelGroup` convive con `count`, que es el total neutro. La
  pieza suelta es `KapiNavBadge`.
- Integración de los avisos: el rail y el panel son presentacionales, ninguna vista los muta. Los avisos salen de
  una sola fuente compartida (un hook o store al nivel del shell que lee el backend) y los ítems se derivan de ella,
  igual que `activeId` sale del router. Una vista que resuelve algo cambia esa fuente (o invalida su consulta) y la
  navegación se recalcula sola:

  ```tsx
  const avisos = useAvisos(); // { tramites: { demorados: 3 } }, del backend, compartido por contexto
  const items = BASE_ITEMS.map((i) =>
    i.id === "tramites"
      ? {
          ...i,
          badge: avisos.tramites.demorados,
          badgeTone: "danger" as const, // sin `as const` se infiere `string` y el ítem no tipa
          badgeLabel: `${avisos.tramites.demorados} vencidos`
        }
      : i
  );
  ```

  Ejemplo armado en el demo de Trámites (`demo/views/screens/tramites/avisos.ts`): el rail, el panel y "Mi
  trabajo" muestran el mismo número.

- Panel plegado en modo mini: `KapiContextSlot` y `KapiContextPanel` aceptan `collapsedMode="mini"` (default
  `"hidden"`). Plegado en desktop, el panel queda como una tira de íconos: cada `KapiPanelItem`, ítem de
  `KapiContextSections` y cabecera de `KapiPanelGroup` muestra sólo su ícono (o sus iniciales, o la inicial de la
  etiqueta), el aviso como burbuja en la esquina y un tooltip con el título y el aviso al pasar el mouse o llegar con
  Tab. El clic navega sin desplegar; la cabecera de un grupo despliega el panel y abre el grupo. Se ocultan el
  título, las etiquetas de sección, el buscador, la ayuda y el contenido propio de la app (lo que no sea una pieza
  de navegación de kapi). Un componente propio dentro del panel puede leer el estado con `useKapiPanelMini()`. En
  móvil el panel sigue siendo un drawer.

  ```tsx
  <KapiContextSlot title="Trámites" collapsedMode="mini">
    <KapiPanelList>
      <KapiPanelItem icon={<Inbox size={15} />} badge={22} badgeLabel="22 esperando tu acción">
        Mi trabajo
      </KapiPanelItem>
    </KapiPanelList>
  </KapiContextSlot>
  ```

- Panel plegado sin dejar nada: `KapiContextSlot` acepta además `collapsedMode="none"` (`KapiContextPanel`, no).
  Los tres valores describen qué queda al plegar en desktop: `hidden` (default) deja el botón de reabrir, `mini`
  la tira de íconos, `none` nada (ancho y borde en 0). **Con `none`, el panel no se puede volver a abrir solo**:
  exige `open` + `onOpenChange` y un gesto propio de la app (el demo del panel derecho usa su botón «Mostrar
  resumen»). En los dos modos que ocultan, el interior queda fuera del orden de tabulación; en `mini` sigue
  navegable con el teclado, porque ahí el interior **es** la tira que se ve. En móvil el drawer no cambia.

- Panel redimensionable: `resizable` en `KapiContextSlot` agrega un separador (`role="separator"`) que se
  arrastra y se mueve con las flechas, en pasos de 16px. El ancho es estado controlado: `width` /
  `defaultWidth` / `onWidthChange(width)`, acotado por `resizeRange`: `"normal"` 200–420px (el default) o
  `"wide"` 300–560px, un panel de lectura (`minWidth`/`maxWidth` siguen andando, en desuso), con 258px de
  base. El separador sólo aparece en desktop y con el panel desplegado. Con un `KapiLocaleProvider` en otro
  idioma hay que sumar la label `resize` de la clave `contextSlot`, que es la que lo nombra.

  ```tsx
  <KapiContextSlot title="Ficha" resizable resizeRange="wide">
    …
  </KapiContextSlot>
  ```

- Responsive: ≤ 1024px reduce padding; ≤ 768px el rail pasa a barra inferior y el panel a drawer con backdrop
  (en teléfono se reabre desde una fila arriba del contenido con el título del panel y la sección actual).
  Sin rail el drawer funciona igual. Breakpoint en `shell.css` y `SHELL_MOBILE_QUERY`.

### Migas en la cabecera de página

`KapiPageHeader` acepta `breadcrumbs` (los mismos ítems `{ label, onClick? }` de `KapiBreadcrumb`) y las dibuja
con `KapiBreadcrumb` arriba del título; vacío u omitido no dibuja nada. Con la cabecera colapsada se ocultan,
como el subtítulo. El nombre del `<nav>` sale de la clave `breadcrumb` del locale ("Ubicación").

```tsx
<KapiPageHeader
  title="Licencias médicas"
  breadcrumbs={[{ label: "Inicio", onClick: () => navigate("/") }, { label: "Licencias" }]}
  actions={<KapiButton tone="primary">Nueva solicitud</KapiButton>}
/>
```

### Plegar el panel en una pantalla densa (`useKapiPanelCollapse`)

Una pantalla de detalle con mucho contenido (un acta, una ficha) puede pedir el panel de navegación
plegado mientras está montada, y al salir vuelve a como estaba:

```tsx
function ActaDetalle({ acta }: { acta: Acta }) {
  useKapiPanelCollapse(); // o useKapiPanelCollapse(condición)
  return (
    <>
      <KapiPageHeader title={`Acta ${acta.numero}`} back={{ render: <Link to="/actas" /> }} />
      {/* … */}
    </>
  );
}
```

- Sólo en escritorio (en el celular el panel ya es un drawer) y como el botón de plegar: con
  `collapsedMode="mini"` queda la tira de íconos.
- Es un pliegue de vista: el `KapiContextSlot` no cambia su `open` ni llama a `onOpenChange`, así que lo
  que la app guarde con eso (la preferencia de la persona) no se pisa.
- Si la persona lo despliega a mano durante la visita, queda desplegado hasta que se va la pantalla; la
  próxima visita lo vuelve a plegar. Un panel que ya estaba plegado sigue plegado al salir.
- Los pedidos se cuentan: con dos pantallas que lo piden (una dentro de otra), el panel vuelve cuando se va
  la última.
- Lo respeta el panel de la izquierda (el de `KapiNavPanel`); `collapseOnRequest` en `KapiContextSlot`
  lo cambia (`false` para no plegarse, `true` en un panel de la derecha). Vale dentro de `KapiShell` y de
  `KapiAppFrame`; fuera, el hook no hace nada.

## Selección e ids tipados

- Estado controlado con nombre: `X` / `defaultX` / `onXChange(x)` (`KapiTree` y `KapiTable`:
  `selectedIds`/`defaultSelectedIds`/`onSelectedIdsChange` y `expandedIds`/`defaultExpandedIds`/`onExpandedIdsChange`; `KapiAccordion`: `openIds`/`defaultOpenIds`/`onOpenIdsChange`).
- El valor principal de un control de elección es `value` / `defaultValue` / `onChange(value)` (`KapiTabs`,
  `KapiSegmented`, `KapiFilterChips`, `KapiSelect`…; ver «Controlado o sin controlar» en Formularios).
- `KapiTabs`, `KapiSegmented` y `KapiFilterChips` aceptan `disabled` entero y por ítem (`{ id, label, disabled: true }`):
  la opción se ve atenuada, no se elige y las flechas la saltean (el mismo motor que los menús). `KapiTabs` y
  `KapiSegmented` suman `size: "sm" | "md"` (`KapiTabsSize`, `KapiSegmentedSize`) para barras compactas.
- Las listas de navegación reciben `activeId` + `onSelect(id)` (`KapiRail`, `KapiPanelGroup`,
  `KapiContextPanel`, `KapiNav`): la app es dueña del activo, normalmente desde el router.

### Pestañas que no entran: `overflow`

Una ficha con muchas secciones no entra en una fila. `KapiTabs` tiene tres formas de resolverlo:

- `overflow="menu"` (el default): quedan a la vista las que entran y las demás pasan a un botón «Más ▾»
  al final (`KapiMenuButton`, con `aria-haspopup` y `aria-expanded`), fuera del `tablist`. Era `scroll`
  hasta la 2.27: con la tira que scrollea no se veía que había más pestañas.
- `overflow="scroll"`: la tira scrollea de costado, con un botón de chevrón (‹ ›) en el borde que tiene
  más: un clic avanza una página. No suma paradas de Tab, porque las flechas ya recorren todas las
  pestañas y la activa siempre queda a la vista. Los nombres salen de `labels` (`previous` / `next`).
- `wrap`: las pestañas bajan de renglón, con cualquier `overflow`. Para pocas pestañas de nombre largo
  en una columna angosta.

```tsx
<KapiTabs items={secciones} value={tab} onChange={setTab} aria-label="Secciones" />
```

Con `menu`:

- **La activa siempre está en la fila.** Si la activa es una del menú (la eligieron ahí, o llegó por
  `value`), ocupa el lugar de la última visible y esa pasa al menú; el menú conserva el orden original.
- Las flechas recorren las visibles y «Más», en ciclo (después de la última visible y antes de la
  primera); Home y End van a la primera y la última visible. Las del menú se eligen desde el menú, que
  llama a `onChange` y deja el foco en la pestaña que activó, ya en la fila. Con pestañas-enlace
  (`render`) controladas, el menú no tiene clic que navegue: navega tú en `onChange`, igual que con las
  flechas.
- Se mide con `ResizeObserver` sobre la fila, que ocupa el ancho de su contenedor: en un contenedor que
  se ajusta a su contenido (`width: fit-content`, un ítem flex sin ancho) todo «entra» y no aparece el menú.
- La fila no scrollea ni muestra chevrones: se reparte para entrar. Si la activa queda sola y aun así no
  entra junto a «Más» (un nombre largo en un celular), se corta con «…» y su `title` lleva el nombre
  entero.
- El texto del botón es la clave `tabs.more` («Más»): `labels={{ more: "Otras" }}` o `KapiLocaleProvider`.
- `className`, `ref` y los atributos nativos siguen yendo al `tablist`; la fila es `.kapi-tabsbar`.

### Barra de navegación: `KapiNav`

Un contenedor, como el `Nav` de reactstrap: adentro van `KapiNavItem` (el `<li>`) y `KapiNavLink` (el
enlace). Por defecto es una lista de enlaces en un `<nav>` (no un `tablist`: se recorre con Tab y el
activo lleva `aria-current="page"`).

```tsx
<KapiNav aria-label="Secciones" variant="pills">
  <KapiNavItem>
    <KapiNavLink render={<Link to="/inicio" />} active={pathname === "/inicio"}>
      Inicio
    </KapiNavLink>
  </KapiNavItem>
  <KapiNavItem>
    <KapiNavLink render={<Link to="/alumnos" />} active={pathname === "/alumnos"} badge={3}>
      Alumnos
    </KapiNavLink>
  </KapiNavItem>
  <KapiNavItem>
    <KapiNavLink href="https://ayuda.ejemplo.com" newTab>
      Ayuda
    </KapiNavLink>
  </KapiNavItem>
</KapiNav>
```

`items` es la forma corta, con el mismo resultado (el tipo no deja mezclarla con `children`):

```tsx
const items: KapiNavEntry[] = [
  { id: "/inicio", label: "Inicio", render: <Link to="/inicio" /> },
  { id: "/alumnos", label: "Alumnos", render: <Link to="/alumnos" />, badge: 3 },
  { id: "/ayuda", label: "Ayuda", href: "https://ayuda.ejemplo.com", newTab: true }
];

<KapiNav aria-label="Secciones" items={items} activeId={pathname} variant="pills" />;
```

- `variant`: `underline` (barra bajo el activo, el default) · `pills` (píldora llena del `tone`) · `tabs`
  (pestañas con borde que se apoyan en el contenido). La barra y la píldora se deslizan con el motor
  compartido del indicador; con movimiento reducido saltan.
- `orientation="vertical"` para un menú lateral; `size` `sm` · `md` · `lg` (el alto sale de los tokens de
  control); `tone` cualquier `KapiTone` o una familia de la app; `justify` `start` · `center` · `end` ·
  `fill` (cada enlace crece según su texto) · `justified` (todos del mismo ancho).
- `KapiNavLink` es un `<a href>` nativo, el `<Link>` de tu router con `render`, o un `<button>` con `onClick`
  si no trae ninguno de los dos (con `items`, ese botón llama a `onSelect(id)`). `disabled`, `newTab`, `icon`
  y `badge`/`badgeTone`/`badgeLabel` como en el resto de la navegación.
- Las piezas sirven sueltas: un `KapiNavLink` dentro de otro contenedor no rompe; sin `KapiNav` arriba no
  hay indicador ni clases por parte.
- Como pestañas: `role="tablist"` en el `KapiNav` convierte cada enlace en una pestaña (`aria-selected`,
  tabindex móvil, flechas y Home/End). Marcá una `active` y conectá tu panel con `aria-controls`. Si sólo
  querés pestañas con sus paneles, `KapiTabs` ya los trae.
- En horizontal la barra se parte en renglones si no entra. Plegarla en un menú hamburguesa en pantallas
  chicas es de la app (por ejemplo con `useMediaQuery` y un `KapiOffcanvas`).
- Los ids son genéricos y se infieren de los ítems: con un setter tipado, un id ajeno no compila.

### Menú agrupado: `KapiNav groups`

Para un menú lateral largo (las secciones de una ficha), `groups` reparte los enlaces en grupos con
rótulo. Es una tercera forma, que no se mezcla con `items` ni con `children`, y siempre es vertical.

```tsx
const groups: KapiNavGroup<Seccion>[] = [
  {
    id: "general",
    label: "General",
    items: [
      { id: "resumen", label: "Resumen" },
      { id: "datos", label: "Datos" }
    ]
  },
  { id: "cursada", label: "Cursada", items: [{ id: "inscripciones", label: "Inscripciones" }] }
];

<KapiCard flush bordered title="Secciones">
  <KapiNav
    aria-label="Secciones"
    groups={groups}
    activeId={seccion}
    onSelect={irA}
    collapsible
    searchable
    labels={{
      search: "Buscar sección",
      searchPlaceholder: "Buscar sección…",
      noResults: "Ninguna sección coincide."
    }}
  />
</KapiCard>;
```

- `collapsible`: cada cabecera es un botón (`aria-expanded`) con el número de enlaces del grupo. Sin
  controlar abre sólo el grupo del activo, y se abre solo el grupo al que entra un activo nuevo;
  controlado con `openGroupIds` / `defaultOpenGroupIds` / `onOpenGroupIdsChange`. Sin `collapsible`
  los rótulos son títulos fijos y todo queda a la vista (lo que conviene dentro de una hoja o un modal).
- `singleOpen` (2.76.0): un solo grupo abierto a la vez, para un menú largo. Abrir uno cierra el otro, el abierto se
  puede cerrar, y cada vez que cambia el activo queda abierto sólo su grupo (ninguno, si no está en uno). La cabecera tocada no se mueve de su lugar
  aunque se cierre un grupo de más arriba. Controlado, `onOpenGroupIdsChange` avisa con un solo id.
- `searchable`: un buscador arriba filtra los enlaces de todos los grupos sin distinguir acentos ni
  mayúsculas (sobre el `label` si es texto, si no sobre el `id`), muestra abiertos los grupos que
  coinciden y, si no queda ninguno, avisa `labels.noResults` (`role="status"`). Los textos van en la
  clave `nav` del locale (`DEFAULT_NAV_LABELS`).
- Sin indicador deslizante (los grupos se pliegan y la búsqueda cambia la lista): el activo se pinta
  en el enlace, con fondo suave, un filo al inicio y la tinta del `tone` (`variant="pills"` lo llena).
  Los nombres largos parten de renglón: la columna no scrollea de costado.
- Está pensado para ir a sangre dentro de una `KapiCard flush`: el buscador y los grupos llevan su
  propio relleno y una línea entre ellos. `role="tablist"` no aplica a esta forma.

```tsx
type View = "list" | "grid";
const tabs: KapiTabItem<View>[] = [
  { id: "list", label: "Lista" },
  { id: "grid", label: "Grilla" }
];
const [view, setView] = useState<View>("list");

<KapiTabs items={tabs} value={view} onChange={setView} aria-label="Vista" />;

// `data` vuelve tipado en los callbacks del árbol.
const nodes: KapiTreeNode<{ code: number }>[] = [{ id: "fcye", label: "FCyE", data: { code: 12 } }];
<KapiTree nodes={nodes} onSelectedIdsChange={(ids, node) => console.log(ids, node.data?.code)} />;

// Sin `render`, `key` tiene que ser una propiedad de la fila.
type Persona = { id: number; nombre: string };
const columns: KapiTableColumn<Persona>[] = [
  { key: "nombre", label: "Nombre" },
  { key: "acciones", label: "", render: (p) => <KapiButton>Ver {p.nombre}</KapiButton> }
];
```

## Diálogos imperativos

Para el flujo "preguntar y seguir" (lo que en otros sistemas resuelve SweetAlert) no hace falta estado
`open` en cada pantalla: monta `KapiDialogHost` una vez (junto a `KapiToastContainer`) y llama a las
funciones desde cualquier handler.

```tsx
import { KapiDialogHost, kapiAlertDialog, kapiCloseDialogs, kapiConfirm, kapiLoading } from "@kapiuara/ui";

// Una vez, en la raíz de la app (dentro de `.kapi`):
<KapiDialogHost />;

const eliminar = async (persona: Persona) => {
  if (!(await kapiConfirm({ title: `¿Eliminar a ${persona.nombre}?`, message: "No se puede deshacer." })))
    return;
  await kapiLoading.run(api.eliminar(persona.id), "Eliminando…");
  await kapiAlertDialog({ title: "Eliminado", tone: "success" });
};
```

- `kapiConfirm(options)` → `Promise<boolean>`: `true` al confirmar, `false` ante Cancelar, X, Escape o fondo.
  Mismas opciones que `KapiConfirm` (`title`, `message`, `tone` `danger` · `warning` · `success` · `info` ·
  `question`, `confirmLabel`, `cancelLabel`).
- `onConfirm` (opcional, en `kapiConfirm`): acción que corre al confirmar, como `preConfirm` de SweetAlert. Mientras
  corre, el botón de confirmar muestra un spinner, los dos botones quedan deshabilitados y Escape/fondo/X no cierran.
  Si resuelve, el diálogo se cierra y la promesa da `true`; si rechaza, el diálogo sigue abierto con el error adentro
  (`role="alert"`: `error.message`, o `labels.error` de `confirm`, "No se pudo completar la acción") y se puede
  reintentar o cancelar (`false`). Un rechazo que no es `Error` ni string muestra el texto por defecto. La promesa
  tiene que terminar: mientras corre no hay forma de cerrar el diálogo; `kapiCloseDialogs()` lo cierra igual
  (resuelve `false`) pero la acción ya iniciada sigue.

```tsx
const ok = await kapiConfirm({
  title: "¿Enviar la solicitud?",
  tone: "question",
  onConfirm: () => api.enviar(solicitud) // si falla, el mensaje queda en el diálogo
});
```

- `input` (`{ label, required, multiline, maxLength }`): un campo de texto dentro del diálogo, para pedir un motivo.
  Toma el foco inicial y `onConfirm` recibe lo escrito, sin espacios en los extremos; por eso con `input` el tipo
  exige `onConfirm`. Obligatorio y vacío no confirma: marca el campo (`labels.required`) y le devuelve el foco. Con
  una sola línea, Enter confirma. Si la acción falla, el texto queda para reintentar. Para más de un campo va un
  `KapiModal`.
- `secondaryAction` (`{ label, onClick }`): una segunda salida entre Cancelar y Confirmar. `onClick` recibe el mismo
  texto y corre con las mismas reglas que `onConfirm` (el spinner sale en su propio botón), pero la promesa da **`false`**: `true` es sólo la principal.

```tsx
await kapiConfirm({
  title: "¿Rechazar la solicitud?",
  tone: "warning",
  confirmLabel: "Rechazar",
  input: { label: "Motivo", required: true, multiline: true },
  onConfirm: (motivo) => api.rechazar(id, motivo),
  secondaryAction: { label: "Devolver", onClick: (motivo) => api.devolver(id, motivo) }
});
```

- `kapiAlertDialog(options)` → `Promise<void>`: aviso modal con un solo botón (`title`, `message`, `tone` `success` ·
  `danger` · `info` · `warning`, `acceptLabel`, default `labels.accept`: "Aceptar").
- `kapiLoading(message?)` → `{ update, close }`: carga bloqueante (sin Escape ni fondo). Varias abiertas a la vez
  se muestran como una sola con el mensaje de la más reciente. `kapiLoading.run(promesa | fn, message?)` la cierra
  en el `finally`.
- Abrir una confirmación o un aviso **cierra las cargas abiertas con `kapiLoading()`** (como SweetAlert, que muestra
  uno por vez): `kapiLoading(); api().then(() => kapiAlertDialog({ tone: "success", … }))` no deja ninguna carga
  detrás, y los handles de esas cargas quedan sin efecto. La de `kapiLoading.run` no se cierra (la cierra su
  `finally`): se oculta mientras haya un diálogo y vuelve al responderlo, así
  `kapiLoading.run(async () => { if (await kapiConfirm(…)) await guardar(); })` sigue cubriendo `guardar()`.
  Toda carga abierta con un diálogo visible tampoco se dibuja (quedaría encima y no se podría responder): aparece
  al vaciarse la cola.
- `kapiCloseDialogs()`: cierra todo. Resuelve los diálogos en cola como cerrados (`kapiConfirm` → `false`,
  `kapiAlertDialog` → `undefined`) y cierra todas las cargas (p. ej. al cambiar de ruta o cerrar sesión).
- Las confirmaciones y avisos se encolan y se muestran de a uno; los pedidos hechos antes de montar el host esperan.
  Si se encola sin ningún host montado, la consola avisa una vez (`console.warn`) para que la promesa no quede
  colgada en silencio.
- Textos: clave `dialog` (`accept`, `loading`) y, para la confirmación, la clave `confirm` de `KapiConfirm`.

## Select async y creatable

`KapiSelect` cubre los modos de react-select sin dependencias: grupos (`{ label, options }`), búsqueda remota y
creación de opciones.

```tsx
<KapiSelect
  aria-label="Ciudad"
  value={ciudad}
  onChange={setCiudad}
  loadOptions={(query, { signal }) => api.ciudades(query, { signal })}
/>

<KapiSelect multiple value={tags} onChange={setTags} options={opciones} onCreate={(text) => crearTag(text)} />
```

- `loadOptions(query, { signal })`: se llama tras `loadDelay` ms sin tipear (default 300); el pedido anterior se
  aborta y una respuesta vieja nunca pisa a una nueva. `options` pasa a ser la lista inicial (query vacía). Si falla
  (rechazo o `throw`), el menú muestra `labels.loadError`; al cerrar y reabrir se vuelve a cargar.
- Los resultados quedan asociados a su búsqueda: pasar otra identidad de `loadOptions` (p. ej. una función inline)
  no los invalida ni recarga. Para forzar una recarga, remonta el select con otra `key`.
- Las opciones elegidas conservan su label aunque ya no estén en la lista cargada.
- Valor precargado (formulario de edición): pasa su opción en `options`
  (`options={[{ value: persona.id, label: persona.nombre }]}`) para que se vea el label. Un valor sin opción
  conocida nunca se muestra (sería un id en pantalla): el control dibuja un «…» apagado hasta que llega su
  opción (el formulario envía el valor igual, se puede limpiar, el lector oye «Cargando…» y `renderValue` no
  se llama); vale para chip, campo y cada etiqueta de un múltiple, y para opciones estáticas que todavía no
  llegaron, salvo con `loading`, que sigue mostrando el placeholder.
- `onCreate(text)`: ofrece `Crear "texto"` cuando ninguna opción coincide exactamente. Si devuelve (o resuelve) una
  opción, queda elegida; si no devuelve nada, el padre actualiza `options`/`value`. Mientras una promesa de
  `onCreate` corre, la fila se oculta (no hay duplicados) y el control queda `aria-busy`; lo tipeado mientras tanto se
  conserva. Si la promesa se rechaza, el menú muestra `labels.createError` y se puede reintentar.

### Select: números y booleanos como valor

El `value` de una opción puede ser texto, número o booleano, y `onChange` lo devuelve tal cual: un id numérico no
necesita `String(id)` al armar las opciones ni `Number(v)` al recibirlo.

```tsx
<KapiSelect
  label="Sede"
  options={sedes.map((s) => ({ value: s.id, label: s.nombre }))}
  value={sede} // number | null
  onChange={setSede}
/>
```

- `0` y `false` son valores; «sin selección» es sólo `null`. En un texto, `""` sigue contando como vacío.
- Se compara por igualdad estricta: con opciones de número, un `value="7"` no elige nada (y no compila).
- Todas las opciones de un select son del mismo tipo. Un envoltorio de la app se tipa con
  `KapiSelectPropsOf<number>`; `KapiSelectProps` sigue siendo el de texto. En un `<form>`, con `name`, viajan como texto.

### Select: contenido propio de opciones y valor

- `renderOption(opt, ctx)` dibuja cada opción del menú; `ctx` trae `{ selected, active, disabled, query }`
  (`KapiSelectRenderContext`), como el `renderOption` de `KapiAutocomplete`. La forma de un argumento sigue
  valiendo. Es el equivalente del `renderLabel` de `KapiTree`: `label` sigue nombrando y buscando la opción.
- `renderValue(selected)` dibuja el disparador cerrado con valor: en simple reemplaza el texto de la opción, en
  `multiple` reemplaza los chips. Recibe las opciones elegidas en orden; sin valor se ve el `placeholder` y no se
  llama. Lo que oye un lector de pantalla sigue saliendo de los `label`.

```tsx
<KapiSelect<Carrera>
  options={carreras}
  value={carrera}
  onChange={setCarrera}
  renderOption={(o, { query }) => <Resaltado texto={o.label} buscado={query} />}
  renderValue={(sel) => `${sel.length} carreras`}
  multiple
/>
```

### Select: dejarlo vacío (`clearable`, `allowDeselect`)

Un select simple elegido no vuelve a `null` solo: elegir de nuevo la misma opción cierra el menú y nada más.
Para que se pueda vaciar hay dos props, y se combinan:

- **`clearable`** agrega la X de limpiar mientras hay valor (`onChange(null)`; `[]` con `multiple`). La X no
  está en el orden de tabulación; con el teclado, **Backspace** o **Delete** con el control enfocado y la
  búsqueda vacía hacen lo mismo.
- **`allowDeselect`** hace que volver a elegir la opción elegida la quite (`onChange(null)`), con el mouse o con
  Enter: lo que hacía `Select` de Mantine por defecto. Sólo en el modo simple.

```tsx
<KapiSelect
  label="Unidad"
  clearable
  allowDeselect
  placeholder="Sin unidad"
  options={unidades}
  value={unidad}
  onChange={setUnidad}
/>
```

Si el campo es obligatorio, no lo hagas vaciable: el `required`/`invalid` del contrato de campo lo marca, pero no
impide limpiarlo.

### Select: opción «Todas» (`allOption`)

Para un filtro donde "sin filtro" es una elección más, `allOption` agrega primero en el menú una opción que
equivale a `null`: con `value={null}` el control la muestra (en lugar del `placeholder`) y elegirla llama a
`onChange(null)`; en el `<form>` viaja vacía. `true` usa `labels.all` ("Todas", clave `select` del locale); un
string la reemplaza para otro género o un texto propio. Sólo en el modo simple.

```tsx
<KapiSelect
  aria-label="Dependencia"
  allOption="Todas mis dependencias"
  options={dependencias}
  value={filtros.dependencia}
  onChange={(dependencia) => setFiltros({ ...filtros, dependencia })}
/>
```

Diferencia con `clearable`: limpiar vuelve a `null` y deja ver el `placeholder` (el control queda "vacío");
`allOption` hace de `null` un valor con nombre, elegible desde el menú y con el teclado. Juntos, la X aparece
sólo con un valor elegido y limpiar vuelve a "Todas".

### Select en modo chip (fila de filtros)

`variant="chip"` dibuja el disparador como el chip de filtro del sistema (`.kapi-filterchip`, la misma caja que
`KapiDatePicker` y `KapiDateRangePicker` con `label`/`icon`, y que `KapiSearchChip`), con el ancho de su contenido.
`icon` y `label` van adentro del chip ("Estado: Activo") y, sin `aria-label` ni `KapiField`, `label` también nombra
al control. Busca como cualquier select: al tipear filtra (o llama a `loadOptions`), y `searchable={false}` lo
deja sin búsqueda. El campo de búsqueda no aporta ancho (ni vacío ni al tipear): el chip mide lo mismo que sin
buscador, y lo tipeado se desplaza dentro. Mantiene todo lo de `KapiSelect`: contrato de
campo (`name`, `onBlur`, `ref`, `invalid`/`required`), opciones `{ value, label, disabled }`, teclado y
`defaultValue`.

```tsx
<div className="kapi-filters">
  <KapiSelect
    variant="chip"
    label="Estado"
    icon={<Filter size={14} />}
    options={estados}
    value={estado}
    onChange={setEstado}
  />
  <KapiDatePicker label="Fecha" icon={<CalendarDays size={14} />} value={fecha} onChange={setFecha} />
</div>
```

## Árbol con hijos diferidos (`loadChildren`)

Un árbol de unidades académicas, carpetas o un organigrama no se trae entero: cada rama se pide al abrirla.
`KapiTree` se encarga del ciclo completo con `loadChildren`.

```tsx
const [nodes] = useState<KapiTreeNode[]>([
  { id: "fac", label: "Facultades", hasChildren: true },
  { id: "bib", label: "Biblioteca" }
]);

<KapiTree
  aria-label="Unidades"
  nodes={nodes}
  loadChildren={(node, { signal }) => api.hijos(node.id, { signal })}
/>;
```

- `hasChildren: true` es lo que marca un nodo como diferido: se dibuja expandible aunque no tenga `children`.
- `loadChildren(node, { signal })` se llama **una vez** por nodo, al expandirlo. Llega el nodo entero, no su id, así
  que `node.data` sirve para armar el pedido. Mientras corre, el nodo muestra el spinner y queda `aria-busy`; cuando
  resuelve, los hijos entran al árbol con su `aria-level`/`aria-setsize`/`aria-posinset` ya calculados.
- Si falla (rechazo o `throw`), el nodo muestra `labels.error` —asociado por `aria-describedby`, así que un lector de
  pantalla lo anuncia al llegar al nodo— y un botón `labels.retry` que vuelve a pedir. El nodo queda expandido para
  que se pueda reintentar: un error **no** es un subárbol cargado y vacío.
- El pedido se **aborta** por el `signal` al cerrar el nodo y al desmontar el árbol. Un aborto no deja error: no
  falló nada, se canceló. Cerrar y volver a abrir vuelve a pedir; un nodo que ya cargó, no.
- Un nodo que viene con sus `children` en `nodes` nunca se pide, aunque también tenga `hasChildren`.
- `loadChildren` **gana** sobre `onExpand`: con las dos puestas, `onExpand` no se llama. `onExpand` sigue existiendo
  para quien maneja el ciclo por su cuenta (poner `loading: true`, mezclar los hijos en sus `nodes`), pero no tiene
  estado de error, así que un subárbol que falló se queda ahí pareciendo vacío. Para código nuevo, `loadChildren`.
- El estado de las cargas lo guarda el componente, no `nodes`: tus `nodes` son tuyos y no hay que escribirles banderas.

## Árbol: reordenar con el teclado (`onReorder`)

```tsx
const [nodes, setNodes] = useState(UNIDADES);

<KapiTree
  aria-label="Unidades"
  nodes={nodes}
  onReorder={(next, { node, from, to, parentId, total }) => {
    setNodes(next);
    api.guardarOrden(parentId, next);
  }}
/>;
```

- `Alt+↑` / `Alt+↓` mueven el nodo enfocado **entre sus hermanos**. Sin `onReorder` las teclas no hacen nada y
  el evento llega entero a la app: `Alt+Flechas` es un atajo que un consumidor puede estar usando.
- Al llegar al primero o al último de su nivel **no pasa al nivel de arriba**: un «mover abajo» que saca al nodo
  de su padre no es un reordenamiento, es una mudanza que nadie pidió. En un árbol de permisos o de carpetas, eso
  es destructivo.
- El árbol no es dueño de `nodes`: propone el orden nuevo y el consumidor lo aplica, como con `selectedIds`. El
  `detail` trae `node`, `from`, `to`, `parentId` y `total`, que alcanza para persistir el cambio sin recorrer el
  árbol de nuevo.
- Un nodo `disabled` no se mueve.
- **El movimiento se anuncia** en una región viva (`labels.moved`, «{label}: posición {n} de {total}»). No es un
  extra: el foco se queda en el mismo nodo con el mismo nombre, así que sin el anuncio alguien que no ve la
  pantalla no se entera de nada.
- WCAG 2.2 · 2.5.7 (Dragging Movements) pide una alternativa a arrastrar. Acá el teclado no es la alternativa, es
  el único camino.

## Árbol: renombrar en el lugar (`onRename`)

```tsx
<KapiTree aria-label="Unidades" nodes={nodes} onRename={(node, next) => api.renombrar(node.id, next)} />
```

- `F2` sobre el nodo enfocado abre un campo con su nombre **ya seleccionado** (renombrar casi siempre es
  reemplazar, no corregir una letra). Enter confirma, Escape cancela, y salir del campo confirma, como en un
  explorador de archivos.
- No se llama con un nombre vacío ni con el mismo de antes: borrar el texto no es renombrar, y si nada cambió
  no hay nada que persistir.
- **El campo se queda con todas sus teclas.** Sin eso, escribir dispararía el type-ahead del árbol, `Home` saltaría
  al primer nodo y las flechas moverían el foco fuera de lo que estás escribiendo. Y el Escape que cancela no sube
  al modal que contiene al árbol: si no, cancelar un rename cerraría el diálogo entero.
- Un nodo `disabled` no se renombra. Sin `onRename`, `F2` no hace nada.
- Mientras se edita, el nodo conserva su nombre accesible: la etiqueta sigue en el DOM aunque no se vea, porque el
  `aria-labelledby` del `treeitem` apunta a ella.

## Árbol: menú de acciones por nodo (`nodeActions`)

```tsx
<KapiTree
  aria-label="Unidades"
  nodes={nodes}
  nodeActions={(node) => [
    { label: "Renombrar", onClick: () => renombrar(node) },
    { sep: true },
    { label: "Borrar", tone: "danger", onClick: () => borrar(node) }
  ]}
/>
```

- Devuelve `KapiMenuItem[]`, los mismos ítems que `KapiContextMenu` y el menú de fila de `KapiTable`: acciones,
  separadores (`{ sep: true }`) y encabezados.
- Un arreglo vacío no dibuja el botón, y un nodo `disabled` tampoco lo tiene (coherente con renombrar y
  reordenar: si el nodo no es accionable, no se le ofrecen acciones).
- **El botón sigue al nodo enfocado**, con el mismo tabindex itinerante que los nodos, así el árbol sigue siendo
  UNA parada de tabulación: con un botón tabulable por fila, cruzar un árbol de 10.000 nodos serían 10.000 Tabs.
  Se llega al nodo con las flechas y a su menú con Tab.
- Abierto con el teclado, el menú cuelga del botón y no de la esquina de la pantalla: un Enter sobre un botón
  genera un click sin coordenadas, y posicionar con eso manda el menú lejos del nodo que lo abrió.
- Su nombre accesible nombra al nodo (`labels.actions`, «Acciones de {label}»): «Más acciones» repetido por fila
  no le sirve a nadie que navegue por lista de botones.

## Lista de acciones: `KapiActionList`

Las acciones de una ficha o de una pantalla de ajustes, agrupadas: un título por grupo y una
superficie con borde por grupo, con una fila por acción. La fila entera es un `<button>`: el título es
su nombre accesible y la bajada y el estado su descripción.

```tsx
<KapiActionList
  groups={[
    {
      id: "datos",
      label: "Datos personales",
      items: [
        {
          id: "editar",
          title: "Editar datos",
          description: "Datos personales y de contacto.",
          icon: <Pencil />
        },
        { id: "vincular", title: "Vincular acceso", icon: <Link />, tag: <KapiTag>Sin vincular</KapiTag> }
      ]
    }
  ]}
  onSelect={(id) => abrir(id)}
/>
```

- `items` en vez de `groups` dibuja una sola superficie sin título. `groupTitleAs` elige el nivel de
  los títulos (`h3` por defecto) para que entren en el esquema de la página.
- `icon` va en un `KapiIconTile` suave del color de `tone` (un `KapiTone` o una familia de la app);
  `tag` es lo que la app quiera mostrar como estado (un `KapiTag`, un `KapiBadge`); `disabled` atenúa
  la fila y no la deja tocar.
- `searchable` suma un buscador que filtra por título y bajada (o `searchText`) en todos los grupos,
  sin distinguir acentos ni mayúsculas, y avisa `labels.noResults` si no queda nada (clave
  `actionList` del locale). Para listas cortas no hace falta. `autoFocusSearch` lo abre
  con el foco, para una lista dentro de un panel o un diálogo.
- Para accesos que se ven como tarjetas sueltas en una grilla va `KapiAccessCard`.

## Árbol de navegación: `wrap`, `guides`, `strongRoots` y `markSelected`

```tsx
<KapiTree aria-label="Documentos" nodes={secciones} wrap guides strongRoots markSelected />
```

- `wrap` parte las etiquetas largas en renglones, siempre entre palabras; el chevron queda con el primero. Una fecha o una
  versión que no entra ni sola termina en «…» en vez de partirse.
- Un nombre cortado se lee entero al pasar el mouse o enfocar el nodo, con `wrap` o sin él.
- `maxIndent` (3 por defecto) es cuántos niveles corren hacia adentro; de ahí en más quedan alineados.
- `guides` dibuja una línea por grupo bajo el chevron del padre. No aplica con `virtual` (lista plana).
- `strongRoots` pone el primer nivel en seminegrita y tinta plena; el nodo seleccionado conserva su estilo.
- `markSelected` suma una barra primaria al inicio del resaltado del seleccionado.
- `searchable` pone un buscador arriba: deja lo que coincide con sus ancestros abiertos, y al borrarlo vuelve lo que
  estaba abierto. Busca en el `label` de los nodos ya cargados; con `loadChildren`, los que faltan no aparecen.
- Con puntero grueso las filas ya miden `--kapi-tap` (44px): no hace falta subirlas desde la app.

Son clases modificadoras de la raíz (`kapi-tree--wrap`, `--guides`, `--strong-roots`, `--mark-selected`): no hace falta
pisar `.kapi-tree__*` desde la app.

### Entrar de a una rama (`opensAsBranch`)

En un panel angosto, un árbol de muchos niveles se vuelve ilegible. `opensAsBranch` dice en qué nodos se **entra**: el
árbol muestra sólo esa rama, con su nombre de título y un botón «Volver a …» arriba.

```tsx
const enSeccion = (_: KapiTreeNode, nivel: number) => nivel === 1;

<KapiTree
  aria-label="Páginas"
  nodes={nodes}
  opensAsBranch={enSeccion}
  branchId={rama}
  onBranchIdChange={setRama}
  selectedIds={[pagina]}
  onSelectedIdsChange={(_, node) => navegar(node.id)}
/>;
```

- Sin `branchId` maneja la rama solo y arranca en la del nodo seleccionado. Controlado, `treeBranchOf(nodes, pagina,
enSeccion)` da la rama donde se ve una página, para seguirla cuando cambia la dirección.
- Elegir una rama la selecciona (`onSelectedIdsChange`) y entra; tocar el título la vuelve a seleccionar. La flecha
  derecha también entra. Escape, o la flecha izquierda en el primer nivel, vuelve.
- Al entrar, el foco va al primer elemento; al volver, al nodo del que se salió. Un `branchId` que cambia la app no
  mueve el foco.
- `searchScope="all"` busca en todo el árbol aunque haya una rama abierta: cada coincidencia sale con su camino, elegirla
  abre la rama donde está y borrar la búsqueda la muestra. Por defecto (`"branch"`) busca en la rama abierta.
- `revealSelected` (con ramas o sin ellas) corre la lista hasta el nodo elegido al montar y cuando cambia la selección. Mueve
  sólo el panel donde scrollea, nunca la página, y no abre lo que está cerrado.
- Es optativo: sin `opensAsBranch` el árbol es el de siempre. Con `branchBelow={300}` se adapta solo: entra de a una
  rama cuando su lugar mide menos de 300 px y, si se ensancha, vuelve al árbol completo con esa rama desplegada.
- Los demás nodos se despliegan como siempre; una hoja nunca es una rama. El buscador busca dentro de la rama abierta.
- Textos: `labels.back` («Volver a {label}»), `labels.backToStart` y `labels.opensBranch`. Partes: `branch`, `back` y
  `title`.

## Migas de contexto (`KapiBreadcrumb muted`)

Encima del título de un documento las migas son contexto, no la acción principal: `muted` pone los enlaces
en el gris del texto secundario (toman el color de enlace al pasar por encima) y la página actual en tinta.

```tsx
<KapiBreadcrumb
  muted
  items={[{ label: "Inicio", href: "/" }, { label: "Guías", href: "/guias" }, { label: "Alta" }]}
/>
```

En `KapiPageHeader` es `mutedBreadcrumbs` (junto a `breadcrumbs`).

## Anterior y siguiente al pie de un documento (`KapiPrevNext`)

```tsx
<KapiPrevNext
  prev={{ title: "Alta de usuarios", render: <Link to="/alta" /> }}
  next={{ title: "Bajas", href: "/bajas" }}
/>
```

- Un `<nav>` con nombre («Páginas vecinas», clave `prevNext` del locale) y dos enlaces con rótulo y título.
- El siguiente queda siempre en la columna de la derecha, aunque no haya anterior; sin ninguno no dibuja nada.
- `href` dibuja un `<a>`; `render` el `<Link>` del router (gana sobre `href`). No se imprime.

## Tooltip: envolviendo o por id

```tsx
// Envolviendo al disparador: la forma normal.
<KapiTooltip label="Guarda y cierra"><KapiButton iconOnly icon={<Save />} /></KapiTooltip>

// Por id: NO agrega ningún nodo alrededor del disparador. Es la forma que necesita migrar
// `UncontrolledTooltip target={id}` de reactstrap, que tampoco envuelve.
<KapiButton id="guardar" iconOnly icon={<Save />} aria-label="Guardar" />
<KapiTooltip target="guardar" label="Guarda y cierra" />
```

El tipo obliga a elegir una de las dos: `children` o `target`, nunca las dos.

| Prop        | Qué hace                                                                          |
| ----------- | --------------------------------------------------------------------------------- |
| `multiline` | El texto corta en varias líneas (tope 280px). Sin esto va en una sola.            |
| `disabled`  | No se abre **y no deja el `aria-describedby`** puesto.                            |
| `openDelay` | Milisegundos antes de abrir con el mouse. El foco de teclado no espera.           |
| `opened`    | Lo controla el consumidor: con la prop definida, el hover y el foco no lo mueven. |

Con `target`, el componente le cuelga los eventos y el `aria-describedby` al elemento del id y
**los limpia al desmontar o al cambiar de id**, dejando el atributo como estaba: un
`aria-describedby` que apunta a una burbuja que ya no existe es peor que ninguno, porque el lector
anuncia el nombre y después nada. Un `target` que no existe no rompe.

## Archivos: visor y descarga

`KapiFileViewer` muestra un archivo a partir de una URL o de un Blob (la respuesta de una API), sin dependencias:

```tsx
<KapiFileViewer src={blob} fileName="constancia.pdf" />
<KapiFileViewer src="/archivos/foto.jpg" title="Foto del DNI" height="240px" />
```

- PDF → `<object>`; si el navegador no tiene visor (p. ej. en móviles) se ve un aviso con la descarga. Imágenes →
  `<img>` (alt = `title` o el nombre); texto plano y JSON → `<iframe sandbox>`; el resto (CSV, Excel, ZIP…) → una
  tarjeta con el nombre y el botón de descarga.
- El tipo sale de `type`, del tipo del Blob o de la extensión del nombre/URL. Un Blob recibe una URL temporal que se
  revoca al cambiarlo o al desmontar. `downloadable={false}` quita la descarga; con una URL hay además un enlace
  para abrirla en otra pestaña. Textos: clave `fileViewer`.
- Solo acepta URLs relativas, `http(s):`, `blob:` o `data:` de imagen/PDF; otra (`javascript:`…) muestra el aviso
  sin enlaces. El PDF por URL va en un `<object>` sin sandbox: si la URL es del mismo origen y el servidor devuelve
  HTML (un archivo subido con un Content-Type errado), ese HTML corre en el origen de la app. Para archivos subidos
  por usuarios, pasa un Blob con su `type`.

Para descargar sin mostrar, los helpers de `hooks` reemplazan a `file-saver` y al `<a download>` manual:

```ts
const res = await fetch(url);
const name = fileNameFromContentDisposition(res.headers.get("Content-Disposition")) ?? "reporte.xlsx";
downloadBlob(await res.blob(), name);
```

`fileNameFromContentDisposition` sigue la RFC 6266 (`filename*=UTF-8''…` gana sobre `filename`) y descarta rutas;
`fileKind(mimeOrName)` devuelve `"pdf" | "image" | "text" | "other"`; `useObjectUrl(blob)` devuelve una URL temporal
para usar en tu propio markup.

### Adjuntos en lista

`KapiFileList` (`<ul>`) y `KapiFileItem` (`<li>`) muestran una fila por adjunto: ícono según el tipo (MIME o
extensión), nombre recortado, metadatos («detalles · tamaño · fecha»), un `status` (badge) y `actions`. Con
`onOpen`, el nombre es un botón (p. ej. para abrir la previa en un `KapiFileViewer`).

```tsx
<KapiFileList aria-label="Adjuntos">
  <KapiFileItem
    name="nota.pdf"
    size={248320}
    date={fecha}
    details={["Nota", "Ana Pérez"]}
    status={
      <KapiBadge tone="success" size="sm">
        Verificado
      </KapiBadge>
    }
    onOpen={verPrevia}
    actions={<KapiIconButton aria-label="Descargar nota.pdf" icon={<Download />} />}
  />
</KapiFileList>
```

Formateo sin dependencias (en `hooks`): `formatFileSize(1536)` → "1,5 KB" (base 1024, un decimal como máximo);
`formatRelativeTime(fecha, ahora?, locale?)` → "hace 5 minutos" (trunca, nunca "hace 60 minutos");
`formatDate(fecha)` → "12 mar 2026"; `isoDateTime(fecha)` da el valor de `<time dateTime>`. Una fecha inválida
devuelve "" (o `null` en `isoDateTime`).

## Comentarios

`KapiComment` es un comentario de un hilo: avatar, autor, fecha relativa (con la fecha completa en el `title`),
`body`, `meta` («editado»), `actions` y respuestas como `children` (se indentan un solo nivel). `now` fija la hora
de referencia. `KapiCommentComposer` es la caja para escribir: `onSubmit(texto)` recibe el texto recortado (si devuelve una promesa, el compositor queda ocupado y se vacía solo si resuelve: un rechazo conserva el borrador),
Ctrl/⌘ + Enter envía, Enter solo agrega un salto de línea y el botón queda deshabilitado con el texto vacío. Cumple
el contrato de campo (`name`, `onBlur`, `ref` al textarea, `invalid`/`required`); textos en la clave
`commentComposer`.

```tsx
<KapiComment author="Ana Pérez" date={fecha} body="Falta la firma." meta="editado">
  <KapiComment author="Bruno Díaz" date={otra} body="Ya la pedí." />
</KapiComment>
<KapiCommentComposer onSubmit={(texto) => agregar(texto)} />
```

### Toasts con acción

`kapiToast.success|danger|info|warning(mensaje, opciones?)` acepta `{ duration, action: { label, onClick } }`
(sigue aceptando un número como duración). La acción es un botón dentro del toast: ejecuta y lo cierra, sin mover
el foco. Con acción y sin `duration`, el toast dura 6 s (`TOAST_ACTION_DURATION`).

**Los errores no se cierran solos.** Sin `duration`, un toast `danger` (`kapiToast.danger`, el resultado
rechazado de `kapiToast.promise`, `show({ tone: "danger" })`) queda hasta que el usuario lo cierra: a los
2,8 s se iba antes de leerlo y parecía que no había pasado nada. `success`, `info` y `warning` siguen
cerrándose solos (`TOAST_DEFAULT_DURATION`, 2,8 s). Una `duration` explícita lo anula:
`kapiToast.danger("Sin conexión", { duration: 5000 })`.

```ts
kapiToast.success("Trámite creado", { action: { label: "Ver trámite", onClick: () => abrir(id) } });
```

Los toasts quedan encima de un modal abierto: la pila es `popover="manual"` (top layer) y, mientras hay un
modal nativo abierto, vive dentro del de arriba (fuera de él todo es `inert`), así la acción sigue siendo
clickeable. No hace falta montar otro `KapiToastContainer` dentro del modal.

### Toasts: forma objeto, persistentes, `update` y `promise`

Además del texto, cada atajo y `kapiToast.show` aceptan la forma objeto. Todo devuelve el id.

```ts
kapiToast.show({ tone: "warning", title: "Sesión por vencer", description: "Guarda antes de 5 minutos." });
kapiToast.success({ title: "Exportado", description: "12 filas" });

// Persistente: `duration: null` (o `Infinity`) queda hasta que se cierra.
const id = kapiToast.info("Sincronizando legajos…", { duration: null });
kapiToast.update(id, { tone: "success", title: "Legajos al día", duration: 3000 }); // `duration` reinicia el timer
kapiToast.dismiss(id);

// Carga → resultado: toast persistente con spinner que pasa a success o danger. Devuelve la misma promesa.
await kapiToast.promise(guardar(datos), {
  loading: "Guardando…",
  success: (r) => ({ title: "Guardado", description: `Legajo ${r.legajo}` }),
  error: (e) => `No se pudo guardar: ${String(e)}`
});
```

- **Pausa:** con el puntero encima de la pila o el foco adentro, los timers se congelan y al salir siguen con lo
  que les faltaba.
- **Anuncios:** la pila es `aria-live="polite"`; los `danger` van arriba, en un grupo `aria-live="assertive"` que
  está montado desde el inicio, así se anuncian con prioridad y una sola vez.
- `kapiToast.update(id, { description: null })` quita la descripción; un `id` propio en `show` actualiza ese toast
  si sigue vivo en vez de apilar otro.

### Alertas: ícono y descartables

`KapiAlert` acepta `icon` (sin la prop, el del tono; `false` lo oculta; un nodo propio lo reemplaza) y `onClose`,
que dibuja una X a la derecha con nombre accesible «Cerrar aviso» (`labels.close`, clave `alert`). El aviso no se
desmonta solo: el padre lo saca en `onClose`.

```tsx
{
  visible && (
    <KapiAlert tone="info" icon={false} title="Nuevo plan de estudios" onClose={() => setVisible(false)}>
      Revisa las equivalencias antes de inscribirte.
    </KapiAlert>
  );
}
```

## Chat

La familia de chat está en `src/components/chat/` y se importa del paquete como el resto. Son seis piezas
chicas que se componen; ninguna sabe de red, de usuarios ni de tu modelo de mensajes.

- `KapiMessageBubble`: una burbuja (entrante o saliente), con hora, estado de entrega, cita de respuesta y un
  slot para adjuntos. Su `grouping` redondea las esquinas de una corrida del mismo autor.
- `KapiChatThread`: la zona que scrollea. Sigue al fondo cuando entra un mensaje, **no** mueve el scroll si el
  usuario subió a leer (lo avisa con una píldora, `unseen`) y baja siempre al cambiar `followKey`. Si estaba al
  fondo, sigue ahí cuando la zona se achica (el teclado del celular, un panel más bajo) o cuando llega la
  fuente y el texto crece.
- `KapiChatDivider`: el separador de día o de no leídos (`tone="unread"`).
- `KapiComposer`: el campo de escritura al pie. Textarea que crece, acciones a los lados (`leading`/`trailing`)
  y botón de envío.
- `KapiChatList`: la lista de conversaciones (avatar, nombre, hora, preview y contador de no leídos). La app es
  dueña de la conversación activa: `activeId` + `onSelect(id)`.
- `KapiTypingIndicator`: el aviso «Fulano está escribiendo…». `names` vacío no dibuja nada.

La lógica es pura y va aparte: `groupChatMessages` convierte los mensajes (en orden cronológico) en renglones
(`day`, `unread`, `message`) y decide la posición de cada burbuja dentro de su corrida; `formatDayLabel` pone
«hoy», «ayer» o el día de la semana al separador. El tipo de tu mensaje extiende `KapiChatMessage`
(`id`, `authorId`, `at`, `status?`) con lo que quieras.

```tsx
const entries = groupChatMessages(messages, { meId: "yo", firstUnreadId });

<KapiChatThread followKey={sent} unseen={unseen}>
  {entries.map((e) =>
    e.kind === "day" ? (
      <KapiChatDivider key={e.key}>{formatDayLabel(e.at)}</KapiChatDivider>
    ) : e.kind === "unread" ? (
      <KapiChatDivider key={e.key} tone="unread">{`${e.count} sin leer`}</KapiChatDivider>
    ) : (
      <KapiMessageBubble key={e.key} outgoing={e.outgoing} grouping={e.grouping} time={hora(e.message.at)}>
        {e.message.text}
      </KapiMessageBubble>
    )
  )}
</KapiChatThread>
<KapiTypingIndicator names={escribiendo} />
<KapiComposer onSubmit={(texto) => enviar(texto)} />
```

**El atajo de envío:** en `KapiComposer` Enter envía y Shift + Enter hace un salto de línea (`submitOn="enter"`,
el valor por defecto; `submitOn="modifier"` lo pasa a Ctrl/⌘ + Enter). `KapiCommentComposer` **no cambia**: sigue
enviando con Ctrl/⌘ + Enter y Enter solo agrega un salto de línea. Como con el resto, `onSubmit` puede devolver una
promesa: el campo queda ocupado y se vacía solo si resuelve.

`KapiTypingIndicator` es una región `aria-live="polite"`: un lector de pantalla anuncia quién escribe sin mover el
foco. Sus puntos son un loop que **no se congela** con movimiento reducido (parecería colgado): sigue vivo pero
lento, como el spinner. Textos en las claves `messageBubble`, `chatThread`, `composer`, `chatList` y
`typingIndicator`. Fuera de alcance, a propósito: virtualizar historiales largos, el transporte en tiempo real, el
picker de emojis, las notas de voz y el visor de media; son infraestructura de la app. Un ejemplo completo está en
el demo, en Pantallas · «Chat · mensajería».

## Campana de notificaciones

`KapiNotificationBell` (layout) es la campana de la barra superior: badge con las no leídas y un panel con la
lista. Los datos y el "leído" son de la app; la campana solo avisa.

```tsx
<KapiNotificationBell
  items={notificaciones} // { id, title, description?, date?, dateText?, read?, icon?, href?, source?, reason?, actions? }
  onItemSelect={(item) => marcarLeida(item.id)}
  onMarkAllRead={marcarTodas}
  onViewAll={() => navigate("/notificaciones")}
  loading={cargando}
/>
```

- Todo ítem sin `read: true` cuenta como no leído: va resaltado y suma al badge (`max`, default 9, muestra "9+").
  El nombre accesible de la campana lleva el conteo real: "Notificaciones, 3 sin leer".
- `date` (`Date` o ISO) se muestra relativa con `Intl.RelativeTimeFormat` ("hace 5 minutos", "ayer") en el
  `locale` del provider (`es` sin provider).
- Un ítem con `href` es un enlace; `onItemSelect(item, event)` recibe el evento para hacer `preventDefault` y
  navegar con el router. Elegir un ítem o "Ver todas" cierra el panel.
- Teclado: al abrir enfoca la primera notificación; flechas, Home y End recorren la lista; Escape cierra y devuelve
  el foco a la campana. Apertura `open`/`defaultOpen`/`onOpenChange`. Textos: clave `notificationBell`.
- `tabs` suma las pestañas «Todas» y «Sin leer» (`tab`/`defaultTab`/`onTabChange`) y `onPreferences`, un segundo
  enlace al pie.

Cada notificación puede decir de dónde viene, por qué llega y qué se puede hacer con ella:

```tsx
{
  id: "n1",
  title: "El pedido 1042 está listo",
  date: "2026-10-21T09:15:00",
  dateText: "hoy, 9:15", // opcional: se muestra en lugar de la relativa
  source: { id: "pedidos", label: "Pedidos", icon: <Package size={13} />, tone: "warning" },
  reason: { text: "Porque hiciste el pedido.", href: "/avisos/pedidos" }, // o sólo un texto
  actions: [
    { id: "read", label: "Marcar como leída", onClick: () => marcarLeida("n1") },
    { id: "open", label: "Abrir", href: "/pedidos/1042" }
  ]
}
```

- `source` lleva siempre el nombre del sistema, con su `icon` o un punto; el color es `tone` (un `KapiTone` o una
  familia de la app).
- Las acciones están siempre a la vista, sin hover, y se alcanzan con Tab; las flechas siguen recorriendo las
  notificaciones. Una acción con `href` cierra el panel; las demás lo dejan abierto. Si la acción usada
  desaparece, el foco queda en su notificación.
- Las acciones no piden confirmación: el aviso con «Deshacer» es de la app.

## Bandeja de notificaciones

`KapiNotificationList` es la lista de la campana a página completa: recibe los mismos `items`.

```tsx
<>
  <KapiNotificationList
    items={notificaciones}
    onItemSelect={(item) => abrir(item)}
    selectable
    selectedIds={elegidas}
    onSelectedIdsChange={setElegidas}
    onLoadMore={pedirPagina}
    hasMore={quedan}
    loadingMore={pidiendo}
    error={fallo ? "Sin conexión." : undefined}
    onRetry={reintentar}
  />
  {elegidas.length > 0 && (
    <KapiBulkBar count={elegidas.length} onClear={() => setElegidas([])}>
      <KapiButton size="sm" onClick={marcarElegidas}>
        Marcar como leídas
      </KapiButton>
    </KapiBulkBar>
  )}
</>
```

- Un grupo por día local, con su título en el `locale` («Hoy», «Ayer», «Miércoles»). `groupTitleAs` elige el nivel
  (`h3` por defecto), `now` fija la referencia y `groupByDay={false}` deja una sola lista.
- `selectable` suma una casilla por ítem y «Seleccionar todas»; Shift + click marca el tramo.
- «Cargar más» conserva el foco y anuncia cuántas llegaron; con la última página, el foco pasa a la primera nueva.
- `error` conserva los ítems que había. Si falló «Cargar más», el aviso sale al final y el mismo botón reintenta
  (`onRetry`, o `onLoadMore` si no está).
- Sin `href` ni `onItemSelect`, el ítem es sólo texto. Textos: clave `notificationList`.

## Lista de tarjetas por partes

`KapiCardList` dibuja lo ya cargado en una grilla y pide la página siguiente. No pide datos: la app suma cada página
al final de `items`.

```tsx
<KapiCardList
  aria-label="Materias"
  items={materias}
  getId={(m) => m.id}
  renderItem={(m) => <KapiCard title={m.nombre}>{m.carrera}</KapiCard>}
  onLoadMore={pedirPagina}
  hasMore={quedan}
  loadingMore={pidiendo}
  total={total}
  autoLoad
  positionKey="materias"
/>
```

- **Con el botón** (por defecto): anuncia cuántas llegaron y el foco pasa a la primera nueva, salvo que ya se haya movido
  a otro lado.
- **Con `autoLoad`** pide sola al acercarse al final, sin mover el foco. Después de `autoLoadLimit` páginas seguidas (3)
  espera el botón: así se llega a lo que está debajo y la pantalla no crece sin fin. No virtualiza: para miles de filas
  va `KapiTable virtual`.
- **`positionKey`:** al volver de una ficha la lista queda donde estaba. La app conserva lo cargado (su caché); si la
  tarjeta que se veía ya no está, arranca del principio. Se recuerda mientras la app está abierta.
- `loading` dibuja siluetas (`skeleton` y `skeletonCount` las ajustan a la tarjeta de verdad), `stale` atenúa las que
  hay mientras llega otra versión y `error` las conserva; si falló la página siguiente, el mismo botón reintenta.
- Textos: clave `cardList`.

## Matriz de preferencias

`KapiSettingsMatrix` es para configurar; para responder una encuesta va `KapiMatrix`.

```tsx
<KapiSettingsMatrix
  aria-label="Avisos por canal"
  groups={[{ id: "pedidos", label: "Pedidos", description: "Compras y retiros" }]}
  rows={[
    { id: "listo", label: "Pedido listo", description: "Cuando se puede retirar.", group: "pedidos" },
    {
      id: "comprobante",
      label: "Comprobante",
      group: "pedidos",
      locked: true,
      lockedReason: "Lo necesitas para retirar el pedido.",
      unavailable: ["push"]
    }
  ]}
  columns={[
    { id: "campanita", label: "Campanita" },
    { id: "correo", label: "Correo" },
    { id: "push", label: "Push", disabled: !pushActivo, description: pushActivo ? undefined : "Sin activar" }
  ]}
  value={valor} // { listo: { campanita: true, correo: false }, … }
  onChange={(siguiente, { cells }) => {
    setValor(siguiente);
    guardar(cells); // [{ rowId, columnId }, …]: sólo las que cambiaron
  }}
  saving={guardando} // la misma forma que `cells`
/>
```

- **Qué no cambia:** las casillas de columna y de grupo no tocan una fila `locked`, lo `disabled` (fila, columna o
  todo), una fila apagada ni una celda propia. Tampoco cuentan para su estado: con algunas encendidas, la casilla
  queda mixta. `columnToggles={false}` y `groupToggles={false}` las quitan.
- **Interruptor general:** `hasSwitch` en la fila y `enabledRows` / `defaultEnabledRows` / `onEnabledRowsChange`. Los
  canales se usan sólo con la fila encendida, y su valor se conserva al apagarla.
- **`saving`:** la celda muestra un giro, no cambia y conserva el foco. Una casilla que abarca una celda así espera.
- **Grupos:** el `group` de la fila es un id de `groups`, que da título y orden; sin `groups`, es el título. Las filas
  sin grupo van primero.
- **Celda propia:** `renderCell` recibe `{ row, column, value, onChange, saving, controlProps }`. `controlProps` trae el
  `aria-label` («Pedido listo, Correo»), `disabled` y, si hay algo que explicar (fila bloqueada, guardando), el
  `aria-describedby`. Si devuelve `undefined`, queda el interruptor, que
  escribe `true` o `false`: con valores que no son booleanos, dibuja todas las celdas. El tipo de la celda sale de
  `value` o `defaultValue`.

```tsx
<KapiSettingsMatrix
  rows={eventos}
  columns={canales}
  value={prioridades}
  onChange={setPrioridades}
  renderCell={({ value, onChange, controlProps }) => (
    <KapiSelect
      {...controlProps}
      options={PRIORIDADES}
      value={value ?? "baja"}
      onChange={(p) => p !== null && onChange(p)}
    />
  )}
/>
```

- En menos de 600px de ancho propio cada fila es un bloque con un canal por renglón; ahí no se dibujan lo que no
  aplica ni los canales de una fila apagada. Textos: clave `settingsMatrix`.

## Notificaciones push

```tsx
<KapiPushNotice
  status={estado} // "off" | "on" | "blocked" | "unsupported": lo averigua la app
  loading={activando}
  error={fallo}
  onActivate={activar} // acá la app pide el permiso y se suscribe
  onDeactivate={desactivar}
  onRecheck={leerPermiso}
  unblockHelp="Toca el candado y permite las notificaciones."
/>
```

- Nunca llama a `Notification` ni a un service worker. Cada botón se dibuja sólo si llega su función.
- `onClose` lo hace descartable: la app lo desmonta y recuerda que la persona lo cerró.
- `unblockHelp` reemplaza los pasos por defecto, que valen para cualquier navegador; `null` no muestra ninguno.
- `loading` deja el botón ocupado con el foco; si el estado nuevo no tiene botón, el foco pasa al aviso.
- El cambio de estado se anuncia como `status` y `error` como `alert`. Textos: clave `pushNotice`.

## Texto con variables

```tsx
const VARIABLES: KapiVariable[] = [
  { name: "nombre", label: "Nombre de la persona", group: "Persona", example: "Ana", required: true },
  { name: "pedido", label: "Número de pedido", group: "Pedido", example: "1042" }
];
const faltan = missingVariables(texto, VARIABLES);

<KapiVariableText
  label="Mensaje"
  multiline // sin esto es de un renglón, para un asunto
  variables={VARIABLES}
  value={texto} // "Hola {{nombre}}"
  onChange={setTexto}
  error={faltan.length > 0 && `Falta: ${faltan.map((v) => v.label).join(", ")}`}
/>;
```

- La ficha muestra el nombre entre llaves, el mismo texto que se edita. El rótulo se ve en la lista y bajo el campo.
- Escribir `{{` abre la lista y filtra con lo que sigue: flechas, Enter y Escape. El botón la abre con un buscador e
  inserta donde estaba el cursor.
- `{{ nombre }}`, con espacios, también se reconoce. El nombre se compara con mayúsculas.
- Una desconocida lleva contorno punteado y un aviso atado al campo; no lo marca inválido. Eso, y qué hacer con
  una obligatoria que falta, lo decide la app con `error` (`unknownVariables`, `missingVariables`).
- `fillVariables(texto, VARIABLES, valores?)` arma una vista previa con los ejemplos. Devuelve texto plano: para
  ponerlo en un HTML hay que escaparlo.
- Con `maxLength`, una variable que no entra completa no se inserta. Textos: clave `variableText`.

## Vista previa de un correo

```tsx
<KapiMailPreview
  subject="Tu pedido está listo"
  sender="Tienda <avisos@tienda.example>"
  html={html} // documento entero o fragmento
  text={texto} // opcional: la alternativa en texto plano
  loading={armando}
/>
```

- **Aislado:** el HTML se trata como hostil. Va en un iframe con `sandbox=""`, sin scripts ni acceso a la app, y con una
  política que no deja pedir nada a la red. Los enlaces se ven, dicen su destino al pasar el puntero y no llevan a ningún
  lado. Se quitan `svg`, `math`, formularios activos, hojas de estilo externas y marcos.
- **Imágenes remotas:** apagadas por defecto, porque pueden ser un píxel de seguimiento. Si el correo las pide aparece un
  interruptor (`remoteImages`, `defaultRemoteImages`, `onRemoteImagesChange`). Las `data:` se ven siempre; las `cid:` y las
  de dirección relativa, nunca. Las fuentes remotas tampoco se cargan.
- **Otro correo, otro `key`:** el permiso para cargar imágenes sigue puesto mientras cambia `html`, para poder editar con la
  vista al lado. Si la pantalla pasa de un correo a otro, dale a cada uno su `key` y vuelve a preguntar.
- **La política de la app también rige adentro:** un `srcdoc` hereda la suya. Con un `style-src` sin `'unsafe-inline'` el
  correo se ve sin estilos, y `img-src` puede frenar las imágenes que la persona permitió.
- **El modo oscuro es una simulación.** Si el correo trae reglas para `prefers-color-scheme: dark`, se aplican ésas; si no,
  se invierten los colores. Cada programa de correo hace lo suyo, y ninguno garantiza este resultado.
- El iframe no se puede medir desde afuera: tiene un alto fijo y se desplaza adentro. En un ancho menor que 640px, la vista
  de escritorio se desplaza de costado.
- Cada cambio de `html` vuelve a armar el iframe: mientras se escribe, conviene esperar una pausa. Textos: clave
  `mailPreview`.

## Editor de bloques

```tsx
type Bloque =
  | { id: string; type: "parrafo"; texto: string }
  | { id: string; type: "boton"; rotulo: string; url: string }
  | { id: string; type: "separador" };

const TIPOS: KapiBlockTypes<Bloque> = {
  parrafo: {
    label: "Párrafo",
    icon: <Pilcrow size={16} />,
    create: () => ({ texto: "" }), // el id y el type los pone el editor
    summary: ({ texto }) => texto, // se ve con el bloque cerrado
    render: ({ texto }, { update, readOnly }) => (
      <KapiVariableText
        label="Texto"
        multiline
        variables={VARIABLES}
        value={texto}
        readOnly={readOnly}
        onChange={(texto) => update({ texto })}
      />
    )
  },
  boton: { label: "Botón", create: () => ({ rotulo: "Ver", url: "" }), render: camposDelBoton },
  separador: { label: "Separador", create: () => ({}) } // sin render: no se abre
};

<KapiBlockEditor
  value={bloques}
  onChange={setBloques}
  types={TIPOS}
  errors={[{ blockId: "b2", message: "Falta la dirección" }]}
  max={20}
/>;
```

- Es controlado: `onChange` recibe la lista entera, y los bloques que no cambiaron son los mismos objetos. Se abre uno a la
  vez (`openId`, `defaultOpenId`, `onOpenIdChange`).
- **Quitar** no pregunta. En el lugar del bloque queda «Deshacer», con el foco, hasta que se agrega, se mueve o se duplica
  otro. Varios quitados seguidos vuelven de a uno.
- **Una app que tarda** en aplicar un cambio, o que lo rechaza, no pierde el foco: el editor espera a ver ese cambio en
  `value` para abrir, enfocar y anunciar. Lo que se escribe o se cambia antes de que la app conteste sí se pierde, como en
  cualquier campo controlado: aplica cada cambio en el momento y guarda aparte.
- **Errores:** se ven en su bloque, abierto o cerrado. Al llegar uno que no estaba, se abre su bloque y el foco va al campo con
  `aria-invalid`, o al primero; si la persona está escribiendo en un campo, ahí o en cualquier otro lado, sólo se anuncia. Los que están al montar no toman
  el foco. El error de un campo lo dibuja la app en `render`.
- Un tipo que no está en `types` se conserva y se puede mover, duplicar y quitar. Un tipo sin `create` no se ofrece al agregar.
- Duplicar copia los campos tal cual: si un bloque lleva ids adentro, quedan repetidos.
- En un ancho angosto las flechas se ocultan y mover queda en el menú. Textos: clave `blockEditor`.

## Historial de versiones

```tsx
<KapiVersionHistory
  versions={versiones} // de la más nueva a la más vieja: { id, label, author, date, note }
  currentId={actual}
  loadText={(version, { signal }) => pedirTexto(version.id, signal)}
  renderVersion={(version, texto) => <KapiMailPreview html={texto} />} // opcional
  onRestore={(version) => restaurar(version.id)} // si la promesa falla, el diálogo queda abierto con el motivo
  onLoadMore={cargarMas}
  hasMore={quedan}
  loadingMore={cargando}
/>
```

- «Comparar» arranca contra la actual (o la anterior, si es la actual) y deja elegir las dos entre las cargadas.
- Sin `loadText` no hay «Ver» ni «Comparar»; sin `onRestore` no hay «Restaurar». La actual no se restaura.
- El mensaje de un fallo es el del `Error`; sin mensaje, `labels.restoreError`.
- `loading`, `error`, `onRetry` y `emptyMessage`, como en `KapiNotificationList`. Textos: clave `versionHistory`.

## Pasos de un circuito

`KapiSteps` muestra el avance de un circuito (por ejemplo, los estados de un trámite). Es el **indicador**: para un
formulario por pasos —que dibuja el contenido de cada uno y controla el avance— usa `KapiWizard`. Con `current`, los
pasos anteriores quedan completos y los siguientes pendientes; un `status` explícito (`complete` · `current` ·
`upcoming` · `error`) siempre gana. El paso actual lleva `aria-current="step"` y cada estado se anuncia con un texto
oculto (clave de textos `steps`). En horizontal se acomoda en varias líneas si no entra.

**De solo lectura por defecto.** Con `onSelect(id)` cada paso pasa a ser un `<button>` y la persona puede saltar;
sin la prop, el markup no cambia. Un paso con `disabled` queda sin apretar, y como es un `<button disabled>` de
verdad el teclado lo saltea solo.

```tsx
<KapiSteps
  aria-label="Circuito del trámite"
  current={paso}
  onSelect={setPaso}
  steps={[
    { id: "iniciado", label: "Iniciado" },
    { id: "revision", label: "En revisión" },
    { id: "archivado", label: "Archivado", disabled: true }
  ]}
/>
```

Dos cosas de accesibilidad que conviene saber, porque no se deducen. El nombre que anuncia un lector de pantalla se
compone con `aria-labelledby` sobre el label, el estado oculto y la descripción: derivarlo del contenido del botón
los pega sin separador (medido: `«Iniciado(Completado)Mesa de entradas»`, porque el algoritmo recorta cada nodo
antes de concatenar). Y `onSelect` **omite** el `onSelect` nativo del `<ol>` —React declara uno para el evento
`select` del DOM—, así que el parámetro del handler es el id del paso y no un evento.

```tsx
<KapiSteps
  aria-label="Circuito del trámite"
  current="revision"
  steps={[
    { id: "iniciado", label: "Iniciado", description: "Mesa de Entradas" },
    { id: "revision", label: "En revisión" },
    { id: "firma", label: "A la firma" }
  ]}
/>
```

## Botones: color y forma

`KapiButton` separa el color de la forma: `tone` es el color (`KapiButtonTone`: `neutral` · `primary` · `success`
· `info` · `warning` · `danger`) y `variant` la forma (`KapiButtonAppearance`: `solid` · `outline` · `tonal` ·
`ghost`). Sin nada es el botón neutro (borde + card). Todo tono anda en toda forma; en `neutral`, `solid` y
`outline` son el mismo botón por defecto. `KapiMenuButton` acepta las mismas dos props para su disparador.

```tsx
<KapiButton tone="primary">Guardar</KapiButton>
<KapiButton tone="danger" variant="outline">Descartar</KapiButton>
<KapiButton tone="primary" variant="tonal" size="sm">Sincronizar</KapiButton>
<KapiButton variant="ghost">Limpiar</KapiButton>
```

Antes `variant` llevaba las dos cosas; los valores combinados se quitaron en 0.26.0. `variant="tonal"` sin `tone` es `primary`.

| Antes (`variant`)                                     | Ahora                                  |
| ----------------------------------------------------- | -------------------------------------- |
| `default`                                             | nada (o `tone="neutral"`)              |
| `primary` · `success` · `warning` · `danger` · `info` | `tone="…"` (forma `solid` por defecto) |
| `tonal`                                               | `tone="primary" variant="tonal"`       |
| `ghost`                                               | `variant="ghost"`                      |
| `outline-<tono>`                                      | `tone="<tono>" variant="outline"`      |
| `tonal-<tono>`                                        | `tone="<tono>" variant="tonal"`        |

### Diagramas de React Flow: `KapiFlowFrame`, `KapiFlowNode`, `KapiFlowEdgeLabel`

La librería no depende de React Flow: estas piezas dibujan HTML propio y el CSS del marco apunta a
las clases públicas de React Flow (`react-flow__*`) y a sus variables (`--xy-*`). Claro y oscuro salen
de los tokens; la app no escribe CSS.

- `KapiFlowFrame` es el marco (borde, radio, `height`, fondo `card` o `surface`) y viste el lienzo,
  los controles, el minimapa, las asas y las aristas.
- `KapiFlowNode` es el nodo: título, `subtitle`, `icon`, `aside`; `tone` pinta la franja (`stripe`
  `top` o `start`) y el ícono, `outline` el borde entero (un rol), `selected` el anillo del primario y
  `dim` (`soft`/`strong`) lo apaga. Las `<Handle>` van de hijos. `size` (`sm` 144×56, `md` 176×66, `lg` 220×80)
  le da la medida; `KAPI_FLOW_NODE_SIZE` tiene los mismos píxeles para el layout (dagre):
  `g.setNode(id, KAPI_FLOW_NODE_SIZE.md)`.
- Aristas: en su `className`, `kapi-flow-edge--<tono>`, `--strong`, `--dashed`, `--dim`, `--faint`.
  Minimapa: `nodeClassName` con `kapi-flow-mini--<tono>` (o `--none`).
- `KapiFlowEdgeLabel` es la etiqueta de una arista, dentro de `EdgeLabelRenderer`: recibe `x`/`y` de
  `getBezierPath` y se posiciona sola, sin estilos en línea en la app.

```tsx
<KapiFlowFrame height="min(52vh, 460px)">
  <ReactFlow nodes={nodos} edges={aristas} nodeTypes={{ estado: Estado }} />
</KapiFlowFrame>;

const Estado = ({ data }) => (
  <KapiFlowNode title={data.nombre} subtitle={data.fecha} tone="success" size="md">
    <Handle type="target" position={Position.Left} />
    <Handle type="source" position={Position.Right} />
  </KapiFlowNode>
);
```

### Una página de PDF: `KapiPdfPage`

La página que dibuja pdf.js: el canvas como una hoja de papel y, encima, la capa de texto transparente para
seleccionar y copiar (el equivalente mínimo de las reglas `.textLayer` de `pdf_viewer.css`, con los tokens). La
librería no depende de pdf.js: la app lo trae y dibuja en las dos refs. En la capa hay que publicar
`--total-scale-factor` con la escala del viewport en px CSS; la sombra de la hoja se cambia con
`--kapi-pdfpage-shadow`.

```tsx
<KapiPdfPage canvasRef={canvas} textLayerRef={capa} canvasLabel={`Página ${n} de ${total}`} hidden={!doc} />
// page.render({ canvas: canvas.current, viewport }); new TextLayer({ container: capa.current, … })
```

### Vista previa de una imagen: `KapiImageFrame`

Una imagen entera (`contain`) en un marco de medida fija con borde, radio y el fondo de la tarjeta: la
vista previa de un logo antes de publicarlo. `width`/`height` (default 160×48), `position` `start` o
`center`. Para verla sobre fondo oscuro, envolvela en `KapiRoot theme="dark"`.

```tsx
<KapiImageFrame src={logo} alt="" />
```

### Barra de controles: `KapiToolbar`

Una fila de controles (`role="toolbar"`) con `KapiToolbarSeparator` entre grupos. `floating` la vuelve
una píldora con borde y fondo de tarjeta para ir encima de lo que controla (la página de un visor de
PDF). Para la barra de una tabla están las props `toolbar` y `toolbarActions` de `KapiTable`.

```tsx
<KapiToolbar floating aria-label="Controles del documento">
  <KapiIconButton aria-label="Alejar" icon={<Minus />} />
  <KapiIconButton aria-label="Acercar" icon={<Plus />} />
  <KapiToolbarSeparator />
  <KapiIconButton aria-label="Descargar" icon={<Download />} />
</KapiToolbar>
```

En un editor largo, `sticky` la deja fija arriba de lo que scrollea, con el fondo de la página. Si ya hay algo
fijo encima, bajala con `--kapi-toolbar-top`.

### Disparador de búsqueda: `KapiSearchTrigger`

Un botón con aspecto de campo (lupa, texto y atajo) que abre una búsqueda aparte, como
`KapiCommandPalette`. No es un `<input>`, así no invita a escribir donde no se puede; en el celular
queda sólo la lupa. Va en la zona `search` de `KapiAppBar`.

```tsx
<KapiSearchTrigger
  label="Buscar en la wiki"
  shortcut="Ctrl K"
  aria-keyshortcuts="Control+K"
  onClick={abrir}
/>
```

### Paleta de comandos con resultados del servidor

`KapiCommandPalette` filtra sola los comandos que recibe. Para sumar lo que sólo sabe el servidor, la app
escucha `onQueryChange`, espera a que se deje de escribir y pasa los resultados en un grupo `remote`:

```tsx
<KapiCommandPalette
  open={open}
  onClose={cerrar}
  onQueryChange={setTexto}
  loading={buscando}
  groups={[
    { id: "ir", label: "Ir a", commands: pantallas },
    { id: "personas", label: "Personas", remote: true, commands: personas }
  ]}
/>
```

`remote` evita que se vuelvan a filtrar: una persona encontrada por su documento no lo lleva en el nombre.

### Grupo de controles: `KapiFieldset`

Un `<fieldset>` sin borde, relleno ni margen (y sin el ancho mínimo que le pone el navegador). Sirve
para nombrar un grupo (`legend`) o apagar todos los controles de adentro de una vez:

```tsx
<KapiFieldset disabled={soloLectura}>{formulario}</KapiFieldset>
```

### Botón sin aspecto: `KapiUnstyledButton`

Un `<button type="button">` sin fondo, borde ni relleno, con la letra, el color y la alineación de donde está:
la parte accionable de algo que se dibuja con otros componentes adentro (un ítem de una lista maestro-detalle).
Conserva el anillo de foco del sistema; `fullWidth` lo vuelve un bloque a todo el ancho. Adentro va contenido
de frase (`<span>`, `KapiText as="span"`), como en cualquier `<button>`.

```tsx
<KapiUnstyledButton fullWidth aria-current={activa} onClick={() => elegir(n.id)}>
  <KapiText as="span" weight="semibold">
    {n.titulo}
  </KapiText>
</KapiUnstyledButton>
```

Con `render` la fila entera es un enlace (el `<Link>` del router): no toma el color ni el subrayado de
los links y, al pasar, subraya lo que lleve la clase `kapi-unstyled-btn__title`.

```tsx
<KapiUnstyledButton fullWidth render={<Link to={`/normas/${n.id}`} />}>
  <KapiText tone="primary" className="kapi-unstyled-btn__title">
    {n.titulo}
  </KapiText>
  <KapiText muted size="sm">
    {n.fecha}
  </KapiText>
</KapiUnstyledButton>
```

Código: en línea es la primitiva `.kapi-code` (`<code className="kapi-code">`); un bloque plano, sin título ni
botón de copiar, es `<KapiCodeBlock code={json} noCopy />`.

### Botones a lo ancho: `fullWidth` + `justify`

Una lista vertical de accesos lleva botones del mismo ancho con el ícono y el texto al inicio, así los
bordes se alinean: `justify="start"`. `justify="between"` manda el `endIcon` al final. Por defecto el
contenido va centrado.

```tsx
<KapiStack gap="xs">
  <KapiButton fullWidth justify="start" icon={<Users size={16} />}>
    Personas
  </KapiButton>
  <KapiButton fullWidth justify="between" endIcon={<ChevronRight size={16} />}>
    Ver informes
  </KapiButton>
</KapiStack>
```

## Menús, pestañas y modales

- **Ítem de menú destructivo:** `tone: "danger"` pinta el texto en el color de peligro. Vale para `KapiMenuItem`
  (todos los menús) y los ítems de `toolbarActions` de `KapiTable`. `danger: true` se quitó.
- **Ítem de menú deshabilitado:** `disabled` en un `KapiMenuItem` lo atenúa, lo anuncia con `aria-disabled`, no
  ejecuta su acción y las flechas lo saltean. Vale para `KapiMenuButton`, `KapiContextMenu` y el menú de fila de
  `KapiTable`.
- **Contador en pestañas:** `count` en un `KapiTabItem` muestra una píldora tras el label (también el `0`); el
  nombre accesible queda «Adjuntos 3».
- **Nombre accesible de modales:** `KapiModal` y `KapiSplitModal` aceptan `aria-label` y `aria-labelledby`
  nativos, que van al `<dialog>`. Precedencia: `aria-labelledby` > `aria-label` > título visible.

```tsx
<KapiMenuButton
  label="Acciones"
  items={[
    { label: "Derivar", onClick: derivar },
    { label: "Anular", disabled: !puedeAnular, onClick: anular },
    { label: "Eliminar", tone: "danger", onClick: eliminar }
  ]}
/>
<KapiTabs
  aria-label="Secciones"
  value={tab}
  onChange={setTab}
  items={[{ id: "datos", label: "Datos" }, { id: "adjuntos", label: "Adjuntos", count: 3 }]}
/>
```

### Modal bloqueante

Para un formulario que no se tiene que cerrar sin querer, `dismissible={false}` apaga de una vez Escape, el click
en el fondo y la X; solo cierran los botones propios. Vale para `KapiModal`, `KapiSplitModal`, `KapiOffcanvas` y
`KapiCanvasForm`. Cada vía también se maneja suelta (`closeOnEscape`, `closeOnBackdrop`, `closeButton`) y la prop
explícita gana sobre `dismissible` (`dismissible={false} closeOnEscape` deja Escape prendido).

- Si Chrome fuerza el cierre con un segundo Escape (el `cancel` no cancelable), el diálogo se vuelve a abrir y
  `onClose` no se llama.
- `KapiSplitModal` oculta solo la X de la tarjeta principal: la del panel lateral (`aside.onClose`) cierra el panel,
  no el modal. `KapiOffcanvas` tampoco toca la X del acompañante.
- Sin X ni Escape, el diálogo tiene que traer al menos un botón para salir. En desarrollo, si no hay ninguno, se
  avisa por consola.

```tsx
const guard = useUnsavedGuard(dirty);
const cancel = async () => {
  if (await guard.confirmLeave()) setOpen(false);
};

<KapiModal
  open={open}
  title="Nueva inscripción"
  dismissible={false}
  onClose={cancel}
  footer={
    <>
      <KapiButton onClick={cancel}>Cancelar</KapiButton>
      <KapiButton tone="primary" onClick={save}>Guardar</KapiButton>
    </>
  }
>
  …
</KapiModal>
<KapiConfirm {...guard.dialogProps} />
```

### Modal con cambios sin guardar: `useDiscardGuard`

Cuando el modal sí se puede cerrar con Escape, el fondo o la X, pero no sin preguntar si hay cambios:
`useDiscardGuard` devuelve un `onClose` que, con `dirty`, muestra «¿Descartar los cambios?» antes de cerrar.
El mismo `onClose` va al «Cancelar» de la app. Cerrar después de guardar (`setOpen(false)`) no pasa por la
pregunta. Vale igual para `KapiOffcanvas`.

```tsx
const guard = useDiscardGuard({ dirty, onClose: () => setOpen(false) });

<KapiModal
  open={open}
  title="Nota del expediente"
  onClose={guard.onClose}
  footer={<KapiButton onClick={() => guard.onClose("cancel")}>Cancelar</KapiButton>}
>
  …
</KapiModal>;
{
  guard.confirm;
}
```

### Botón de menú (`KapiMenuButton`)

- `size` (`sm` · `md` · `lg`, la escala de `KapiButton`) y `disabled` para el disparador.
- Estado del menú `open` / `defaultOpen` / `onOpenChange(open)`: sin `open` es interno; controlado, el clic, las
  flechas, Escape, el clic afuera y elegir un ítem solo piden el cambio.
- Solo ícono: sin `label`, el disparador es un botón cuadrado (`icon` + `aria-label`, obligatorio por tipo) y sin
  chevron. `chevron={false}` oculta la flecha también con texto.
- Escape y el clic afuera pasan por la pila compartida de capas: dentro de un modal, Escape cierra solo el menú y
  el siguiente cierra el modal.

```tsx
<KapiMenuButton icon={<MoreVertical size={18} />} aria-label="Más acciones" variant="ghost" size="sm" items={acciones} />
<KapiMenuButton label="Exportar" open={abierto} onOpenChange={setAbierto} items={formatos} />
```

### Ítems de menú (`KapiMenuItem`)

`KapiMenuItem` es el único tipo de ítem de todos los menús de acciones (`KapiMenuButton`, `KapiContextMenu`, menú
de fila y menú contextual de `KapiTable`, `contextMenuItems` de `KapiShell`): todos usan el mismo renderer, así
que lo que sigue vale en cualquiera. Un ítem de texto sin campos nuevos se ve y se comporta igual que antes.

- **Enlace:** `href` (más `target`, `rel`, `download`) lo dibuja como `<a role="menuitem">`: andan el clic del
  medio, «Abrir en una pestaña nueva» y Ctrl/Cmd+clic. Enter lo activa y el menú se cierra. Con
  `target="_blank"` suma `rel="noopener noreferrer"` y el aviso de pestaña nueva (clave `link`). El DS no trae
  adaptador de router: para navegar sin recargar, `onClick(event)` hace `event.preventDefault()` y llama al
  router (dejando pasar los clics con modificadores, que abren otra pestaña).
- **Atajo:** `shortcut: "Control+S"` se muestra a la derecha y se anuncia con `aria-keyshortcuts` (nombres de
  tecla de ARIA). Solo informa: el atajo lo registra la app (`useHotkey`).
- **Descripción:** `description` agrega una segunda línea atenuada, que llega como descripción accesible.
- **Marcables:** con `checked` el ítem es `menuitemcheckbox`; con `type: "radio"`, `menuitemradio` (los radios
  seguidos entre separadores forman un grupo; la app marca uno solo). Anuncian `aria-checked` y dibujan la marca.
  Son controlados: `onClick` cambia el estado.
- **Cerrar o no:** activar cualquier ítem cierra el menú (WAI-ARIA); `keepOpen: true` lo deja abierto para marcar
  varias opciones seguidas.
- **Submenú:** `items` anida otro menú al costado (derecha, o izquierda si no entra; motor `usePlacement`). Se
  abre con ArrowRight, Enter, Espacio, click o hover (tras una pausa corta) y su primer ítem toma el foco;
  ArrowLeft o Escape lo cierran y vuelven al ítem padre (Escape adentro cierra solo el submenú). Un ítem con
  submenú no navega ni llama a `onClick`.
- **Contenido rico:** `label` acepta un nodo; en ese caso `textValue` da el texto del typeahead (escribir las
  primeras letras salta al ítem) y el nombre accesible. `id` es la `key` estable y sale como `data-menu-id`.

```tsx
<KapiMenuButton
  label="Ver"
  items={[
    { label: "Abrir ficha", href: `/alumnos/${id}`, onClick: (e) => irConRouter(e, `/alumnos/${id}`) },
    { label: "Guardar", shortcut: "Control+S", onClick: guardar },
    { label: "Mostrar archivados", checked: archivados, keepOpen: true, onClick: alternarArchivados },
    { sep: true },
    { label: "Lista", type: "radio", checked: vista === "lista", onClick: () => setVista("lista") },
    { label: "Grilla", type: "radio", checked: vista === "grilla", onClick: () => setVista("grilla") },
    { sep: true },
    {
      label: "Exportar",
      items: [
        { label: "CSV", onClick: csv },
        { label: "PDF", description: "Con logo", onClick: pdf }
      ]
    }
  ]}
/>
```

### Menú de cuenta (`KapiAccountMenu`): ítems propios

Los ítems fijos (Notificaciones, Mi perfil, Configuración, Tema y Cerrar sesión) se pueden completar y recortar
sin hacer un fork:

- **`items`:** `KapiMenuItem[]` propios, dibujados con el mismo renderer que el resto de los menús (enlaces,
  ícono, atajo, descripción, marcables, separadores, encabezados y submenús). Van **después de «Configuración» y
  antes del tema y «Cerrar sesión»**. Las flechas, Home y End los recorren junto con los fijos; activarlos llama a
  su `onClick` y cierra el menú (salvo `keepOpen`).
- **`hideBuiltins`:** lista de fijos que no se muestran (`"notifications"`, `"profile"`, `"config"`, `"theme"`,
  `"logout"`; tipo `KapiAccountMenuBuiltin`). Para mover uno, ocultarlo y agregarlo en `items` donde corresponda.
  Ocultar `"logout"` saca también su separador.
- Sin estas props el menú se ve y se comporta igual que antes. Se eligió una lista de ítems y no un `children`
  libre: el menú es `role="menu"` y todo lo que va adentro tiene que ser un ítem navegable con las flechas.

```tsx
<KapiAccountMenu
  open={open}
  onClose={() => setOpen(false)}
  user={usuario}
  onProfile={irAPerfil}
  onLogout={salir}
  hideBuiltins={["config"]}
  items={[
    {
      label: "Cambiar organización",
      icon: <Building2 size={18} />,
      items: organizaciones.map((o) => ({
        label: o.nombre,
        type: "radio",
        checked: o.id === actual,
        onClick: () => cambiar(o.id)
      }))
    }
  ]}
/>
```

### Dónde aparece el menú de cuenta (`placement`)

Dentro del rail el menú abre en su lugar fijo, junto al rail (abajo a la izquierda; en celular, encima de la
barra inferior). Fuera del rail, por ejemplo con el disparador a la derecha de una barra superior, pasale
`triggerRef`: el menú se ancla debajo del disparador (arriba si no entra), alineado al borde que tenga lugar y
acotado al viewport, con el mismo motor que el resto de los popovers. Va portaleado a la raíz `.kapi`, así que no
lo corre un `transform` ni un `container-type` de un ancestro.

`placement` (`"auto"` por defecto) decide: `"auto"` se ancla si hay `triggerRef` y el disparador no está dentro
de un `.kapi-rail`; `"trigger"` y `"rail"` fuerzan una u otra. Sin `triggerRef` siempre va junto al rail, como
antes.

```tsx
const cuentaRef = useRef<HTMLButtonElement>(null);

<header className="mi-barra">
  <KapiButton ref={cuentaRef} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
    Cuenta
  </KapiButton>
  <KapiAccountMenu open={open} onClose={() => setOpen(false)} user={usuario} triggerRef={cuentaRef} />
</header>;
```

### Cuenta en el rail (`KapiRailAccount`)

El disparador de la cuenta en el `footer` de `KapiRail` es `KapiRailAccount`: avatar con iniciales (de
`user.name`, o `user.initials`) + «Cuenta» (`label` o `labels.account` de la clave `rail`), con el estilo de los
ítems del rail y `aria-haspopup="menu"` / `aria-expanded={open}`. Solo dibuja el botón: el menú lo pone la app. En
un rail `compact` el texto pasa a `aria-label` y a un tooltip. Reemplaza al `<button className="kapi-rail__item
kapi-rail__item--account">` armado a mano (esas clases son internas).

```tsx
<KapiRail
  items={modulos}
  footer={
    <>
      <KapiRailAccount user={usuario} open={open} onClick={() => setOpen((o) => !o)} />
      <KapiAccountMenu open={open} onClose={() => setOpen(false)} user={usuario} />
    </>
  }
/>
```

## Tabla con buscador y filtros

`KapiFilterTable` es `KapiTable` con la barra incluida. Acepta las mismas props que la tabla, menos las de su filtro propio.

```tsx
<KapiFilterTable
  columns={columnas}
  rows={materias}
  searchPlaceholder="Buscar materia o docente"
  filters={[
    { id: "turno", label: "Turno", allLabel: "Todos" },
    { id: "sede", label: "Sede", value: (m) => m.sede?.nombre }
  ]}
  searchText={(m) => m.codigo} // lo que un `render` muestra y no es el valor de una columna
  emptyMessage="Todavía no hay materias"
/>
```

- Las opciones salen de las filas. Un filtro que no separa nada (menos de dos valores) no se dibuja.
- Vacía por los filtros dice «Nada coincide…» (`noMatches`); sin datos, `emptyMessage`.
- `minRows={8}` guarda la barra en una tabla corta, y `keepRow` deja a la vista una fila que no coincide.
- `extraFilters` suma a la barra un control propio (un rango de fechas), con su cuenta y su «Limpiar». Lo aplica la app a
  `rows`; con paginación de cliente, pasa su valor en `resetPageKey` para volver a la página 1.

Con `manual` filtra el servidor. `rows` es la respuesta, cada filtro lleva sus `options` y la app vuelve a la página 1:

```tsx
<KapiFilterTable
  manual
  columns={columnas}
  rows={data.items}
  filters={[{ id: "turno", label: "Turno", options: turnos }]}
  query={query} // { search, filters: { turno: "noche" } }
  onQueryChange={(q) => {
    setQuery(q);
    setPage(1);
  }}
  stale={isFetching}
  pagination={{ page, pageSize: 20, total: data.total, onPageChange: setPage }}
/>
```

Para una lista que no es una tabla, `applyFilterTableQuery(filas, query, { filters, searchText })` y
`filterTableOptions(filas, filtro)` aplican las mismas reglas.

## Exportar a Excel

En una tabla alcanza con `exportXlsx` (o `exportXlsx={{ fileName: "materias", rows: todas }}`). Exporta lo mismo que
`exportCsv`: `csvValue` de la columna, `copyValue` o el campo. Un número o un `Date` llegan a Excel como tales.

Para una planilla propia, `downloadXlsx(nombre, hojas)`. Una celda es un valor, o un objeto con su formato:

```ts
await downloadXlsx("ingresantes", [
  {
    name: "Por sede",
    headerRows: 2, // en negrita y fijas al bajar
    widths: [26],
    rows: [
      [{ value: "Sede", rowSpan: 2 }, { value: "2026", colSpan: 2, align: "center", fill: "#e9e9e9" }, null],
      [null, "Total", "%"], // las celdas que tapa una unión van vacías
      ["Norte", 120, { value: 0.25, format: "0%" }]
    ]
  }
]);
```

`buildXlsx(hojas)` devuelve los bytes, también en Node desde `@kapiuara/ui/logic`. El texto entra siempre como
texto: `"=1+1"` no se ejecuta y `"007"` conserva los ceros. No lee planillas, ni escribe fórmulas o imágenes.

## Búsqueda facetada y tabla paginada en el cliente

`KapiFacetedSearch` se maneja con `chips` y el `apply` de cada faceta. Cada opción puede mostrar cuántos
resultados tiene con `count` («Pendiente, 4»). Una faceta `kind: "dateRange"` pide desde/hasta en un solo
calendario y entrega `yyyy-mm-dd/yyyy-mm-dd` (se lee con `parseDateRangeValue`). Con `onClearAll`, la barra
muestra «Limpiar todo» mientras haya filtros activos.

**Texto libre.** Lo que se escribe en la barra y se confirma con Enter, sin elegir ninguna faceta, sale por
`onText(text)`: la barra no sabe contra qué buscarlo, lo decide la pantalla (típicamente el `filter` de
`KapiTable` o una búsqueda en el servidor). Para buscar **sobre un campo concreto**, declara una faceta
`kind: "text"` (`{ key: "asunto", label: "Asunto", kind: "text", apply }`): se elige como cualquier otra, se
escribe el valor y Enter llama a su `apply(texto, operator)` y deja el chip. Con `operators` pregunta antes la
comparación («contiene», «es», «empieza con»…); sin ellos, `operator` es `"eq"`. La pista de la lista sale de
`labels.typeValue`.

Opcional: una faceta con `operators` (`["contains", "startsWith"]`, `["gte", "lte"]`…) deja elegir cómo comparar
antes del valor, y `apply` recibe `(value, operator)`. Con dos o más operadores el menú ofrece el paso; con uno
solo, o sin `operators`, no se pregunta y `operator` es ese mismo (o `"eq"`). El chip dice la comparación si le
pasas `operator` («Fecha mayor que: 2026-01-01»).

```tsx
const facets: KapiFacet[] = [
  {
    key: "estado",
    label: "Estado",
    kind: "list",
    options: [{ value: "pend", label: "Pendiente", count: 4 }],
    apply: (v) => set({ estado: v })
  },
  { key: "creado", label: "Creado", kind: "dateRange", apply: (v) => set({ creado: parseDateRangeValue(v) }) }
];
<KapiFacetedSearch facets={facets} chips={chips} onText={(t) => set({ texto: t })} onClearAll={limpiar} />;
```

La `pagination` de `KapiTable` solo dibuja el pie: los datos los recorta quien la usa (sirve igual para paginar
en el servidor). Para paginar en el cliente, `sortRowsByColumn` ordena con la misma lógica que la tabla y
`paginateRows` recorta la página. `exportCsv.rows` (arreglo o función) exporta el conjunto completo, no solo la
página visible. El pie trae los botones de primera y última página junto a anterior y siguiente; se apagan con
`pagination.showEdges: false` (en `KapiPagination`, `showEdges={false}`).

```tsx
const ordenadas = sortRowsByColumn(filas, columnas, sort);
<KapiTable
  columns={columnas}
  rows={paginateRows(ordenadas, page, pageSize)}
  manualSort
  sort={sort}
  onSortChange={setSort}
  exportCsv={{ fileName: "tramites.csv", rows: () => ordenadas }}
  pagination={{ page, pageSize, total: filas.length, onPageChange: setPage }}
/>;
```

**Todo en el servidor (página, orden y filtro).** Con `manualSort` y `manualFilter` la tabla no ordena ni
filtra: dibuja las filas que recibe y avisa cada cambio, y la app vuelve a pedir la página. El filtro es un
`KapiTableFilterState` (`{ text, column }`: lo escrito y la columna elegida, o `null` para todas);
`onFilterChange` llega con espera mientras se escribe (`filterDebounce`, 300 ms). Al cambiar el filtro o el orden
vuelve a la página 1: el total cambia, y la tabla no corrige la página mientras `total` es 0 o está cargando.

```tsx
const [page, setPage] = useState(1);
const [sort, setSort] = useState<KapiTableSortState | null>(null);
const [filter, setFilter] = useState<KapiTableFilterState>({ text: "", column: null });
const { rows, total, loading } = useAlumnos({ page, pageSize: 20, sort, filter }); // tu pedido al servidor

<KapiTable
  columns={columnas}
  rows={rows}
  keyField="id"
  loading={loading}
  filterable
  manualFilter
  filter={filter}
  onFilterChange={(next) => {
    setFilter(next);
    setPage(1);
  }}
  manualSort
  sort={sort}
  onSortChange={(next) => {
    setSort(next);
    setPage(1);
  }}
  pagination={{ page, pageSize: 20, total, onPageChange: setPage }}
/>;
```

**Paginación en el cliente.** Con `pagination={{ mode: "client" }}` la tabla recibe todas las filas y hace el
trabajo: filtra, ordena y **después** corta la página (el orden abarca todas las páginas). La página se acota sola
si las filas se achican y vuelve a la 1 cuando cambia el filtro de la tabla o el tamaño de página; una búsqueda
propia fuera de la tabla controla `page` y la vuelve a 1. Estado con la convención de siempre: `page` /
`defaultPage` / `onPageChange` y `pageSize` / `defaultPageSize` (10) / `onPageSizeChange`; `pageSizeOptions`
muestra el selector. «Seleccionar todo» marca la página visible, igual que en el modo servidor (para el conjunto
completo, `dataset`), y el CSV exporta todas las filas filtradas y ordenadas. Sin `mode`, la `pagination` de
siempre (servidor) no cambia.

```tsx
<KapiTable
  columns={columnas}
  rows={filas}
  filterable
  pagination={{ mode: "client", defaultPageSize: 25, pageSizeOptions: [25, 50, 100] }}
/>
```

**Acciones propias en la tabla.** `toolbar` mete contenido tuyo en la zona de herramientas, después del filtro y
antes de CSV y columnas; una tabla con solo `toolbar` también dibuja esa zona. Para una acción asíncrona, `loading`
de `KapiButton` deshabilita el botón con `disabled` nativo (un `type="submit"` tampoco envía con Enter), marca
`aria-busy` y dibuja un spinner centrado sin cambiar el ancho. Como el botón pierde el foco al deshabilitarse, el
anuncio del estado va en una región viva de la app.

```tsx
<KapiTable
  columns={columnas}
  rows={filas}
  toolbar={
    <KapiButton size="sm" tone="primary" variant="tonal" loading={sincronizando} onClick={sincronizar}>
      Sincronizar
    </KapiButton>
  }
/>
```

**Recargar, exportar y acciones con el contexto de la tabla.** Tres props reciben un contexto
(`KapiTableContext`) con lo que la persona ve en ese momento: las columnas visibles en su orden, las ocultas, los
anchos, las fijadas, el orden, el filtro, la selección, las filas filtradas y ordenadas, y la paginación. Con eso
se le puede pedir al servidor exactamente esa vista.

- `onRefresh(ctx, { signal })` muestra «Recargar» en la barra y lo suma al menú contextual de la tabla (doble
  click derecho), después de los ítems de `contextMenu`.
- `toolbarActions` agrega botones propios antes de Recargar, CSV y columnas. Con `onAction` es un botón; con
  `items` es un desplegable, que admite separadores (`{ sep: true }`) y títulos (`{ header }`). `disabled`
  puede ser una función del contexto, por ejemplo para pedir selección.
- `toolbar` también acepta `(ctx) => ReactNode`, para contenido libre como un botón que abre un modal propio.

Si la acción devuelve una promesa, su botón queda ocupado hasta que termine: muestra un spinner, marca
`aria-busy` y no se dispara dos veces. La señal se aborta si la tabla se desmonta, y si la promesa falla, el botón
se libera y el error va a la consola. Ese manejo es `useAsyncTasks`, que también se puede usar suelto en
cualquier barra.

**Barra compacta.** Cuando la barra mide 520px o menos (se mira su propio ancho con una container query,
así una tabla angosta en un panel o un modal también se compacta), el filtro ocupa la fila entera y los
botones con ícono (Recargar, CSV, Columnas y las `toolbarActions` con `icon`) muestran solo el ícono, con la
etiqueta como nombre accesible. Un botón sin `icon` sigue mostrando su texto. Elige íconos que se
distingan entre sí: en el celular el ícono es lo único que se ve.

```tsx
<KapiTable
  columns={columnas}
  rows={filas}
  onRefresh={(_ctx, { signal }) => recargar({ signal })}
  toolbarActions={[
    {
      id: "exportar",
      label: "Exportar",
      items: [
        { id: "pdf", label: "PDF", onAction: (ctx, { signal }) => api.exportar("pdf", ctx, signal) },
        { sep: true },
        { id: "xlsx", label: "Excel", onAction: (ctx, { signal }) => api.exportar("xlsx", ctx, signal) }
      ]
    },
    { id: "baja", label: "Dar de baja", disabled: (ctx) => ctx.selectedIds.length === 0, onAction: abrirBaja }
  ]}
/>
```

**Seleccionar por condición.** Con `selectable`, `selectionPresets` suma junto al checkbox de la cabecera un menú
de condiciones con nombre. Elegir una deja seleccionadas exactamente las filas que la cumplen entre las que la
tabla recibe (con `pagination` o `manualFilter`, las de la página o el resultado visible) y conserva lo
seleccionado fuera de ellas. Respeta `isRowSelectable`, y una condición sin coincidencias aparece deshabilitada.
Cada ítem muestra cuántas filas cumple («Presentada (12)»): cuenta las que la tabla tiene, que son las que el clic
selecciona, no las del dataset completo.

```tsx
<KapiTable
  columns={columnas}
  rows={pagina}
  selectable
  selectionPresets={[
    { id: "presentada", label: "Presentada", match: (t) => t.estado === "Presentada" },
    { id: "demorados", label: "Demorados", match: (t) => t.demorado }
  ]}
/>
```

**Seleccionar todo el dataset.** `selectedIds` quiere decir «exactamente estos ids», y una tabla que recibe sólo
una página no tiene los del resto: «todas» no cabe ahí sin mentir. Por eso `dataset` no extiende la selección:
**la tabla ofrece el gesto y el número, y el consumidor es dueño del significado** (el modelo de Gmail). Cuando
la cabecera deja todo lo que la tabla tiene seleccionado y hay más filas afuera, aparece una franja «Seleccionaste
las 10 de esta página» con la acción «Seleccionar las 1.234 del total». Aceptar llama a `dataset.onSelect` y
nada más: `selectedIds` no cambia por esta vía. «Todas» es un modo, no una lista de ids, y lo guarda y resuelve
el consumidor (normalmente en el servidor); lo devuelve con `dataset.selected` y, si pasa `onClear`, el aviso
ofrece deshacer. Una selección parcial no ofrece nada. Si el usuario cambia la selección después, es el
consumidor quien baja su modo «todas».

```tsx
const [ids, setIds] = useState<number[]>([]);
const [todas, setTodas] = useState(false);

<KapiTable
  columns={columnas}
  rows={pagina}
  keyField="id" // con `keyField`, los ids se tipan como el campo (`number[]`) y no `(string | number)[]`
  selectable
  selectedIds={ids}
  onSelectedIdsChange={(next) => {
    setIds(next);
    setTodas(false);
  }}
  pagination={{ page, pageSize: 10, total, onPageChange: setPage }}
  dataset={{ total, selected: todas, onSelect: () => setTodas(true), onClear: () => setTodas(false) }}
/>;
```

### Columnas fijas y alto de la tabla

`sticky` en una columna la clava a un borde: `true` o `"left"` a la izquierda, `"right"` a la derecha. La
decide quien programa. Con `columnPinning`, el menú «Columnas» suma los grupos «Fijar a la izquierda» y «Fijar
a la derecha» y lo elige **el usuario** (tildar una columna en un lado la saca del otro). Se dibujan las fijas
a la izquierda, las libres, las fijas a la derecha y al final la columna de acciones, que es la última fija de
ese borde; cada grupo en el orden de `columns`, así queda contiguo a su borde, que es lo único que
`position: sticky` puede clavar. El estado sigue la convención de siempre: `pinnedColumns` /
`defaultPinnedColumns` / `onPinnedColumnsChange({ left, right })`, y sin control arranca con las columnas
`sticky`. Guardarlo por usuario es cosa de la app, igual que la visibilidad:

```tsx
const [fijadas, setFijadas] = usePersistentState<KapiTableColumnPinning>("licencias:fijadas", {
  left: ["id"],
  right: []
});

<KapiTable
  columns={columnas}
  rows={filas}
  columnToggle
  columnPinning
  pinnedColumns={fijadas}
  onPinnedColumnsChange={setFijadas}
/>;
```

Sin ninguna de esas props la tabla no reordena nada: una `sticky` queda donde la puso el consumidor. Las
sombras de los bordes fijos aparecen solo cuando hay contenido escondido debajo (al scrollear desde el inicio,
o mientras queda tabla a la derecha).

Con `headerMenu`, click derecho (o la tecla de menú) sobre un encabezado abre atajos de esa columna: orden
ascendente/descendente y quitar orden (si es `sortable`), fijar a la izquierda o a la derecha y desfijar (con
`columnPinning`; desde una fijada, un clic la pasa al otro borde) y ocultar (con `columnToggle`; nunca la
última visible). Usa los mismos estados y callbacks que el header y el menú «Columnas», así que un `sort` o
`pinnedColumns` controlado se entera igual. El menú se arma solo al abrirlo (nada por fila, sirve con
`virtual`) y un click derecho que arrastra sigue moviendo el scroll sin abrir nada.

El panel «Columnas» arma cada grupo (Mostrar · Fijar a la izquierda · Fijar a la derecha) con
`KapiChecklist`: Shift + click marca o desmarca un tramo, y se maneja entero con el teclado. Con más de 6
columnas suma un buscador común que filtra las tres listas a la vez. Se dibuja en la raíz `.kapi` con
`position: fixed` (2.24.0), atado al borde del botón: ningún `overflow` de una tarjeta o un split lo recorta.
Queda abierto mientras se tildan columnas, para prender varias de una vez, y se cierra con Escape, con
un clic afuera o con su botón (fijado en `KapiTable.dock.test.tsx`, en la barra y en su renglón propio).

Para que scrolleen las filas y no la vista, `fill`: la tabla toma el 100% del alto de su padre (que tiene que
tener alto definido, por ejemplo un hijo `flex: 1; min-height: 0` de una columna flex), el área de filas
scrollea por dentro y el pie con la paginación queda fijo. Con `fill`, `maxHeight` se ignora. En un teléfono (≤575px), una tabla `fill` con `mobileCards` deja de llenar el alto: toma el suyo y scrollea la página, para que las tarjetas no queden en una franja con scroll propio.

En tarjetas (`mobileCards`) no hay cabecera de columnas: las columnas ordenables se ordenan con un único
**«Ordenar por»** arriba de las tarjetas (un `<select>` nativo, que en el celular abre el selector del sistema,
y un botón que invierte la dirección), no con una píldora por columna. La opción vacía sale de
`labels.sortNone` («Sin orden»). Sin orden activo es un control compacto al final del renglón (un ícono y
`labels.sortIdle`, «Ordenar», con el select encima; su nombre accesible sigue siendo «Ordenar por»); con orden
muestra la columna elegida y la dirección. Vale igual en `KapiTable` y en `KapiDataTable`; en ancho ordena la cabecera.

`mobileCards="compact"` arma tarjetas más bajas: dos datos por renglón cuando los dos entran (uno largo toma el suyo
entero), la primera columna de título y sin los datos vacíos (`null`, `""` o una raya; el `0` se muestra). Con cualquiera
de los dos modos, cada columna puede decir su lugar, sin cambiar la tabla ancha:

```tsx
const columns: KapiTableColumn<Asiento>[] = [
  { key: "numero", label: "Número", card: "title" }, // el encabezado de la tarjeta
  { key: "estado", label: "Estado", cardOrder: -1 }, // antes que los demás
  { key: "detalle", label: "Detalle", card: "full" }, // sola en su renglón
  { key: "interno", label: "Id", card: "hidden" } // sólo en la tabla
];
```

`card: "half"` comparte renglón también sin `compact`. `cardOrder` es sólo visual: el lector de pantalla sigue el orden de
las columnas.

En una tarjeta angosta (la tabla bajo 400px de ancho) el rótulo de cada campo va arriba, en su renglón, y el
valor toma todo el ancho; más ancha, rótulo y valor van lado a lado y el rótulo se encoge antes que el valor.

### Fila clickeable → detalle

`onRowClick(row, event)` abre la fila con un clic o con Enter: la fila pasa a ser enfocable con Tab y lleva
cursor de mano, fondo al pasar el puntero y anillo de foco. No se dispara cuando el clic cae en un control de la
fila (checkbox, expansor, ⋯, botones de `actions`, enlaces, campos), ni en un menú portaleado de la fila (React
hace burbujear su clic hasta el `<tr>`), ni cuando el clic cierra una selección de texto: hay texto elegido
dentro de la fila o el puntero se movió más de 5px entre apretar y soltar. El texto de las celdas sigue
seleccionable, así se puede copiar un documento. Con `rowSelect`, el clic
abre y la selección queda en el checkbox: un mismo clic no abre y tilda a la vez. Funciona igual en `virtual`, en
tarjetas (`mobileCards`), con expansión y con columnas fijas, y `KapiDataTable` acepta las mismas dos props.

**Enlace a la ficha (`getRowHref`, 2.21.0).** `getRowHref(row)` devuelve la dirección del detalle (o
`undefined`, sin enlace). La celda principal —la primera columna visible, u otra con `linkColumn`— lleva un
`<a href>` de verdad (`.kapi-rowlink`): Ctrl/Cmd o el botón del medio abren otra pestaña sin JS, y el lector de
pantalla lo anuncia como enlace. Un clic izquierdo simple pasa por `onRowNavigate(href, event)`, con
`preventDefault` ya hecho, para que un router de SPA navegue; sin él, el enlace navega solo. Un clic en el
resto de la fila sigue el enlace, salvo que haya `onRowClick`, que manda. La celda no debe traer otro enlace
en su `render` (un `<a>` dentro de otro no es válido). Igual en `KapiDataTable`.

```tsx
<KapiTable
  columns={columnas}
  rows={personas}
  getRowHref={(p) => `/personas/${p.id}`}
  onRowNavigate={(href) => navigate({ to: href })}
/>
```

`rowMenu` que devuelve una lista vacía para una fila no dibuja su botón ⋯.

`getRowProps(row, index)` pone atributos propios en cada fila (`className`, `style`, `data-*`, `title`,
handlers): la clase se une a las de la tabla, el estilo se mezcla (el alto de la fila virtual manda) y los
handlers corren antes que los de la tabla; con `preventDefault` la tabla no hace lo suyo. Alcanza para una clase
por fila, así que no hay un `rowClassName` aparte.

**Filas memoizadas.** Cada fila se vuelve a dibujar solo cuando cambia su dato, su selección o su expansión, o
cuando cambian las columnas. Los callbacks que corren en un evento (`onRowClick`, `rowMenu`, `onCopy`,
`onSelectedIdsChange`…) pueden escribirse inline: la fila llama siempre a la versión del último render. Un array
`columns`, `labels` o `columnWidths` escrito inline se compara por contenido (los mismos objetos de columna, las
mismas claves y valores). Las render props (`render` de columna, `actions`, `renderSubComponent`,
`getRowProps`) se comparan por identidad porque su resultado puede depender del estado de la pantalla: inline
redibujan todas las filas en cada render (se ve bien, cuesta más); con las columnas fuera del componente o en
`useMemo`, y las render props en `useCallback`, una tabla grande solo redibuja lo que cambió.

```tsx
const [detalle, setDetalle] = useState<Tramite | null>(null);

<KapiTable
  columns={columnas}
  rows={tramites}
  onRowClick={(t) => setDetalle(t)}
  getRowProps={(t) => ({ className: t.vencido ? "es-vencido" : undefined, "data-estado": t.estado })}
/>
<KapiOffcanvas open={detalle !== null} onClose={() => setDetalle(null)} title={detalle?.asunto}>
  {detalle && <DetalleTramite tramite={detalle} />}
</KapiOffcanvas>;
```

## Lista tildable y selección por tramo

`KapiChecklist` es una lista para marcar varias opciones, con buscador y selección por tramo. Sirve para
filtros, columnas, permisos o áreas. Su estado sigue la convención de los controles de valor:
`value` / `defaultValue` / `onChange(ids)`, y `onChange` emite los ids en el orden de `items`.

```tsx
<KapiChecklist label="Áreas" items={areas} value={elegidas} onChange={setElegidas} selectAll />
```

- **Mouse:** un click alterna. Shift + click le aplica a todo el tramo, desde la última opción alternada, el
  estado nuevo de la que clickeaste.
- **Teclado:** flechas, Home y End para moverse; Espacio o Enter alternan; Shift + Espacio marca el tramo;
  Shift + flechas extienden la selección; Ctrl/Cmd + A marca o desmarca todo lo visible. Al tipear con la
  lista enfocada, el texto va al buscador.
- **Buscador:** aparece solo con más de 7 ítems (`searchable` lo fuerza o lo saca) y no distingue
  mayúsculas ni acentos. Con `query` / `onQueryChange` se controla de afuera, así un buscador sirve para
  varias listas (es lo que hace el panel «Columnas» de `KapiTable`).
- Los ítems `disabled` se saltean con el teclado y los tramos no los tocan. «Marcar todo» y «Desmarcar
  todo» (`selectAll`) actúan solo sobre lo que pasa la búsqueda, incluido lo que `collapse` dejó plegado.
- **`layout="chips"`:** los ítems como píldoras que se acomodan en renglones, para opciones cortas. Misma
  selección y teclado, más izquierda y derecha.
- **`collapse={n}`:** muestra los primeros `n` y un botón «Ver 8 más (2 marcados)». Con una búsqueda escrita no
  pliega, y si sobra un solo ítem lo muestra en vez de dibujar el botón.

La selección por tramo está disponible aparte para cualquier lista: `useRangeSelect` guarda el ancla entre
eventos, y la lógica pura (`toggleWithRange`, `extendRange`, `rangeBetween`) decide. La usan las filas de
`KapiTable`, `KapiChecklist` y `KapiSelect multiple` (Shift + click sobre las opciones).

```tsx
const range = useRangeSelect<string>();
<li onClick={(e) => setSel(range.toggle({ selected: sel, ids, target: id, shift: e.shiftKey }))} />;
```

## Botón flotante con panel propio

`KapiFab` hace por defecto una acción (`onClick`) o un speed-dial (`actions`). Con `panel`, el botón abre al lado
un panel con tu contenido, por ejemplo un buscador para simular los permisos de un usuario:

```tsx
<KapiFab
  label="Simular permisos"
  icon={<ShieldCheck />}
  draggable
  keepOpen
  panelTitle="Simular permisos"
  panel={({ close }) => (
    <BuscadorDeUsuarios
      onElegir={(u) => {
        verComo(u);
        close();
      }}
    />
  )}
/>
```

- **Accesibilidad:** el panel es un `role="dialog"` nombrado por `panelTitle`, que también le pone la X, o por
  `label` si no hay título. Al abrir, el foco va a su primer control; Escape lo cierra y devuelve el foco al
  botón.
- **Cierre:** un click afuera lo cierra, salvo con `keepOpen` (útil para un panel de herramientas que se usa
  junto a la pantalla).
- **Posición:** abre hacia el centro de la ventana desde el rincón de `position`. Si el botón se arrastró, abre
  hacia donde haya más lugar.
- **Estado:** `open` / `defaultOpen` / `onOpenChange`, que valen también para el speed-dial. El ancho se ajusta
  con `--kapi-fab-panel-w` (340px por defecto).
- **`KapiShapeSheet`** (el botón que se transforma en panel) usa los mismos nombres de estado (`open` /
  `defaultOpen` / `onOpenChange`). No se fusionó con el `panel` del Fab porque son dos lugares distintos: el Fab
  flota fijo en un rincón de la ventana (y se arrastra) y la hoja va en el flujo de la página.

## Tarjetas radio y atajos de teclado

`KapiCheckCard type="radio"` es un radio nativo con forma de tarjeta: las que comparten `name` forman un grupo y
las flechas mueven la elección. `KapiInput shortcut="/"` muestra la tecla como `<kbd>` mientras el campo está
vacío y la anuncia con `aria-keyshortcuts`; la tecla la registra la app (por ejemplo con `useHotkey`).

```tsx
<div role="radiogroup" aria-label="Tipo de trámite">
  {tipos.map((t) => (
    <KapiCheckCard
      key={t.id}
      type="radio"
      name="tipo"
      value={t.id}
      label={t.nombre}
      checked={tipo === t.id}
      onChange={(e) => setTipo(e.target.value)}
    />
  ))}
</div>;

const ref = useRef<HTMLInputElement>(null);
useHotkey("/", () => ref.current?.focus());
<KapiInput ref={ref} type="search" aria-label="Buscar" shortcut="/" clearable />;
```

`KapiNotificationBell now={fecha}` fija la hora de referencia de las fechas relativas (tests y capturas).
`KapiPanelItem icon={<Inbox size={15} />}` suma un ícono decorativo antes del texto.

`useWheelZoom({ value, onChange, min, max, step })` da zoom con Ctrl + rueda (y pellizco de trackpad) sobre un
elemento. No se puede hacer con `onWheel`: React lo registra pasivo y `preventDefault()` no frena el zoom de la
página; el hook ata el listener con `{ passive: false }`.

```tsx
const ref = useWheelZoom<HTMLDivElement>({ value: zoom, onChange: setZoom, min: 50, max: 300, step: 25 });
<div ref={ref}>…</div>;
```

## Tema y color de marca

Todos los colores salen de tokens `--kapi-*` en `.kapi`; el tema oscuro es `data-theme="dark"` en esa
raíz. Para usar el color de la marca alcanza con un solo token, `--kapi-primary`:

```tsx
const { setAccent } = useKapiThemeState(); // KapiShell lo aplica en su raíz (y lo guarda en kapi:accent)
setAccent("#0f766e");
```

```css
.kapi {
  --kapi-primary: #0f766e;
} /* o directo en CSS, sobre la misma raíz */
```

- `--kapi-primary-ink` (texto), `--kapi-primary-soft` / `--kapi-primary-bg` (fondos tonales),
  `--kapi-primary-border`, el anillo de foco `--kapi-ring` y las sombras teñidas (`--kapi-shadow-primary`,
  `-fab`, `-shape`…) se derivan de `--kapi-primary` con `color-mix`, en claro y en oscuro: no hace falta
  pisarlos. Con el violeta por defecto se ven igual que antes.
- `--kapi-primary-fg` (texto sobre el primario) se calcula por luminancia cuando fijas un acento: uno claro da
  texto oscuro. Si lo defines a mano en CSS, el valor es tuyo.
- Los derivados se resuelven en `.kapi`: redefinir `--kapi-primary` en un elemento interno no los
  recolorea. El acento va en la raíz.
- Un mismo acento sirve para los dos temas. Para afinar el oscuro hay **dos caminos, y cuál sirve depende de
  cómo fijaste el color**:
  - **Con CSS** (`.kapi[data-theme="dark"] { --kapi-primary: … }`) sólo funciona si la app **no** usa
    `brandTheme`, `setAccent` ni `setCustomTheme`. Esas tres vías escriben `--kapi-primary` como _inline
    style_ de la raíz `.kapi` (ahí lo emite `themeRootStyle`), y una custom property inline le gana a
    cualquier selector, sin importar la especificidad: esa regla se ignora **en silencio**, sin error ni
    aviso.
  - **Con `brandTheme` por esquema** (`brandTheme={{ light: {…}, dark: {…} }}`, abajo) sí funciona, y es el
    camino para una app que ya usa `brandTheme`. Lo mismo vale para los derivados (bordes, texto apagado,
    tintes): se fijan con `tokens` dentro de la marca, no con CSS (ver
    [Derivados que fija la marca](#derivados-que-fija-la-marca-tokens)).

### Tema de marca y tema propio

```tsx
<KapiShell brandTheme={{ primary: "#0f766e", bg: "#f3f8f7" }}>…</KapiShell>;

const { setCustomTheme } = useKapiThemeState(); // lo que elige la persona; se guarda en kapi:customTheme
setCustomTheme({ primary: "#b45309" }); // gana sobre la marca, color por color
```

`brandTheme` acepta dos formas. **Plana** (`{ primary, bg… }`): vale para los dos esquemas, igual que siempre;
ojo, eso incluye `bg`, `card` e `ink`, que pensados para el claro quedan también en el oscuro. **Por esquema**
(`{ light, dark }`): cada mitad se aplica sólo mientras se ve su esquema, y un esquema que falta queda sin marca
(muestra el tema base): **no hereda de la otra mitad**. Un valor con clave `light` o `dark` es siempre la forma por
esquema; no se mezclan colores planos con esas claves.

> **Ojo: `{ light, dark }` no significa lo mismo acá que en una familia de tono.** En `brandTheme` una mitad
> ausente **no aplica nada**; en [familias de tono propias](#familias-de-tono-propias) se **adapta** desde la otra.
> La diferencia es a propósito y es por lo que cada cosa define: `brandTheme` incluye `bg`, `card` e `ink`, o sea
> las superficies de toda la app, y adivinar un fondo entero a partir del otro esquema sale mal; una familia de
> tono es **un** color de acento con sus derivados, así que adaptarlo conserva el significado (el azul sigue
> siendo azul) y lo deja legible. Si alguna de las dos reglas te sorprendió, la culpa es de esta asimetría y no
> tuya: tenelas juntas en la cabeza.

```tsx
<KapiShell
  brandTheme={{
    light: { primary: "#0f766e", bg: "#f3f8f7" },
    dark: { primary: "#5eead4", bg: "#0b1f1c", card: "#12302b" }
  }}
>
  …
</KapiShell>
```

La librería **no** aclara ni oscurece el color de marca por su cuenta al cambiar de esquema: lo que escribes en
cada mitad es lo que sale. Para saber si un par queda legible, `checkThemeContrast` mide el tema ya resuelto.

Precedencia, de menor a mayor: `brandTheme`, acento (`setAccent`), tema propio (`setCustomTheme`). Los colores
pasan por `deriveTheme` sobre el tema claro u oscuro que se ve, y sólo se emiten las familias que alguien fijó.
La fuente va: default < `font` de la marca < la que eligió la persona con `setFont` < `font` del tema propio.
Ojo: el tema propio gana sobre el acento y sobre el selector de fuente. Al fijar un `primary` o un `font`
propios hay que limpiar el acento (`setAccent(null)`) y no contradecir el selector; si no, ese valor queda como
estado muerto y reaparece al resetear el tema propio. Pasa `brandTheme` estable (constante de módulo o `useMemo`):
un objeto nuevo por render vuelve a derivar el tema.

#### Derivados que fija la marca (`tokens`)

Con `bg`, `card`, `line` o `ink`, `deriveTheme` calcula los derivados: bordes (`--kapi-border`,
`--kapi-border-control`), divisor, superficies, la rampa de texto (`--kapi-ink-2`, `--kapi-muted`…) y los tintes
de cada estado (`--kapi-success-bg`, `--kapi-danger-border`…). Cambiar el color base los mueve a todos; eso es lo
que se quiere casi siempre. Cuando el manual de marca define alguno por su cuenta, se fija **por nombre** en
`tokens`, en la misma mitad del esquema:

```tsx
const MARCA: KapiBrandTheme = {
  light: {
    primary: "#0f766e",
    line: "#cfe3de",
    tokens: { "--kapi-border-control": "#8aa6a0", "--kapi-muted": "#5c6b68", "--kapi-success-bg": "#e3f5ee" }
  },
  dark: { primary: "#5eead4", line: "#24413b", tokens: { "--kapi-muted": "#9fb3ae" } }
};
```

- **Por qué no alcanza con CSS.** Los derivados se escriben como _inline style_ de la raíz, y una regla de
  hoja de estilos (`.kapi.mi-app { --kapi-border: … }`) pierde contra un inline sin importar la especificidad:
  sólo ganaba con `!important`. `tokens` va por el mismo camino que el cálculo, así que gana sin `!important`.
  Un token que la marca no deriva (porque no fijaste el color base del que sale) sigue pudiéndose pisar con CSS.
- **Precedencia:** derivado < `tokens` de la marca < lo que mueve la persona (`setAccent`, `setCustomTheme`,
  `setRadii`, `setFont`). Un token que la persona no tocó sigue siendo el de la marca.
- **Lo que una marca no puede fijar:** las capas (`--kapi-z-*`), los espacios (`--kapi-space-*`), los altos de control
  (`--kapi-ctl-h*`, `--kapi-tap`) y los anchos y altos de la cáscara (`--kapi-width-*`, `--kapi-height-*`,
  `--kapi-row-y`, `--kapi-rail-bar-h`). Mover uno no da identidad: rompe componentes. Se ignora, con un
  aviso en desarrollo. La densidad se cambia con `density`.
- Las claves que no empiezan con `--kapi-` y los valores vacíos se ignoran. No hay validación de contraste:
  `checkThemeContrast` mide el tema resuelto.

### Familias de tono propias

`KapiTone` es cerrado (seis valores). Para un color semántico propio de la app (`navy`, `ember`…) se
registra una **familia**: datos, no CSS.

```tsx
const toneFamilies = defineToneFamilies({
  navy: { light: { color: "#1f4e9c" }, dark: { color: "#8fb4f5" } },
  ember: { color: "#a8431c" } // sólo claro: el oscuro se adapta solo
});

// Una vez en la app: hace que `tone="navy"` compile, con autocompletado.
declare module "@kapiuara/ui" {
  interface KapiCustomTones extends Record<keyof typeof toneFamilies, true> {}
}

<KapiShell toneFamilies={toneFamilies}>
  <KapiBadge tone="navy">Vigente</KapiBadge>
  <KapiButton tone="navy" variant="outline">
    Guardar
  </KapiButton>
  <KapiAlert tone="ember">…</KapiAlert>
</KapiShell>;
```

- **Contrato de cuatro slots**, los mismos de `success`/`danger`: `color` (obligatorio), `fg` (tinta sobre el
  color sólido), `bg` (tinte) y `border`. Los tres últimos se derivan de `color` con la misma regla que
  `deriveTheme`, o se fijan a mano. Nunca falta un slot: no hay "pedir una parte que la app no definió".
- **Claro y oscuro.** `{ color }` es la mitad clara; `{ light, dark }` define una o las dos. El esquema que no
  se define se **adapta** (se mueve hacia blanco o negro hasta llegar a 4.5:1 sobre la tarjeta, el fondo y su
  tinte), nunca se copia. Lo que se define explícitamente no se toca, aunque sea ilegible: eso lo dice el chequeo.
  **Esto es al revés que en `brandTheme`**, donde una mitad ausente no aplica nada: ahí se definen las superficies
  de toda la app (`bg`, `card`, `ink`) y adivinarlas sale mal, acá es un solo acento y adaptarlo conserva el
  significado. La asimetría está explicada entera arriba, en `brandTheme`.
- **Dónde valen**: `KapiBadge`, `KapiButton`, `KapiAlert`, `KapiText`, `KapiTitle`, `KapiTag`,
  `KapiIconTile`, `KapiStat`, `KapiProgress`, `KapiAnnotation`, `KapiSlider`, `KapiRangeSlider`, `KapiSparkline`,
  `KapiAvatar`, `KapiAvatarGroup`, `KapiTimeline`, `KapiSegmented`, `KapiAccessCard`,
  `KapiNav` y `KapiNavBadge`. Los demás componentes con `tone` lo **rechazan** al compilar.
- **Dónde NO valen, y no es una tarea pendiente**: hay tres `tone` que no son un color, sino un
  comportamiento, así que una familia no tiene qué contestar. `KapiConfirm` mapea cada tono a un
  **ícono** y al **texto por defecto** del botón de confirmar (`Sí` / `Eliminar` / `Continuar`);
  un ítem de menú sólo distingue la **acción destructiva** (`is-danger`), que es semántica y no
  color de marca; y `KapiChatDivider` no lleva `tone`: su `variant` (`day` / `unread`) separa, no pinta. Lo fija `toneFamilies.types.test.tsx` con el motivo al lado.
- **Un tono por ítem** (`KapiTimeline`, `KapiSegmented`, `KapiAvatarGroup`): el color no sale de una prop
  del componente sino de cada elemento de la lista, y el resolver es un hook, que no se puede llamar dentro
  de un `map`. Esos componentes piden el resolver **una vez** y lo usan por ítem, así que cada punto, opción
  o persona lleva **su** familia, no la del primero. Lo demás es igual: una familia sin registrar cae al
  default del componente y avisa **una vez por nombre**, no una vez por ítem.
- **Un nombre sin registrar no falla en silencio**: el componente se dibuja con su color por defecto y avisa por
  `console.warn` en desarrollo, igual que una familia mal declarada (nombre reservado, color que no parsea).
- **Nombres**: letras y dígitos, sin guion; no pueden ser un tono, `error`, una forma (`solid`, `outline`…)
  ni `auto` (el color por nombre de `KapiAvatar`): donde la palabra ya significa otra cosa, la familia nunca
  se podría leer, así que se rechaza al registrarla con el motivo en vez de funcionar a medias.
- **Es global a propósito** (ampliación de módulo, como el `DefaultTheme` de styled-components): el conjunto de
  familias es de la app, no de cada llamada. Declara `toneFamilies` fuera del componente o con `useMemo`.
- **Contraste**: `checkToneFamilyContrast(toneFamilies)` mide las dos mitades con `checkThemeContrast` y
  devuelve `{ family, scheme, foreground, background, ratio }`; `{ scheme, surfaces, threshold }` lo acotan o
  lo miden contra la tarjeta de una marca propia. Úsalo en un test de la app. En pantalla, el color real lo
  mide `axe` en un navegador (jsdom no resuelve colores).

### Radios del tema

Los radios van aparte de los colores, en **cuatro perillas** y no en los doce tokens sueltos:

```tsx
const { setRadii } = useKapiThemeState(); // se guarda en kapi:radii
setRadii({ control: "999px" }); // campos, botones e insignias en pastilla; las casillas y el textarea no
```

- `control` (px) ancla el tier de los controles: emite `--kapi-radius-xs`, `-inner`, `-sm`, `-ctl-sm`,
  `-md` y `-group`, cada uno como un múltiplo fijo de la perilla.
- `box` (px) ancla el de las cajas, los controles donde una pastilla está mal: emite `--kapi-radius-box`
  (el textarea) y `--kapi-radius-check`, el 60% de la perilla (la casilla). Por eso `control: "999px"` ya no vuelve círculo a la casilla ni
  pastilla al textarea; para eso hay que fijar `box` a propósito (`box: "999px"`).
- `surface` (px) ancla el de las superficies: `--kapi-radius-lg`, `-xl`, `--kapi-radius` y
  `--kapi-radius-surface` (modal, toast, caja de carga). Las filas en modo card de `KapiTable` vienen de
  arrastre, porque su `--card-radius` deriva de `--kapi-radius-xl`.
- `squircle` (px o porcentaje, se emite tal cual) es la esquina de los controles cuadrados de lado fijo
  (el botón flotante y sus acciones): `50%` los vuelve círculos.

Son **tres tiers y no uno** a propósito: `--kapi-radius-xl` y `--kapi-radius` los usan contenedores, así que con
una sola perilla unos controles en pastilla volverían redondas las tarjetas y las tablas, y las casillas serían
círculos que no se distinguen de un radio. Una perilla sin setear
o con un valor inválido no emite nada y su tier se queda con el del tema base; `--kapi-radius-pill` nunca se
deriva, y ningún valor derivado pasa de 999px.

`brandTheme` es sólo colores. Una app que quiera fijar sus radios sin pasar por la preferencia de la persona
declara los tokens en el `style` del `KapiShell`, que es la raíz `.kapi` donde el design system los lee:

```tsx
<KapiShell style={{ "--kapi-radius-md": "999px" } as CSSProperties}>…</KapiShell>
```

Ojo con la precedencia: `KapiShell` aplica `{ ...style, ...rootStyle }`, así que si la persona fijó ese tier con
`setRadii`, su valor gana.

### Densidad

Las apps de la organización van de tablas administrativas apretadas a portales públicos holgados. La
densidad se elige **una vez, en la raíz**, no control por control:

```tsx
<KapiShell density="compact">…</KapiShell>          // pantallas administrativas
<KapiRoot density="comfortable">…</KapiRoot>        // portal público, una isla en otro sitio
```

| `density`     | `sm` | `md` (default de cada control) | `lg` |
| ------------- | ---- | ------------------------------ | ---- |
| `compact`     | 28   | 32                             | 40   |
| `default`     | 32   | 40                             | 48   |
| `comfortable` | 36   | 44                             | 52   |

- **Cómo funciona.** La prop escribe `data-density` en la raíz `.kapi` y `tokens.css` reasigna los tres
  tokens `--kapi-ctl-h-sm`, `--kapi-ctl-h` y `--kapi-ctl-h-lg`. Botón, input, select, grupo de campos, stepper,
  tag input, buscador facetado, composer del chat, botón de ícono y los botones de pie de tabla y de calendario
  salen de ahí. **No hay ningún estilo inline**: tu CSS le sigue ganando a la librería. `default` no escribe
  nada, así que la salida de siempre no cambia.
- **Es de la app, no de la persona.** No se guarda en `localStorage`. Una app que quiera dejarla elegir lo
  conecta ella: `<KapiShell density={prefs.density}>`.
- **No reemplaza a `size`.** `size="sm"` sigue eligiendo el tamaño de UN control; `density` mueve la escala
  entera. Un `size="sm"` en `compact` es más chico que en `default`.
- **Piso táctil.** Con puntero grueso (`pointer: coarse`) ningún tamaño de control baja de `--kapi-tap` (44px)
  en ninguna densidad: `compact` y `default` se igualan en un teléfono. Lo sostiene `touch.css` y lo verifica
  `src/styles/densityFloor.test.ts`.
- **Con `KapiTable`.** `density="card"` de la tabla es la **forma** de las filas (blandas, de listado), no la
  escala del sistema, y se combinan: `<KapiShell density="compact">` con `<KapiTable density="card">` es válido.
  El alto de fila de la tabla virtual (`rowHeight`) es un número de la app y no lo mueve la densidad.
- **Qué NO escala, a propósito.** Puntos, muestras de leyenda, avatares, el arte de checkbox/radio/switch/slider,
  íconos chicos dentro de otro control (cerrar, quitar, acciones de fila) y geometría de layout. La lista está
  en `src/styles/rawHeights.ts`, cada una con su motivo, y `controlHeights.test.ts` falla ante un
  `height`/`min-height` en px nuevo que no esté derivado de un token ni declarado ahí.
- **`KapiPageHeader`.** Su relleno vertical (`--kapi-pageheader-pad-y`) se mueve con la densidad: 16 / 20 / 24px
  en `compact` / `default` / `comfortable`. El tamaño de su título (`--kapi-pageheader-title-fs`, 28px) **no**: es
  jerarquía tipográfica y se pisa a mano, sin replicar el selector: `.kapi { --kapi-pageheader-title-fs: 24px }`.
  Aplica a la banda en reposo; colapsada, `hero` y `plain` traen su propio relleno.
  Dentro del contenido de `KapiAppFrame` o `KapiShell` no suma relleno arriba (ya está el del marco): el título queda
  a la misma altura en todas las pantallas, con o sin flecha, acciones o subtítulo. `--kapi-pageheader-pad-top` le da más aire.
- El resto del espaciado (`--kapi-space-N`) y la tipografía no cambian con la densidad.

## Preferencias guardadas (namespace)

Las preferencias del design system van a `localStorage` con namespace: `kapi:theme`, `kapi:accent`, `kapi:font`,
`kapi:motion`, `kapi:customTheme`, `kapi:radii` y `kapi:tour-seen`. Si dos apps del design system comparten origen, cada una pasa el suyo para no pisarse:

```tsx
<KapiShell storageNamespace="tramites">…</KapiShell>          // tramites:theme, tramites:font…
useKapiThemeState({ namespace: "tramites" });                 // si armás tu propia raíz
<KapiTour markSeen="tramites:tour-seen" … />
usePersistentState("table-cols", {}, { namespace: "tramites" }); // tramites:table-cols
```

- Las claves viejas sin prefijo (`v2_theme`, `v2_accent`, `v2_font`, `v2_motion`, `v2_tour_seen`) se migran solas en la
  primera lectura (se copian a la clave nueva y se borran): nadie pierde su tema.
- `usePersistentState` sin `namespace` sigue usando la clave tal cual (compatible con lo ya guardado).
- **El tema sin elección sigue al SO.** Mientras la persona no elige, la preferencia es `system`
  (sigue a `prefers-color-scheme`, también si cambia con la página abierta) y `kapi:theme` NO se
  escribe. Recién `setTheme`, `setPreference` o `toggle` lo guardan; elegir `system` de forma
  explícita también se guarda, y es la forma de volver a seguir al SO (el selector de tema de
  `KapiAccountMenu` ya ofrece las tres). `themeChosen` dice si hay una elección guardada.

## Sin conexión

`useOnlineStatus()` devuelve `{ online, since }` (eventos `online`/`offline` de la ventana; en SSR, conectado).
`KapiOfflineBanner` lo usa para mostrar un aviso flotante mientras no hay conexión y uno breve al volver;
con conexión no renderiza nada. Textos por `labels`, `forceOffline` para simular o para una verificación propia.

```tsx
<KapiShell overlays={<KapiOfflineBanner />}>…</KapiShell>
```

## Formularios

El DS no trae motor de validación: la validación es del host (react-hook-form o estado propio). Lo que
garantiza es un **contrato de campo** común, para cablear cualquier control sin adaptadores:

- `name`: llega al envío nativo del `<form>`. Los controles nativos lo llevan en su `<input>`; los de
  valor que no lo son (`KapiSegmented`, `KapiRating`, `KapiSelect`) renderizan un `<input type="hidden">`.
- `onBlur` y `ref` al elemento enfocable (para que la librería marque `touched` y enfoque el primer error).
- `invalid`/`required` por prop o desde el `KapiField` que envuelve al control, en **todos** los controles
  (`KapiInput`, `KapiTextarea`, `KapiAutocomplete`, `KapiNumberStepper`, las máscaras, `KapiSelect`,
  `KapiDatePicker`, `KapiDateRangePicker`, `KapiChecklist`, `KapiTagInput`, `KapiCheckbox`, `KapiSwitch`,
  `KapiRadio`, `KapiCheckCard`, `KapiSlider`, `KapiSegmented`, `KapiRating`, `KapiFileUpload`). Precedencia:
  `aria-*` propios > prop > `KapiField`. `invalid` pone `aria-invalid` en el enfocable y, en los que tienen
  borde de error (inputs de texto, stepper, `KapiTagInput`, `KapiInputGroup`), lo pinta en rojo.
  `KapiFileUpload` lleva `required` por otro camino: `aria-required` no es válido en su zona
  `role="button"`, así que lo dice en su descripción accesible.
- **`error` es el motivo, `help` es la pista.** Un error reemplaza a la pista y marca el campo inválido
  (rojo, ícono y `role="alert"`), en `KapiField` y en los doce controles que se envuelven solos. Existe
  porque toda librería de formularios entrega un **mensaje**, no un booleano: sin `error` había que
  escribir `invalid={Boolean(e)} help={e ?? "pista"}` en cada campo, y si las dos props se
  desincronizaban quedaba un campo rojo **sin motivo visible** —un `aria-invalid` sin mensaje— sin que
  nada fallara. No es un motor de validación: el DS sigue sin validar nada, sólo presenta el resultado.

  ```tsx
  <KapiInput label="Nombre" help="Hasta 50 caracteres" error={errors.nombre} />
  ```

  Gana sobre `invalid` y `status`: un `invalid={false}` NO apaga un error que se está mostrando, porque
  dejaría el mensaje en gris y sin alerta, que es justo el agujero que la prop cierra. Un error que React
  no pinta (`true`, `""`, `null`) no marca nada, así que `error={errors.nombre}` con el campo válido se
  comporta igual que antes. `KapiCheckbox`, `KapiRadio` y `KapiSwitch` no la llevan, por el mismo motivo
  por el que no llevan `help`: su texto va al lado, dentro de su propio `<label>`; dentro de un
  `KapiField error` igual quedan inválidos, por contexto.

- `status` queda solo para los estados que no son error: `ok` (borde y ayuda en verde) y `pending`
  (validación asíncrona en curso: ocupado, no inválido). El error se marca con `invalid` (`status="err"` se quitó).
- **`label` / `help` significan lo mismo en todos.** Con `label` o `help`, el control se envuelve solo en un
  `KapiField` (el mismo camino que `KapiInput`): `KapiInput`, `KapiTextarea`, `KapiAutocomplete`,
  `KapiNumberStepper`, `KapiSelect`, `KapiDatePicker`, `KapiDateRangePicker`, `KapiTagInput`, `KapiRating` y
  `KapiSegmented`. `<KapiSelect label="Estado">` y `<KapiField label="Estado"><KapiSelect/></KapiField>` dibujan lo
  mismo. Excepciones documentadas: `KapiSlider` y `KapiChecklist` conservan su título propio en `label` (el del
  slider comparte fila con `showValue`; el de la lista es un rótulo chico en mayúsculas) y suman `help`;
  `KapiCheckbox`, `KapiRadio` y `KapiSwitch` llevan el texto al lado, dentro de su propio `<label>`.
- **Chips.** El rótulo del chip es `chipLabel` (`KapiSelect variant="chip"`, `KapiDatePicker`,
  `KapiDateRangePicker`). En el chip, un `label` sin `chipLabel` sigue siendo el rótulo (alias deprecado). Los
  pickers suman `variant: "field" | "chip"`: sin ella, `icon`, `chipLabel` o `label` arman el chip como antes,
  así que para un picker con etiqueta de campo pasa `variant="field"`.
- La clase del contenedor de un control que se envuelve solo es `fieldClassName` (el `KapiField` propio; en
  `KapiNumberStepper` y `KapiSlider`, su caja). `wrapperClassName` se quitó.
  Pedirla alcanza para que el envoltorio exista: sin `label` ni `help` el control se envuelve igual,
  así la clase nunca se descarta en silencio.
- **`KapiInput` se dibuja de dos formas, y el CSS propio tiene que contar con las dos.** Suelto es un
  `<input class="kapi-input">`. Con algún adorno (`startIcon`, `endIcon`, `prefix`, `suffix`,
  `clearable`, `shortcut` o `reveal`) pasa a ser una caja `<div class="kapi-inputbox">` que lleva el
  borde, el fondo y el anillo de foco, con el `<input class="kapi-inputbox__control">` adentro, sin
  borde propio. `className` y `style` van siempre a lo que se ve: al `<input>` suelto o a la caja.
  Para llegar al `<input>` en las dos formas, el selector estable sale de tu clase
  (`input.mi-campo, .mi-campo input`), no de `.kapi-input`, que la forma con adornos no lleva; y
  las partes de la caja se estilan con `classNames` (`control`, `prefix`…).

  ```tsx
  // <input class="kapi-input … mi-campo">
  <KapiInput className="mi-campo" />
  // <div class="kapi-inputbox … mi-campo"><input class="kapi-inputbox__control"></div>
  <KapiInput className="mi-campo" startIcon={<Search />} />
  ```

- **Solo lectura.** `readOnly` por prop o desde `KapiField readOnly` (contexto, como `invalid`) en `KapiSelect`,
  `KapiDatePicker`, `KapiDateRangePicker`, `KapiAutocomplete`, `KapiNumberStepper`, `KapiTagInput`,
  `KapiChecklist`, `KapiSegmented`, `KapiSlider` y `KapiRating`: el control se enfoca y su valor se ve y se copia,
  pero no se edita ni se abre (`readonly` en los inputs, `aria-readonly` en combobox, listbox, radiogroup y
  slider) y se pinta con `--kapi-soft`. La prop gana sobre el campo, también con `false`.
- **Textos de estado.** Los menús y listas usan `emptyMessage` / `loadingMessage` (ReactNode) y la espera antes de
  cargar es `loadDelay` (ms): `KapiSelect`, `KapiAutocomplete`, `KapiCommandPalette`, `KapiChatList`,
  `KapiTableFilter`. Los nombres viejos (`noOptionsMessage`, `noResultsText`, `loadingText`, `debounceMs`,
  `emptyLabel`, `empty`, `debounce`) se quitaron; precedencia: la prop > `labels`.

  ```tsx
  <form className="kapi-stack">
    <KapiInput name="nombre" label="Nombre" required />
    <KapiTextarea name="motivo" label="Motivo" help="Hasta 500 caracteres" />
    <KapiSelect name="estado" label="Estado" options={estados} />
    <KapiAutocomplete label="Docente" options={docentes} />
    <KapiNumberStepper name="cupo" label="Cupo" min={0} />
    <KapiDatePicker name="desde" variant="field" label="Desde" />
    <KapiDateRangePicker name="periodo" variant="field" label="Período" />
    <KapiTagInput name="correos" label="Correos" />
    <KapiSegmented name="turno" label="Turno" items={turnos} />
    <KapiRating name="nota" label="Calificación" defaultValue={3} />
    <KapiSlider name="avance" label="Avance" showValue help="Porcentaje cumplido" />
    <KapiChecklist label="Áreas" items={areas} help="Elige al menos una" />
    <KapiSwitch name="avisos" label="Recibir avisos" />
    <KapiCheckbox name="acepto" label="Acepto los términos" />
  </form>
  ```

- **Controlado o sin controlar.** Todo control de valor acepta los dos modos: `value` + `onChange`
  (controlado: el control muestra lo que diga `value` y cambiar sólo avisa) o `defaultValue` (sin
  controlar: el control guarda los cambios y además avisa con `onChange`, si llega). Manda `value` cuando es
  distinto de `undefined`; `null` cuenta como valor controlado («vacío» en `KapiSelect`, `KapiDatePicker`).
  Sin controlar y con `name`, el envío nativo lleva el valor actual. Cubre `KapiRating`, `KapiSlider`,
  `KapiNumberStepper`, `KapiSegmented`, `KapiTabs`, `KapiFilterChips`, `KapiAutocomplete`,
  `KapiSearchChip`, `KapiDatePicker` y `KapiDateRangePicker`, además de los que ya lo tenían (`KapiSelect`,
  `KapiChecklist`, `KapiTagInput`, `KapiCalendar`, las máscaras). Sin `value` ni `defaultValue`, los de
  elección arrancan en la primera opción y los numéricos en su mínimo; `KapiRating` sin `onChange` ni
  `defaultValue` sigue siendo una imagen de sólo lectura.

  ```tsx
  <form>
    <KapiRating name="nota" defaultValue={3} />
    <KapiSegmented name="estado" items={estados} defaultValue="activos" />
    <KapiDatePicker name="desde" defaultValue={null} />
  </form>
  ```

- `onChange`: los wrappers nativos (`KapiInput`, `KapiTextarea`, `KapiCheckbox`, `KapiSwitch`, `KapiRadio`)
  pasan el evento; los de valor (`KapiSelect`, `KapiDatePicker`, `KapiSlider`, `KapiSegmented`,
  `KapiRating`, `KapiFileUpload`) pasan el valor ya tipado.

### `KapiField`

Envuelve un control y le conecta label, ayuda y estado sin cablear ids: el control toma del contexto su id
(o `aria-labelledby` si no es etiquetable), `aria-describedby` hacia la ayuda, `aria-invalid` con
`invalid` (la ayuda se pinta de error e interrumpe) y `aria-required` con `required`.

```tsx
<KapiField label="Turno" help="Elige un turno" invalid required>
  <KapiSegmented name="turno" items={turnos} value={turno} onChange={setTurno} />
</KapiField>
```

Los radios sueltos dentro de un `KapiField` toman ayuda e `invalid`, pero no el id (un grupo comparte el
campo): cada uno se nombra con su `label`.

### Errores después de tocar o enviar (`useFieldErrors`)

Sin motor de formularios, el patrón de "mostrar el error recién cuando el campo se tocó o se intentó enviar"
es `useFieldErrors(errors)`. La validación sigue siendo tuya: `errors` se calcula en cada render (un texto o
nodo es error; `null`/`undefined`/`false`/`""` no). `fieldProps(name, help?)` reparte `invalid`, `help` (el
error, o tu ayuda si no hay error a la vista) y `onBlur` sobre el control con `label` o sobre el `KapiField`
que lo envuelve (moverse entre controles del mismo campo no cuenta como salir). `submit()` muestra todos y
devuelve `true` si no hay errores; `reset()` vuelve a cero al cerrar o vaciar. También: `errorFor(name)`,
`touch(name)`, `isTouched(name)`, `submitted` y `hasErrors`.

```tsx
const form = useFieldErrors({
  convenio: !convenio && "Elige el convenio",
  periodo: (!rango.from || !rango.to) && "Indica desde y hasta"
});

<form
  noValidate
  onSubmit={(e) => {
    e.preventDefault();
    if (form.submit()) guardar();
  }}
>
  <KapiSelect
    label="Convenio"
    required
    options={convenios}
    value={convenio}
    onChange={setConvenio}
    {...form.fieldProps("convenio")}
  />
  <KapiField label="Período" required {...form.fieldProps("periodo", "Días corridos, inclusive")}>
    <KapiDateRangePicker value={rango} onChange={setRango} />
  </KapiField>
</form>;
```

- `noValidate` en el `<form>`: con `required` nativo el navegador frena el envío antes de `onSubmit`.
- Un control **sin** `label` que recibe `help` se envuelve en un `KapiField` recién cuando aparece la ayuda (y
  se vuelve a montar): usa `label` o envuélvelo en un `KapiField`.
- Si el control necesita su propio `onBlur`, llama a `form.touch(name)` desde ahí.

### Con react-hook-form

`react-hook-form` no es dependencia del DS; estos son los dos patrones del lado del host.

**Wrappers nativos → `register`.** `register` devuelve `name`, `onChange(event)`, `onBlur` y `ref`, que es
justo lo que aceptan:

```tsx
const { register, formState: { errors } } = useForm<Alta>();

<KapiField label="Email" help={errors.email?.message} invalid={Boolean(errors.email)} required>
  <KapiInput type="email" {...register("email", { required: "Ingresa tu email" })} />
</KapiField>

<KapiField label="Acepto los términos" help={errors.terms?.message} invalid={Boolean(errors.terms)}>
  <KapiCheckbox {...register("terms", { required: "Tienes que aceptarlos" })} />
</KapiField>
```

**Controles de valor → `Controller`.** Se mapea `field` (`value`, `onChange`, `onBlur`, `ref`, `name`) y
`fieldState.error` al `KapiField`:

```tsx
<Controller
  control={control}
  name="sede"
  rules={{ required: "Elige una sede" }}
  render={({ field, fieldState }) => (
    <KapiField label="Sede" help={fieldState.error?.message} invalid={fieldState.invalid} required>
      <KapiSelect
        name={field.name}
        ref={field.ref}
        value={field.value ?? null}
        onChange={field.onChange}
        options={sedes}
      />
    </KapiField>
  )}
/>

<Controller
  control={control}
  name="volumen"
  render={({ field, fieldState }) => (
    <KapiField label="Volumen" help={fieldState.error?.message} invalid={fieldState.invalid}>
      <KapiSlider {...field} />
    </KapiField>
  )}
/>
```

**Fechas como las manda la API.** Con `valueType="iso"`, `KapiDatePicker` y `KapiDateRangePicker` hablan en texto
(`value`, `defaultValue`, `onChange`, `min`, `max`) y no hace falta convertir a `Date` ni de vuelta:

```tsx
const [desde, setDesde] = useState("2026-07-31"); // "" = vacío

<KapiDatePicker valueType="iso" label="Desde" value={desde} onChange={setDesde} min={apertura} />
<KapiDateRangePicker valueType="iso" label="Período" value={{ from, to }} onChange={setPeriodo} />
```

- El texto es el de un input nativo: `yyyy-mm-dd`, `hh:mm` o `yyyy-mm-ddThh:mm` según `mode`, en hora local y sin
  zona. Al entrar también valen `null`, los segundos y un ISO completo; de una fecha con hora se toma el día escrito.
- Con `mode="datetime"` un texto con zona (`…Z`) se muestra en hora local y **sale sin zona**: si tu API la
  necesita, agregala al guardar.
- Fuera del campo, `parseIsoDate(texto, mode)` y `formatIsoDate(fecha, mode)` hacen la misma conversión. No uses
  `new Date("2026-07-31")`: es medianoche UTC y en América cae el día anterior.

Si lo tipeado no es una fecha o queda fuera de `min`/`max`, el texto queda a la vista, marcado como inválido, y el campo lo explica debajo
hasta que se vuelve a escribir o cambia el valor («Elige una fecha del 01/07/2026 al 31/07/2026.»). Para decirlo de otra forma está `onInputReject`,
que apaga el aviso.
La hora se puede escribir sin el cero: `9:30` y `930` son `09:30`.

El valor **no cambia** mientras tanto (`onChange` no se llama) y Escape lo vuelve a mostrar. Para que no se guarde
creyendo que es lo escrito:

- Un `<form>` nativo frena el envío solo, y `KapiWizard` no avanza de paso.
- Con `noValidate`, o si guardas desde un botón suelto, usa `onInvalidChange`. Si el campo se desmonta con el texto
  sin corregir, el texto se pierde y llega `false, "unmounted"`:

```tsx
const [horaMal, setHoraMal] = useState(false);

<KapiDatePicker mode="time" label="Desde" value={desde} onChange={setDesde} onInvalidChange={setHoraMal} />
<KapiButton onClick={() => !horaMal && guardar()}>Guardar</KapiButton>
```

`KapiDatePicker` sigue el mismo molde que `KapiSelect` (`value: Date | null`). `onBlur` de `KapiSelect`,
`KapiDatePicker` y `KapiDateRangePicker` se dispara solo cuando el foco sale del control: pasar a su menú
o calendario no cuenta. `KapiFileUpload` sincroniza su `<input type="file">` con la lista vía
`DataTransfer`; donde no exista, arma el `FormData` con lo que emite `onChange`.

El `reset` de un `<form>` nativo devuelve estos controles a su valor inicial, igual que a un campo
nativo, siempre que estén **sin controlar**. Con `value` el estado es tuyo y el reset es cosa tuya.

**Qué envía cada control con `name`** (inputs ocultos salvo los nativos):

| Control                                     | Valor en el `FormData`                                                            |
| ------------------------------------------- | --------------------------------------------------------------------------------- |
| `KapiSelect`                                | el `value` elegido (vacío sin valor); con `multiple`, un input por valor          |
| `KapiDatePicker`                            | `yyyy-mm-dd`, `hh:mm` o `yyyy-mm-ddThh:mm` según `mode` (como los inputs nativos) |
| `KapiDateRangePicker`                       | `name.from` y `name.to`, cada uno `yyyy-mm-dd` (vacíos sin rango)                 |
| `KapiSlider` / `KapiRating`                 | el número                                                                         |
| `KapiSegmented`                             | el `id` elegido (nada con `disabled`, como un campo nativo)                       |
| `KapiCheckbox` / `KapiSwitch` / `KapiRadio` | `value` (o `on`) solo si está marcado                                             |
| `KapiDniInput` / `KapiCuitInput`            | los dígitos, sin puntos ni guiones (`12345678`, `20123456789`)                    |
| `KapiCurrencyInput`                         | el número (`1234.5`), no el texto con `$` ni puntos de miles                      |

### Con `@mantine/form` (puente para lo que ya existe): `bindField`

Un front que ya usa `@mantine/form` no tiene que reescribir su validación para pasar sus controles a
Kapi. **Y antes de ofrecer un helper conviene decir lo que se midió, porque la mitad del problema que
se suponía no existe:** el `onChange` que devuelve `getInputProps` absorbe tanto un evento del DOM
como un valor pelado — por eso el mismo spread anda en el `TextInput` y en el `Checkbox` de la propia
Mantine. O sea que en runtime un `{...form.getInputProps("x")}` sobre un `KapiInput` **ya funciona**.

Lo que ese spread sí rompe son tres cosas, y es lo que resuelve `bindField`:

1. **Los tipos.** El `onChange` de la librería no tiene la firma del control de destino. `bindField`
   pide declarar qué clase de control lo recibe, así que `tsc` caza el cruce: un campo atado en modo
   `"value"` spreadeado sobre un `KapiInput` **no compila**.
2. **`value` y `defaultValue` juntos.** El modo no controlado devuelve los dos, y React avisa que el
   control pasó de no controlado a controlado. `bindField` reenvía uno solo.
3. **Las props de más.** `enhanceGetInputProps` deja claves que el control de Kapi no declara y que
   ponen `tsc` en rojo al spreadearlas; se descartan.

```tsx
import { bindField, KapiInput, KapiSelect, KapiCheckbox, KapiField } from "@kapiuara/ui";

// Wrappers de un control nativo: el modo `event` es el default.
<KapiInput label="Correo" {...bindField(form.getInputProps("correo"))} />

// Controles que eligen un valor: `KapiSelect`, `KapiDatePicker`, `KapiRating`, `KapiSlider`…
<KapiSelect
  label="Área"
  options={areas}
  {...bindField<string | null>(form.getInputProps("area"), "value")}
/>

// Casillas: `KapiCheckbox` y `KapiSwitch` no dibujan mensaje, así que el modo `checked` entrega
// `invalid` y el motivo va al `KapiField` que las envuelve.
<KapiField label="Términos" error={form.errors.ok}>
  <KapiCheckbox {...bindField(form.getInputProps("ok", { type: "checkbox" }), "checked")} />
</KapiField>
```

| Modo                | Para                                                       | Emite                               |
| ------------------- | ---------------------------------------------------------- | ----------------------------------- |
| `"event"` (default) | `KapiInput`, `KapiTextarea`                                | `value`, `onChange(e)`, `error`     |
| `"value"`           | `KapiSelect`, `KapiDatePicker`, `KapiRating`, `KapiSlider` | `value`, `onChange(v)`, `error`     |
| `"checked"`         | `KapiCheckbox`, `KapiSwitch`                               | `checked`, `onChange(e)`, `invalid` |

**El `error` viaja solo** en los dos primeros modos: los controles que se envuelven solos lo pintan,
le ponen `role="alert"` y marcan `aria-invalid`, así que no hay que escribir el par
`invalid={Boolean(e)} help={e ?? "pista"}` que se desincroniza.

**Lo que `bindField` no cubre**, y hay que mirar a mano:

- `KapiDniInput`, `KapiCuitInput` y `KapiCurrencyInput` avisan el valor limpio con `onValueChange`
  (los dígitos sin puntos ni guiones), no con `onChange`: el puente ata el `onChange` del texto, y
  si lo que querés guardar es el valor normalizado hay que cablear `onValueChange` a mano.
- `KapiAutocomplete` tiene `onChange(texto)` **y** `onSelect(opción)`: el puente ata el primero; el
  segundo es la elección de una opción y lo cablea la pantalla.
- El tipo describe la **forma** que entrega `getInputProps`, no importa `@mantine/form`: el paquete
  no tiene dependencias de runtime. Sirve igual para cualquier librería que entregue esa forma.

**Para código nuevo la ruta oficial sigue siendo `react-hook-form`** (arriba). `bindField` existe
para no bloquear la migración de lo que ya está escrito, no para empezar formularios nuevos con él.

## Navegación desde un modelo

Un solo árbol de navegación y el id actual (el de la URL). De ahí se **deriva** todo, sin estado
guardado: el ítem del rail, el panel que se muestra, los grupos abiertos, el ítem activo y las migas.
Refrescar o entrar con un link profundo deja todo activo.

```tsx
const nav = useKapiNav({
  tree,
  currentId: matchNavId(tree, pathname),
  onNavigate: (id) => navigate(paths[id])
});

<KapiShell rail={<KapiNavRail {...nav.rail} />} panel={<KapiNavPanel {...nav.panel} />}>
  …
</KapiShell>;
```

- **El árbol** es `KapiNavNode<Id>[]`: profundidad 0 = ítem del rail; 1 = ítem del panel, o grupo si
  tiene hijos (`KapiPanelGroup`); 2 = subítem del grupo. Cada nodo lleva `id`, `label` y lo visual
  (`icon`, `href`/`render`, `badge`/`badgeTone`/`badgeLabel`, `disabled`, `pinned` en el rail).
- **`deriveNav(tree, id)`** devuelve `{ path, railId, panel, openIds, leafId, breadcrumb }`. Un id con
  hijos (p. ej. el de un ítem del rail) se resuelve a su primera hoja. `breadcrumb` va directo a
  `KapiBreadcrumb`. Es lógica pura: está en `@kapiuara/ui/logic` junto con `matchNavId`, `firstLeaf`
  y `findNavPath`.
- **`matchNavId(tree, pathname, getPath?)`** encuentra el nodo cuya ruta es el prefijo más largo de la
  URL (por segmentos enteros: `/tramites` no matchea `/tramitesx`). Por defecto lee `href`.
- **Una ruta que apunta a un área (`resolveToLeaf`, 2.22.0).** Por defecto un id con hijos se resuelve
  a su primera hoja. Si la app manda una pantalla sin ítem propio (`/administrador/*`) al id de su
  área, eso marca un ítem del panel que no es donde estás. Con `resolveToLeaf: false` (en `useKapiNav`,
  `KapiNavPanel`, `KapiNavRail` o el tercer argumento de `deriveNav`) se marca sólo el área: ningún ítem
  del panel activo, un grupo se abre, y las migas terminan en el área. Un id que es hoja no cambia.
- **Memoria de la sesión:** tocar un ítem del rail lleva al último subítem que visitaste bajo él, o a
  su primera hoja. Vive en memoria (`useNavMemory`), no se persiste: la URL ya dice dónde estás.
- **En el celular** tocar un ítem del rail con hijos abre el panel (drawer) y elegir un subítem lo
  cierra (`openOnRailSelect` en `useKapiNav`, `closeOnSelect` en `KapiNavPanel`, los dos `true`).
- **`KapiPanelGroup` se abre solo** cuando el activo entra a sus subítems, sin controlar `open`. Sólo
  en ese cambio: si el usuario lo cierra, moverse dentro del grupo no lo reabre.
- **Buscador del menú (`searchable`, 2.76.0).** Un campo fijo arriba del panel que busca en todo el árbol, no sólo en
  el área abierta: por la etiqueta, por `keywords` del nodo (siglas, sinónimos) y por el nombre de su área o grupo. Cada
  resultado dice dónde vive. Enter va al primero, Escape vacía la búsqueda y elegir uno la termina. Conviene cuando el
  menú tiene más ítems de los que se ven de un vistazo; con tres o cuatro sólo ocupa lugar.
- **El ítem actual queda a la vista:** el panel se corre hasta él al montarse, al navegar y al abrirse.
- `KapiNavRail` acepta todo lo de `KapiRail` (`brand`, `footer`, `variant`…) y `KapiNavPanel` todo lo
  de `KapiContextSlot` (`resizable`, `collapsedMode`…), más `listLabel` y contenido extra en `children`.

**Con permisos (`@kapiuara/access`).** `filterNav` devuelve el árbol filtrado con `key` en vez de
`id`; `@kapiuara/ui` no depende de `access`, así que el puente es un mapeo de una línea. La lógica
sólo exige la forma `KapiNavTreeLike` (`id`, `label`, `href?`, `children?`):

```tsx
const toNode = (item: NavItem<{ icon: ReactNode; href: string }>): KapiNavNode => ({
  id: item.key,
  label: item.label,
  icon: item.meta?.icon,
  href: item.meta?.href,
  ...(item.children ? { children: item.children.map(toNode) } : {})
});
const tree = useMemo(() => filterNav(NAV, can).map(toNode), [can]);
```

**Las pestañas son el último nivel de la ruta.** No van en el árbol: la ruta lleva un segmento más y
`KapiTabs` lee su `value` de ahí, así un refresco o un link cae en esa pestaña y no en la primera:

```tsx
// /tramites/412/historial → la pestaña "historial"
const { tab = "datos" } = useParams();
<KapiTabs items={TABS} value={tab} onChange={(next) => navigate(`/tramites/${id}/${next}`)} />;
```

El demo lo hace así: el catálogo navega con `KapiNavRail`/`KapiNavPanel` sobre el hash, y
`#/display/stat-timeline/timeline` abre «Stat y timeline» en la pestaña Timeline.

## Integrar con el router y con un cliente OpenAPI

La librería **no conoce tu router**: los links se dibujan con `render`, y la navegación es
`activeId` + `onSelect(id)`. El ejemplo es con react-router 7, pero sirve igual para Next o TanStack.

```tsx
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { KapiShell, KapiRail, KapiAnchor, KapiCard, KapiToastContainer, KapiDialogHost } from "@kapiuara/ui";

const ITEMS = [
  { id: "/expedientes", label: "Expedientes", icon: <FileText size={18} /> },
  { id: "/personas", label: "Personas", icon: <Users size={18} /> }
];

export const App = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // `KapiShell` sólo acomoda las piezas: la navegación va en el `KapiRail` que le pasás en `rail`.
  const rail = (
    <KapiRail
      items={ITEMS}
      // El id activo lo manda el router, no el rail: la URL es la fuente de verdad.
      activeId={ITEMS.find((i) => pathname.startsWith(i.id))?.id}
      onSelect={(id) => navigate(id)}
    />
  );
  return (
    <KapiShell rail={rail}>
      <Outlet />
      {/* Una sola vez por página: ver la trampa 2. */}
      <KapiToastContainer />
      <KapiDialogHost />
    </KapiShell>
  );
};

// Un link suelto con el aspecto del sistema: el `<Link>` del router va por `render`, y sus props
// de ruteo viajan al elemento. Las clases se unen y los handlers corren los dos.
<KapiAnchor render={<Link to="/expedientes/412" />}>Expediente 412/26</KapiAnchor>;

// Una card entera como enlace: el `<Link>` va por `render`, y toma hover y anillo de foco sola.
<KapiCard title="Expediente 412/26" render={<Link to="/expedientes/412" />}>
  Pedido de equivalencias
</KapiCard>;
```

**Dos trampas operativas**, las dos silenciosas:

1. **Todo lo portaleado tiene que caer dentro de una raíz `.kapi`.** Menús, popovers, tooltips,
   modales y toasts se portalean fuera de su lugar en el árbol; si el nodo destino está fuera de
   `.kapi`, los tokens no resuelven y el overlay sale **sin estilos** aunque el resto de la página
   se vea bien. Con `KapiRoot`/`KapiShell` envolviendo la app no hace falta hacer nada; si montás
   la librería en un pedazo de una página ajena, usá `KapiPortalRootProvider` para decirle dónde
   portalear (ver «Embeber componentes en una página existente»).
2. **`kapiToast` y `kapiConfirm` son singletons de módulo.** Leen un store global, así que va
   **una sola** `KapiToastContainer` y **un solo** `KapiDialogHost` por página. Con dos montados, el
   mismo toast se dibuja dos veces y el mismo diálogo abre dos copias.

### Con un cliente generado desde OpenAPI

El design system no trae capa de datos: recibe filas ya cargadas. El estado de carga se expresa con
lo que ya existe, no con props nuevas.

```tsx
const { data, loading, error, reload } = useAsyncResource(
  (signal) => api.GET("/expedientes", { signal }),
  [filtros]
);

if (error)
  return (
    <KapiEmpty
      title="No se pudo cargar"
      description={String(error)}
      action={<KapiButton onClick={reload}>Reintentar</KapiButton>}
    />
  );

return (
  <KapiTable
    rows={data?.items ?? []}
    columns={COLUMNAS}
    // `aria-busy` va en la zona que carga, nunca en el indicador.
    aria-busy={loading || undefined}
  />
);
```

`useAsyncResource` cancela el pedido viejo al cambiar de dependencias y al desmontar, y **sólo el
pedido vigente escribe** el resultado: sin eso, una respuesta lenta de un filtro anterior pisa a la
del filtro actual.

## Íconos: migrar `lucide-react`

`lucide-react` es **peer dependency** (`^1.57.0`), no dependencia: la app controla su versión y
nunca terminan dos copias de los íconos en el árbol.

**El rango del peer no se ensancha, y es una decisión tomada**: aceptar dos majors de íconos en un
peer es aceptar dos APIs de íconos en el árbol del consumidor, que es justo lo que la regla de cero
dependencias de runtime viene a evitar. Cada front actualiza `lucide-react` cuando adopte la
librería.

**Medido sobre los `package.json` de los fronts (2026-11-23):** seis en `^1.24.0`, uno en `^1.30.0`,
uno en `^1.21.0`, uno en `^1.65.0` y uno en `^0.300.0`.

| Rango declarado       | Qué hay que hacer                                                                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `^1.21.0` … `^1.30.0` | **Nada en el `package.json`**: un caret `^1.x` ya admite `1.57`. Lo que decide es el **lockfile**; alcanza `pnpm up lucide-react` y verificar que resolvió a `>=1.57`. |
| `^1.65.0`             | Ya está por encima del peer. Nada que hacer.                                                                                                                           |
| `^0.300.0`            | **Otro major**: hay que migrar los nombres de íconos que cambiaron antes del bump.                                                                                     |

Esto es lo contrario de lo que suele suponerse: el problema casi nunca es el rango declarado —ya
admite la versión— sino lo que el lockfile dejó fijado. Un `pnpm why lucide-react` dice qué versión
hay realmente en el árbol antes de tocar nada.

Para el único salto de major, el camino corto es buscar los íconos que el front importa y verificar
cada nombre contra la versión nueva; los renombres de lucide son de nombre, no de API, así que el
cambio es mecánico y el typecheck los marca uno por uno.

## Textos y locale

Cada componente con copy propio trae defaults en español y acepta `labels` (parcial, por clave).
`KapiLocaleProvider` pone el copy de toda una app en un solo lugar. Precedencia por clave:
defaults del componente < provider < prop `labels`. Una clave en `undefined` no borra el valor anterior.
Sin provider no cambia nada (costo cero).

```tsx
// Fuera del render, o memoizado: un objeto nuevo por render re-renderiza a todos.
const EN: KapiLabelOverrides = {
  pagination: { of: "of", nextPage: "Next page" },
  calendar: { pickStart: "Pick a start date" } // lo comparten KapiDatePicker y KapiDateRangePicker
};

<KapiLocaleProvider locale="en" labels={EN}>
  <App />
</KapiLocaleProvider>;
```

- `link` es una clave compartida: el aviso "(se abre en una pestaña nueva)" de los enlaces con `newTab`
  (`KapiPanelGroup`, `KapiContextPanel`, `KapiRail`, `KapiAccessCard`).
- Las props de texto sueltas que ya existían (`cancelLabel` de `KapiWizard`, `label` de `KapiFab`, `aria-label`,
  `invalidMessage` de `KapiCuitInput`…) siguen ganando sobre `labels` y el provider. En las de contenido
  (`ReactNode`, como `emptyMessage` de `KapiTable` o `footerHint` de `KapiCommandPalette`) solo `undefined` cae
  al provider: `null` no muestra nada.
- `canvasForm` y `unsavedGuard` se configuran solo desde el provider (`KapiCanvasForm` ya usa `labels` para su
  `KapiOffcanvas`; el hook tiene sus `options`).
- Las claves están en `KapiLabelRegistry` (una `interface`: una app puede sumar las suyas por module augmentation).
- `useLabels(key, defaults, labels)` resuelve los textos en un componente; `useKapiLocale()` devuelve el locale
  (`undefined` = el del runtime). `KapiTable` lo usa para ordenar textos.
- `KapiTable` le pasa sus textos ya resueltos a su barra de filtro: adentro de una tabla manda la clave `table`.
- Fuera de alcance por ahora: la pluralización de `formatDuration` (countdown) sigue en español.

### Locale de los formatos, semana y RTL

`KapiLocaleProvider` también lleva el locale de los formatos, el primer día de la semana y la dirección:

```tsx
<KapiLocaleProvider locale="en-US" weekStartsOn={0} dir="rtl" labels={EN}>
  <KapiShell …>{/* KapiShell pone dir="rtl" en la raíz .kapi */}</KapiShell>
</KapiLocaleProvider>
```

- **`locale`**: fechas (`KapiComment`, `KapiFileItem`, `KapiNotificationBell`), tamaños, contadores de
  `KapiTabs`/`KapiSegmented`, valores de los gráficos y del mapa de calor, y los números del aviso de dataset de
  `KapiTable` salen de `Intl` con ese locale. Sin provider (o con uno inválido) es `"es"`, como siempre.
  `useKapiFormatLocale()` es el hook único que los componentes usan para formatear.
- **`weekStartsOn`** (0 = domingo … 6 = sábado, como `Date#getDay`): encabezados, filas y Home/End de
  `KapiCalendar`, `KapiDatePicker`, `KapiDateRangePicker` y `KapiEventCalendar`. Los cuatro aceptan también la
  prop `weekStartsOn`, que gana. Sin ninguno, sale del locale (`Intl.Locale#getWeekInfo`: `en-US` → domingo,
  `es`/`es-AR` → lunes); sin locale o sin soporte del navegador, lunes. `useKapiWeekStart(prop)` resuelve el día.
- **`dir`**: la dirección la decide el atributo `dir` del DOM (en la raíz `.kapi` o en cualquier ancestro), la
  misma que sigue el CSS. El provider la expone (`useKapiDir()`) y `KapiShell` la escribe en su raíz; solo cuando
  ningún ancestro declara `dir`, `KapiFab`, `KapiOffcanvas` (`side="start" | "end"`) y `KapiTooltip` caen en la
  del provider. Un `dir` del DOM le gana siempre al del provider. Con `dir="rtl"`:
  - el CSS usa propiedades lógicas (`inset-inline-start`, `margin-inline-end`, `text-align: start`…), así que el
    layout se espeja; en LTR valen exactamente lo mismo que `left`/`right`;
  - las flechas horizontales se espejan en `KapiTabs`, `KapiSegmented`, `KapiFilterChips`, `KapiTree`,
    `KapiRating`, los submenús (ArrowLeft abre, ArrowRight vuelve), la grilla de los calendarios y el resize de
    columnas de `KapiTable`; el arrastre y las flechas de `KapiContextSlot`/`KapiContextPanel` también;
  - `usePlacement` toma `dir` del ancla: `align: "start"` alinea al borde derecho;
  - las fijas de `KapiTable` se clavan al inicio/fin lógico, y la clase `.kapi-flip-rtl` espeja los íconos con
    sentido (chevrons de mes, paginación, wizard, submenú, plegar panel, árbol y grupos del panel);
  - **gráficos**: `KapiBarChart` (también acostado y apilado) y `KapiHeatmap` se espejan, porque sus categorías
    son nominales: la primera queda al inicio (a la derecha) y el eje de valores del lado del inicio.
    `KapiLineChart` y `KapiSparkline` son series en el tiempo y siguen de izquierda a derecha, como el eje de
    tiempo de la mayoría de los tableros en árabe o hebreo; título, leyenda y tabla sí siguen la dirección;
  - **`KapiTooltip`**: `prefer="start" | "end"` siguen la dirección; el default pasó a `"end"` (la derecha en
    LTR, la izquierda en RTL). `"left"`/`"right"` siguen siendo físicos. Los tooltips de rail, panel plegado y
    panel mini abren hacia el contenido en las dos direcciones;
  - **`KapiFab`**: `position="bottom-end" | "bottom-start" | "top-end" | "top-start"` siguen la dirección (el
    default pasó a `"bottom-end"`) y en RTL todo el FAB se espeja; `br`/`bl`/`tr`/`tl` se dibujan igual que en
    LTR (el contenedor lleva `dir="ltr"`; el texto de acciones y panel conserva el RTL). El arrastre usa
    coordenadas físicas y no cambia;
  - **`KapiOffcanvas`**: `side="left" | "right"` son físicos también en RTL (el cascarón se acomoda en físico y
    la tarjeta conserva el RTL de su contenido); `start`/`end` siguen la dirección;
  - **columnas de `KapiTable`/`KapiDataTable`**: `align="start" | "end"` son lógicas; `"left"`/`"right"` son
    alias de `start`/`end` (una columna de números alineada a la derecha queda al fin en RTL). Las clases
    `is-align-left`/`is-align-right` siguen saliendo junto a `is-align-start`/`is-align-end`;
  - `KapiSlider`, `KapiEventCalendar`, `KapiAnnotation` y los bordes con scroll (`kapi-fade-x`) también se
    espejan; el indicador deslizante de tabs/rail/segmented se ubica bien con scroll horizontal en RTL
    (`scrollLeft` negativo).
- **Fechas escritas**: `KapiDatePicker` y `KapiDateRangePicker` muestran, enmascaran y parsean la fecha con el
  orden y el separador del locale del provider (`Intl.DateTimeFormat#formatToParts`): `dd/mm/aaaa` sin provider o
  en castellano, `mm/dd/yyyy` en `en-US`, `dd.mm.yyyy` en `de`, `yyyy/mm/dd` en `ja`. El placeholder sale del
  mismo patrón (la prop `placeholder` gana). Los dígitos se escriben siempre latinos (0-9).
- Siguen físicos a propósito (y por qué): ver `KEPT_PHYSICAL` en `src/styles/rtlCss.test.ts`, que pone
  `pnpm check` en rojo ante una declaración física nueva sin justificar.

No se publica un paquete de idioma: el copy se pisa por clave. Un ejemplo en inglés para empezar (cada clave es
opcional; las que faltan quedan en castellano):

```tsx
const EN: KapiLabelOverrides = {
  table: {
    empty: "No results",
    loading: "Loading…",
    selectAll: "Select all",
    of: "of",
    datasetHint: "You selected the {n} on this page.",
    datasetHintOne: "You selected the only one on this page.",
    datasetAction: "Select all {n}",
    datasetSelected: "All {n} are selected.",
    datasetSelectedOne: "The only one is selected.",
    datasetClear: "Undo"
  },
  pagination: { rowsPerPage: "Rows per page", of: "of", nextPage: "Next page", prevPage: "Previous page" },
  calendar: { prevMonth: "Previous month", nextMonth: "Next month", today: "Today", clear: "Clear" },
  modal: { close: "Close" },
  confirm: { cancel: "Cancel", danger: "Delete" },
  select: { placeholder: "Select…", noOptions: "No options" },
  bulkBar: { clear: "Clear", selectedOne: "{n} selected", selectedMany: "{n} selected" },
  unsavedBar: {
    discard: "Discard",
    save: "Save",
    changes: "Unsaved changes",
    changesOne: "{n} unsaved change",
    changesMany: "{n} unsaved changes"
  },
  avatarGroup: { overflow: "{n} more" },
  loading: { message: "Loading…" }
};
```

Con un `locale` que no es castellano, los meses y días del calendario salen de `Intl` y no hace falta
traducirlos.

## Fuente

La fuente por defecto es **Roboto** (familia `'Roboto Variable'`, token `--kapi-font`), self-hosted con
`@fontsource-variable/roboto`: se sirve desde la app, sin pedidos a Google Fonts (sin un dominio de terceros
que frene el primer pintado ni vea a los usuarios). El CSS de la librería NO la incluye (en modo lib Vite
inlinea los woff2 en base64 → 240 kB): la app consumidora la importa una vez.

```sh
pnpm add @fontsource-variable/roboto
```

```ts
import "@fontsource-variable/roboto";
import "@kapiuara/ui/styles.css";
```

- Es una `peerDependency` **opcional** (y `devDependency` para el demo): `@kapiuara/ui` no la instala.
- Es una sola fuente variable: un archivo por alfabeto cubre todos los pesos (400 a 800), y el navegador baja
  solo los alfabetos que la página usa (`unicode-range`): en español, el latino (~40 kB).
- Sin ella, `--kapi-font` cae a `system-ui`. `FONTS` tiene dos pilas: `roboto` (la de la librería) y `system`
  (la del sistema operativo, para una app que no carga ninguna fuente); `setFont` de `useKapiThemeState` elige
  entre ellas. El menú de cuenta no ofrece elegir fuente.
- Una sola fuente, a propósito: dos familias son dos descargas y dos escalas de ancho que el diseño tiene que
  cubrir. Si una app necesita otra, la carga ella y pisa `--kapi-font` en la raíz o en `font` de su
  `brandTheme`.
- Nunito ya no existe. Una preferencia vieja guardada como `nunito` (clave `<namespace>:font`) se ignora: la
  persona ve Roboto y la preferencia cuenta como no elegida.
