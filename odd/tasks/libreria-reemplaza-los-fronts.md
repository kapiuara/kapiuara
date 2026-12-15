# Que `@kapiuara/ui` pueda reemplazar cualquier front de la institución

Rama `feat/libreria-reemplaza-los-fronts`, sobre `main` en `2c8eef6` (release `ui-v0.15.3`).
Runner: vitest (`pnpm check`) + regresión visual en Docker (`visual/run.sh`).
TDD: resuelto **on** para esta feature — el repo exige RED observado antes de implementar
(convención del repo, no de una config: cada gate y cada arreglo se verifica rompiéndolo).

## Specs

- **S1 Reemplazo completo, no coexistencia permanente.** "la idea es que a futuro todo front
  completo sea reemplazado por esta librería". El objetivo es que cada front pueda quedarse sin
  Mantine / reactstrap / Radix, no que convivan para siempre.
- **S2 Buena.** La librería tiene que aguantar lo que las apps hacen hoy, no una versión simplificada
  de lo que hacen.
- **S3 Rápida.** No regresionar el build por módulo ni el techo de bytes de la base CSS.
- **S4 Flexible, y que NO quede todo igual.** "debe ser buena, rapida y flexible para poder hacer
  cosas diferentes y no quede tampoco todo igual". Once apps sobre una librería, cada una con su
  identidad: color, densidad y retoques por parte, sin forkear.
- **S5 Sin revocar credenciales ahora.** "nada de revocar nada". Queda anotado como pendiente en
  `adopcion-pendientes.md` §7 y no se toca en esta feature.

## La evidencia que define el alcance (auditoría del 2026-11-20)

Seis análisis en paralelo sobre los 11 fronts de el directorio de fronts de la institución.
Medido con `rg -o '<Name\b'` (el patrón `<Name[ />]` pierde el JSX multilínea).

**Tres stacks, no uno:**

| Stack | Fronts |
|---|---|
| Mantine 9 | portal, tramites, contable, digesto, convenios_front, notificaciones, sistema_ticket (7) |
| Bootstrap 5 vía reactstrap 9.1.8 (plantilla Vuexy) | gestion-front, autogestionfront, arrendatariosfront (3) |
| Radix Themes + `@<institución>/ui` | caja_front (1), en **React 18** |

**El bloqueo no es la lista de componentes.** La cobertura es buena. El bloqueo es un choque de
modelo de autoría: Mantine y Radix son sistemas de *style props*, y `@kapiuara/ui` es un sistema de
*component props*.

| Qué usan las apps | Usos | Qué hay en la librería |
|---|---|---|
| Style props (`mt`, `fz`, `c`, `p`, `w`, `bg`) | ~2.600 | nada |
| `Text` / `Title` / `Anchor` / `Box` / `Center` | ~2.500 | sólo 7 clases (`.kapi-muted`, `.kapi-code`, `.kapi-kbd`, `.kapi-strong`, `.kapi-link`, `.kapi-title`, `.kapi-sr-only`) |
| `Table.Tr` / `Table.Td` crudos | ~2.700 tags | `KapiTable` es columns/rows: cada tabla se reescribe |
| `<Col xs md lg>` | 1.687 | `KapiGrid` sólo tiene `cols`, `min`, `responsive` |
| `component={Link}` | ~130 | `render` en 2 de ~126 componentes |
| Tokens de espaciado (`gap="md"`) | ≥784 | `KapiGap` los descarta **en silencio** (gotcha ya documentado) |

**Bloqueos que no son de diseño:**

- `peerDependencies.react` es `^19.0.0` (`packages/ui/package.json:57`) y caja_front está en React
  18.3.1. 90 archivos de `src` usan `ref` como prop (patrón React 19). **caja_front no entra hasta
  que suba a React 19**; no es trabajo de esta librería.
- `peerDependencies.lucide-react` es `^1.57.0` contra 1.24.0 / 1.28.0 / 0.300.0 en las apps.
  Es un bump en la app, no un cambio acá.

**Hallazgo aprovechable:** `gestion-front/src/layouts/v2/` ya tiene 21 componentes que espejan los
nombres de Kapi (`V2Modal`, `V2Table`, `V2Select`, `V2Wizard`, `RailNav`, `ContextPanel`…). Es un
prototipo local del mismo design system y la mejor costura de entrada en la app más grande.

## Decisión de diseño D1 — props semánticas, no style props de CSS (revisada)

**No se agregan style props de CSS** (`fz`, `c`, `mt`, `mb`, `w`, `h`, `bg`) a ningún componente.

Por qué: duplicaría CSS en el API de ~126 componentes, choca con el gate de convenciones de
`scripts/apiConventions.test.mjs`, y es el mismo lock-in que hoy impide mover estas apps — están
escritas en el dialecto de Mantine, no en React. Reproducirlo con otro prefijo cambia de jaula.

En su lugar, **props semánticas** con la convención que la librería ya usa (`tone`, `variant`,
`size`): `<KapiText size="sm" tone="muted" weight="strong">`.

**Revisión del 2026-11-20**, tras "la idea es que sea escalable, cómodo … y más fácil agregar
cambios o migración y mantenerlo automatizado, entonces hacelo":

- **Excepción acotada:** los primitivos de caja nuevos SÍ llevan relleno por prop (`pad`, `padX`,
  `padY` en `KapiBox`), en palabras completas y sobre la escala de espaciado. Una caja que no se
  puede rellenar no es una caja. Lo que no entra son los márgenes por lado (`mt`/`mb`): el espacio
  entre hermanos es el `gap` del contenedor, y `mt` por componente es exactamente el atajo de CSS
  que D1 rechaza.
- **El costo de migración se automatiza, no se absorbe a mano.** Ver D3.

## Decisión de diseño D3 — el codemod es herramienta de primera clase

El planteo "API limpio **o** migración fácil" era falso: falta la tercera pata, automatizar.

`pnpm migrate-mantine` traduce los call sites de Mantine a la forma de Kapi, con la lógica pura y
testeada, siguiendo el molde que el repo **ya tiene**: `scripts/renameBrand.mjs` +
`renameBrand.test.mjs`, que reemplaza tres capitalizaciones en contenido y rutas de todo archivo
versionado y pone `pnpm check` en rojo si alguien escribe el token mal.

Dos reglas que lo hacen confiable:

1. **Reporta lo que no puede traducir, nunca adivina.** El mismo molde que `gapSource.test.ts`:
   archivo, línea y la corrección sugerida.
2. **El API se diseña para ser traducible.** Si una decisión de API vuelve imposible un codemod,
   se elige la otra y se anota el motivo. Esta restricción se le pasa a cada escritor.

Mapeo verificado al cerrar T1 (uno a uno, así que el codemod es viable): `fz`→`size`,
`c="dimmed"`→`muted`, `fw`→`weight`, `ta`→`align`, `lineClamp`→`truncate={n}`,
`component`→`as`/`render`, `order`→`level`, `p`/`px`/`py`→`pad`/`padX`/`padY`. Los nombres de
espaciado de Mantine (`xs`…`xl`) no tienen equivalente y se traducen a px (`md` = 16).

## Decisión de diseño D2 — el espaciado por token se resuelve, no se ignora

`gap="md"` se descarta en silencio hoy. Dos caminos y se elige el segundo:

- (a) aceptar los nombres de Mantine (`"xs"`…`"xl"`) en `KapiGap`. Rechazado: mete un vocabulario
  ajeno en el API público.
- (b) **elegido:** `gapSource.test.ts` ya caza el número pelado (`gap="4"`); se extiende para cazar
  también el token con nombre (`gap="md"`) y nombrar el reemplazo (`gap={8}` o
  `gap="var(--kapi-space-4)"`). El error se vuelve imposible de cometer en silencio, que es la
  regla de la casa.

## Tareas

Orden elegido: primero lo que desbloquea más call sites (S1), y en el medio lo barato que además
sirve a S4. Cada tarea cierra con su commit en la rama y el gate verde.

- [x] **T1 (S1 S2) Primitivos de texto y caja.** Commit `3e8ece6`, delegada a un escritor.
      `KapiText` (`size`, `tone`, `muted`, `weight`, `align`, `truncate`, `as`, `render`; `<p>` por
      defecto y sin valores por default para heredar del contexto), `KapiTitle` (`level` 1-6
      **desacoplado** de `size`, que es lo que importa para accesibilidad), `KapiAnchor` (sobre
      `.kapi-link`, con `render` para un `<Link>` y `newTab` que pone `rel="noopener noreferrer"` +
      el copy compartido `link.newTab`), `KapiBox` (`pad`/`padX`/`padY`, escribe los cuatro lados y
      nunca el atajo `padding` porque React avisa al mezclar atajo y longhands), `KapiCenter` (caso
      delgado de `KapiCluster`, sin motor de layout nuevo). RED observado: primera corrida con 6
      archivos sin tests por imports sin resolver. Gate verde: `CI=true pnpm check`, 4356 tests en
      `ui` + 25 en tokens + 50 en access.
      - Reuso **parcial y con motivo**: `.kapi-muted`, `.kapi-strong` y `.kapi-title` empaquetan
        tamaño, peso y color juntos, así que no combinan con `size` y `weight` independientes. No se
        reusaron esas tres; los modificadores son `.kapi-text--x` (especificidad 0,3,0) para ganarle
        al `font-size`/`font-weight` de `.kapi-link` sin depender del orden de las hojas.
      - Se agregó una exención documentada al gate de vocabulario de `size`
        (`TAMANO_EXENTO` en `scripts/apiConventions.test.mjs`): el gate sólo admite
        `sm|md|lg|full`, que es la escala de **alto de control**, y la familia de texto elige un
        **cuerpo de letra** de `--kapi-fs-*`, que tiene doce escalones. Sigue el molde del
        `TONO_EXENTO` que ya existía y vino con un test que ata a los demás componentes.
        **Revisado por el coordinador: la exención es legítima, son dos ejes distintos.**
      - `gapSource.test.ts` ahora cubre `pad`/`padX`/`padY`. El escritor **admitió no haber
        observado RED** acá. **Verificado por el coordinador rompiéndolo de verdad:** con
        `pad="16"` inyectado en `TextPrimitivesDemo.tsx:122` el gate falla nombrando
        `demo/views/TextPrimitivesDemo.tsx:122 → pad="16" (querés pad={16})`; revertido, 5 tests
        verdes. El gate puede fallar.
      - **Pendiente de T1:** las baselines visuales. La ruta nueva (`fundamentos/texto`) mueve
        `shell.png` y el contador de la doc de props. Se regeneran **sólo dentro de la imagen de
        Docker** (`test:visual:update`). Sin verificar en navegador real: el clamp multilínea
        (`-webkit-box`, jsdom no tiene layout), el `span` truncado que pasa a block, y el contraste
        de los colores de tono — eso último lo mide `visual/a11y.spec.ts`, así que puede salir rojo.
- [x] **T2 (S4) `brandTheme` por esquema + el consejo falso del README.** Commit `2240966`,
      delegada, mergeada a la rama de la feature. `brandTheme` ahora acepta
      `KapiThemeColors | { light?, dark? }`; la forma plana sigue valiendo para los dos esquemas sin
      cambiar nada (`resolveBrandTheme` devuelve la misma referencia), y una mitad ausente **no
      hereda la otra**, así que un `bg` claro ya no se filtra al oscuro. `deriveTheme` quedó
      intacto. Hay un test que **fija el hecho de la cascada** (`--kapi-primary` está en el estilo
      inline cuando hay primario de marca, en los dos esquemas) para que no vuelva a regresionar en
      silencio: ese test pasó ya en RED, y está bien que así sea — registra un hecho que existía y
      que el README contaba al revés.
      - **El escritor encontró más de lo que se le pidió:** no es sólo `brandTheme`. `setAccent` y
        `setCustomTheme` **también** escriben `--kapi-primary` inline, así que el consejo del README
        estaba muerto por tres caminos, no uno. El README ahora nombra los tres y dice que la regla
        CSS se ignora **en silencio, sin error ni aviso**.
      - Extendió `themeContrastLogic.test.ts` con una marca por esquema resuelta en cada esquema, en
        vez de escribir otro verificador de contraste.
      - **Riesgo que queda y conviene no olvidar:** `deriveTheme` topea la rampa de tinta pero **no**
        el `primary` contra `bg`/`card`. Un primario oscuro feo en modo oscuro se reporta sólo si el
        consumidor corre `checkThemeContrast` a mano. Igual que antes, pero ahora hay dos primarios
        donde podía haber uno.
- [x] **T6 (D2) El gate de espaciado caza los tokens con nombre.** Commit `2acd629`, inline.
      `gap="md"` ya no pasa: son ≥784 usos en los fronts que van a migrar. Dos hallazgos de la
      implementación: **(a)** la traducción no es uno a uno —la escala `--kapi-space-N` llega a 24px,
      salta a 28 y después a 36, así que el `xl` de Mantine (32px) **no tiene token exacto**; el
      mensaje nombra el píxel siempre y el token sólo cuando existe, porque sugerir
      `--kapi-space-16` mandaría a escribir una variable no definida y una custom property ausente
      **no falla, se resuelve vacía**, el mismo modo de fallo que el gate cierra. **(b)** El primer
      intento tenía el regex andando y 7 tests verdes **sin estar conectado al escaneo de
      archivos**: un test sobre un string prueba la expresión regular, no el gate. Conectado y
      verificado inyectando `pad="md"` real en el demo.
      - De paso salió un **defecto preexistente** (commit `b9c5f35`): el gate de `renameBrand`
        explotaba con `EISDIR` si había un `git worktree` dentro del repo, porque
        `git ls-files --others` emite un repositorio anidado como **una sola entrada de directorio**
        y el filtro usaba `existsSync`, que acepta directorios. `.claude/worktrees/` es donde Claude
        Code pone los worktrees de los agentes, así que rompía cada vez que se paraleliza trabajo
        acá. Ahora exige `statSync(...).isFile()`. Hoy `brandTheme` es un
      solo valor para claro y oscuro, y `bg`/`card`/`ink` se aplican en los dos. Y
      **`README.md:2094` miente**: dice que para afinar el oscuro se redefina `--kapi-primary` en
      `.kapi[data-theme="dark"]`, pero `deriveTheme` lo emite por el loop de `COLOR_KEYS`
      (`themeDeriveLogic.ts:236-240`) y `themeRootStyle` lo escribe **inline** en el `.kapi`
      (`useKapiTheme.ts:191-194`): un inline gana a cualquier selector. Verificado leyendo el
      código. Se agrega `brandTheme={{ light: {...}, dark: {...} }}` y se corrige el README.
      Chico, y arregla un bug activo. Ruta: **delegada**.
- [x] **T3 (S1) Grilla de 12 columnas.** Commit `e448b3c`, mergeado en `f49c511`. `KapiGrid` gana
      `columns` y `breakpoints`; `KapiCol` nuevo con `span`/`offset`/`order`, cada uno número o
      objeto por breakpoint, mobile-first (`order` acepta además `"first"`/`"last"`). `cols`, `min`
      y `responsive` quedan intactos, con un test que lo fija. Defaults 576/768/992/1200/1400, los
      números de Bootstrap, y un test de deriva que ata los umbrales del CSS a las constantes.
      - **La restricción crítica se respetó, verificada por el coordinador:** `colStyle` devuelve
        `KapiCustomPropsStyle` y escribe sólo `--kapi-col-span-${bp}`. Los tests DOM afirman que
        `gridColumn`, `order`, `marginInlineStart`, `gridTemplateColumns` y `gap` inline están
        **vacíos**. O sea que una app puede pisar el layout con CSS normal, que es el punto de la
        tarea. Límite honesto: un breakpoint pasado por prop queda inline y sólo cede a
        `!important`; uno no pasado se puede fijar por CSS.
      - **El escritor verificó en Chromium real** (chromium del sistema vía playwright, fuera del
        repo): anchos y posiciones a 400/600/800/1000/1250px coinciden con la aritmética, un span de
        20 se topea a 12, `data-kapi-bp` forzado le gana a la `@container`, una regla de la app
        (`.mine{--kapi-col-span-md:8}`) tiene efecto, y las grillas anidadas no heredan los valores
        de la columna padre.
      - **DECISIÓN ABIERTA, y no es menor: los breakpoints son del CONTENEDOR, no del viewport.**
        La grilla se mide a sí misma con `@container` (sin JS). Bootstrap mide la ventana. O sea que
        un `md="6"` dentro de un sidebar angosto **apila antes** que en Bootstrap. Es mejor diseño
        —un componente debería responder a su propio espacio— pero es una **diferencia de
        comportamiento** en una migración de 1687 call sites escritos contra el viewport, y de las
        que no avisan. Está en el CHANGELOG y en el JSDoc. **No hay modo viewport.** Si se quiere
        fidelidad mecánica en la migración, hace falta agregarlo.
      - No entró: `<Col>` pelado ni `<Col xs>` (columnas auto de ancho igual) — no hay
        `span="auto"` ni `"fill"`. Un span mayor que `columns` se topea en CSS sin avisar, y un
        `KapiCol` fuera de una grilla con `columns` no hace nada y tampoco avisa.
      - **Pendiente:** la ruta nueva `estructura/grilla-columnas` mueve `shell.png`, el contador de
        la doc de props y las listas de rutas de móvil y a11y. Regenerar en Docker.
      - Al mergear chocó el conteo de `publicApi.test.ts` (T2 decía 461, T3 decía 464). Lo resolvió
        el propio gate auto-verificable: **dice 464 y hay 466**. Corregido a 466.
- [x] **T3b (S1) Modo viewport opt-in.** Commit `c5f0810`. **Autorizado por el usuario
      directamente** ("MIT, y modo viewport en KapiCol. si a todo", 2026-11-20), después de que el
      coordinador le presentara la decisión abierta de T3 con su recomendación.
      - **`viewport` es un booleano de `KapiGrid`, no de `KapiCol`.** Una sola declaración cubre
        todas sus columnas, así que una grilla **no puede mezclar los dos modos**, y el codemod lo
        emite una vez por `<Row>`. No agrega exports ni tipos: `publicApi.test.ts` no cambió.
      - **DECISIÓN DEL COORDINADOR, no del usuario: el contenedor sigue siendo el default y el
        viewport es opt-in.** El motivo: el codemod emite el opt-in **en cada call site**, así que
        queda visible en el diff y se puede ir sacando archivo por archivo al pasar a container
        queries. Invertir el default haría que el código nuevo herede el comportamiento viejo y
        nadie se acuerde de volver. Se le dijo al usuario que si lo prefiere al revés se cambia en
        una línea.
      - Lo que el codemod emite desde `<Row><Col xs="6" md="4">`:
        `<KapiGrid columns={12} viewport><KapiCol span={{ xs: 6, md: 4 }}>`.
      - **Cero JS para los umbrales por defecto**, y verificado por el coordinador: son números
        fijos, así que unas reglas `@media (min-width)` espejan las `@container`. En
        `useGridBreakpoint.ts`, `enabled` es `breakpoints !== undefined`, de modo que sin umbrales
        propios `resolved` queda `undefined` y el efecto **sale sin suscribir nada**. Hay un test que
        afirma cero listeners de `resize`.
      - Con `breakpoints` propios **sí** hace falta JS, porque una media query no puede leer una
        variable: lee `winOf(el).innerWidth` a través de `onViewportChange(…, { events: "resize" })`,
        que es el helper de la casa — tres grillas comparten un solo listener de la ventana. Usa
        `winOf`, no `window` suelto, como exige la regla de documento dueño.
      - **No falla en silencio al combinar los dos:** con `breakpoints` propios se escribe
        `data-kapi-bp` desde el ancho de la ventana, y las reglas `@media` y `@container` están las
        dos bajo `:not([data-kapi-bp])`, así que ninguna aplica ahí.
      - **Que los dos modos no deriven:** comparten la misma cadena de variables `--_s-*`/`--_o-*`/
        `--_r-*`; sólo cambia la query que elige el eslabón. Las `@media` usan
        `.kapi-gridx--span.kapi-gridx--viewport:not([data-kapi-bp])`, con más especificidad, y una
        regla base resetea la columna a `xs` primero para que una `@container` que haga match no se
        filtre al modo viewport. `gridSpanLogic.test.ts` ata los umbrales `@media` a
        `DEFAULT_BREAKPOINTS`, exige que **cada cuerpo `@media` sea igual al `@container` del mismo
        índice**, y fija los cinco selectores de contenedor y el reset base.
      - **Verificado en Chromium real**, con el `gridSpan.css` de verdad y dos columnas
        `span {xs:12, md:6}`. El modo viewport cambia **exacto en 768**: en una caja de 400px da
        400/400 hasta 767 y 200/400 desde 768; en una de 900px da 900/900 y después 450/900. El modo
        contenedor es indiferente a la ventana: una caja de 900px dio 450 a 500, 767, 768, 1000 y
        1500 de ancho de ventana. La caja de 900 a ventana 500 es justamente el chequeo del reset
        base: la regla de contenedor habría dado 450 y se quedó en 900. **No** probó la rama JS en
        navegador, y lo dijo.
      - `KapiGrid viewport` sin `columns` no haría nada, así que avisa con `console.warn` en
        desarrollo (patrón que ya usan `useNativeDialog` y `KapiLineChart`).
      - **Pendiente:** cambió el subtítulo del demo, que está arriba de la ruta, así que la baseline
        de `estructura/grilla-columnas` probablemente se mueva unos píxeles. Regenerar en Docker.
      - **INCIDENTE DE PROCESO, no del código:** este escritor commiteó **sobre la rama compartida**
        desde su worktree en vez de sobre la suya, y eso **desincronizó el árbol principal** del
        coordinador (HEAD en el commit nuevo, índice y archivos en el viejo, con todo apareciendo
        como modificado y staged). No se perdió nada —el commit de MIT sobrevivió y el suyo quedó
        encima— pero con dos escritores moviendo el mismo ref a la vez uno puede **tirar el commit
        del otro**. Se avisó a los dos escritores en vuelo. Está anotado en `CLAUDE.md`. `span` / `offset` / `order` por breakpoint en `KapiGrid`,
      o un `KapiCol` hermano. Breakpoints configurables (hoy 768/480 están fijos en
      `layout-primitives.css:51-61`). Desbloquea 1.687 `Col`. **Ojo:** las props de layout se
      emiten inline cuando se pasan, así que la implementación tiene que ir por custom properties,
      como ya hace `responsive` (`layoutPrimitives.ts:115-125`), no por `style.gridTemplateColumns`.
      Ruta: **delegada**.
- [x] **T4 (S1) `render` en los componentes que navegan.** Delegada a un escritor. `render` **por
      ítem** (`KapiRailItem`, `KapiContextPanelItem`, `KapiPanelGroupItem`, `KapiTabItem`,
      `KapiBreadcrumbItem`, `KapiMenuItem`) y como prop de `KapiPanelItem`, sobre el `renderSlot`
      existente (sin un segundo motor). Por ítem y no una función a nivel del componente: la
      traducción de `component={Link} to="/x"` es 1 a 1 (`render={<Link to="/x" />}`, D3) y cada ítem
      conserva sus `fijas`. `KapiBreadcrumb` gana `href` (una miga ES un enlace).
      - **CORRECCIÓN A UNA AFIRMACIÓN DEL COORDINADOR.** El brief de esta tarea decía que el `href`
        de `KapiRail` era **«un bug, no una feature faltante»**, y lo puso como la parte de más
        valor. **Era incorrecto**, y el escritor lo discutió con el argumento de abajo. También se
        le había dicho eso a la sesión del wiki. El consejo que salió de ahí sigue siendo válido
        —no usar `href` para navegar dentro de la app— pero el diagnóstico de «defecto» no lo era.
      - **El "defecto" del rail es el contrato de `href`, no un bug a arreglar cambiándolo:** `href` es
        un `<a>` nativo y navega con carga completa, que es lo correcto para otro sistema. Cambiarlo
        (interceptar el clic y llamar a `onSelect`) rompería a quien lo usa a propósito, así que el
        camino SPA es `render` y `href` no cambió. Lo único que cambia es interno: el «Más» del celular
        usaba `window.location.assign` y ahora es un `<a>` real (misma carga completa, pero funciona el
        clic del medio y Ctrl/Cmd+clic).
      - Regla: un ítem con `render` o `href` es un enlace y **no llama a `onSelect`**; en `KapiTabs`
        controlado el clic tampoco llama a `onChange` (las flechas sí). Evita la doble navegación.
      - Prueba de "no hay navegación completa" (`src/test/fakeRouter.tsx`): el elemento es el del
        consumidor, lleva el `href` de SU router y el clic termina `defaultPrevented`.
        **Verificado por el coordinador:** `fireEvent.click` devuelve `false` cuando se frenó el
        default y `true` cuando no, y un `<a href>` nativo sin frenar es exactamente lo que provoca
        la recarga. Además afirma que el `href` del elemento es el `to` del router y **no** el
        `href="/recarga-completa"` que se le pasó a la librería. Falla con el bug puesto por los
        tres lados, que es lo que se le había pedido.
      - **No observó RED en los tests de lógica pura** (escribió `navLinkLogic.ts` antes). Sí en los
        DOM: 18 de 52 fallando en la primera corrida.
      - **Hueco preexistente que encontró y dejó a propósito:** `KapiRail.activeId` no está envuelto
        en `NoInfer<Id>`, que la convención del repo exige para toda prop opcional que lleve un `Id`
        ya inferido de los ítems. Un `activeId` equivocado **ensancha `Id`** en vez de dar error.
        Fuera del alcance de T4 — vale una tarea propia, chica.
- [x] **T5 (S1 S2) Tabla semántica cruda + footer y `colSpan`.** Commit `df64992`, mergeado. Dos
      mitades del mismo problema.
      - **`KapiSheet`** + `KapiSheetHead`/`Body`/`Foot`/`Row`/`Cell`/`HeaderCell`: tabla semántica de
        marcado propio, con `colSpan`/`rowSpan` nativos. **Siete exports con nombre y no
        `KapiSheet.Row`**, con tres motivos: `extractPropsDoc` y `publicApi.test.ts` trabajan sobre
        exports con nombre, cada pieza se importa por separado y el bundler descarta las que no se
        usan, y la traducción desde Mantine queda 1 a 1 (`Table.Tr` → `KapiSheetRow`) para el
        codemod (D3). No ordena, no selecciona, no filtra ni pagina: para eso está `KapiTable`.
      - **`KapiTable` `footer`**: filas de totales en un `<tfoot>` fijo. Cada celda es
        `{ content, colSpan?, column?, align?, header? }`; sin `column` van de izquierda a derecha, y
        con `column` quedan bajo esa columna **aunque se oculten otras** (si esa columna está oculta,
        la celda se descarta). Acepta una función que recibe las `rows` ya filtradas y ordenadas, así
        el total es el de lo que se ve. Las columnas de checkbox, expansor y acciones se rellenan
        solas. No se dibuja mientras carga.
      - **`KapiTable` `colSpan` por columna**: `(row) => n`. Una columna `sticky` nunca se expande ni
        queda tapada, porque su `left`/`right` asume una celda por columna.
      - **Compartió el CSS en vez de duplicarlo**, que era la condición que se le puso: `KapiSheet`
        dibuja **las mismas clases** (`kapi-tablewrap`, `kapi-table2`) e importa `./KapiTable.css`,
        igual que ya hace `KapiDataTable` y como exige `cssRules.test.ts`. Se tocó **una sola** hoja,
        y `kapi.css` quedó intacto. `cssOwnership.test.ts` pasa: ninguna clase tiene dos dueños.
        `columnAlign` se movió a `tableLogic.ts` para que `KapiSheet` no arrastre los íconos ni el
        esqueleto.
      - RED observado en las tres partes, y en la de componentes de la forma correcta: guardó los
        cambios de `KapiTable.tsx`/`KapiTableRow.tsx` en un stash y corrió los tests → 9 fallando, 3
        pasando. **Y nombró cuáles pasaban y por qué**: los de «sin footer / cargando» y el de axe,
        que pasan trivialmente sin la feature. Eso es leer el RED, no sólo contarlo.
      - **Límite honesto que reportó:** el encabezado y el pie fijos **necesitan `maxHeight`**. Con la
        página scrolleando no se fijan a la ventana, porque el contenedor con scroll es el de la
        tabla. Un `stickyHeader` de Mantine sobre una tabla que scrollea con la página **no traduce
        directo**.
      - **La traducción de `contable` pierde cosas, y lo dijo:** el `footCell` nuevo no es
        equivalente — se va el tinte `navy` y el borde de 2px `navy-3` (el borde del pie es 1px
        `--kapi-divider`), y los números perdían el `ff="monospace"` del original. O sea que el
        informe migra, pero no sale idéntico.
      - No entró: `KapiDataTable` no tiene `footer` ni `colSpan` (sólo se pidió `KapiTable`); el
        `footer` no va al CSV ni se pagina, y su función corre en cada render; una celda de `footer`
        que ocupa varias columnas no es `sticky`.
      - **Pendiente:** `KapiSheet` importa todo `KapiTable.css`, incluidas las reglas de toolbar y
        paginador que nunca dibuja. Sigue el precedente de `KapiDataTable`, pero partir esa hoja
        bajaría bytes; no lo hizo porque no puede verificar el orden de la cascada sin la corrida de
        Docker. Y no hay cobertura visual del pie fijo, de la regla `mobileCards` del pie ni de
        `kapi-table2--plain`.
- [x] **T7 (S4) API de densidad.** Commit `e782759`, delegada. `density="compact" | "default" |
      "comfortable"` en `KapiShell`/`KapiRoot`: escribe `data-density` en la raíz y
      `@kapiuara/tokens` reasigna `--kapi-ctl-h-sm/-/-lg` (28/32/40 · 32/40/48 · 36/44/52). Sin
      estilos en línea. La precondición de los ~109 literales px se resolvió derivándolos de
      `--kapi-ctl-h*`; lo que no se puede derivar entra a `src/styles/rawHeights.ts` con el motivo.
      Tres gates nuevos: `controlHeights.test.ts`, `densityFloor.test.ts` y, en tokens,
      `densityScale.test.mjs`. Medido en Chromium: 32/40/44px con `pointer: fine` y 44px en las tres
      densidades con `pointer: coarse`. Quedan 5 botones en columnas de ancho fijo marcados
      `follow-up`.
- [x] **T8 (S4) Override por partes.** Commit `850fb41`, mergeado en `5f87a5f`. La pieza central de
      "que no quede todo igual". **Tres caras por cada parte declarada:**
      1. **`data-slot="<componente>-<parte>"` en el DOM**, que funciona desde una hoja de estilos sin
         ninguna API de React: `.kapi .app-contable [data-slot="card-header"] { … }`. Esto solo ya
         alcanza, y es lo que hace que un front pueda verse distinto sin tocar una línea de JSX.
      2. **`classNames={{ parte: "x" }}`**, tipado: un nombre de parte mal escrito es **error de
         compilación**. Suma a las clases propias del componente, nunca las reemplaza.
      3. **La clase interna pasa a ser contrato** mientras esté en el catálogo, así que ya no se
         puede renombrar en silencio. `KAPI_SLOTS` está fijado nombre por nombre: quitar o renombrar
         una parte es un breaking change visible.
      - Emite clases, **no estilos inline**, así que cualquier regla del consumidor puede pisarlo —
        la restricción que se le puso, y la misma que T3 respetó.
      - **Alternativas rechazadas, con motivo:** sólo `data-slot` (sin API tipada, sin
        descubribilidad, y nada para el codemod del `classNames` de Mantine, D3); sólo `classNames`
        (una app que estiliza desde una hoja no tiene destino estable); `slotProps` (dejaría pisar
        props y encadenar handlers, reabriendo la superficie de `renderSlot` sin ganancia).
      - **EL GATE DE CSS ATRAPÓ UNA DECISIÓN DE ARQUITECTURA EQUIVOCADA ANTES DE QUE ENTRARA.** El
        primer intento tenía una tabla central de slots importada por `slot()`, y
        `cssRules.test.ts` falló: con eso **el closure de cada componente arrastraba las clases de
        todos los demás**. Ahora cada componente tiene su `<componente>Slots.ts` y `slotCatalog.ts`
        sólo agrega. Ese gate ya existía y pagó solo.
      - **El gate nuevo (`slotCoverage.test.ts`), verificado por el coordinador**: inyecté un
        `kapi-card__ribbon` sin declarar en `KapiCard.tsx` y falló nombrando clase, archivo y las
        **dos salidas legítimas** (declararla en `KAPI_SLOTS` y dibujarla con `slot()`, o ponerla en
        `NOT_A_SLOT` con el motivo). El escritor además inyectó: una clase del catálogo escrita a
        mano, una parte declarada que nadie dibuja, y un componente nuevo con partes sin declarar.
        Las cuatro fallaron por nombre.
      - **Encontró un problema preexistente sin que se lo pidieran:** `KapiOffcanvas` y
        `KapiSplitModal` reusan las clases `kapi-modal__*`, y `KapiRailAccount` las del rail.
        Quedaron en `SHARED_UNCONVERTED`, así que un renombre del catálogo no las rompe en silencio.
      - Cubiertos: `KapiCard` (6 partes), `KapiModal` (8), `KapiTable` (6), `KapiSelect` (20),
        `KapiShell` (3), `KapiRail` (9), `KapiPageHeader` (9). **Lo que falta son 90 bloques y es
        T26**, con la lista explícita en el gate.
      - **No observó RED primero** en `slots.test.tsx`, `slots.types.test.tsx` ni el test del demo:
        convirtió los componentes antes de escribirlos, y lo dijo. Lo compensó con las cuatro
        mutaciones de arriba. Sí observó RED en `slotsLogic.test.ts` y en el gate de cobertura.
      - **Límite de especificidad, declarado:** el CSS de la librería vive bajo `.kapi`, así que una
        clase pelada del consumidor **pierde**. El README dice prefijar con `.kapi` más la clase de
        scope. No se bajó la especificidad de la librería.
- [x] **T9 (S4) Familias de tono propias.** `toneFamilies` en KapiRoot/KapiShell; vale en Badge, Button, Alert, Text y Title (el resto sigue cerrado y lo rechaza el compilador). `KapiTone` tiene 6 valores; las apps usan paletas
      propias (`navy` 142 usos en contable, `ember` en notificaciones,
      `neutro`/`atencion`/`exito`/`vinculo`/`control`/`devuelto` en tramites). Hace falta declarar
      familias nuevas sin tocar la librería. Ruta: **delegada**.
- [x] **T10 (S1) Los componentes chicos que faltan.** CERRADA (2026-11-23, `638e984`). Loader inline (hoy `.kapi-spinner` es sólo
      clase y `KapiLoading` es overlay), `PasswordInput` (toggle de visibilidad),
      `Collapse`, `CopyButton`, `Indicator`, `PinInput`, `ColorInput`, `FileInput`/`FileButton`
      inline, gráfico de torta/dona/radial, y los hooks `useDisclosure` / `useDebouncedValue` /
      `useElementSize`. ~150 usos repartidos. Se puede cortar en varios commits.
      Ruta: **delegada**.
      - **MEDIDO en `portal` (2026-11-21, T13).** De las 833 call sites de Mantine que quedan tras
        el codemod, **sólo 29 (3,5%) no tienen equivalente uno a uno**, y son estas siete:
        `PasswordInput` 12 (`KapiInput type="password"` anda, pero **sin el ojito de revelar**),
        `ThemeIcon` 6, `Collapse` 3 (`KapiCollapsiblePanel` trae cabecera propia: no hay colapsable
        desnudo), `Stepper` 3 (`KapiWizard` es un flujo, no un indicador de pasos clickeable),
        `CopyButton` 3, `Burger` 1 (el toggle lo trae `KapiShell`) y `PinInput` 1.
        **O sea que el orden de esta tarea cambia:** el ojito de `PasswordInput` solo vale 12 de los
        29, y `Indicator`/`ColorInput`/`FileInput`/los gráficos —que estaban en la lista— no aparecen
        ni una vez en `portal`. Priorizar por lo medido, no por la lista original.
      - **AUDITADA CONTRA EL CÓDIGO el 2026-11-22, y de los siete medidos CINCO YA EXISTÍAN.** La
        lista de arriba estaba vieja: se buscó cada símbolo antes de escribir una línea.

        | Medido en `portal` | Estado real |
        | --- | --- |
        | `PasswordInput` 12 (el ojito) | **existe**: `reveal` en `KapiInput`, con `kapi-inputbox__reveal` y su propio `KapiInput.reveal.test.tsx` |
        | `ThemeIcon` 6 | **existe con otro nombre**: `KapiIconTile` (`icon`, `tone`, `soft`, `size`) |
        | `Collapse` 3 | **existe**: `KapiCollapse`, exportado |
        | `CopyButton` 3 | **existe**: `KapiCopyButton`, exportado |
        | `PinInput` 1 | **existe**: `KapiPinInput`, exportado |
        | `Burger` 1 | lo cubre el `kapi-paneltoggle` de `KapiShell` |
        | `Stepper` 3 | **el único hueco real**, y no era el que decía el relevamiento |

      - **El hueco de `Stepper` no era que faltara un componente: `KapiSteps` existía y era de solo
        lectura.** Su JSDoc decía «No navega», así que la queja «`KapiWizard` es un flujo, no un
        indicador clickeable» tenía razón en la mitad: el indicador existía, lo que no se podía era
        apretarlo. Se resolvió con `onSelect(id)` **opcional** —sin la prop el markup no cambia, y
        hay un test de control que lo fija— más `disabled` por paso.
      - **Y al implementarlo apareció un defecto que sólo existe envuelto en un botón.** Las tres
        partes de un paso (label, estado oculto, descripción) se fusionan en **un** nombre
        accesible, y el algoritmo **recorta cada nodo y concatena sin separador**: medido, el botón
        se llamaba `«Iniciado(Completado)Mesa de entradas»`. Agregar un espacio adentro del span no
        sirve, porque es exactamente lo que se recorta. Se compone con `aria-labelledby`, que une
        los nombres de los elementos referenciados **con un espacio**.
      - **Dos cosas más que cazó el gate y no yo.** `tsc`: `onSelect` **choca con un atributo
        nativo** (React declara un `onSelect` para el evento `select` del DOM), así que sin omitirlo
        del tipo el parámetro llegaba como `string | SyntheticEvent`; está en la convención del
        repo y lo encontró el typecheck. Y el gate de huella visual puso `pnpm check` en rojo al
        toque de cambiar el CSS de `src/`, que es justo para lo que existe.
      - **Un test de tipos que escribí era VACUO y lo probé mutando.** El `@ts-expect-error` sobre
        `onSelect={(id: "ajeno") => …}` se satisface igual con `Id` pelado que con `NoInfer<Id>`:
        el parámetro de un callback está en posición contravariante y no se suma como candidato de
        inferencia. Se reemplazó por el que sí distingue —que el id es la unión de `steps` y no un
        evento del DOM—, verificado mutando el `Omit`: da 5 errores. El `NoInfer` queda por
        consistencia, no porque algo lo pruebe.
      - **Y el resto de la lista también se cerró, por lo medido y no por la lista.** `KapiSpinner`
        llena el hueco entre `.kapi-spinner` (una clase suelta que cada pantalla escribía a mano,
        casi siempre sin anunciar nada) y `KapiLoading` (un overlay que tapa la pantalla). Los tres
        hooks —`useDisclosure`, `useDebouncedValue`, `useElementSize`— quedaron con el detalle que a
        mano se olvida: handlers de identidad estable, cancelación al desmontar, y no re-renderizar
        cuando el observador avisa un movimiento en vez de un cambio de tamaño.
      - **`Indicator`, `ColorInput`, `FileInput` y los gráficos de torta/dona/radial NO se
        hicieron, a propósito:** el relevamiento del 2026-11-21 midió que **no aparecen ni una vez**
        en `portal`. Estaban en la lista original, no en lo medido, y la propia tarea ya decía
        «priorizar por lo medido, no por la lista original».
      - **Armar `KapiSpinner` destapó dos defectos de accesibilidad del patrón que se venía
        copiando a mano:** `role="status"` NO toma su nombre del contenido (no es un rol
        «name from content»), así que lo que se anuncia es el texto de adentro; y `aria-busy="true"`
        sobre una región viva le dice al lector que **espere** antes de anunciar, o sea que
        suprimiría justo el anuncio. `aria-busy` va en la zona que carga, no en el indicador.
- [x] **T11 (S1) Puente de formularios.** CERRADA (2026-11-23, `0f8cd2d`). Se hicieron **las dos
      cosas**, que era la recomendación: `react-hook-form` ya estaba documentado como la ruta
      oficial para código nuevo, y ahora hay `bindField` para no bloquear la migración de lo que ya
      está escrito.
      - **La premisa de esta tarea era falsa a medias, y se midió antes de construir.** Decía que
        el spread «no migra» porque el `onChange` de Kapi difiere por control. Lo que no decía es
        que el `onChange` que **devuelve `getInputProps` absorbe las dos formas** —un evento del
        DOM o un valor pelado—, que es exactamente por qué el mismo spread anda en el `TextInput`
        y en el `Checkbox` de la propia Mantine. O sea que en runtime el spread pelado ya andaba.
      - **Lo que sí rompe, y es lo que el helper cierra:** los tipos (el `onChange` de la librería
        no tiene la firma del control de destino), `value` y `defaultValue` llegando juntos desde
        el modo no controlado, y las claves de más de `enhanceGetInputProps`.
      - Tres modos: `event` (default), `value`, `checked`. **El modo equivocado no compila**,
        verificado mutando: sacar el `@ts-expect-error` da `TS2769`.
      - El modo `checked` emite `invalid` y **nunca** `error`, porque `KapiCheckbox` y `KapiSwitch`
        no dibujan mensaje y mandarles el texto lo perdería en silencio.
      - Queda fuera de `/logic` a propósito: `importaReact` no distingue `import type`, así que un
        módulo que sólo importa **tipos** de React se excluye. Es un falso negativo conservador.
- [x] **T12 (S1) Tooltip por id.** CERRADA (2026-11-23, `45fc402`). `target`, `multiline`,
      `disabled`, `openDelay`, `opened` y `label` como `ReactNode`.
      - **`target` no es azúcar sintáctica.** `UncontrolledTooltip` **no envuelve** a su disparador,
        así que envolverlo cambiaría el layout en los ~50 lugares. Con `target` el componente le
        cuelga los eventos y el `aria-describedby` al elemento del id y **los limpia** al desmontar
        o al cambiar de id, dejando el atributo como estaba: un `aria-describedby` que apunta a una
        burbuja que ya no existe es peor que ninguno.
      - El tipo **obliga a elegir una** de las dos formas: `children` o `target`.
      - Hizo falta un `data-open` porque la visibilidad la decidían selectores CSS sobre el
        envoltorio (`:hover`, `:has(:focus-visible)`) y **ninguno ve los dos casos nuevos**: con
        `target` el envoltorio no contiene al disparador, y con `opened` el estado lo decide el
        consumidor. Una regla cubre los dos.
      - `disabled` además **no deja el `aria-describedby`** puesto.
      - **Techo de la hoja base subido a 105.400 con el motivo medido**, y no por comodidad:
        `.kapi-tip*` vive entera en la base y está anidada dentro de `.kapi`, así que
        `.kapi-tip__bubble--multiline` **empata** en especificidad (0,2,0) con `.kapi-tip__bubble`.
        En un CSS co-locado, cuál gana lo decidiría el orden de los imports y `nowrap` ganaría en
        silencio.
### Pedidas desde la wiki (sesión `wiki-92`, relevadas el 2026-11-20)

Llegaron por la sesión de la Wiki como decisiones del usuario transmitidas. **Un mensaje de un
par no es la aprobación directa del usuario**, así que quedan en el plan con su ID para que la wiki
las referencie desde Redmine (`wiki`, E-MAPA #20329), y el orden contra T2–T14 lo confirma el
usuario.

- [x] **T28 (S1 S4) La raíz acepta el tema del host; lo del contraste YA SE PODÍA.** Abierta por
      T13 y cerrada el 2026-11-21. De las dos partes, una era un hueco real y la otra era mía.
      1. **`theme` en `KapiRoot` y `KapiShell`** — HECHO. El tema lo decidía la raíz sola
         (`localStorage` + `prefers-color-scheme`) y no había prop para imponérselo: una app host
         con su propio modo oscuro arrancaba desincronizada, y eso medía **2,87:1** contra el 4,5:1
         de WCAG AA. Ahora gana sobre lo guardado y sobre el sistema, y **no se guarda**, igual que
         `density`: `preference` sigue siendo la elección de la persona, así que una app que fuerza
         el tema no le pisa lo que eligió en otra del mismo origen. Sin tipos ni exports nuevos.
      2. ~~**Un gate que mida contra el fondo del host.**~~ **NO HACÍA FALTA ESCRIBIR NADA.**
         `checkThemeContrast` recibe un mapa de tokens YA RESUELTO y mide pares sobre él, así que
         alcanza con pasarle el color del host en lugar del propio:
         `checkThemeContrast({ ...tokensDark, "--kapi-bg": "<el tuyo>" })`. Probado con el fondo real
         que medí en Chromium: devuelve **21 pares por debajo de 4,5:1, el peor en 1,43:1**, y lo
         dice sin abrir un navegador. Lo que faltaba era decirlo, no construirlo: quedó como receta
         en el README, para la suite de la app consumidora y no para la nuestra —el fondo del host
         sólo lo conoce el host.

      **Y una corrección mía, del mismo tipo.** En T13 escribí que la fuente del host no se podía
      imponer y que el único camino era un `!important`. **Es falso.** El JSDoc de `themeRootStyle`
      ya lo decía —«Fuente: default < `brand.font` < la que eligió la persona < `customTheme.font`»—
      y `deriveTheme` emite `--kapi-font` desde `colors.font`. O sea que `brandTheme={{ font: … }}`
      siempre funcionó; verificado en `portal`, donde se reemplazó el `!important` por eso.

      **Las tres veces el patrón fue el mismo**: la librería ya tenía la puerta y el README no la
      mostraba para este caso. El hueco de la adopción no es de capacidad, es de documentación — y
      por eso lo que se agregó es una sección entera, «Convivir con una app que ya tiene su diseño»,
      con los números medidos al lado de cada cosa.

- [x] **T15 Visor con zoom, un motor para los dos usos.** CERRADA (2026-11-23). `KapiViewport` (rueda, doble clic,
      pellizco, pan, ajustar a pantalla, pantalla completa; `viewportLogic.ts` **puro y testeado**;
      `prefersReducedMotion(el?)`, nunca `matchMedia` suelto) y encima `KapiImageViewer` (`images`,
      `index`/`defaultIndex`/`onIndexChange`, `open`/`onClose`, `useDismiss` para foco y Escape,
      contador y leyenda). **Medido:** `KapiPhotoView` hoy no hace pan, pinch ni galería —cero
      matches de `pinch`/`drag`/`pan` en el módulo, es un thumbnail que viaja a un visor portaleado
      con cuatro estados— y `useWheelZoom` es sólo rueda. `KapiPhotoView` pasa a compartir el motor.
      - **HECHO:** `viewportLogic.ts` (puro y testeado: ajuste, acotado del arrastre, zoom con punto
        focal, doble toque, pellizco), `KapiViewport` y `KapiImageViewer` encima.
      - **La rueda reusa `nextWheelZoom`, el motor de pasos que YA existía**, en vez de un factor
        continuo propio: si no, un gesto de trackpad y tres clics en `+` dejarían escalas distintas
        y «Ajustar» volvería a un lugar que no coincide con ninguna.
      - **Acercar deja quieto el punto bajo el cursor.** El contenido más chico que el marco no se
        arrastra: queda centrado, para que una imagen chica no se pueda sacar de la vista.
      - **PENDIENTE de esta tarea:** `KapiPhotoView` todavía NO consume el motor; sigue con su
        implementación propia. El motor ya existe y es el siguiente paso.
      Sirve además al contenedor de diagramas de la wiki: **es un motor, no dos.**
- [x] **T16 `KapiPropsForm`.** CERRADA (2026-11-22). **No fue promover `propsDocLogic`**, y el
      relevamiento lo decía sin verlo: ese archivo está atado a `PropDoc`/`ComponentDoc`, los docs
      de TypeScript del demo, y sirve para el playground de ESTA librería. Lo que pedía la wiki —el
      diálogo de insertar bloques— es un formulario que toma un **esquema declarado**, que puede
      venir del servidor y cambiar en vivo. Eso se construyó: `propsFormLogic.ts` puro
      (`initialPropsFormValues`, `missingPropsFormFields`, `reconcilePropsFormValues`,
      `isPropsFormFieldEmpty`) y `KapiPropsForm` encima.
      - **Dos decisiones que los tests fijan por mutación**: un número sin elegir es `null` y NO
        `0` —"sin elegir" y "eligió el cero" son cosas distintas, y confundirlas manda un cero que
        nadie escribió—; y `false` NO cuenta como vacío para `required`, porque una casilla en «no»
        tiene valor. Exigir una casilla tildada es otra cosa (un consentimiento) y se declara
        aparte.
      - `required` **marca, no valida**: la librería sigue sin motor de validación. Quién decide si
        se puede guardar es la app, con `missingPropsFormFields`.
- [x] **T17 `KapiToc` (scrollspy).** CERRADA (2026-11-22). `items`, `activeId`/`onActiveIdChange`,
      `offset`, `maxLevel`, `heading`, `labels`. Con `onViewportChange` y no un observer por ítem,
      como pedía la tarea.
      - **Los tres bordes están en la lógica pura y cada uno tiene su mutante**: arriba de todo
        gana el primero (un índice sin nada marcado se ve roto), al fondo gana el último aunque no
        haya llegado al tope (si no, los últimos títulos de un documento corto no se activan
        nunca), y un scroll EXACTO sobre un título lo marca a él —que es lo que pasa al hacer clic
        en el propio índice, y con un `<` marcaría el que se acaba de dejar—.
- [x] **T18 `KapiCodeBlock` + `KapiHighlight`.** CERRADA (2026-11-22). El resaltado lo inyecta la
      app por `children`, como decía la tarea: un highlighter adentro rompe la regla de cero
      dependencias. **Lo que se COPIA sale de `code`**, así que el resaltado nunca ensucia el
      portapapeles, y el botón confirma sólo si copió de verdad (usa `KapiCopyButton`).
      - `KapiHighlight` compara la consulta **literalmente, nunca como regex**, y ese es el motivo
        de que sea una función y no un `split` inline: en una caja de búsqueda se escribe `(` todo
        el tiempo. Mutado a `RegExp`: el test cae.
- [x] **T19 `KapiDiff`.** CERRADA (2026-11-22). `before`, `after`, `view`/`defaultView`/
      `onViewChange`, `context`, `labels`, con `diffLogic.ts` puro y un Myers propio, sin
      dependencias, como pedía la tarea.
      - **Lo que lo sostiene no son los ejemplos sino dos invariantes**: del diff se reconstruyen
        los dos textos originales carácter por carácter, y lo mismo sobre **200 pares generados al
        azar**. Ese segundo cazó la mutación más sutil —invertir la condición de bajar de Myers—,
        que pasa todos los ejemplos fáciles. Un diff que pierde una línea es el defecto clásico de
        esta clase de código.
      - Por qué Myers y no la tabla de programación dinámica: la tabla es O(n·m) en MEMORIA
        SIEMPRE, o sea 25 millones de celdas para dos archivos de 5.000 líneas aunque sean casi
        iguales.
      - **Lo que la revisión encontró, y los invariantes no.** El commit original tenía 2.368
        líneas y por eso NO se podía revisar (`lens_context_budget_exceeded`). Partido, `KapiDiff`
        solo entra (791 líneas) y la revisión devolvió **15 hallazgos**, seis de ellos defectos
        reales que ningún test miraba:
        - **la columna derecha mentía el número de línea** en la vista lado a lado: `diffRows`
          comparte el mismo objeto en las dos columnas y la celda usaba siempre el de `before`;
        - un **CRLF** marcaba el archivo entero como cambiado;
        - un `context` negativo o `NaN` hacía decir **«No hay diferencias»** con dos textos
          distintos;
        - las líneas ocultas **después** del último tramo se contaban y se tiraban;
        - la ventana de contexto era **O(cambios × n)** con el `context={Infinity}` documentado;
        - **la memoria del propio Myers es O(D²), no O(n+m)**: guardar el frente de ondas de cada
          paso cuesta, medido, 595 MB y 1,5 s con D=4000. Dos páginas de 5.000 líneas sin relación
          extrapolan a ~10 s y ~3,7 GB **adentro del render**. Ahora hay techo en 1.000
          diferencias, con degradación al diff trivial, que es correcto aunque no mínimo.
        Y el test que decía probar minimalidad exigía `cambios <= n + m`, una cota que **cualquier**
        diff cumple; ahora compara contra la distancia de edición real.
      - **La lección, sin adorno:** los dos invariantes eran buenos y no alcanzaban. Fijaban que el
        diff reconstruye los textos; no decían nada de los números dibujados, de las entradas fuera
        de dominio, ni del costo. Un invariante fuerte da la sensación de cobertura que una mirada
        de afuera desarma.

- [x] **T20 `KapiTree`: carga perezosa, reordenar, rename y acciones por nodo.**
      `loadChildren(node, signal)` con estado cargando/error **por nodo**, reordenar accesible por
      teclado (mover arriba/abajo con atajos, no sólo drag), rename inline, menú por nodo. Y
      **auditar el roving tabindex contra el patrón WAI-ARIA Tree**: hay manejo de `tabIndex` (2
      sitios) pero no está medido contra WCAG 2.2.
      - **LA AUDITORÍA ESTÁ HECHA (2026-11-28) Y SALIÓ LIMPIA.** Medida contra la página del APG
        leída entera, no de memoria. El roving tabindex no tiene nada que corregir, así que lo que
        queda de T20 son las cuatro features y no un arreglo de accesibilidad.
        - **Las diez teclas del patrón están todas**, con el comportamiento exacto que pide el APG:
          Abajo/Arriba mueven sin abrir ni cerrar; Derecha abre sin mover el foco si está cerrado y
          baja al primer hijo si está abierto, y no hace nada en una hoja; Izquierda cierra si está
          abierto y sube al padre si no, y no hace nada en una raíz cerrada; Home/End; Enter y
          Espacio seleccionan; `*` expande los hermanos del nivel (el APG lo marca **opcional** y
          está); type-ahead con `matchTypeahead` (el APG lo **recomienda** para todo árbol).
        - **Multi-selección: sigue el modelo RECOMENDADO del APG**, el que no exige mantener un
          modificador: Espacio alterna el nodo enfocado. `Shift+Abajo/Arriba`, `Shift+Espacio`,
          `Ctrl+Shift+Home/End` y `Ctrl+A` están marcados **opcionales** en la página, en los DOS
          modelos. No son un hueco.
        - **Foco al entrar: exacto.** `resolveTabStop` devuelve el nodo enfocado si está visible; su
          ancestro visible más cercano si se ocultó al colapsar (un extra sensato, mantiene la parada
          de tabulación adentro del árbol); si no, el **primer seleccionado**; y si no, el primero.
          Es literalmente lo que pide el APG para árboles de selección simple y múltiple.
        - **`aria-level`, `aria-setsize` y `aria-posinset`**: el APG los exige SÓLO cuando el set
          completo no está en el DOM por carga dinámica o scroll. `KapiTree` los declara siempre, y
          eso quiere decir que `loadChildren` ya nace cumpliendo esa cláusula condicional.
        - **WCAG 2.2 · 2.4.11 Focus Not Obscured: pasa.** `focusNode` llama a
          `list.scrollToIndex(index)` en modo virtual y, si el nodo todavía no está dibujado, deja
          `pendingFocus` para enfocarlo después del render. No hay forma de enfocar un nodo invisible.
        - **WCAG 2.2 · 2.5.8 Target Size: pasa.** `.kapi-tree__row` tiene `min-height:
          var(--kapi-ctl-h-sm)`, que vale 32px por default, 28px en compacto y 36px en cómodo: los
          tres por encima de los 24px del criterio.
        - **WCAG 2.2 · 2.5.7 Dragging Movements**: todavía no aplica porque no hay drag. Aplica a la
          feature de reordenar, y el enunciado ya la pide por teclado, así que nace cumpliéndolo.
        - Una nota, no un defecto: el APG dice usar `aria-selected` **o** `aria-checked` y nunca los
          dos, y llama «convención recomendada» a `aria-selected` para selección simple y
          `aria-checked` para múltiple. `KapiTree` usa `aria-selected` en los dos casos, que la
          espec permite; no es la convención recomendada para múltiple.
      - **Y el motor async NO se reusa, medido:** `useAsyncResource` y `useAsyncLoader` modelan UN
        recurso con una clave que cambia (un `query`, un `slot`), no N cargas concurrentes
        independientes, y no se puede llamar un hook por nodo. Lo que sí se reusa es la firma
        (`AsyncLoaderContext = { signal: AbortSignal }`, así `loadChildren(node, { signal })` es la
        misma forma que el `fetcher` de `useAsyncResource`) y su disciplina de aborto. Vale decirlo
        porque L de T22 avisa que dos implementaciones de la misma carrera son dos lugares donde
        arreglar el mismo bug: acá no es la misma carrera.
      - **Lo que `loadChildren` arregla de verdad**, y es más que azúcar: hoy no existe estado de
        **error**. El contrato de `onExpand` dice textual que «si la carga falla, el consumidor tiene
        que volver a poner `loading: false` (sin `children`)», o sea que el fallo se maneja hilvanando
        flags en el estado del consumidor y sin nada que lo muestre.
      - **FEATURE 1 DE 4 HECHA (2026-11-28, `9e6fcd79`): `loadChildren`.** Ruta: **inline** (las
        cuatro features tocan `KapiTree.tsx` + `treeLogic.ts`, así que las superficies de edición no
        son disjuntas y el trigger de escritor no se dispara).
        - La pieza es `withLoadedChildren` en `treeLogic.ts`: proyecta el estado de las cargas sobre
          el árbol ANTES de aplanarlo (`done` escribe `children`, `loading` escribe `loading: true`),
          así el render no distingue de dónde salieron los hijos y `isExpandable`, `needsChildren`,
          `flattenVisible`, el spinner y el `aria-busy` siguen valiendo sin una rama nueva. El error
          no entra ahí porque `KapiTreeNode` no tiene dónde llevarlo: lo lee el componente del mapa.
        - Devuelve el MISMO arreglo cuando no hay nada que proyectar, que es lo que mantiene estable
          la identidad de `nodes` para el `useMemo` de los visibles en todo árbol que no usa la prop.
        - 11 tests en `KapiTree.lazy.test.tsx` + 6 de lógica pura en `treeLogic.test.ts`.
          **VERIFICADO MUTANDO:** se rompieron las cuatro guardas que los tests describen y las
          cuatro dan rojo. Una NO daba: el test del aborto-sin-error asertaba después de
          re-expandir, y ese `startLoad` sobrescribía el error con `loading`, así que pasaba con y
          sin la guarda. La assertion se movió al punto donde mide (justo tras cerrar).
        - El demo pasó a `loadChildren` y muestra las dos salidas: «Centros» falla siempre, el caso
          que con `onExpand` no se podía mostrar. Una baseline regenerada de 454.
        - `pnpm check` 5336/5337; el único rojo es el gate de huella por la auto-gestión de pnpm de
          esta máquina (revertido el lock, 26/26). RDD: `assess` dio `risk: medium`,
          `review_due: false` por **`under_budget`**, así que la rodaja sigue pendiente de review
          hasta que un commit siguiente alcance el presupuesto; el borde revisado NO avanza.
      - **FEATURE 2 DE 4 HECHA (2026-11-28, `9bf5c16f`): reordenar por teclado.** Ruta: **inline**.
        - `Alt+Flechas`, el hueco limpio: el keydown ya descartaba Alt/Ctrl/Meta, así que no choca
          con ninguna de las diez teclas del patrón (que no define teclas para reordenar).
        - `moveSibling` en `treeLogic.ts` mueve entre HERMANOS y devuelve `null` en el borde del
          nivel en vez de subir de nivel. Es la decisión, no un detalle: sacar un nodo de su padre
          no es reordenar, y en un árbol de permisos o carpetas es destructivo.
        - El movimiento **se anuncia** en una región viva hermana del `<ul>` (un `<span>` adentro de
          `role="tree"` no es hijo válido del rol). Sin el anuncio la feature es invisible para un
          lector de pantalla: el foco queda en el mismo nodo con el mismo nombre.
        - 10 tests de componente + 6 de lógica pura. **VERIFICADO MUTANDO, y destapó dos tests
          vacuos míos:** (1) sacar `focusNode` no rompía nada porque los `<li>` llevan
          `key={node.id}` y React mueve el nodo del DOM — se borró la llamada y el test ahora
          documenta de qué depende (mutar la `key` al índice lo pone en rojo); (2) el test de «no se
          come Alt+Flechas» leía `defaultPrevented` de la prop `onKeyDown`, que corre ANTES de que
          el árbol decida, y quedaba verde con el componente tirando un `TypeError`.
        - `KapiTreeReorderDetail` al barril, con su línea de `publicApi.test.ts` y el conteo del
          grupo (567 → 568) en el mismo commit. Baseline nueva `light-estructura-arbol-p3`, mirada.
        - `pnpm check` 5352/5353 (mismo rojo del lock). RDD: la rodaja acumulada desde `6c88630c`
          da `risk: medium`, `review_due: false` por **`under_budget`** a 1115 líneas; el borde
          revisado sigue sin avanzar.
      - **FEATURE 3 DE 4 (2026-11-28, `8181f6a3`): rename inline con `F2`.** Un solo camino de
        confirmación: Enter y Escape hacen `blur()` y `onBlur` decide (con un camino por tecla más
        el de salir del campo, Enter confirmaba dos veces). El campo se queda con TODAS sus teclas,
        si no el type-ahead del árbol se come lo que escribís, `Home` salta al primer nodo y el
        Escape sube al modal contenedor y lo cierra entero. La etiqueta no se desmonta, se oculta:
        el `aria-labelledby` apunta a ella. 12 tests, 9 mutaciones.
      - **FEATURE 4 DE 4 (2026-11-28, `6b8b75d6`): menú por nodo.** `<button>` + `KapiContextMenu`
        con `KapiMenuItem[]`, el precedente del menú de fila de `KapiTable`. Lo que NO se copia es
        el orden de tabulación: el botón sigue al nodo enfocado con tabindex itinerante, porque un
        botón tabulable por fila serían 10.000 Tabs en un árbol de 10.000 nodos. (`KapiMenuButton`
        no servía: sólo acepta `KapiRootProps`, no se le puede pasar `tabIndex`.) Un Enter sobre un
        botón da un click sin coordenadas, así que el menú se posiciona desde la caja del botón.
        9 tests, 6 mutaciones.
      - **T20 CERRADA.** Las cuatro features hechas, cada una test-first y verificada mutando. La
        auditoría de accesibilidad previa salió limpia, así que no quedó deuda.
      - **Lección transversal de las cuatro:** tres tests míos pasaban vacuamente y los destapó
        mutar. (1) Mutar `event.stopPropagation()` por string toca el PRIMERO del archivo —el del
        chevron—, no el del campo: hay que chequear `count(ancla) == 1`. (2) Un `aria-labelledby`
        colgado no lo detecta `getByRole({name})` ni axe en jsdom; hay que asertar que el elemento
        referenciado exista. (3) Afirmar «distinto de 0px» en una posición que se clampea al
        viewport no mide nada: va la posición exacta.
- [x] **T21 Los chicos pedidos por la wiki.** CERRADA (2026-11-23, `644e4ad`). `KapiShortcutsHelp` (la ayuda "?" que lista lo
      registrado con `useHotkey`), `KapiAvatarGroup` (apilado con "+N"), `KapiTimeline` con link,
      ícono y marcador propio (hoy sus ítems son `{text, date, tone}`), y `KapiFileUpload` con
      pegado del portapapeles y progreso por archivo.
      - **Uno de los cuatro YA ESTABA, auditado antes de escribir** (la lección de T10):
        `KapiAvatarGroup` ya apila (`margin-inline-start` negativo con `--kapi-avatargroup-overlap`)
        y ya dibuja el «+N».
      - `KapiShortcutsHelp` + `description`/`group` en `useHotkey`. Sin `description` el atajo
        funciona pero NO se lista; un atajo apagado deja de listarse. El registro es un **singleton
        de módulo y no un contexto**: `useHotkey` ya escucha en `window`.
      - `KapiTimeline`: `href` hace link **sólo el texto** (la fecha es contexto, no destino).
      - `KapiFileUpload`: `paste` comparte el filtro de `accept` y el mismo `mergeFiles` que soltar;
        `progress` es una **función y no un mapa por nombre**, porque la lista admite dos archivos
        con el mismo nombre.
- [x] **T22 `useAsyncResource(fetcher, deps)`.** CERRADA (2026-11-22). Y el relevamiento decía
      "no existe", que era cierto para el hook y **falso para el motor**: `useAsyncLoader` ya
      resolvía lo difícil —señal por pedido, sólo el vigente escribe, aborto al cambiar de clave,
      al deshabilitar y al desmontar— pero es INTERNO y su forma es de búsqueda (`query`, `delay`,
      `enabled`), no de "cargá esto cuando cambie este id".
      - Así que esto NO es un motor nuevo: es una API delgada sobre el mismo. Dos implementaciones
        de la misma carrera serían dos lugares donde arreglar el mismo bug.
      - **La clave sale de un contador que sube cuando las dependencias cambian por `Object.is`**,
        no de serializarlas. `JSON.stringify` pierde un `Date` y un `Map`, da iguales a dos objetos
        distintos con los mismos campos —y entonces un cambio real no dispara la carga— y tira una
        excepción con una referencia circular, adentro de un hook.
      - Al mutar, un hallazgo que conviene saber: el motor **aborta por partida doble** (en
        `start()` y en el cleanup al cambiar de clave). Cada mutante por separado deja el otro
        camino en pie y el test sigue verde; hay que sacar los dos para verlo caer. No es un test
        vacuo, es redundancia del motor.

- [x] **T23 Doc de integración con router y cliente OpenAPI.** CERRADA (2026-11-23). Un ejemplo en el README con
      react-router 7: render slot para `Link`, `activeId` + `onSelect(id)`, y las dos trampas
      operativas (todo lo portaleado tiene que caer dentro de una raíz `.kapi`; `kapiToast` y
      `kapiConfirm` son singletons de módulo, una sola `KapiToastContainer` y un solo
      `KapiDialogHost` por página). Depende de T4.
      - **HECHO.** Sección «Integrar con el router y con un cliente OpenAPI» en el README, con el
        ejemplo de react-router 7 (`render` para el `Link`, `activeId` + `onSelect` con la URL como
        fuente de verdad), las dos trampas silenciosas, y el patrón con un cliente OpenAPI usando
        `useAsyncResource` y `aria-busy` en la zona que carga (no en el indicador).
- [x] **T26 (S5) Declarar los 90 bloques que faltan en el catálogo de slots.** CERRADA el
  2026-11-28: el catálogo quedó completo en **98 componentes y 716 partes**, `PENDING_BLOCKS` vacío,
  y el gate impide que vuelva a crecer. Catorce lotes, nueve de ellos delegados.
      - **LOTE 6 (2026-11-28, `f1513e02`): `KapiTree`**, 11 partes. La lista baja de **59 a 58** y
        `publicApi.test.ts` de 567 a **569**. Se hizo este y no otro porque las tres features recién
        agregadas (`retry`, `rename`, `actions`) le sumaron clases a un bloque que NO declaraba
        partes: sin esto quedaban como deuda silenciosa.
        - **`item` y `row` son partes separadas**: el alto, el padding y el fondo viven en `row`; el
          foco y la selección se leen de `item`. Y **`toggle` (área clickeable) ≠ `chevron` (ícono)**:
          el área es más grande a propósito, para el mínimo táctil.
        - No son partes `kapi-tree__sr` (texto de lector de pantalla) ni `kapi-tree__pad` (relleno de
          la virtualización: retocarlo desalinea el scroll).
        - **Se corrigió la lista «Cubiertos hoy» del README**, que nombraba 7 componentes cuando el
          catálogo ya tenía 44: había quedado vieja sin que nada lo notara. Ahora apunta a
          `KAPI_SLOTS`, que el gate fija nombre por nombre y no puede mentir.
      - **LOTE 7 (2026-11-28, `4c5aa507`): seis de `navigation`**, `KapiAccordion`,
        `KapiCollapsiblePanel`, `KapiFilterChips`, `KapiSteps`, `KapiTabs` y `KapiWizard`. La lista
        baja de **58 a 50** y `publicApi.test.ts` de 569 a **575**.
        - **El corte del lote no fue por tamaño sino por una propiedad real**: son los bloques cuyo
          dueño es UN componente público que recibe `classNames` directo. `kapi-ctxlist` y
          `kapi-ctxrec` quedaron afuera porque los dibujan componentes internos (`CtxSlidingList`,
          `ItemView`) y cablearlos exige enhebrar `classNames` por dentro de `KapiContextPanel` y
          `KapiPanelGroup` — que ya caen en el grupo de bloques compartidos entre carpetas.
        - **`KapiWizard` declara partes distintas por orientación** (`steps`/`step` vs
          `rail`/`verticalStep`/`dot`): no es la misma barra movida, son dos dibujos.
        - **`KapiSteps` y `KapiFilterChips` no declaran `root`**: su clase raíz la arma una receta
          según orientación y tamaño. Precedente: `confirm` y `shortcutsHelp` tampoco lo tienen.
        - **El gate rechazó `kapi-accordion__title`** cuando la declaré como parte, porque ningún CSS
          del paquete la estiliza (hereda del botón). Es justo para lo que está su regla 4.
      - **LOTE 8 (2026-11-28, `4a31334d`): la barra de `KapiTable` y `KapiTableFilter`.** La lista
        baja de **50 a 47** y `publicApi.test.ts` de 575 a **576**.
        - **Las partes de la barra van a `table`, no a un bloque aparte**, porque la barra YA es su
          parte `toolbar` (`TABLE_SLOTS.toolbar = "kapi-tabletools"`).
        - **`kapi-tablefilter__col` se descubrió probándolo, no razonándolo**: quedaba declarada y el
          test de DOM la reportaba como no dibujada. La dibuja un `KapiSelect`, que tiene `data-slot`
          propio y no reenvía el de afuera. **Un elemento lleva UN solo `data-slot`.** Mismo caso que
          `kapi-barchart__slot`.
        - Por lo mismo, `kapi-tabletools__columns` y `kapi-dropdown__menu` tampoco son partes: son
          clases del mismo elemento cuya parte es `columnsMenu`, que lleva CUATRO clases de bloque.
        - `kapi-tabletools__chip` no existe suelta: el CSS sólo define `__chip--icon`, un modificador
          del chip compartido.
      - **LOTE 9 (2026-11-28, `aed40130`): quince de `inputs`**, 74 partes, **delegado** (trigger de
        escritor: límite de contexto del padre). La lista baja de **47 a 32** y `publicApi.test.ts`
        de 576 a **591**. Verificado con un spot check propio: re-corrí una de sus mutaciones
        (`taginput.item` a mano) y reproduce.
        - **`kapi-dp` quedó pendiente, único de los dieciséis**: lo dibujan cinco archivos y tres
          componentes públicos comparten el bloque a propósito (`CLAUDE.md` ya lo documenta).
        - **`input` declara `startIcon`/`endIcon` y `prefix`/`suffix` como partes separadas con la
          MISMA clase interna**: son los nombres de las props que las dibujan, y es la paridad 1 a 1
          con `leftSection`/`rightSection` de Mantine. Precedente: `splitModal.header`/`asideHeader`.
        - **Dos clases más se descubrieron probándolas**: `kapi-facets__menu` (la dibuja un
          `KapiPopover`, que no reenvía `data-*`) y `kapi-upload__progress` (un `KapiProgress` que
          pone su `slot()` DESPUÉS de `{...rest}`). Ya van tres lotes seguidos con este hallazgo:
          **conviene declarar y correr `slots.test.tsx` antes de razonar si una clase es parte.**
        - **`kapi-facets__empty` fue a `DEFERRED_ELEMENTS`, que no es lo mismo que no ser parte**: sí
          es retocable, pero sólo existe con el menú vacío, y en ese estado el `role="listbox"` queda
          sin hijos y axe falla con `aria-required-children`. Es un **defecto de accesibilidad
          preexistente de `KapiFacetedSearch`**, anotado para arreglar aparte.
      - **REVISIÓN DE `gentle-ai` SOBRE T20 (2026-11-28, arreglos en `97c676f2`).** Lentes
        readability, resilience y reliability; aprobada con siete hallazgos, ninguno bloqueante.
        **Cuatro eran defectos reales y los cuatro salían de COMBINAR features escritas por
        separado**, que es exactamente lo que un archivo de tests por feature no encuentra:
        (1) un `loadChildren` no-async que tira dejaba el nodo cargando para siempre; (2) plegar un
        nodo que falló no olvidaba el error, **y mi propio comentario decía que sí**; (3) `onReorder`
        devolvía la proyección interna y el consumidor se guardaba `loading: true` para siempre;
        (4) el `onBlur` del rename robaba el foco de vuelta y no se podía salir del árbol con Tab.
        Más un defecto que causé mecánicamente en siete archivos: insertar el alias `ClassNames` con
        un script lo metió ENTRE el JSDoc y el `Props` que documentaba. **Una línea en blanco entre
        el JSDoc y el tipo también lo desengancha, y prettier no lo arregla ni lo reporta.**
      - **SEGUNDA REVISIÓN (2026-11-28, corrección en `6654d123`). Encontró una REGRESIÓN QUE
        INTRODUJE AL ARREGLAR LA ANTERIOR**, y es el hallazgo más instructivo de los dos pases.
        Para que `onReorder` no filtrara el estado de carga cambié `moveSibling(resolved, …)` por
        `moveSibling(nodes, …)`. Eso tapó el leak y rompió otra cosa: **un hijo que vino de
        `loadChildren` existe sólo en la proyección**, así que buscado contra `nodes` no aparece,
        `moveSibling` devuelve `null` y `Alt+Flecha` sobre él no hace nada. Mi test movía un nodo
        raíz con la carga en vuelo, no un hijo ya cargado: el caso que rompí no lo cubría ninguno de
        los dos tests.
        - **La distinción que me faltaba: no todo lo que agrega la proyección es igual.** Los hijos
          cargados SÍ viajan al consumidor (son el dato que se acaba de reordenar); el `loading` NO
          (es estado del componente, y guardado en los `nodes` queda encendido para siempre). Ahora
          se busca sobre `resolved` y se entrega sin el `loading`, vía `withoutProjectedLoading`.
        - **Verificado mutando en las DOS direcciones**, que es lo que prueba que el arreglo pasa por
          el ojo de la aguja en vez de cambiar un bug por otro: volver a `nodes` pone en rojo el test
          del hijo cargado, entregar la proyección cruda pone en rojo el test del leak.
        - **El `--base-ref` del hook es el punto de rama, no el límite ya revisado**: el primer START
          intentó revisar los 16 commits juntos y murió con `lens_context_budget_exceeded`
          (73 archivos, 4019 líneas). Pasándole `--base-ref <padre> --committed-only` resolvió la
          base al árbol ya reconocido y entró en presupuesto con 52 archivos y 1397 líneas.
        - Dos detalles del protocolo que costaron un intento cada uno: el token
          `--correction-lines={{value}}` está en `submission.argument_tokens`, no en `arguments`; y
          una revisión committed-only no ve la corrección en el árbol de trabajo
          (`corrected_candidate_unavailable`): hay que commitearla y recuperar el linaje.
      - **LOTE 10 (2026-11-28, `28549a62`): los once de `display`**, 61 partes, **delegado**
        (trigger de escritor: límite de contexto del padre). La lista baja de **32 a 21** y
        `publicApi.test.ts` de 591 a **602**. Todos de dueño único, así que fue el más mecánico;
        igual salieron cinco decisiones que no lo eran.
        - **`commentComposer`, no `composer`: el nombre de componente en `data-slot` es un espacio
          de nombres único.** El bloque CSS es `kapi-composer`, pero `composer` ya es `KapiComposer`
          (familia de chat, bloque `kapi-chatcomposer`). Primera vez que el catálogo choca por
          nombre y no por clase; la clave la decide el componente, no el bloque CSS.
        - **`KapiBadge` conserva `{...rest}` ÚLTIMO, al revés de la regla general de passthrough.**
          `KapiCountdown` le pone encima su propio `slot(COUNTDOWN_SLOTS, "root")`; si el `slot()`
          del badge fuera después, pisaría ese `data-slot` y `countdown-root` quedaría sin marca.
          Es la excepción ya documentada para `KapiViewport`. **Verificado en mi spot check**: el
          elemento embebido lleva `data-slot="countdown"` y no aparece ningún `badge`.
        - **`timeline.dot` vale `kapi-tl-dot`, no `kapi-timeline__dot`**: la clase BEM no existe
          suelta en ningún CSS, sólo sus modificadores de tono, así que la regla 4 la habría
          rechazado. La que dibuja el punto es la primitiva `.kapi-tl-dot`. Caso nuevo: no es
          vestigial ni ajena, es que el BEM nunca se escribió solo.
        - **Tres partes con `null` por clase COMPARTIDA, que no es lo mismo que vestigial**:
          `stat.label` (`.kapi-ct`, que también dibujan `KapiContextPanel` y `KapiPanelParts`) y
          `timeline.text`/`date` (`.kapi-strong`/`.kapi-muted`). Declararlas como valor haría creer
          que esas primitivas son contrato de un solo componente, y la regla 3 alcanzaría a los
          otros dueños. Las partes igual quedan direccionables.
        - Una parte puede agrupar dos elementos cuando son el mismo: `fileViewer.frame` (el
          `<object>` del PDF y el `<iframe>` del texto) y `fileItem.name` (texto y botón).
        - **Mi spot check encontró que su explicación del mecanismo era imprecisa pero la decisión
          correcta.** Mis dos primeros tests miraban el elemento equivocado —`KapiCountdown` envuelve
          en `KapiTooltip`, así que `firstElementChild` es el wrapper—. Lección: al verificar un
          `data-slot` hay que apuntar al elemento por rol o selector, nunca por posición.
      - **LOTE 11 (2026-11-28, `96568ca2`): SIETE de los once de `layout`**, 48 partes,
        **delegado**. La lista baja de **21 a 14** y `publicApi.test.ts` de 602 a **609**.
        - **Paró en cuatro bloques y estuvo bien que parara: la superficie que le derivé estaba
          mal.** `ctxmenu`, `ctxitem`, `ctxpanel` y `panelgroup` se dibujan desde `navigation/` y
          `overlays/`, que no estaban autorizadas, y **un bloque no se puede sacar de
          `PENDING_BLOCKS` a medias**: la regla 1 exige que toda clase `kapi-x__*` dibujada en
          cualquier archivo esté en el catálogo o en `NOT_A_SLOT`, y mandar ahí clases que sí son
          retocables sería escribir un motivo falso. Reportó las rutas en vez de editar fuera de la
          lista, que es exactamente lo que tiene que hacer un escritor acotado.
        - **MI ERROR, y la lección es del método:** derivé la superficie con un grep del texto
          crudo, que **matchea comentarios**. De ahí salieron dos datos falsos: que
          `KapiContextSlot.tsx` dibuja `kapi-panelgroup` (lo nombra sólo dentro de un comentario, y
          el escáner del gate quita comentarios antes de barrer) y que `menuList.tsx` vive en
          `navigation/` cuando está en `overlays/`. **Para derivar una superficie hay que medir con
          los comentarios quitados y verificar que cada ruta exista en el disco.**
        - **`divider` no declara `root` por un motivo NUEVO**: no es que una receta arme la clase,
          es que tiene **dos raíces distintas** según lleve texto o no. Un `data-slot` que apareciera
          sólo en una de las dos formas contesta mal la pregunta del atributo.
        - **`notificationBell` separa `root` del `panel`** portaleado: son dos árboles del DOM y no
          se alcanzan uno desde el otro.
        - **HALLAZGO DEL CONTRATO, verificado en mi spot check: las reglas del gate no se solapan.**
          Una clase **mal escrita** en un `<x>Slots.ts` NO la caza `slots.test.tsx` —el elemento
          recibe igual la clase que diga la tabla: 90 tests en verde con el typo puesto— y la caza
          **sólo la regla 4**, que exige que cada clase del catálogo exista en algún CSS. Hay que
          correr las dos, y una mutación de clase que sólo mire el test de DOM no mide nada.
        - Se quitó un comentario **mentiroso** de `PENDING_BLOCKS` ("Los tres gráficos se convierten
          juntos"): ya estaban en el catálogo y el comentario había quedado colgado delante de otro
          bloque. Un comentario desactualizado en una lista de excepciones miente dos veces.
      - **LOTE 12 (2026-11-28, `31ff8672`): la familia de paneles de contexto**, los seis bloques
        que los dos lotes anteriores no pudieron tocar porque se entrelazan en nueve archivos de
        tres carpetas. 46 partes, el catálogo pasa de 84 a **90 componentes**, la lista baja de
        **14 a 8** y `publicApi.test.ts` de 609 a **616**. **Delegado.**
        - **EL LÍMITE DEL PRECEDENTE DEL LOTE 5, que hasta hoy se aplicaba sin matices.** Ese
          precedente (tabla propia por dueño sobre la misma clase) vale cuando **cada componente
          dibuja su propio marcado** y sólo copia la clase, como `KapiOffcanvas` y `KapiSplitModal`.
          **No vale cuando el marcado lo dibuja un solo renderer compartido.** `kapi-ctxmenu` lo
          dibuja `MenuList`/`MenuEntry` para `KapiContextMenu`, `KapiMenuButton` y los `items` de
          `KapiAccountMenu`: tres tablas le pondrían tres `data-slot` distintos al MISMO elemento,
          o sea tres selectores para pintar "los ítems de mis menús". Queda **una** tabla con el
          nombre del marcado y el **costo escrito en su cabecera**: en `KapiMenuButton` y en los
          `items` de `KapiAccountMenu` las partes se alcanzan por `[data-slot]` y por la clase, no
          por `classNames`. Es la primera entrada del catálogo con un costo declarado.
        - **Corrige otra premisa mía: `MiniNavItem` NO es interno.** Sale del barril como
          `KapiMiniNavItem` (`navigation/index.ts:80`), así que le corresponde tabla propia y no
          enhebrado. Yo lo había listado como interno. **Verificado en mi spot check.** Van dos
          lotes seguidos donde el escritor corrige el mapa que le di: la lección es que la
          superficie hay que derivarla midiendo, y el barril es parte de la medición.
        - **Patrón nuevo para enhebrar, y es mejor que el anterior:** al interno se le pasan los
          `KapiSlotAttrs` **ya resueltos**, como prop **obligatoria sin default**. Con default, un
          dueño nuevo pierde `classNames` en silencio; sin default, el compilador le reclama el
          enhebrado. Lo usó `CtxSlidingList` y conviene que sea la forma por omisión de acá en más.
        - **Siete mutaciones, cuatro de ellas de enhebrado**, una por cada cadena construida. Yo
          re-corrí la más profunda (`MenuList` deja de pasarle a `MenuEntry`) y reproduce.
        - **Scope documentado del gate, confirmado leyendo el escáner:** la regla 3 filtra `.tsx`
          (`SOURCES.filter((f) => f.endsWith(".tsx"))`), a propósito, porque `slot()` sólo funciona
          en JSX y un `.ts` que arma una clase la escribe legítimamente. Consecuencia para los
          lotes que vienen: donde la clase la produce un `*Logic.ts` —como
          `kapi-inputgroup__addon`— el test de DOM es el único guardián.
      - **LOTE 13 (2026-11-28, `bad38ab5`): los cinco de `data`**, 45 partes, **delegado**. El
        catálogo pasa a **93 componentes y 670 partes**, la lista baja de **8 a 3** y
        `publicApi.test.ts` de 616 a **619**. `kapi-evcal` son 26 partes, el bloque más grande.
        - **EL CRITERIO DE LOS COMPARTIDOS YA ES UNA PREGUNTA OPERATIVA, no un caso a caso:**
          **¿el renderer interno PUEDE recibir las partes ya resueltas del dueño?** Si sí, tabla por
          dueño (`renderCell`/`bodyCell` las reciben como prop obligatoria sin default, así que
          `table.cellCopy` y `dataTable.cellCopy` comparten clase con `data-slot` propio). Si no,
          una tabla con el nombre del marcado y el costo escrito (`kapi-tablefoot` → `pagination`).
          Esto unifica los precedentes de los lotes 5, 12 y 13 en una sola decisión.
        - Una tabla única para las celdas habría dejado `classNames` **sin puerta de entrada** y
          habría obligado a inventar una segunda prop (`cellClassNames`), un patrón que el repo no
          tiene. Ése es el costo que la pregunta operativa detecta.
        - **Corrige una tercera premisa mía: `KapiDataTable` NO tenía tabla.** Le dije que
          probablemente las partes se sumaban a la que ya existía; midió y `TABLE_SLOTS` lo importa
          sólo `KapiTable.tsx`. Lo convirtió, que es lo correcto: es público y es aditivo.
        - **AGUJERO DE TEST QUE ENCONTRÉ YO MUTANDO, y es el aporte más útil del commit.** El
          escritor memoizó `rowSlots` contra los VALORES de `classNames` y no contra el objeto —lo
          correcto, porque una app lo escribe inline y memoizar contra su identidad re-renderizaría
          todas las filas— y reportó que `KapiTable.rowMemo.test.tsx` quedaba verde. Es cierto,
          **pero no porque el test lo proteja**: muté las deps al objeto y los SEIS tests siguieron
          verdes, porque **ninguno pasa `classNames`** y con la prop en `undefined` la dependencia
          queda estable sola. Agregué el séptimo, con un host de `classNames` **inline**
          deliberadamente fuera de una prop para que nadie lo ice a una constante. Con el memo roto
          es el único de los siete que cae. **Lección de método: "el test quedó verde" no prueba que
          el test cubra el caso; sólo lo prueba mutar el código que debería hacerlo fallar.**
        - Dos datos nuevos del gate: una clase que además figura en `styles/rawHeights.ts` tiene
          cobertura DOBLE ante un typo (reglas 1 y 4); y la regla 3 sólo junta clases con `__`, así
          que una clase plana de bloque no la reclama nadie.
      - **LOTE 14 (2026-11-28, `487d034e`): LOS TRES ÚLTIMOS. `PENDING_BLOCKS` QUEDA VACÍO.**
        `kapi-tip` (2 partes), `kapi-inputgroup` (1) y `kapi-dp` (43 entre los tres públicos del
        calendario). El catálogo cierra en **98 componentes y 716 partes**; `publicApi.test.ts` en
        **624**. **Delegado.**
        - **`kapi-dp` fue tabla por dueño**, y la lección es sobre la pregunta operativa misma: **se
          resuelve mirando las PROPS del renderer interno, no su visibilidad.** `KapiCalendarGrid`
          es interno pero recibe las partes resueltas igual, así que corresponde tabla por dueño.
        - **UN AGUJERO DE REGRESIÓN EN LA REGLA 2 DEL GATE**, que salió de la mutación que pedí para
          el cierre (volver a meter un bloque ya declarado en `PENDING_BLOCKS`). La regla
          preguntaba si al bloque le quedaba alguna clase dibujada fuera del catálogo, y **una clase
          en `NOT_A_SLOT` contaba como "sin declarar"**. `kapi-dp` tiene `kapi-dp__row` ahí, así que
          se podía volver a meter el bloque **entero** en la lista —lo que **apaga la regla 1 para
          todas sus clases**— sin que nada fallara. Con la lista vacía, ésa era la única vía de
          regresión que quedaba. Arreglado: `live` excluye `NOT_A_SLOT` y `DEFERRED_ELEMENTS`.
          **Verificado por mí en las dos direcciones**: con el arreglo el gate se pone rojo, con el
          filtro viejo los 5 tests pasaban.
        - **CINCO MOTIVOS DE `NOT_A_SLOT` QUEDABAN FALSOS** al convertir `KapiTooltip`: decían que
          no podía llevar `data-slot` porque no reenvía `data-*`, y ahora lleva el suyo. Reescritos
          los cinco. **Lección general: convertir un componente que otros montan como parte propia
          puede volver falsos los motivos escritos de otras entradas, y el gate sigue verde** — los
          motivos son prosa que nada verifica, así que al convertir hay que releer las entradas que
          nombran al componente.
        - Dos datos nuevos: un enhebrado que viaja por un **contexto con campo opcional** no lo
          protege el compilador (ahí el test de DOM es el único guardián, igual que cuando la clase
          la produce un `.ts`); y borrar la prop `slots` del dueño falla en `tsc`, que es exactamente
          lo que compra el "sin default".
        - Editó un archivo fuera de su superficie (`KapiCalendarGrid.test.tsx`, +9 líneas) **y lo
          reportó**: la prop obligatoria sin default rompe el typecheck de su único call site, y el
          test del grid no estaba en la lista que le di. Aceptado. **La derivación por dibujantes no
          incluye los tests de los internos que cambian de firma.**
        tres carpetas que este documento tenía mal de arrastre: `display` **cerrado en el lote 10**,
        `layout` 11, `data` 5, `navigation` **2** (no 5: `ctxlist`, `ctxrec`), `overlays` **1**
        (no 2: `tip`), `inputs` 2 (`kapi-dp` y `kapi-inputgroup`, que no figuraba).
        - **`kapi-inputgroup` tiene UN solo elemento** (`__addon`, en `KapiInputGroup.tsx` vía
          `inputGroupAddonClasses`): es el más barato de los 32.
        - **`kapi-dp` NO está deferido por diseño, y esto corrige la conclusión del lote 9.** Lo
          dibujan `KapiCalendarGrid` (interno) y los tres públicos, con 29 elementos en el CSS. La
          salida es el **precedente exacto del lote 5**: `KapiOffcanvas` y `KapiSplitModal` reusan
          las clases `kapi-modal__*` y cada uno quedó con **tabla propia**. La condición que lo hizo
          seguro allá se cumple acá: **ninguno de los cuatro archivos emite `data-slot` ni usa
          `slot()` hoy** (medido: cero en los cuatro), así que el único costo —que un
          `[data-slot="dp-*"]` no alcance a los tres— cae sobre algo que nadie pudo haber usado, y
          `.kapi-dp__*` los sigue alcanzando. Queda como trabajo de **enhebrado** al grid interno,
          la misma forma que `actcol`/`cell`/`expandcol`/`tablefoot` de `data`.
      - **El release ya está verificado como viable** (2026-11-28): `0.28.0` responde HTTP 200 en
        npm —prueba de que `NPM_TOKEN` existe y el workflow funcionó— y `0.29.0` da 404, así que la
        versión está libre. El camino es subir la versión en `packages/ui/package.json`, pushear, y
        taggear `ui-v0.29.0`: el workflow valida que el tag coincida con el `package.json` y que la
        versión no esté publicada. `gh secret list` da 404 por la limitación conocida del PAT, no
        por el release.
        (`evcal` con 25 partes va solo; `actcol`, `cell`, `expandcol`, `tablefoot` necesitan enhebrar
        `classNames` hasta `KapiTableRow`/`tableCells`/`KapiPaginationFooter`), `navigation` 5
        (compartidos entre carpetas), `overlays` 2.
      - **La receta del lote, ya probada cuatro veces:** (1) agrupar por quién puede recibir
        `classNames` sin enhebrar, no por tamaño; (2) `<componente>Slots.ts` junto al componente;
        (3) `root` es opcional —`confirm`, `shortcutsHelp`, `steps`, `filterPill` y `tableFilter` no
        lo tienen— cuando la clase raíz la arma una receta; (4) sacar de `PENDING_BLOCKS`, sumar al
        catálogo fijado de `slotCoverage.test.ts`, al `FIXTURES` de `slots.test.tsx`, al `index.ts` y
        al conteo de `publicApi.test.ts`; (5) mutar al final: clase mal escrita, parte dibujada a
        mano sin `slot()`, parte declarada que ningún render dibuja.
        `navigation` 5 (los compartidos: `ctxitem`, `ctxlist`, `ctxpanel`, `ctxrec`, `panelgroup`),
        `overlays` 2 (`ctxmenu`, `tip`).
      **LOTE 5 HECHO (2026-11-27): los nueve bloques de `overlays`**, nueve componentes
      (`commandPalette` 13, `imageViewer` 9, `shapeSheet` 7, `confirm` 4, `viewport` 3, `loading` 3,
      `menuButton` 2, más `offcanvas` 17 y `splitModal` 15). **73 partes**, la lista baja de **68 a
      59** y `publicApi.test.ts` de 558 a **567**. Gate verde con los dos slots del lock: ui 462
      archivos y 5320 tests.
      - **`SHARED_UNCONVERTED` quedó resuelto, que era el aviso de "esto no es mecánico".**
        `KapiOffcanvas` y `KapiSplitModal` reusan las clases `kapi-modal__*` de `KapiModal`, que ya
        estaba declarado. **Cada uno quedó con tabla propia**: las partes que reusan llevan el mismo
        valor de clase bajo `data-slot="offcanvas-head"` y `data-slot="splitModal-head"`. Lo decidió
        la evidencia: **ninguno de los dos emitía `data-slot` hoy** (`rg -c 'data-slot|slot\('` da
        cero en los dos), así que el único costo —que `[data-slot="modal-title"]` no alcance a los
        tres— cae sobre algo que nadie pudo haber usado nunca, y la clase `.kapi-modal__title` sí
        los sigue alcanzando. La alternativa (que `SplitModal` dibujara con `MODAL_SLOTS`) lo habría
        hecho emitir `data-slot="modal-*"`: mentir sobre qué componente dibujó el elemento, que es
        justo la pregunta que el atributo existe para contestar.
      - **El panel lateral lleva partes propias** (`asideHeader`, `asideTitle`, `asideClose`,
        `asideBody`, `asideFooter`; `companion*` en offcanvas) y no las del cuerpo, porque
        compartiendo nombre `classNames.head` tocaría **las dos** cabeceras: el override impreciso
        que este catálogo existe para eliminar.
      - **Bug de la API pública corregido, aparecido al declararlos:** `KapiSplitModalProps`
        heredaba `classNames?: KapiModalClassNames` por su `Omit` y el componente **nunca lo
        desestructuraba**, así que el tipo aceptaba una prop que no hacía **nada** — peor que no
        tenerla: el consumidor la escribe, compila, y no pasa nada. Ahora omite `classNames` del
        heredado y declara el propio, con el motivo al lado del `Omit`.
      - **Regla NUEVA del contrato, y vive en la cabecera de `slotCatalog.ts`, no en un comentario
        suelto:** un componente compuesto puede nombrar a un componente interno como su parte
        propia, pasándole `{...slot(SLOTS, "parte", classNames)}`; para eso el interno deja **ganar**
        el `data-slot` que le llega por `rest` (`KapiViewport` lo hace, para el `stage` de
        `KapiImageViewer`). Es la excepción **deliberada** a la regla de passthrough, donde `{...rest}`
        va antes para no pisar rol, ARIA ni handlers. Queda escrito también su costo: un elemento
        tiene un único `data-slot`, así que la parte toma el nombre del contenedor y **deja de ser
        direccionable** como `viewport-root`.
      - **Dos clases sin CSS propio, tratadas distinto, y la diferencia es la regla del gate:**
        `.kapi-menubtn__chevron` queda `null` y entra a `NOT_A_SLOT`; `.kapi-splitmodal` queda `null`
        **sin** entrada, porque es el bloque y la regla 1 sólo pide las partes con
        `kapi-<bloque>__<elemento>`. Lo mismo vale para `kapi-toasts-host` del lote 4.
      - `kapi-menubtn__menu` va a `NOT_A_SLOT`: lo dibuja `MenuList`, que no reenvía `data-*`, y es
        interno y compartido por tres menús, así que hacerlo reenviar es un trabajo aparte.
      - `companionDockClasses` ahora devuelve sólo el modificador (`kapi-offc__dock` viene de la
        parte). Verificado que es **interno**: no sale por ningún barril ni figura en
        `publicApi.test.ts`, así que no es un breaking.
      **LOTE 4 HECHO (2026-11-27): los diez bloques de `feedback`**, que resultaron **SIETE
      componentes**: `fab` 12, `progress` 10, `tour` 9, `toast` 8, `unsavedBar` 4, `bulkBar` 3 y
      `offlineBanner` 3. **49 partes**, la lista baja de **78 a 68** y `publicApi.test.ts` de 551 a
      **558**. Gate verde con los dos slots: ui 462 archivos y 5311 tests.
      - **Diez bloques eran siete componentes**, y conviene saberlo antes de contar bloques como si
        fueran componentes: `KapiToastContainer` dibuja la pila (`kapi-toasts`) **y** cada aviso
        (`kapi-toast`), así que la raíz es la pila y el aviso es `item`; y los tres `kapi-fab-*` son
        el mismo `KapiFab`, que además dibuja `kapi-fab-wrap` (su raíz) y `kapi-fab-actions`, dos
        clases planas que el escáner del gate **no ve** porque no llevan `__`. Se declararon igual.
      - `progress` y `offlineBanner` llevan `root: null`, porque su clase base la arman
        `progressClasses` y `offlineBannerClasses` — el caso que `selectSlots.ts` ya había resuelto.
      - **El `querySelector` del foco inicial de `KapiFab` pasó de `.kapi-fab-panel__body` a
        `[data-slot='fab-panel-body']`, y no es cosmético:** la **regla 3** del gate prohíbe que un
        `.tsx` escriba a mano la clase de una parte declarada, porque esa copia queda sin `data-slot`
        ni `classNames`, que es justo el agujero. Verificado que `slot()` emite `data-slot` **sin
        condición**, sin rama dev/prod, así que el selector no se queda sin ancla en producción.
      - **Tres cosas que aparecieron y NO se arreglaron, a propósito** (son comportamientos de los
        componentes, no deuda del lote):
        - **`KapiFab` portalea a la primera raíz `.kapi` del documento, no a la del render actual.**
          Se vio porque con dos renders el segundo FAB dibujaba dentro del contenedor del primero.
          El lote 5 lo confirmó por otro camino y dejó el mecanismo nombrado: `usePortalRoot()` sin
          ancla llama a `resolveKapiRoot()` sin `from`, que devuelve `doc.querySelector(".kapi")`.
          Las fixtures usan un solo render con dos instancias.
        - **`KapiTour` manda `className`, `style` e `id` al popover y no a su raíz**, que es una
          inconsistencia previa frente a la convención de passthrough. Mantenida y documentada.
        - **`kapi-toasts-host` no lleva `data-slot`:** es un wrapper `display: contents` creado con
          `document.createElement`, no un elemento de React.
      **LOTE 3 HECHO (2026-11-27): los cinco gráficos**, `KapiBarChart`, `KapiLineChart`,
      `KapiScatterChart`, `KapiSparkline` y `KapiHeatmap`. La lista baja de **83 a 78** y entran
      **80 partes** (barChart 20, lineChart 22, scatterChart 18, heatmap 15, sparkline 5), contadas
      de los archivos: el reporte del agente decía 60 y era una suma mal hecha de sus propios
      números, que estaban bien. `publicApi.test.ts` pasa de 546 a 551. Gate verde **tomando los
      dos slots del lock compartido** (ver más abajo): ui 462 archivos y 5304 tests, tokens 31,
      access 50.
      - **Las 9 partes del marco compartido (`chartFrame.tsx`) se declaran una vez POR GRÁFICO**, no
        una sola vez en común, y la razón es la regla misma: el valor de una parte es la clase que
        esa parte ya tiene, y esas clases llevan el prefijo del bloque (`kapi-barchart__head`), así
        que una declaración común no podría dar el valor sin renombrar las clases y su CSS.
        Declarar no es renombrar. El cambio quedó del lado **interno**: `chartFrame` ya no recibe
        `block="kapi-barchart"` sino la tabla de slots del gráfico y sus `classNames`, y dibuja con
        `slot()`. El tipo `KapiChartBlock` se fue; no se exportaba.
      - **Hallazgo nuevo, de otra forma que la de los lotes 1 y 2: un elemento que NO PUEDE llevar
        `data-slot`.** Cuatro wrappers fueron a `NOT_A_SLOT` (`kapi-barchart__slot`,
        `kapi-linechart__dotwrap`, `kapi-scatterchart__dotwrap`, `kapi-heatmap__cellwrap`): son el
        `<span>` de `KapiTooltip`, que **no reenvía `data-*`** —sólo acepta `className`, `style` e
        `id`, que es lo que manda la convención de passthrough para componentes compuestos—. Y
        encima cargan la posición del dato en custom properties (`--kapi-chart-x`/`--kapi-chart-y`),
        así que retocarlos corre el punto en el gráfico. Las marcas visibles sí quedaron como slots
        (`bar`, `dot`, `dot`, `cell`). **Para que esos wrappers sean direccionables habría que hacer
        que `KapiTooltip` reenvíe `data-*`**, que es un cambio aparte sobre un componente que usan
        cuatro gráficos y el truncado: no se tocó.
      - Esta vez **ninguna parte quedó con valor `null`**: las 80 clases existen en algún CSS, así
        que la regla 4 del gate no destapó clases muertas. El hallazgo vino por el otro lado.
      - **El plan de los lotes que faltan, mapeado (2026-11-27).** Los 78 bloques caen en familias
        limpias, así que lo que parecía una lista interminable son 7 lotes más: `feedback` 10,
        `overlays` 9, `inputs` 13, `display` 10, `navigation` 9, `layout` + los cuatro `ctx*` 11, y
        los 8 que cruzan categorías. **Los 8 cruzados ya están auditados** y salieron más barato de
        lo que parecía, porque la pregunta útil no es de qué categoría son sino **quién define la
        regla base `.kapi-X {`** —el repo ya obliga a que los overrides vivan en el CSS del
        consumidor y `cssOwnership.test.ts` impide dos dueños—: `kapi-btn`, `kapi-tip` y
        `kapi-ctxmenu` son de la hoja **base** (`styles/kapi.css`); `kapi-slider`
        (`inputs/inputsExtra.css`), `kapi-tag` (`display/display.css`), `kapi-ac`
        (`inputs/KapiAutocomplete.css`) e `kapi-inputgroup` (`inputs/KapiInputGroup.css`) tienen
        dueño único.
        - **`kapi-step` NO es el bloque de ningún componente**, y eso lo saca de la cuenta: no
          existe `.kapi-step` en ningún CSS del paquete, sólo `.kapi-step__dot` con sus dos
          modificadores, y lo emite `KapiWizard.tsx:199`. Es un nombre de bloque huérfano dentro del
          wizard. El punto va como **parte de `wizard`** conservando su clase, y el bloque sale por
          `NOT_A_SLOT`. Renombrarlo a `.kapi-wz__dot` sería romper una clase pública por prolijidad.
        - Lo que lo habilita: **la clase de una parte no tiene que llevar el prefijo del bloque del
          componente.** El precedente ya existía y es fuerte: en `selectSlots.ts` el componente se
          llama `select` y sus partes son `kapisel__icon`, `kapisel__chip`.
        - **Si la clase raíz la arma una función de lógica pura, el catálogo declara `root: null`**
          con un comentario que dice de dónde sale la base. `kapi-inputgroup` no aparece en **ningún**
          `.tsx`: la construye `inputGroupClasses()` en `inputGroupLogic.ts`. `selectSlots.ts` ya
          resolvió ese caso así.
        - **Error de método anotado para no repetirlo:** buscar el nombre del bloque suelto matchea
          prefijos y contamina todo. `kapi-ac` trajo `kapi-accordion`, `kapi-acct` y
          `kapi-accesscard`; `kapi-step` trajo `kapi-stepper`, que sí es un componente propio
          (`KapiNumberStepper`). Para agrupar bloques hay que **anclar el selector**
          (`^\s*\.$b\s*\{`), no buscar el nombre. Es el mismo filo que ya había mordido en el
          gate de CSS muerto, una capa más arriba.
      - **Nota de entorno que afecta a todo lote futuro (2026-11-27):** la máquina es compartida con
        otras dos sesiones de Claude y hay un lock de 2 slots. `pnpm check` hay que correrlo
        tomando **los dos**, en el orden `heavy.lock` y después `heavy2.lock`, porque con un solo
        slot otro proceso pesado corre al lado y la CPU se satura: medido, 12 núcleos con load ~11
        es 90% de saturación, y en esa condición los tests sensibles al tiempo fallan **por
        timeout** (`Test timed out`), no por aserción. Un rojo así no es una regresión. Pasó de
        verdad en este lote: el gate del agente corrió con un slot al lado de un
        `jest --maxWorkers=2` ajeno con dos workers al 190% de CPU, así que se repitió la corrida en
        exclusividad antes de creerle al verde.
      **LOTE 2 HECHO (2026-11-27): la familia de chat entera**, sus 6 componentes
      (`KapiMessageBubble`, `KapiComposer`, `KapiChatDivider`, `KapiChatList`, `KapiChatThread`,
      `KapiTypingIndicator`). La lista baja de **89 a 83** y entran **32 partes**
      (el commit `8675b2f` dice 33: conté mal antes de contar). Gate 5299 + 50 +
      31 y build verdes.
      - **Y el gate volvió a enseñar, igual que en el lote 1.** La regla que exige que cada clase
        del catálogo exista en algún CSS destapó que **`.kapi-bubble__time` no aparece en ningún
        CSS del paquete**: la hora hereda su aspecto de `.kapi-bubble__meta` y esa clase es
        vestigial. Se declaró la parte con valor `null`, que es justo para eso, y la clase **se
        sigue emitiendo** por si una app la apunta (su test lo fija). O sea: la parte queda
        direccionable por `data-slot` y por `classNames` sin tocar una línea de CSS.
      - Lo de abajo es el estado anterior, preservado. Abierta por T8, que
      dejó el mecanismo y el gate pero convirtió **7 componentes**: `KapiCard`, `KapiModal`,
      `KapiTable`, `KapiSelect`, `KapiShell`, `KapiRail` y `KapiPageHeader`. Medido sobre
      `PENDING_BLOCKS` de `slotCoverage.test.ts`: **90 bloques BEM pendientes** (`kapi-ac`,
      `kapi-accesscard`, `kapi-accordion`, `kapi-acct`, `kapi-actcol`, `kapi-alert`, `kapi-tabs`,
      `kapi-tabletools`, `kapi-dp`, `kapi-evcal`, los gráficos, la familia de chat…).
      - Es **trabajo mecánico y visible**, no una promesa: la lista es explícita y el gate exige que
        lo que está en ella siga siendo cierto, así que **sólo puede encoger** — una entrada vieja
        también pone el gate en rojo. Se puede hacer por lotes y cada lote se ve en el diff.
      - **LOTE 1 HECHO (2026-11-22): `alert`, `empty`, `countdown`, `avatarGroup`.** La lista baja
        de 91 a **87** y el catálogo sube de 11 a **15** componentes. 14 partes declaradas, ninguna
        clase interna cambiada. Gate 5106 + 50 + 31 y build.
        - **Y «mecánico» resultó ser mentira a medias, en el buen sentido: el gate enseña.** Al
          declarar `avatarGroup`, la regla que exige que **cada clase del catálogo exista en algún
          CSS** destapó que `.kapi-avatargroup__more` **no aparece en ningún CSS del paquete**: el
          "+N" se distingue por el `tone="neutral"` de su avatar y esa clase no hace nada. Quedó
          declarada sin clase propia (`null`), la clase vestigial se sigue emitiendo por si alguna
          app la apunta desde afuera, y el motivo quedó escrito en `NOT_A_SLOT`.
        - La otra: el "+N" lleva **dos** clases, y la regla 3 prohíbe que un `.tsx` escriba a mano
          la clase de una parte declarada —quedaría sin `data-slot` ni `classNames`—. La de `item`
          se toma de la tabla (`AVATAR_GROUP_SLOTS.parts.item`), no literal.
        - **Convertir un bloque son ~6 puntos de contacto**, no uno: la tabla `<comp>Slots.ts`, el
          tipo `Kapi<X>ClassNames`, la prop, los `slot()` del `.tsx`, el alta en `slotCatalog.ts` y
          la baja de `PENDING_BLOCKS` — más la fixture de DOM en `slots.test.tsx`, el export del
          barril, el nombre en `publicApi.test.ts` **y el conteo del comentario de ese archivo**,
          que el gate exige actualizar en el mismo commit. Los 87 que quedan no son 87 ediciones.
      - Tres cosas que NO son mecánicas y conviene atacar aparte: `KapiOffcanvas` y `KapiSplitModal`
        reusan las clases `kapi-modal__*` y `KapiRailAccount` las del rail (están en
        `SHARED_UNCONVERTED`, así que un renombre no las rompe en silencio, pero convertirlas exige
        decidir si comparten slots o tienen los propios); `kapi-rail__more` quedó en
        `DEFERRED_ELEMENTS` porque su wrapper es `KapiMenuButton`, que **no reenvía `data-*`**; y
        `KapiDataTable` quedó sin convertir.
      - **Hueco del propio gate, reportado por T8:** sólo ve clases con forma BEM
        (`kapi*__elemento`). Un componente con partes de clase plana, como `kapi-table-shell`, queda
        protegido **sólo** cuando alguien lo declara. Vale ampliar el gate antes del lote grande, o
        por lo menos dejar la limitación escrita donde se vea.
- [x] **T27 (S4) Cablear las familias de tono en los 29 componentes que faltan.** CERRADA
      (2026-11-21). Van **18** de los 34 que aceptan `tone`: `KapiBadge`, `KapiButton`, `KapiAlert`,
      `KapiText`, `KapiTitle`, `KapiTag`, `KapiIconTile`, `KapiStat`, `KapiProgress`,
      `KapiAnnotation`, `KapiSlider`, `KapiSparkline`, `KapiAvatar`, `KapiAvatarGroup`,
      `KapiTimeline`, `KapiSegmented`, `KapiAccessCard` y `KapiNavBadge`.
      - **Lo que destrabó los últimos**: tres componentes no tienen UN tono, tienen uno **por ítem**
        (`KapiTimeline`, `KapiSegmented`, `KapiAvatarGroup`), y `useToneLook` es un hook, que no se
        puede llamar dentro de un `map`. La decisión se extrajo a una función pura (`resolveToneLook`
        en `toneFamilyLogic.ts`) y el hook pasó a envolverla; `useToneLookResolver` la expone para
        pedirla UNA vez y usarla por ítem. `KapiAvatarGroup` salió gratis: delega en `KapiAvatar`,
        que es un componente y sí puede llamar al hook.
      - **Dos trampas encontradas al hacerlo**, las dos iguales: una palabra que en ese componente
        significa otra cosa y no estaba en `RESERVED_TONE_NAMES`. `auto` en `KapiAvatar` se sumó a
        los nombres reservados (vale para toda la librería); `muted` en `KapiTimeline` se filtra en
        el propio componente (`isTimelineTone`), porque es sólo de ahí. Sin el filtro, un valor
        correcto cae al default y llena la consola de avisos.
      - **El ensanchamiento de tipos que avisaba la tarea pasó, y está en el CHANGELOG**:
        `KapiAccessCardTone`, `KapiAvatarTone` (lo usan `KapiAvatar` y los ítems de
        `KapiAvatarGroup`) y el `tone` de `KapiNavBadge`, `KapiTimelineItem` y `KapiSegmentedItem`
        ahora incluyen `KapiFamilyTone`. Rompe un `switch` exhaustivo sobre esos
        tipos en el consumidor; pasar valores no cambia.
      - **Los que NO entran, y no es trabajo pendiente**: `KapiConfirm` mapea cada tono a un ícono y
        al texto por defecto del botón (`Sí` / `Eliminar` / `Continuar`), y una familia no trae
        ninguno de los dos; un ítem de menú sólo distingue la acción destructiva (`is-danger`), que
        es semántica y no color de marca; y el `tone` de `KapiChatDivider` es un alias deprecado de
        `variant` (`day` / `unread`), que separa y no pinta. Lo fija `toneFamilies.types.test.tsx`
        con el motivo al lado, así nadie reabre esto en marzo.
      - El test de tipos que usaba `KapiNavBadge` como ejemplo de "todavía no acepta familias" se
        reemplazó: ahora prueba que los tonos por ítem SÍ las aceptan, y que los tres de arriba no.
- [x] **T24 Documentar la migración de `lucide-react`.** CERRADA (2026-11-23). **Decidido** (respuesta del usuario
      relevada por `wiki-92` el 2026-11-20): **no se amplía el rango del peer**; cada front
      actualiza `lucide-react` cuando adopte la librería. Queda sólo documentar la migración:
      el peer es `^1.57.0`, los fronts tienen 1.24.0 y 1.28.0 (mismo major, bump menor y barato) y
      caja_front 0.300.0 (otro major). El motivo de no ensanchar: aceptar dos majors de íconos en un
      peer es aceptar dos APIs de íconos en el árbol del consumidor, que es justo lo que la regla de
      cero dependencias de runtime viene a evitar.
      - **HECHO**, y al medirlo el relevamiento resultó incompleto Y la conclusión era otra.
        Medido sobre los `package.json` reales: **seis** fronts en `^1.24.0`, uno en `^1.30.0`, uno
        en `^1.21.0`, uno en **`^1.65.0`** (ya por encima del peer) y uno en `^0.300.0`. El plan
        decía «1.24.0 y 1.28.0».
      - **Y lo importante no era el bump.** Los rangos son **caret**: `^1.24.0` YA admite `1.57`,
        así que en el `package.json` no hay nada que tocar. Lo que decide es el **lockfile**. La
        doc lo dice así, con `pnpm why lucide-react` para ver qué hay de verdad en el árbol antes
        de tocar nada. El único trabajo real es el front en `0.300.0`.
- [x] **T25 Licencia explícita: MIT.** **Confirmado por el dueño directamente** (2026-11-20, en la
      conversación, después de que el asistente se negara a actuar con el mensaje de la sesión del
      wiki como única base: cambiar una licencia es un acto del dueño con efecto legal sobre
      terceros, y un mensaje de otra sesión no es su instrucción). Antes de ejecutarlo se le dijo
      qué implicaba: cualquiera puede copiar, modificar y redistribuir, incluso comercialmente; es
      **irreversible para las versiones ya publicadas** en npm; conserva la autoría y nadie más
      puede publicar bajo `@kapiuara/*`. Se le ofreció la alternativa (licencia de uso perpetua e
      irrevocable sólo para la institución, que resuelve el problema institucional sin liberar nada al
      resto) y eligió MIT igual.
      - Ejecutado en: el `LICENSE` de la raíz y el de los tres paquetes publicados (npm sólo
        incluye el del propio paquete en el tarball), más el campo `license` de los tres
        `package.json`, que pasó de `UNLICENSED` a `MIT`.
      - **El texto va en inglés a propósito.** Una traducción de MIT no tiene valor legal como
        licencia; la versión en inglés es la que reconocen npm y la OSI. Es la excepción a la regla
        de que el copy de cara al usuario va en español.
      - Lo que esto resuelve: el permiso de la institución ya no depende de una persona, que era el motivo.
        Lo que **no** cambia: el repo sigue privado en GitHub, que es una cosa distinta de la
        licencia del paquete.

- [x] **T14 (D3) El codemod.** Commit `d6f65f0`, mergeado en `830df21`. **Dos defectos corregidos
      el 2026-11-21 tras el piloto de T13** (ver L9): (a) un miembro huérfano de una familia no
      impedía que la raíz del mismo archivo migrara sola, y (b) un componente propio en el lugar de
      un miembro migraba la familia aunque ese componente emitiera el miembro desde otro archivo.
      Los dos producían código que COMPILA y revienta al renderizar, con 0 errores reportados. `pnpm migrate-mantine`, lógica pura en
      `scripts/migrateMantine.mjs` + `migrateMantine.test.mjs`, molde de `renameBrand.mjs`. Traduce
      el mapeo verificado en D3 y **reporta** lo que no puede traducir con archivo, línea y
      sugerencia. Va **antes** del piloto: sin esto T13 mide el costo de migrar a mano, que no es el
      costo que vamos a pagar. Ruta: **delegada**.
- [~] **T13 (S1 S3) Piloto medido sobre `portal`.** EN CURSO, con la medición hecha y publicada
      abajo. El usuario eligió `portal` el 2026-11-21 («nada es mío hacelo vos … hace piloto de
      portal a ver y comparemos»). Rama `feat/piloto-kapiuara` en `portal`.

      **El front.** `portal/frontend`: 172 archivos, 16.477 líneas, **JavaScript sin TypeScript**,
      React 19.3, Vite 8.3, 51 archivos de test / 354 tests (verdes antes de empezar). Mantine 9.7
      (core, dates, form, hooks, modals, notifications) + `lucide-react`.

      **La superficie a migrar, medida.** 51 identificadores de `@mantine/core` y **914 call sites en
      73 archivos** (patrón `<Name\b`, el que el CLAUDE.md exige porque `<Name[ />]` pierde el JSX
      multilínea). Los seis bloques grandes: `Table.*` 271, `Text` 93, `Button` 67, `Group` 66,
      `TextInput` 61, `Stack` 60.

      **Lo que hace el codemod hoy: 81 de 914 (8,9%)**, 33 archivos, 63 avisos, y la suite de
      `portal` queda en 354/354 — o sea behavior-preserving, verificado corriéndola.

      **Y el techo real es 272 de 914 (29,8%), condicionado por UNA prop.** `verticalSpacing`
      aparece 15 veces y, por la regla de atomicidad (la familia `Table` se migra entera o no se
      migra), aborta 15 familias enteras. Medido sacándola de una copia: el codemod salta de 81 a
      **272 elementos traducidos**. Una sola prop sin equivalente condiciona **191 call sites**.
      `portal` usa sólo tres props de `<Table>`: `verticalSpacing` (15), `highlightOnHover` (14) y
      `striped` (5); las dos últimas ya tienen equivalente. Y los valores de `verticalSpacing` son
      `"sm"` (14) y `"xs"` (1), o sea una densidad. **Es una decisión de diseño con 191 call
      sites colgando, no un bug del codemod.**

      > **CORRECCIÓN (2026-11-29), y cambia la decisión.** Arriba decía que eso «en Kapi es una
      > decisión de raíz (`density`), no una prop por tabla». **Las dos mitades son falsas.**
      > Medido en el código:
      >
      > - **La densidad de raíz no llegaría tampoco.** Su JSDoc dice que mueve «los tres tamaños de
      >   control (`--kapi-ctl-h-sm`, `--kapi-ctl-h` y `--kapi-ctl-h-lg`)», y `tokens.css:411`
      >   confirma que `data-density` sólo redefine esos tres. **No toca las filas de una tabla.**
      > - **El padding de fila no es un token: está fijo**, `padding: 13px var(--kapi-space-9)` en
      >   `KapiTable.css:20`.
      > - **`KapiTable` SÍ tiene una prop `density`, pero es otro eje**: `"default" | "card"`, un
      >   look de listado con filas *blandas y espaciadas*, y el JSDoc de `KapiSheet` aclara que «no
      >   es la densidad» de la raíz. Va en la dirección contraria a `verticalSpacing`.
      >
      > O sea que **Kapi no modela el espaciado de fila en ningún nivel**, ni de raíz ni por tabla.
      > La decisión no es «por tabla o de raíz»: es si el sistema incorpora ese eje.

      **RESUELTO el 2026-11-29. El sistema incorpora el eje, de raíz.** Commits `887c3d01` (el
      token) y `b1bb9210` (el codemod).

      - **`--kapi-row-y`: 10 / 13 / 16 px** por densidad, y la celda de `.kapi-table2` lo lee en
        vez del `13px` clavado. **El default no se mueve**, así que no cambia una sola baseline de
        quien no pida densidad: 454/454 visuales en verde.
      - **La decisión es de la app, no de cada tabla**, que es la diferencia con Mantine: se pide
        una vez en la raíz y la toman todas las tablas. Un override por tabla era la otra opción y
        se descartó: devuelve la decisión a los 15 lugares de los que el design system la sacó.
      - **El codemod descarta `verticalSpacing` AVISANDO** en vez de abortar la familia. Eso
        **desbloquea los 191 call sites**. El aviso dice que pase `density` a `KapiRoot`; un drop
        silencioso dejaría la tabla con otra densidad sin que nadie se entere.
      - `horizontalSpacing` **sigue bloqueando**: ese eje no tiene token. Su mensaje viejo decía que
        «la única densidad alternativa es `density="card"`», que ya era falso, y quedó corregido.

      **Dos cosas que el repo ya tenía y que hicieron el trabajo:**

      1. **`densityScale.test.mjs` exigía que un token del bloque de densidad lo lea alguien** —su
         comentario decía que «un token más acá sin que los controles lo lean dejaría una UI a medio
         densificar»—. Agregar `--kapi-row-y` lo puso en rojo solo, que era el RED correcto.
      2. **El techo de bytes del CSS base.** Subirlo está declarado como una decisión, no como un
         trámite. Se subió 100 bytes con el motivo escrito: no es un estilo nuevo, es una regla de
         la base que pasa a leer un token, y esa regla vive ahí por necesidad.

      **Y un filo del método que volví a comer**: restaurar con `git checkout <archivo>` después de
      mutar un CSS revierte el archivo **entero** y se lleva puesto el trabajo sin commitear. Pasó
      con `tokens.css` y `kapi.css` a la vez. El repo ya lo tenía anotado en T3. Se restaura con el
      inverso puntual o con una copia previa, nunca con `checkout`.

      **El piloto encontró DOS defectos del codemod, los dos arreglados** (ver T14 y el log L9).
      Ninguno salía de leer el código: salieron de correr la suite de `portal`, que pasó de 354
      verdes a 4 rotos con el codemod original, con 0 errores reportados.

      **Costos de adopción que no son call sites, y que nadie había contado:**

      1. **`lucide-react` forzado de 1.55.0 a 1.77.0.** `@kapiuara/ui@0.16.0` pide
         `lucide-react ^1.57.0` como peer y `portal` tenía 1.55.0, así que adoptar la librería
         arrastra 22 minors de un paquete de 1.600 íconos. Es lo que T24 tiene que documentar.
      2. **`minimumReleaseAge` bloquea nuestra propia release por 24 h.** Con pnpm 12 y la política
         puesta, `@kapiuara/ui@0.16.0` (publicada hacía 1008 min) no se instala sin una exención de
         scope. O sea: **cada front que adopte la librería necesita su `pnpm-workspace.yaml` con
         `minimumReleaseAgeExclude: ["@kapiuara/*"]`**, o esperar un día por cada versión. Ya pasó
         en `gestion-v2` y volvió a pasar acá: es parte del costo, no un accidente.
      3. **`portal/frontend` no declaraba `packageManager`**, así que nada obligaba pnpm 12 (el del
         PATH es 11.1.2). Declarado en el piloto.
      4. `portal` tenía ya 2 errores de lint en `public/tema-inicial.js`, ajenos al piloto.

      **EL HALLAZGO QUE REENCUADRA EL PLAN: la cobertura de componentes NO es el problema.** Tras
      el codemod quedan **833 call sites** (914 menos las 81 que migró; verificado contando sobre
      `HEAD~1` y `HEAD`). Clasificadas una por una contra los 488 exports de la librería:

      | | call sites | |
      |---|---|---|
      | equivalente **directo** | **804** | **96,5%** |
      | equivalente **parcial** | 17 | 2,0% |
      | **sin** equivalente | 12 | 1,4% |

      Las 29 que no son uno a uno están en siete componentes, y el detalle está en T10. Esto
      confirma con números lo que L1 había dicho de palabra: **el obstáculo no es la cobertura, es
      el volumen de traducción.** 804 call sites que el codemod no automatiza y que la librería sí
      sabe dibujar.

      **Y lo que SÍ bloquea una pantalla real.** `Aplicaciones.jsx` (39 call sites, con test, sin
      `@mantine/form`) fue el candidato para medir el costo a mano, y **no se puede migrar uno a
      uno**: necesita `Collapse` (1) y `Stepper` (3). O sea que 4 call sites de 39 obligan a sumar
      dos componentes o a rediseñar la pantalla. Esa es la forma real del costo: no un porcentaje
      parejo, sino un puñado de huecos que caen justo en pantallas enteras. Medir el costo por call
      site a mano queda pendiente y hay que hacerlo en una pantalla que mapee entera.

      **Validación cruzada de la guarda nueva:** `Aplicaciones.jsx` dibuja sus filas con
      `<FilasEsqueleto/>`, que es exactamente el patrón que la guarda del defecto (b) bloquea. Su
      familia `<Table>` queda sin migrar, y eso es lo correcto.

      ### Y recién al MIRARLO en un navegador apareció lo importante

      Hasta acá todo estaba medido contando código. Se levantó el front en `localhost:5173` y se
      abrió Chrome (`channel: chrome`, 1366×800) sobre las rutas públicas, que son las que tienen
      contenido migrado sin pedir sesión. Tres estados, cada uno medido con píxeles y con estilos
      computados, no a ojo.

      1. **Como lo dejó el codemod, los 81 elementos migrados NO TENÍAN CSS.** Nadie importa
         `@kapiuara/ui/styles.css` y no hay raíz `.kapi`, así que `hojaKapi: false` y
         `raizKapi: false`. **Y la página se veía perfecta**, porque `KapiText` dibuja un `<p>`
         pelado que hereda la tipografía del host. La migración era invisible, los 354 tests
         verdes, y nada lo marcaba. Un consumidor podría dar por migrada una pantalla que no está
         usando una sola línea del design system.
      2. **Importar el CSS no le hace NADA al host.** Medido con PIL contra la captura anterior:
         **0 píxeles** de diferencia en dos pantallas y 18 con delta 2 en la tercera (antialiasing,
         por el propio criterio del repo). Valida empíricamente la decisión de no usar `@layer`: el
         CSS de la librería convive con el de Mantine sin sangrar.
      3. **`KapiRoot` es lo que hace que los tokens existan**, porque viven bajo `.kapi`. Recién
         ahí el párrafo migrado pasó de `16px / rgb(14,27,44)` (heredado) a `14px / rgb(95,92,126)`.
         Y **no se come el layout**: `kapi--embed` devuelve `display:block; width:auto; height:auto;
         overflow:visible`, así que el cambio quedó acotado al bbox de la tarjeta (8,76% de píxeles
         en una pantalla, 7,08% en la otra, 0% donde no hay nada migrado).

      ### EL DEFECTO: dos sistemas de tema sin puente, y falla WCAG

      | | claro | oscuro |
      |---|---|---|
      | `data-mantine-color-scheme` | light | **dark** |
      | `data-theme` de la raíz `.kapi` | light | **light** ← no sigue |
      | color del texto migrado | `rgb(95,92,126)` | **`rgb(95,92,126)`** ← no cambia |

      El host se va a oscuro y la librería se queda en claro. Medido sobre el fondo real del host:

      ```
      texto migrado sobre fondo claro  del host:   5,71:1   PASA
      texto migrado sobre fondo oscuro del host:   2,87:1   FALLA (WCAG AA = 4,5)
         (la tinta propia del host en oscuro da   15,58:1)
      ```

      **Es una regresión de accesibilidad causada por migrar, y ningún gate la ve:** los tests del
      front corren en jsdom, que no aplica CSS; `visual/a11y.spec.ts` corre sobre el demo de la
      librería; y `themeContrastLogic.test.ts` mide los tokens de Kapi contra las superficies de
      Kapi. **Nadie mide texto de Kapi sobre el fondo de una app host**, que es exactamente la
      situación de los once fronts.

      La causa es precisa: **`KapiRoot` no acepta una prop de tema.** Decide solo con
      `localStorage` (`kapi:theme`) y `prefers-color-scheme`, y la única vía para imponérselo es
      `setTheme` desde adentro del árbol. En el piloto se escribió `PuenteDeTemaKapi`, que mira
      `useComputedColorScheme()` de Mantine y llama a `setTheme`: **2,87:1 → 7,00:1**. Es un paso
      de adopción obligatorio que no está documentado en ningún lado. Abre T28.

## RELEASE CERRADO — `@kapiuara/ui@0.16.0` publicada y verificada (2026-11-20)

La secuencia de cierre autorizada se ejecutó completa. Estado: **publicada en npm, verificada contra
el registro**.

| paso | evidencia |
|---|---|
Gate completo | `EXIT=0` — tokens 31, access 50, ui 411 archivos / 4690 tests |
Suite visual | **438 verdes** en la imagen fijada (a11y, contraste y WCAG incluidos) |
Control sobre `main` | 418 verdes en un worktree limpio, para separar lo propio de lo preexistente |
PR | [#184](https://github.com/kapiuara/kapiuara/pull/184), etiquetado `size:exception` |
CI del PR | verde, **los dos jobs**, `visual` incluido |
Merge | squash → `877fddc` en `main` |
Árbol verificado | `b6e030e`, **idéntico byte a byte** al que aprobó el CI |
Tag | `ui-v0.16.0` sobre ese commit |
Release | workflow verde, job `publish` success |
Registro | `0.16.0`, `license: MIT`, `latest` = 0.16.0, **cero deps de runtime** |
Tarball publicado | 725 archivos: **0 sourcemaps, 0 `src/`**, 339 `.d.ts` |

**Historia por tarea preservada en el tag `odd/libreria-reemplaza-los-fronts`.** El repo usa squash
(convención), pero este doc registra el hash de cada tarea como evidencia: sin ese tag, los 38
commits quedaban inalcanzables al borrar la rama y el rastro apuntaría a la nada. Verificado que
`release.yml` sólo escucha `ui-v*`/`tokens-v*`/`access-v*`, así que no dispara nada.

### Los cuatro defectos que encontró correr los gates de verdad

Ninguno salió de leer código: los cuatro salieron de correr la suite visual y el CI.

1. **WCAG 2.5.8 en el calendario de eventos** (`2bc45d3`). El chip de continuación y el «+N más» son
   botones de 17px. Pasaban **por 1,2px** y el crecimiento de otra ruta los empujó. El piso de 24px
   **no deriva de `--kapi-ctl-h*` a propósito**: si derivara, `density="compact"` lo bajaría de 24 y
   rompería el criterio justo donde el espacio ya es escaso. Categoría nueva `wcag-target` en
   `rawHeights.ts`. **La densidad y la accesibilidad se tocan en un punto que no era obvio.**
2. **Contraste en dos vistas del demo** (`918fc0b`). Una traía un ejemplo inaccesible, que en un demo
   que enseña a personalizar es peor que un bug. Y destapó un error conceptual: `background` con un
   color **propio** (fijo) y `color` con `var(--kapi-card)` (**cambia con el tema**) funciona en claro
   y falla en oscuro. Revisado todo el repo: la única otra ocurrencia (`kapi.css:2936`) **es
   correcta**, porque `ink`/`card` es un par invertido. El bug no es usar un token del tema para el
   texto; es MEZCLAR uno propio fijo con uno del tema.
3. **Una carrera en el propio gate** (`18509ed`). `openRoute` usaba `locator(".kapi")` sin acotar, que
   resuelve a 3 elementos en las rutas que embeben un segundo root. Pasaba o fallaba según si el
   chunk diferido venía de caché: apareció en la tercera corrida, en una ruta que había pasado en las
   dos anteriores. Un fallo que cambia de ruta te hace dudar del código cuando el problema está en el
   medidor.
4. **El LICENSE de los tres paquetes no nombraba su paquete** (`d9b079b`). Bug del pase a MIT: el
   texto canónico reemplazó al propietario y se llevó esa línea. **Los tres lo tenían; sólo uno lo
   gritó**, porque la regla vivía únicamente en el gate de `access`. Un gate que vive en un paquete de
   tres cubre un tercio.

### Pendientes que dejó este cierre

- **`@kapiuara/tokens` está publicado y no tiene `check:package`.** Los otros dos sí. Se publica sin
  validar resolución de tipos, entradas del `exports` ni tamaños. No se metió en el PR del release
  para no ampliar un diff que ya pedía excepción.
- **`pnpm check` local NO es el CI.** El CI corre además `build`, los dos `check:package` y
  `build:demo`. Correr sólo el gate antes de un release deja cuatro pasos sin mirar — fue exactamente
  así que el LICENSE llegó a `main`.
- **Nada ata las tareas tildadas de este documento a los commits de la rama.** El merge de la
  0.16.0 duplicó T5 y T6 y dejó T7 y T14 sin tildar, y los cuatro gates pasaron: ninguno lee
  `odd/tasks/*.md`. Un gate posible y chico: por cada tarea `[x]`, que el commit que nombra exista;
  por cada tarea que nombra una sección del CHANGELOG, que esté tildada. Ver L8.
- El mensaje del tag `ui-v0.16.0` perdió la palabra «visual» (backtick comido por bash con `-m`). No
  se arregló a propósito: forzar el tag re-dispararía el release en carrera consigo mismo.

## Entrega

Presupuesto: esto excede holgadamente las ~400 líneas de un PR. Estrategia elegida originalmente:
**`feature-branch-chain`** — un PR por tarea contra esta rama, y esta rama contra `main` al final.
T1, T3, T4 y T5 son breaking-adjacent (suman superficie pública), así que **cada uno va con su
línea en `src/publicApi.test.ts` y su entrada en el CHANGELOG, en el mismo commit**, como exige
`CLAUDE.md`.

### Revisión de la estrategia: un PR con `size:exception` (2026-11-20)

Medido: **9244 inserciones en 133 archivos, 26 commits**, o sea **23 veces** el presupuesto. La
cadena por tarea era lo correcto mientras hubiera un revisor; **el dueño delegó la revisión
explícitamente y se fue** ("te dej o a cargo hasta que termines todo full… te doy permiso total"),
así que partirlo en ~10 PRs que nadie va a mirar es puro costo: 10 corridas de CI con su job
`visual` de Docker, 10 merges en orden, y cero foco de revisión ganado, porque no hay revisor.

Decisión: **un PR contra `main` con `size:exception`**, y el cuerpo del PR organizado **por tarea**,
cada una nombrando su commit. Los commits ya son unidades de trabajo limpias, así que si el dueño
quiere la cadena después, se arma sin rehacer nada. Lo que NO se hace para achicar el número: nada
de borrar comentarios, tests ni docs — el presupuesto manda cómo se **rebana** el trabajo, nunca
cómo se escribe.

### Plan de cierre autorizado (el dueño delegó y se fue)

Autorización recibida: terminar todo y **publicar a producción**. Orden, y por qué ese orden:

1. Cerrar T7 y T14, mergear, **gate completo corrido SOLO** (ver el gotcha de los timeouts).
2. **Regenerar las baselines visuales dentro de Docker.** Obligatorio y bloqueante: hay **5 rutas
   nuevas** en el catálogo (`fundamentos/texto`, `fundamentos/familias-tono`, `data/tabla-totales`,
   `estructura/personalizar-partes`, `estructura/grilla-columnas`), así que sin esto el job `visual`
   del CI queda **rojo** y no se mergea nada. Corre sólo, sin agentes: bajo carga `captureContent`
   puede agrandar el viewport y un `--update` en ese estado **escribe una baseline equivocada**.
3. Subir la versión de `@kapiuara/ui` en un **commit propio** (`chore(ui): preparar … para
   publicar`), como exige la convención, para que git y el registro no divergen.
4. PR a `main`, esperar el CI **incluido el job `visual`**, y mergear.
5. Taggear **ese commit de `main`** (`ui-vX.Y.Z`) y empujar el tag. El workflow publica con el
   secret `NPM_TOKEN` del repo. **No se usa ningún token pegado en el chat**: `git push` autentica
   con el `credential.helper = store` que ya está configurado, y npm lo escribe Actions, no esta
   sesión. Un token en una línea de comando queda en el historial y en la lista de procesos.
6. Verificar la publicación leyendo `https://registry.npmjs.org/@kapiuara/ui/<version>` o el
   packument abreviado — **nunca `npm view`**, que sale cacheado de la CDN. Un 404 al rato de
   publicar es propagación: esperar y releer, **nunca republicar**.
7. Seguir con las tareas que queden, en tandas, repitiendo el ciclo.

## Lo que queda bloqueado por una decisión tuya

1. ~~**Propiedad y licencia.**~~ **RESUELTO: MIT**, confirmado por el dueño el 2026-11-20 y
   ejecutado (ver T25). El permiso de la institución ya no depende de una persona.
2. **T11 — formularios.** ¿Helper de puente propio, o `react-hook-form` como ruta oficial y las
   147 llamadas se reescriben?
3. ~~**El piloto de T13.**~~ **RESUELTO: `portal`**, elegido por el usuario el 2026-11-21. En
   curso en la rama `feat/piloto-kapiuara` de `portal`; la medición está en T13.
4. **caja_front.** Está fuera de alcance hasta que suba a React 19. Confirmar que se acepta.

## Log

- L1 (2026-11-20) Auditoría de los 11 fronts con seis análisis en paralelo. Veredicto: ningún front
  es reemplazable hoy, y el motivo no es la cobertura de componentes sino el choque de modelo de
  autoría. Los números están en la tabla de arriba.
- L2 (2026-11-20) Corrección de una afirmación previa mía sobre los estilos inline de las
  primitivas: es **más angosto** de lo que había dicho. Sin props pasadas no hay estilo inline y el
  default de clase (`.kapi-gridx`, especificidad 0,2,0) sí se puede pisar por CSS. Y `KapiGrid` con
  `responsive` + `cols` NO escribe `gridTemplateColumns`: escribe `--kapi-grid-cols` y
  `--kapi-grid-cols-md` como custom properties y deja que las clases las usen
  (`layoutPrimitives.ts:115-125`). El problema aparece sólo al pasar `gap`/`align`/`justify`/`cols`
  explícitos. Esa misma técnica es la que T3 tiene que usar.
- L3 (2026-11-20) Verificado a mano, no delegado: `deriveTheme` emite `--kapi-primary` en el loop de
  `COLOR_KEYS` (`themeDeriveLogic.ts:236-240`, con `COLOR_KEYS` derivado de `BASE_COLORS.light` en
  `:168`) y `themeRootStyle` lo devuelve dentro del objeto de estilo inline
  (`useKapiTheme.ts:191-194`). Por eso el consejo del README sobre el tema oscuro no puede funcionar
  con `brandTheme`. Es T2.
- L4 (2026-11-20) Decisión D1 (sin style props) y D2 (el gate caza los tokens con nombre) tomadas
  por el asistente ante "de la forma que mejor te parezca", con el costo escrito arriba.
- L5 (2026-11-20) **D1 revisada y D3 creada.** El usuario pidió "escalable, cómodo … y más fácil
  agregar cambios o migración y mantenerlo automatizado". El planteo original del asistente —API
  limpio **o** migración fácil— era una disyuntiva falsa: faltaba automatizar. El codemod (T14) es
  la tercera pata, y tiene precedente en el repo (`renameBrand.mjs`). `KapiBox` además gana relleno
  por prop: una caja que no se puede rellenar no es una caja.
- L6 (2026-11-20) Pedido de la sesión `wiki-92` (proyecto Wiki): se le respondió la partición
  a/b/c de sus 14 ítems. Tres huecos de la librería que salieron de ahí y **no estaban en este
  plan**: (a) **no hay scrollspy** en ningún lugar de `src`, así que el TOC "En esta página" no se
  puede hacer; (b) **`KapiPhotoView` no hace pan, pinch ni galería** —verificado, cero matches de
  `pinch`/`drag`/`pan` en el módulo: es un thumbnail que viaja a un visor portaleado con cuatro
  estados, y `useWheelZoom` es sólo rueda—; (c) **no hay visor de diff**. Se les propuso el API de
  `KapiToc`, `KapiViewport` (un motor para visor de imágenes y de diagramas, no dos), `KapiCodeBlock`
  (con el resaltado inyectado por `render`, porque la regla de cero deps no admite un highlighter),
  `KapiDiff` y `KapiHighlight`. Decidir si entran a este backlog o se arman en la app y se promueven
  después de usarse una vez.
- L10 (2026-11-21) **La revisión le encontró dos bugs al arreglo del defecto (b), y el patrón se
  repite: un contrato escrito y no probado.** La primera guarda preguntaba «¿hay ALGÚN miembro
  visible en esta expresión?» y, si lo había, dejaba pasar la expresión entera. Verificado
  corriéndolo: `{cargando ? <FilasEsqueleto/> : filas.map((x) => <Table.Tr/>)}` —el patrón de carga
  más común— **MIGRABA**, con el componente opaco adentro, o sea exactamente el crash que la guarda
  venía a cerrar. Un wrapper de fila dentro de un `.map` se escapaba igual.

  La pregunta correcta no es si hay un miembro, es si **todo lo que la expresión puede ENTREGAR al
  slot se puede verificar**: las dos ramas de un ternario, el cuerpo del callback de un `.map`, los
  elementos de un array, el lado derecho de un `&&`. Eso además unificó los dos caminos, que
  trataban distinto al mismo contenido seguro.

  Y bloqueaba de más, que en un codemod cuesta tanto como el defecto: un `<tr>` nativo dentro de un
  `.map` se frenaba aunque como hijo directo pasara, y `slot: true` estaba puesto en el `Row` de
  reactstrap **por simetría, sin motivo** — la guarda existe porque `Table.Tr` de Mantine lee un
  contexto de React, y `Col` no lee contexto de nadie.

  **Es la tercera vez en esta sesión que el mismo error se repite**: un comentario afirma un
  contrato («exactamente siete», «la familia se migra entera», «hay un miembro visible así que es
  seguro») y ningún test lo prueba. Las tres veces lo encontró una mirada de afuera, no la relectura
  propia. Si algo de esta sesión merece quedar como regla: **un contrato que se escribe en un
  comentario se prueba en el mismo commit, o no se escribe.**
- L9 (2026-11-21) **El piloto de `portal` encontró dos defectos del codemod, y ninguno salía de
  leer código.** La suite de `portal` estaba en 354/354; con el codemod original quedó en 4 rotos,
  todos con el mismo síntoma de runtime —«Table component was not found in the tree»— y el codemod
  informando **0 errores**.
  - **(a) El huérfano no envenenaba a su raíz.** En el paso 3, un miembro sin raíz léxica se llevaba
    su bloqueo y hacía `continue` ANTES de entrar a `groupMembers`, así que la raíz del mismo archivo
    se evaluaba sin saber que existía y migraba sola. El caso real es un helper con
    `<Table><Table.Tbody>{filas}</Table.Tbody></Table>` y las `filas` armadas en una expresión
    hermana. Un huérfano no se puede atribuir a una raíz —viaja por props—, así que ahora envenena
    todas las raíces de su familia en el archivo.
  - **(b) Un componente propio en el lugar de un miembro.** `<Table><Table.Tbody><FilasEsqueleto/>`
    migró entera y **con razón según todo lo que el codemod podía ver**: la familia estaba completa y
    limpia. Pero `FilasEsqueleto` vive en otro archivo y emite `Table.Tr` de Mantine. Un codemod por
    archivo no puede saber qué emite un componente opaco. La guarda nueva es angosta a propósito,
    porque la ancha es peor que el defecto: bloquea sólo un COMPONENTE (mayúscula) en un slot donde
    va un miembro; un componente dentro de una celda es contenido y no bloquea, un elemento nativo
    (`<tr>`) tampoco, y `{rows.map((x) => <Table.Tr/>)}` sigue migrando porque los miembros se ven.
    Esos tres límites tienen test propio: sin ellos el arreglo deja de migrar las tablas de verdad.
  - **La lección.** El codemod tenía 67 tests y ninguno cubría «la raíz y un huérfano en el mismo
    archivo» ni «un componente en el slot de un miembro». Las dos formas son lo que escribe el código
    real y ninguna estaba en el laboratorio. Correr el codemod contra un front de verdad fue más
    informativo que los 67 tests, que es exactamente lo que T13 existía para averiguar.
  - Costo de los arreglos: el codemod pasó de traducir 90 elementos (4 tests rotos) a **81** (354/354
    verdes). Nueve traducciones menos, a cambio de que lo que traduce ande.
- L8 (2026-11-21) **El merge de la 0.16.0 también dañó este documento, y nada lo frenaba.** Mismo
  modo de fallo que el marcador de conflicto del CHANGELOG y mismo merge: **T5 y T6 quedaban dos
  veces** —una `[x]` con su commit y otra `[ ]` con el texto de planificación original— y **T7
  (densidad) y T14 (codemod) seguían sin tildar aunque se publicaron en la 0.16.0** (`e782759` y
  `d6f65f0`, los dos con su sección en el CHANGELOG). O sea que el documento decía 10 tareas
  cerradas de 30 cuando son 12 de 28. Un doc que es la especificación que lee la sesión siguiente
  no puede quedar fuera del gate: **no hay nada que compare las tareas tildadas contra los commits
  de la rama**, y por eso esto sobrevivió al cierre del release. Corregido a mano; el gate que lo
  cace queda como pendiente, abajo.
- L7 (2026-11-20) **Corrección de L6 y de lo que se le dijo a la wiki.** Se le afirmó que el
  contraste "sólo se valida en Docker". Es verdad para el camino de axe/jsdom
  (`src/test/axe.ts` desactiva `color-contrast` porque jsdom no resuelve colores computados) pero
  **incompleto, y por lo tanto engañoso**: ya existe un gate de contraste de lógica pura en
  `pnpm check`. `checkThemeContrast` está implementado en `src/hooks/themeContrastLogic.ts`,
  **exportado en el barril público** (`src/hooks/index.ts:211-212`, junto con `contrastRatio`), y
  `themeContrastLogic.test.ts` lo corre sobre los tokens REALES (`tokens` y `tokensDark` de
  `@kapiuara/tokens`) en los dos temas, falla por debajo de 4.5:1, mide la tinta sobre el **tinte**
  y no sólo sobre el color sólido, acepta umbral propio y tiene una prueba anti-vacuidad para
  tokens ausentes. Y el job `visual` de `ci.yml` (que incluye `a11y.spec.ts`) **no tiene
  `continue-on-error`**: ya es obligatorio. O sea: de las cuatro propuestas de contraste de la
  wiki, **(a), (b) y (c) ya estaban hechas**; la única real es (d), el consejo falso del README,
  que es T2. Lo que el gate de tokens NO cubre es un color hardcodeado en el CSS de un componente
  ni el resultado renderizado: eso es lo que agrega `a11y.spec.ts`.

- L11 (2026-11-22) **Se partió el commit de las cinco piezas y la revisión encontró lo que la
  mutación no.** El commit `ddce72c` tenía 2.368 líneas y el proveedor de revisión lo rechazaba
  como terminal (`lens_context_budget_exceeded`): el Myers de `KapiDiff`, el único algoritmo denso
  escrito a mano del lote, iba a entrar a `main` sin mirada externa. Quedó partido en **seis
  commits** —uno por componente con sus tests, su barrel, su línea del README y sus gates, más uno
  de integración con el demo y las baselines—, con el árbol final **byte-idéntico** al original.
  Con `KapiDiff` solo (791 líneas) la revisión entra: **15 hallazgos**, seis defectos reales
  (detalle en T19) arreglados en `1c285dd`, `9fa165d`, `98047a1`, `6e2e85c`, `e0f75a7` y `2930f54`.
  El primer test del techo que se escribió **era vacuo** —con dos textos sin nada en común el diff
  mínimo ya es el trivial— y lo dijo un mutante, no una lectura.
  **Y dos gates del CI estaban en rojo hacía días sin que nadie lo viera**, porque las Actions
  están sin cuota desde el 21/11 (todas las corridas de todas las ramas, `main` incluida, mueren
  en 3 s sin asignar runner) y `check:package` **no** está en `pnpm check`: el techo de bytes gzip
  pasado por las cinco piezas (`ba56cbf`, medido en tres puntos: los arreglos del Myers suman cero)
  y `@kapiuara/ui/logic` sin resolver con `moduleResolution: node` (`ceb2137`, `attw` daba
  `node10 💀`; lo arregla `typesVersions`). El modo de falla es el mismo que motivó el sello de las
  baselines: **un gate que sólo corre en un lugar deja de correr cuando ese lugar se apaga.**
  Mergeado: #197 en `8478d6c` y #198 en `223fea7`, con `pnpm check` 5078, visual 444, build,
  `check:package` sobre el tarball y `build:demo` corridos **a mano**, porque el CI no puede.
- L12 (2026-11-22) **Auditar antes de implementar ahorró seis de siete componentes.** (Esta
  entrada nació como `L9` y chocó: el log tenía `L8` y `L9` duplicadas, una por el merge dañado de
  L8 y otra por mí, las dos por el mismo gesto de agregar al final sin mirar. Las del 2026-11-22
  se renumeraron a `L11` y `L12`. Nada verifica la numeración de un log a mano, igual que nada
  verifica un checkbox.) Al tomar T10
  por lo medido —29 call sites sin equivalente en `portal`—, se buscó cada símbolo en el código
  antes de escribir una línea: **cinco de los siete ya existían**, dos de ellos con otro nombre
  (`ThemeIcon` → `KapiIconTile`) y uno con su test ya puesto (el `reveal` de `KapiInput`). El
  relevamiento no estaba mal medido, estaba **viejo**. Implementar la lista tal como estaba habría
  duplicado cinco componentes públicos, y la duplicación de un componente público no se nota en
  ningún gate: `publicApi.test.ts` fija nombres, y dos nombres distintos para lo mismo pasan los
  dos.
  - El único hueco real era `Stepper`, y tampoco era el que decía el relevamiento: `KapiSteps`
    existía y era de solo lectura a propósito («No navega», decía su JSDoc). Se resolvió con
    `onSelect` **opcional** más `disabled` por paso, con un test de control que fija que sin la
    prop el markup no cambia — es lo que permite agregar interactividad a un componente ya
    publicado sin tocar a nadie que lo use.
  - **Tres defectos los encontraron los gates y no yo**, y vale anotar cuál cazó cada uno. `tsc`:
    `onSelect` choca con el `onSelect` nativo de `OlHTMLAttributes` y sin omitirlo el parámetro
    llega como `string | SyntheticEvent`. El gate de huella visual: rojo al instante de tocar el
    CSS de `src/`. Y una sonda a mano, no un gate: el nombre accesible del botón salía
    `«Iniciado(Completado)Mesa de entradas»`, porque el algoritmo recorta cada nodo y concatena
    sin separador — un espacio adentro del span es justo lo que se recorta, y la forma correcta de
    componer un nombre de varias partes es `aria-labelledby`.
  - **Y un test de tipos mío era vacuo.** El `@ts-expect-error` que creía probar el `NoInfer<Id>`
    de `onSelect` se satisface igual con `Id` pelado: un parámetro de callback está en posición
    contravariante y no se suma como candidato de inferencia. Probado mutando. El patrón ya se
    repitió tres veces en este repo (el techo del diff, el gate de `/logic`, esto): **un guard sin
    su mutante es decorativo**, y el único modo de saberlo es romperlo a propósito.

