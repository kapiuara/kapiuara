# Las pantallas del demo se construyen con las primitivas, no con divs

## Objetivo

Que las pantallas de ejemplo de `@kapiuara/ui` se armen con las primitivas de layout del propio
design system, y que cada lugar donde **no se pueda** quede anotado como primitiva faltante.

## Problema (medido, no supuesto)

Pregunta del usuario: «¿en las demos estás usando div o estás usando los componentes de primitivas
de layout?». Medido en `packages/ui/demo/views/screens/`:

|                             |         |
| --------------------------- | ------- |
| `<div>` crudos              | **223** |
| `<section>`                 | 21      |
| componentes `Kapi*` (todos) | 357     |
| **primitivas de layout**    | **23**  |

Desglose: `KapiCluster` 7, `KapiGrid` 5, `KapiCard` 4, `KapiDivider` 4, `KapiPageHeader` 3, y
**`KapiStack` 0, `KapiScrollArea` 0, `KapiMasonry` 0**.

> Corrección: este doc decía primero «20 primitivas» y «`KapiPageHeader` 0 usos». Estaba mal. El
> patrón con el que conté no agarraba el JSX multilínea (`<KapiPageHeader` seguido de salto de
> línea), así que se comió los 3 usos que sí hay. Lo destapó el inventario de T1. Contar con
> `rg -o '<KapiX\b'`, no con una clase de caracteres que exija espacio o `/`.

Peor archivo: `PersonaDetailView.tsx` con 69 divs. Después `CarreraPanel.tsx` 29 y
`PersonasListView.tsx` 24.

De esos 223 divs:

|                                                       |         |
| ----------------------------------------------------- | ------- |
| con alguna clase `kapi-*` (reusan el CSS del sistema) | 68      |
| **sólo con clases propias**                           | **118** |
| sin `className` (envoltorios puros)                   | 17      |

Y lo más elocuente: divs cuya **propia clase anuncia la primitiva que querían ser**.

| la clase dice…           | divs   | primitiva que ya existe | usos hoy |
| ------------------------ | ------ | ----------------------- | -------- |
| `head` / `header`        | **19** | `KapiPageHeader`        | 3        |
| `stack`                  | **18** | `KapiStack`             | **0**    |
| `row`                    | 11     | `KapiCluster`           | 7        |
| `actions` / `toolbar`    | 9      | `KapiCluster`           | —        |
| `grid` / `kpis` / `cols` | 5      | `KapiGrid`              | 5        |
| `list`                   | 2      | —                       | —        |

**64 divs que se llaman a sí mismos como la primitiva que no usaron.** `scr__head` escrito 19
veces contra 3 `KapiPageHeader`; `stack` 18 veces con `KapiStack` sin un solo uso.

Y el número que mide el agujero de otra forma:

```
CSS propio del demo:    2355 líneas   (screens.css 685 + digesto.css 602 + tramites.css 275 = 1562)
CSS del design system:  9966 líneas
```

## Por qué importa (y por qué NO es cosmética)

Es el mismo riesgo que el punto ciego de ancho de celular, en otra dimensión. Las pantallas de
ejemplo **parecen** la prueba de que la librería puede construir autogestión, gestión, trámites y
portal. Medidas, son en buena parte la prueba de que **CSS** puede.

Cuando el equipo migre, va a escribir esas 1562 líneas otra vez, en su repo, donde nadie las
revisa. Y cada primitiva que hoy falta —y que el demo tapó escribiendo CSS a mano— la van a
descubrir ellos, tarde.

**El entregable más valioso de esta tarea no es el diff: es la lista de primitivas faltantes.**
Cada div que no se pueda convertir es una pieza que el design system le debe a la migración.

## No es la primera vez (y por eso no alcanza con arreglar casos)

`odd/tasks/demo-usa-el-design-system.md` (2026-10-27, cerrado) atacó la misma causa raíz en
**cuatro casos puntuales** que el usuario reportó probando el demo. El más elocuente:
`PersonaDetailView.tsx` escribía `<div className="kapi-tabs" role="tablist">` copiando las clases
de `kapi.css` sin usar `KapiTabs`, y como el indicador deslizante lo monta `useSlidingIndicator`
—que sólo corre dentro del componente— la tab activa no tenía fondo ni animaba. «No tiene color» y
«no tiene animación» eran el mismo bug, y el bug era no haber usado el componente.

Aquel lote arregló los cuatro que se vieron. Esta tarea va por los que **todavía no se vieron**:
mientras haya 19 `scr__head` escritos a mano, el próximo está esperando.

## Alcance autorizado

- `packages/ui/demo/views/screens/`: reemplazar por primitivas los divs cuyo rol es layout, y
  borrar el CSS que queda muerto.
- `packages/ui/src/components/layout/`: **sólo** si aparece un hueco real y chico. Una primitiva
  nueva de verdad sale a su propia tarea con su propio PR; acá se anota, no se improvisa.
- Las baselines que se muevan.

Fuera de alcance:

- Cambiar lo que las pantallas muestran. **El resultado visual tiene que ser idéntico**, y eso lo
  prueba la regresión visual: si una baseline se mueve, o el cambio no era equivalente o había un
  defecto escondido. Las dos cosas hay que mirarlas, no aceptarlas.
- Los divs que ya llevan clases `kapi-*` y los 17 sin `className`: un div de agrupación sin estilo
  no es una falla.
- `demo/views/` fuera de `screens/` (el catálogo de componentes es otra cosa).

## Criterio de hecho

1. Los 64 divs «con nombre de primitiva» bajan a cerca de cero, o cada sobreviviente tiene
   anotado por qué no se pudo.
2. La regresión visual queda en verde **sin mover baselines**, o cada baseline movida tiene su
   explicación medida.
3. Sale una lista de primitivas faltantes, con cuántas veces apareció cada una.

## Resultado de T1: los 223 divs clasificados

| Clasificación | Divs   | Qué significa                                                    |
| ------------- | ------ | ---------------------------------------------------------------- |
| `DS-CSS`      | 72     | Ya usa una clase `kapi-*`. No es una falla.                      |
| `PRIMITIVA`   | 64     | Lo reemplaza una primitiva existente. **Esto es el trabajo.**    |
| **`HUECO`**   | **50** | Es layout y **ninguna primitiva lo cubre**. Esto es el hallazgo. |
| `AGRUPACIÓN`  | 20     | Envoltorio sin estilo. No es una falla.                          |
| `CONTENIDO`   | 17     | No es layout.                                                    |

### Los huecos, por frecuencia

| Divs   | Patrón                                                        | Qué le falta al design system                |
| ------ | ------------------------------------------------------------- | -------------------------------------------- |
| **12** | Región que rellena el alto del padre (`flex:1; min-height:0`) | Un `fill`/`grow` en `KapiStack`              |
| 9      | Wrapper sólo con `padding-top: 4px` (`scr-ctx__toggle`)       | Padding/inset en las primitivas              |
| 7      | Grillas de columnas heterogéneas (`1.4fr 1fr 1fr 90px`)       | Un `template` en `KapiGrid`                  |
| 5      | `scr__head` con migas **encima** del h1                       | `KapiPageHeader` no tiene slot de migas      |
| 5      | Hijo con tamaño o crecimiento propio (`flex:1`, ancho fijo)   | `grow`/`basis` por hijo, y un `KapiSpacer`   |
| 4      | Wrapper con `overflow-x:auto`                                 | `KapiScrollArea axis="x"` cambiaría el píxel |
| 4      | Visible sólo bajo un breakpoint                               | Visibilidad responsive                       |
| 2      | Centrado con `max-width`                                      | `KapiCenter` / `KapiContainer`               |
| 1      | Grid `auto-fill`                                              | `min` de `KapiGrid` es siempre `auto-fit`    |
| 1      | Divisor entre hermanos                                        | `divider` en `KapiStack`                     |

**Los 50 huecos son el entregable.** Cada uno es una pieza que el design system le debe a la
migración real, y ninguno se habría visto sin contar los divs uno por uno.

### El hueco más grande no estaba en la lista: las primitivas no se pueden hacer responsive

Salió migrando el primer lote, y vale más que todo el resto del inventario.

**Toda prop de layout de las primitivas se emite como estilo INLINE.** `gap` sale como
`style.gap`, `cols` como `style.gridTemplateColumns`, `justify` y `align` como
`style.justifyContent` / `style.alignItems`. Y un estilo inline le gana a **cualquier** selector
sin `!important`.

O sea: **un elemento cuyo layout cambia en un breakpoint no puede usar la prop correspondiente.**
`trm-form` es `cols={2}` que colapsa a 1 en 640px; con `KapiGrid cols={2}` la media query deja de
tener efecto y el formulario ya no colapsa en celular.

El `responsive` de `KapiGrid` **no lo resuelve**, y hay que mirarlo de cerca para ver por qué:

- Sí cambia de camino: con `responsive` las columnas salen por `--kapi-grid-cols` en vez de
  `gridTemplateColumns`, y la regla `.kapi-gridx--cols` las consume.
- Pero los breakpoints están **fijos en el CSS de la librería** (container queries de 768 y 480).
  No se eligen.
- Y la custom property **también va inline**, así que un `@media { .trm-form { --kapi-grid-cols: 1 } }`
  del consumidor tampoco le gana.

La salida que probó el escritor fue `!important` en las media queries del demo. Se revirtió: con
`.trm-form` todavía definida entera en el CSS —porque `TramiteDetailView` y `TramitesListView`
siguen usándola—, los 6 call sites migrados quedaban con la clase **y** el inline duplicados, un
`!important` peleándolos, y **cero CSS borrado**. Más marcado, más CSS y un `!important` para no
ganar nada.

**Lo que esto le pide al design system.** Que las primitivas emitan sus valores como custom
properties en una **clase**, no inline, o que acepten los breakpoints como parte de la prop. Hasta
entonces, todo elemento responsive del demo es un hueco. No es un detalle del demo: las pantallas
de ucugestión van a tener sus propios breakpoints, y se van a chocar con esto el primer día.

### Lo que midió el lote 2 (y cambia cómo se planifica el resto)

**Una clase compartida no se puede migrar desde un lote de archivos.** `.scr` la usan 15 archivos,
`.scr__head` 6 y `.scr__actions` 4. Migrar un call site suelto deja la clase **y** el inline
duplicados y borra cero CSS: es el mismo error que el lote 1 ya revirtió con `trm-form`. Esas clases
son su propia tarea (T5), con todos sus call sites en un commit, o no se tocan. Por eso el lote 2
convirtió 24 de 122 divs y no más: el resto es clase compartida, clase de la librería
(`kapi-row`, `kapi-tbl`, `kapi-grid2x2`, `kapi-stacklist`, `kapi-detail-body`), media query, o
no es layout.

**Los defaults de las primitivas obligan a contra-props.** `.kapi-clusterx` trae `align-items:
center`, `flex-wrap: wrap` y `gap: var(--kapi-space-6)`; `.kapi-stackx` trae ese mismo gap. Una fila
sin gap y sin wrap —el caso más común del repo— necesita `gap={0} wrap={false}` para no mover el
píxel: más marcado que la clase que reemplaza. `.kapi-row` de la librería es exactamente ese caso
(7 usos en estos 3 archivos) y por eso quedó sin migrar. **Esto es el espejo del hueco responsive:**
ahí el inline gana cuando no querés, acá el default aplica cuando no lo pediste.

**Y cuando los defaults coinciden, la conversión sale gratis.** `.scr__pag > div` era `display:
flex` + `align-items: center` + `gap: var(--kapi-space-6)` + `flex-wrap: wrap`, o sea el default
exacto de `KapiCluster`: los dos call sites quedaron en `<KapiCluster>` sin una sola prop y la regla
se borró entera. Ese es el caso que conviene buscar primero en los lotes que siguen.

**Las primitivas no tienen prop `as`.** Las tres renderizan un `div` fijo, así que no entran donde
el elemento importa: `.scr-carrera-strip` es un `<aside aria-label>` y `.scr-carrera__optname` un
`<span>` dentro de un `<button>` (un `div` ahí es HTML inválido). Van a la lista de T4.

**Una clase con selectores dependientes se queda aunque su regla quede vacía.** `.scr-tl__item`
tiene dos reglas `:last-child` que la necesitan, así que la clase sigue en el JSX y lo que se borró
es su propia regla. Antes de sacar un `className`, buscar quién lo usa como ancestro o hermano.

**El gap va por token donde el CSS usaba token.** Puse `gap="var(--kapi-space-7)"` y números sólo
donde el CSS ya tenía crudos (9, 7, 11, 5 px, de los espaciados impares a propósito). El lote 1 había
usado `gap={14}`, que hardcodea el valor del token y va contra la regla de CLAUDE.md. No lo cambié
para no mezclar, pero conviene unificarlo.

### Dos trampas que el inventario confirmó

- **Los breakpoints no coinciden.** Las grillas del demo colapsan con media queries de viewport
  propias (1100, 900, 640). El `responsive` de `KapiGrid` usa **container queries** fijas en 768 y 480. Migrar con `responsive` cambia **cuándo** colapsan, y eso mueve el píxel en esos anchos.
- **`KapiPageHeader` no es un reemplazo directo de `scr__head`.** Renderiza su propio `<h1>` (28px
  contra los 26px de `.kapi-title`), trae `padding`, `background` y `border-bottom` propios, y monta
  un centinela de scroll de 1px que, como hijo de un flex column con gap, probablemente suma un gap
  extra. Cambia el píxel seguro. Y `PersonaDetailView:407` es el caso raro: su `scr__head` **no
  tiene h1**, así que meterle el componente agregaría uno donde hoy no hay.

## Tareas

- [x] **T1 · Inventario por archivo.** 223 divs clasificados. Ruta: **delegada** (20+ archivos,
      disparó el trigger de mapeo). El informe corrigió dos números míos y encontró un bug.
- [x] **T0 · El `gap` que no hacía nada** (salió de T1, va primero porque no es migración).
      12 llamadas pasaban `gap="2"|"3"|"4"`: un largo sin unidad dentro de un string. Medido en
      Chromium: el CSSOM lo rechaza y queda el default de 12px, sin error ni warning. Pedían 2, 3
      y 4 y recibían 12 **con la regresión visual en verde**, porque lo que la baseline fotografió
      siempre fue el default. Se sacó la prop muerta (cero cambio de píxel: el default ES lo que se
      ve hoy) y se cerró con `src/components/layout/gapSource.test.ts`, visto en rojo a propósito.
      Queda anotado para vos: **si alguna de esas pantallas querés que vaya más apretada, decime el
      número** — el código no deja saber si el autor quería 4px o `--kapi-space-4` (8px).
- [ ] **T2 · Convertir, archivo por archivo.** Ruta: **delegada** (trigger de escritor).
  - [x] **Lote 1 · trámites y digesto** (`TramiteTabs`, `NuevoTramiteModal`, `BuscadorView`,
        `NormaView`). 17 conversiones, 7 reglas CSS borradas enteras y 5 podadas a lo que la
        primitiva no da. **6 conversiones revertidas** (`trm-form`) y 2 `!important` sacados: ver
        el hueco responsive de arriba. Un error del escritor que corrigió solo: borró `.dg`, que
        `InicioView` también usa, y rompió 2 pruebas visuales.
  - [x] **Lote 2 · `PersonaDetailView.tsx`, `CarreraPanel.tsx`, `PersonasListView.tsx`.**
        Ruta: **inline**, no delegada. El trigger de escritor pide unidades con superficies de
        edición disjuntas, y las tres comparten `screens.css`: es exactamente el archivo donde el
        lote 1 se comió el bug de borrar `.dg`. Con un solo dueño del CSS no hay seam que revisar.
        24 primitivas (`KapiStack` 13, `KapiCluster` 11), 122 divs -> 98, y **90 líneas de CSS
        borradas con cero agregadas**: 14 reglas enteras y 6 podadas a lo que la primitiva no da.
        `pnpm check` verde (2754 tests) y `test:visual` 283/283 con **cero baselines movidas**.
  - [x] **Lote 3 · las pantallas con `.scr` / `scr__head`. Cerrado el 2026-11-29.** Ruta:
        **inline**, por el mismo motivo que el lote 2 (comparten `screens.css`). Dos commits:
        `536ead73` las migas, `ef3729b9` los contenedores.

        **EL BLOQUEO ESTABA MAL PLANTEADO, en sus dos premisas.** Decía que había que decidir el
        slot de migas de `KapiPageHeader` y aceptar que mueve el píxel.

        1. **`KapiPageHeader` no era el componente.** `scr__head` no es una cabecera de página: es
           un `KapiCluster` con una miga y el toggle del demo, sin título. El componente que
           corresponde es `KapiBreadcrumb` a secas, y **dos pantallas del demo ya lo usaban así**
           (`ResponsableView`, `InscripcionView`): el precedente estaba en el repo.
        2. **No había nada que decidir sobre el slot.** `KapiBreadcrumbItem.label` es `ReactNode`,
           así que el chevron de vuelta y el `<b>` del nivel actual entran sin perder nada. Y
           `KapiBreadcrumb` dibuja **exactamente** lo que las seis pantallas escribían a mano: el
           mismo separador ` · `, el mismo `<button className="kapi-link">` y el mismo `<b>` final.

        **Lo que SÍ movió el píxel, y no era lo anunciado.** Cuatro de las seis migas quedaron
        idénticas. Las dos con chevron de vuelta crecieron 3px de alto, que empujaban la pantalla
        entera: **la línea base de un `inline-flex` es la de su primer ítem, y ahí ese ítem es un
        SVG**, que no tiene línea base propia y la toma de su borde inferior. Bajado a 1px con
        `vertical-align: middle`; se sellaron 5 baselines, todas de esas dos pantallas.

        **Y un detalle que habría movido el píxel en silencio:** `.scr__head > div { min-width: 0 }`
        dejó de alcanzar la miga al pasar de `<div>` a `<nav>`. Sin eso un nivel largo no se puede
        encoger y desborda la cabecera. El selector ahora nombra también al `nav`.

        **ME COMÍ EL MISMO BUG QUE EL LOTE 1: borré CSS que otra pantalla seguía usando.** Al
        convertir el `<div className="trm-tags">` borré su regla, y la misma clase la llevan **tres
        `<span>`** de `TramitesHomeView` y `TramitesListView`. La prueba visual lo cazó (una
        columna de la tabla corrida), no el gate de CSS muerto, **que no puede verlo: la clase
        sigue usada, así que su CSS no está muerto**.

        > **La regla que faltaba:** verificar que la clase aparece una sola vez **como `<div>`** no
        > prueba que se use una sola vez. Hay que contar **todas** las apariciones de la clase,
        > sobre cualquier etiqueta, antes de borrar su regla.

        Segundo commit: `TramiteDetailView` de 8 divs a 3, 3 reglas borradas enteras, 2 podadas a
        su regla hija y 1 acotada al `<aside>` (la primitiva dibuja un `<div>`, así que un
        `<aside>` no se convierte). **454/454 visuales con cero baselines movidas.**

        **Lo que NO se convierte, y por qué:** `trm-scroll-x` (overflow), `trm-filters`
        (`flex: none` sobre el hijo, no es contenedor), `trm-cell`, `trm-form` (el lote 1 ya revirtió
        seis de éstas por el hueco responsive), y los `<div>` pelados que envuelven miga+título+bajada
        dentro de `scr__head`: son bloques sin layout propio, y un `KapiStack` cambiaría el colapso
        de márgenes del `h1` y el `p`.
- [x] **T3 · Borrar el CSS muerto** que queda en `screens.css` y amigos. **Cerrada el 2026-11-27.**
      10 clases, 64 líneas en 5 hojas, y **cero baselines movidas** en las 454 pruebas visuales:
      eso es lo que prueba que estaban muertas. Ruta: **delegada** (trigger de escritor, 5 CSS más
      el gate). Queda `demo/deadCss.test.ts` para que no se vuelvan a acumular.

      **Tres cosas que costaron y conviene no volver a aprender:**

      1. **El detector naive borra CSS vivo.** Hay clases que se arman con template literals en el
         medio del string (`` `kapi-tl-dot scr-tl__dot--${e.tone}` ``), clases de la librería que el
         demo pisa sin llevar el prefijo `kapi-` (`kapisel__opt`), y comentarios que NOMBRAN una
         clase sin usarla. Sin los tres filtros: 60 candidatas crudas, de las que 10 eran reales.
      2. **Un prefijo demasiado corto neutraliza el gate entero.** La primera versión sacaba el
         prefijo de cualquier `${` del código, y hay prefijos de UNA letra (`s`, `m`, `n`, `p`, `A`,
         `L`, de paths SVG y plurales). El `s` daba por viva a toda clase que empiece con esa letra
         —y tapó 3 de las 10 en mi propia medición, por eso acá dice 10 y no 7—. Después quedó
         `kapi-`, que sale de `` `--kapi-${key}` ``: **nombres de tokens CSS, no de clases**, y
         cubría toda clase de la librería. El criterio que quedó: el prefijo tiene que terminar en
         `-` o `_`, medir 4 o más, y no venir pegado a otro `-`.
      3. **Los tests unitarios del detector pasaban mientras el gate real no servía.** Ejercitar la
         función con un string armado a mano no prueba el recorrido sobre los archivos. La
         verificación que vale es meter la clase muerta en su `.css` y ver el test de integración en
         rojo; se hizo con las 10, una por una.

      **Y un filo del método:** restaurar con `git checkout <archivo>` después de ensuciar un CSS
      revierte el archivo ENTERO y se lleva puesto el trabajo que ya estaba ahí. Pasó: borró los 5
      CSS que el escritor acababa de limpiar. Copiar a un temporal y restaurar con `cp`.
- [x] **T5 · Las clases compartidas, todas juntas** (salió del lote 2, ver abajo). No es un lote
      más de archivos: es una tarea por clase, con todos sus call sites en el mismo commit.
  - [x] **`.scr__actions` → `KapiCluster`** (4 call sites, `275339e`). La regla era exactamente la
        primitiva: `KapiCluster` ya trae `align: center` y `wrap: true` por default, así que sólo
        viajó el `gap`, y el modificador `--nowrap` lo reemplazó `wrap={false}`. 9 líneas de CSS.
  - [x] **`.scr` → `KapiStack … fill`** (7 call sites, no 15: el doc contaba las clases con prefijo
        `scr-`). Otra coincidencia exacta: `.kapi-stackx` ya da `flex column`, `min-width: 0` y un
        gap por default, y `.kapi-stackx--fill` da justo el `flex: 1` + `min-height: 0`. Lo único
        distinto del default era el gap (`space-7` contra `space-6`). 8 líneas de CSS.
  - [x] **`.scr__head` → `KapiCluster justify="between"`** (6 call sites). **NO estaba bloqueada:
        el doc mezclaba dos cosas distintas.** `.scr__head` como *clase de layout* es un cluster
        (`flex` + `center` + `space-between` + `wrap` + `gap`) y migrarla no mueve un píxel.
        Adoptar `KapiPageHeader` como *componente* es otra tarea, y ésa sí sigue bloqueada: ver
        abajo, con la medición corregida. 7 líneas de CSS.

        Acá la clase se queda **en los seis**, no en uno: hay tres selectores más que la nombran
        (`flex: none`, `.scr__head > div { min-width: 0 }` y `.scr__head .kapi-title` en una media
        query). O sea que el borrado es sólo la regla base.

      **La regla que hace que esto no sea mecánico:** en las dos tandas hubo UN call site que
      conserva la clase, porque un selector la nombra y sacársela rompe algo que ningún test de
      unidad ve. En `.scr__actions` fue `PersonaDetailView`, por el override en media query
      `.scr__person-head .scr__actions` (ancho completo en móvil); en `.scr` fue `PersonasListView`,
      por `.scr > .kapi-filters { flex: none }`, que pide a `.scr` como padre **directo**. Antes de
      convertir, buscar todo selector que nombre la clase, no sólo su regla base; y para un
      selector de hijo directo, verificar en el `.tsx` quién es el hijo. En las dos tandas el resto
      de los call sites no lo necesitaba y perdió la clase.

      Las dos cerraron con **454 pruebas visuales verdes y cero baselines movidas**, que es el
      criterio de aceptación: si una se mueve, la conversión no era equivalente.
- [x] **T4 · La lista de primitivas faltantes**, al doc y al README. **Cerrada el 2026-11-27.**
      Está en `packages/ui/README.md`, sección «Primitivas de layout: tres huecos conocidos», y
      acá abajo con el método.

      **Cómo se midió, porque el primer intento midió lo que no era.** Contar reglas con
      `display: flex|grid` en el CSS del demo da 142, y no dice nada: la mayoría lleva además
      padding, fondo o borde, y eso NO es trabajo de una primitiva. Filtrando a reglas de **layout
      puro** —cuyas propiedades son todas de layout— quedan 64 en 50 firmas distintas. Y esas 64
      tampoco son primitivas faltantes: son en su mayoría `flex column + gap` (eso es `KapiStack`)
      y `flex + wrap + center + gap` (eso es `KapiCluster`), o sea **T2 sin terminar**, no un
      hueco de la librería.

      El hueco aparece recién al clasificar cada firma contra la API real de cada primitiva y
      quedarse con lo que ninguna puede expresar. Son tres, y suman 12 reglas:

      | Hueco | Reglas | Ejemplo |
      | --- | --- | --- |
      | `KapiGrid` no tiene `align` | 7 | `.planilla__layout`, `.dg-cols`, `.trm-materias__row` |
      | Ninguna primitiva es `inline-flex` | 3 | `.kapi-optrich__value`, `.scr__grade` |
      | `fill` existe sólo en `KapiStack` | 2 | `.nbd-tiles`, `.kapi-detail-body` |

      La asimetría del primero es la más visible: `align` está en `KapiStack` y en `KapiCluster`,
      y falta justo en `KapiGrid`. El segundo es de forma: `KapiCluster` es `display: flex`, de
      bloque, así que un grupo que tiene que fluir dentro de un párrafo o una celda no puede
      usarlo. El tercero es que `flex: 1; min-height: 0` se pide con `fill` en el stack y a mano
      en los otros dos.

      Ninguno es urgente —los tres se tapan con una clase de una línea—, y **cerrarlos es un
      cambio en `packages/ui/src/`, o sea su propia tarea y su propio PR**, no parte de esta.

## Entrega

Esto va a pasar holgadamente las 400 líneas y **sí** se puede cortar: un PR por archivo o por
grupo de pantallas, cada uno con la regresión visual en verde. Estrategia: `stacked-to-main`, no
`single-pr`. Ojo con el presupuesto de minutos de Actions.

## Progreso

**Los cuatro commits de abajo YA ESTÁN EN `main`** (verificado el 2026-11-27 con
`git merge-base --is-ancestor <sha> main` sobre los cuatro). La rama `feat/demo-con-primitivas`
ya no existe en el remoto. Lo que decía acá —«en origin, sin PR todavía»— quedó viejo: el trabajo
aterrizó. Lo que sigue abierto se retoma desde `main`, no desde esa rama.

- `8f432e6` — T0, el `gap` que no hacía nada + `gapSource.test.ts`.
- `66cbec5` — T2 lote 1, trámites y digesto.
- `00c475c` + `346d96f` — el estado de la pausa del 2026-10-30 y dos correcciones.
- T2 lote 2 — los tres archivos de personas y carrera.

**Ojo con el `dist` de tokens.** El `pnpm check` local arranca en rojo con dos errores en
`src/hooks/themeDeriveLogic.ts` sobre tokens que sí existen: `packages/tokens/dist/tokens.d.ts`
queda viejo cuando alguien corre `gen` y no `build`, y `ui` resuelve los tipos por el `dist`.
Arranca con `pnpm --filter @kapiuara/tokens build`. El CI nunca lo ve porque compila todo antes.

**Lo que el inventario de T1 NO dejó guardado.** Busqué la versión condensada en la memoria de
Engram con tres consultas distintas y no está: el lote 2 se rehízo leyendo los archivos y el CSS.
Para el lote que siga, contar con releer, no con recuperar.

Estado verificado al pausar: `CI=true pnpm check` verde (251 archivos, 2754 tests) y
`test:visual` 283/283 con **cero baselines movidas**.

**Estado al 2026-11-27** (la librería va por la 0.27.0, nueve releases después de la pausa):
`CI=true pnpm check` verde con **5286 + 50 + 31** y `test:visual` **454 verdes**. Los números de
arriba son de octubre y no sirven para comparar; la suite creció.

### Para retomar

1. `git checkout feat/demo-con-primitivas` y leer este doc entero, sobre todo el hueco responsive.
2. **T5, las clases compartidas**, es lo que más CSS borra de acá en adelante: `.scr` (15
   archivos), `.scr__head` (6) y `.scr__actions` (4). Una clase por commit, con todos sus call
   sites juntos; migrar uno suelto no borra nada y duplica marcado.
3. Antes de convertir, mirar el CSS de cada clase: si tiene `padding`, `border`, `background`,
   `margin` o **una media query**, esa parte no la da la primitiva. Conservar la clase por
   `className` y podar sólo lo que la primitiva reemplaza.
4. **Nunca** `test:visual:update` en este trabajo. El criterio es 283 verdes con cero baselines
   movidas; si una se mueve, la conversión no era equivalente.

### Lo que queda bloqueado por una decisión tuya

- **Lote 3, adoptar `KapiPageHeader` en las pantallas.** Sigue bloqueado, pero **la mitad de la
  razón que decía acá ya no existe y la otra mitad es más grande de lo que decía.** Corregido el
  2026-11-27:

  - **La parte que ya no corre:** decía que `KapiPageHeader` no tiene slot para las migas. **Lo
    tiene**: la prop `breadcrumbs` entró el 2026-11-05 en `063a5a4`, seis días después de que se
    pausara este doc, y hay un test propio (`KapiPageHeader.breadcrumbs.test`).
  - **La parte que sí, y es más que «mueve el píxel»:** adoptarlo no es migrar una clase a una
    primitiva, es **cambiar qué son esas pantallas**. El componente trae `padding: space-10
    space-12`, `background: var(--kapi-card)`, `border-bottom`, un centinela de scroll de 1px y una
    cabecera **sticky que colapsa al scrollear**, con aritmética de alto animada. `.scr__head` es
    una fila flex y nada más. Las seis pantallas pasarían a tener fondo de tarjeta, padding grande
    y cabecera que se achica: eso es una decisión de diseño, no una conversión.

  **Lo que NO está bloqueado y ya se hizo:** migrar la clase `.scr__head` a `KapiCluster`, que es
  lo que corresponde a T5 y no mueve nada. Ver T5.
- **El `gap` de DocenteView e InscripcionView.** Se sacó la prop muerta y quedó en 12px, que es lo
  que se ve hoy y lo que está bien. Si querés esas pantallas más apretadas, falta el número: el
  código no deja saber si el autor quería 4px o `--kapi-space-4`, que son 8px.
- **Si las primitivas deben dejar de emitir inline.** Es la condición para migrar todo lo
  responsive, y es un cambio en `packages/ui/src/`, o sea su propia tarea y su propio PR.
