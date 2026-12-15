# La institución es un parámetro, no una lista cerrada

Objetivo: que `@kapiuara/ui` se pueda usar **fuera de la institución** sin tocar la librería, y probarlo en
tres consumidores reales con objetivos distintos.
Rama: `feat/institucion-abierta`. Entrega: un PR. Runner: `pnpm check` desde la raíz del monorepo.

## Specs

**S1.** Decisión del dueño (2026-12-02), textual: _«pero [institución] es [institución] o sea kapiraura no es [institución] es
mio que lo voy a suar en [otra] en [otra] en [otra] en mis proyectos»_ y _«si bien seguro se use mucho mas
en [institución]»_. O sea: Kapiuara es del dueño, no de la institución. La institución va a ser el consumidor más pesado, así
que **el preset `<institución>` se queda**; lo que no puede quedar es que sea la ÚNICA puerta.

**S2.** `institution` acepta hoy sólo `KapiInstitution`, que es
`keyof typeof KAPI_INSTITUTIONS`, y `KAPI_INSTITUTIONS` tiene una sola clave: `<institución>`. Medido en
`packages/ui/src/hooks/institutionLogic.ts:66` y declarado en `KapiRoot.tsx:50,217` y
`KapiShell.tsx:71`. Consecuencia: otras instituciones o un proyecto propio **no tienen cómo entrar** salvo
escribiendo `brandTheme` entero a mano, que es justo la capa que el marco institucional vino a
evitar.

**S3.** `institution` debe aceptar también un **preset propio** (`KapiInstitutionPreset`), no sólo
un nombre de la lista. Aditivo: `institution="<institución>"` sigue andando igual, así que no rompe a nadie.

**S4.** Probarlo en los tres consumidores que hoy están limpios (0 a 3 reglas que pisen la
librería), cada uno con objetivo distinto y **acento distinto**, para ver si se ven de la misma
familia y aun así se distinguen:

| Consumidor | Qué es | Hoy pide | Identidad a aplicar |
| --- | --- | --- | --- |
| `kapiuara-site` | el sitio de la librería | `^0.28.0` | base Kapiuara (sin institución) |
| `gestion-v2` | gestión | `^0.28.0` | `institution="<institución>"` |
| `DEMO-portal` | el portal rehecho | `^0.28.0` | preset propio (ver L4) |

**S5.** Fuera de alcance a propósito: mover el preset `<institución>` afuera de la librería (es una decisión
del dueño, y S1 dice que por ahora se queda), y el portal migrado (doce minors de salto y 75 reglas
de compatibilidad: su propia tarea).

**S6.** Requisito nuevo del dueño (2026-12-02), textual: _«haceo de la mejro forma para que la
libirar siprote todo sola no qeuir ocosa como fdspewdente de fuente extenr asimepre de ultiam
desaxargal»_ y _«me gutraba roboto»_. O sea: la librería tiene que servir sus tipografías **sola**,
sin depender de una fuente externa, y de última descargarla. Alcance: publicar una entrada opt-in
por cada juego de familias que la librería nombre, con los paquetes como peers **opcionales** (la
regla de cero dependencias de runtime no se toca), y un gate que impida que un preset prometa una
familia que la librería no sirve. Fuera de alcance: empaquetar los woff2 dentro de `@kapiuara/ui`.

## Tasks

| ID | Specs | Ruta | Estado | Evidencia |
| --- | --- | --- | --- | --- |
| T1 | S2, S3 | inline | hecha | `dc4768d0` · RED 1 fallo → GREEN 9/9 · `pnpm check` 530/530 |
| T2 | S4 | inline | hecha | `kapiuara-site bfcafc4` · 16/16, typecheck y build verdes |
| T3 | S4 | inline | hecha | `gestion-v2 c45d9ee` · 89/89 · capturas claro y oscuro |
| T4 | S4 | inline | hecha, bloqueada para instalar | typecheck y build verdes con la 0.43 enlazada local |
| T5 | S6 | inline | hecha | `541424e9` · RED → GREEN con 3 gates nuevos · visual 495 verdes y **cero fotos movidas** |
| T6 | S6 | inline | hecha | site `3ea22d5` 16/16 · gestión `3e52073` 89/89 (**inerte hasta la 0.43**) · portal medido en navegador: 0 pedidos a Google |
| T7 | S6 | inline | hecha | `0af7699f` · resello de la huella 272 → 273 archivos · `pnpm check` 530/530 |

- **T1** — `institution` acepta un preset además del nombre. Toca `institutionLogic.ts`
  (`KapiBrandLayers` y el resolver de `composeBrandTheme`), los dos sitios de declaración de la
  prop (`KapiRoot.tsx`, `KapiShell.tsx`) con su JSDoc, un caso de test con preset propio, y el
  CHANGELOG.
- **T2** — `kapiuara-site` a `^0.42.0`, identidad base + acento propio.
- **T3** — `gestion-v2` a `^0.42.0`, `institution="<institución>"` + acento propio.
- **T4** — `DEMO-portal` a `^0.42.0`, preset propio (no el de la institución) + acento propio.

## Log

**L1** — Pedido original del dueño, textual: _«dale arranca por esos tres peor no es [institución] o sea la
onda es usar en todo mas alla de los colores por eso xq lso oclreos peuden varia y en 10 sismtras
que la idae es que ande en [institución] pero leugo tengo mas cosas donde lo queiro usar fuera de la institución por
eso»_, _«pero [institución] es [institución] o sea kapiraurano es [institución] es mio que lo voy a suar en [otra] en [otra] en [otra] en
mis proyectos»_, _«si bien sewugo se use mucho mas en [institución]»_.

**L2** — Lo que lo motivó, medido el 2026-12-02: seis consumidores de la librería y **cero** usan
`institution` ni `accent`. El marco salió en la 0.41.0 y los seis están entre 0.28 y 0.30. Estaba
probado por tests (AA en los dos esquemas, distancia OKLab ≥ 0,06 entre acentos) pero **por ningún
front real**.

**L3** — La prueba de que la librería aguanta objetivos distintos ya existía y no se había mirado:
`DEMO-portal` es el MISMO producto que el portal, rehecho sobre la librería, y le bastaron 420
líneas de CSS y **cero** reglas que pisen `.kapi-*`, contra 3378 líneas y 173 reglas del portal
migrado. Lo que pesa en el portal no es la librería: es haber arrastrado los píxeles de Mantine.

**L4** — Corrección de S4 al medir, 2026-12-02. A `DEMO-portal` se le había asignado «un preset
propio, NO institucional» para probar el camino de afuera. Al leer su `tema.ts` resultó que **ya escribía el
`brandTheme` entero a mano** —los dos esquemas, las dos tipografías y radios de píldora— y que sus
radios **no son** los del preset `<institución>` incluido (`999px` contra `10px`). O sea que su preset propio
no duplica al incluido: es un marco distinto de verdad, y sirve igual para probar el camino del
objeto sin inventar una institución falsa.

**L5** — Hallazgo de diseño, no de código: **`accent` no puede expresar un tono por esquema.** Toma
UN color y lo ajusta hasta que se lea en cada esquema, así que el tono es el mismo en los dos. El
primario del portal es marino en claro y **ámbar** en oscuro: dos tonos distintos, no uno adaptado,
porque sobre el fondo oscuro el marino desaparece. Por eso en `DEMO-portal` el color queda en
`brandTheme` (que le gana al preset clave por clave) y no en `accent`. La capa de marco sí entra
entera por `institution`.

**L6** — Medición de las tres identidades, leída del DOM con Chromium (`--kapi-*` computados sobre
`.kapi`, claro y oscuro, capturas en el scratchpad de la sesión):

| Sistema | `--kapi-primary` claro | `--kapi-primary` oscuro | `--kapi-bg` claro | Tipografía | Radio de control |
| --- | --- | --- | --- | --- | --- |
| `kapiuara-site` | `#6c4fdf` | (su propio estado de tema) | `#f4f2fb` | Roboto Variable | 9px |
| `gestion-v2` | `#007d70` | `#21988c` | `#f5f3ee` | Public Sans | 9px |
| `DEMO-portal` | `#0b2545` | `#f2b705` | `#f5f3ee` | Public Sans | 899.1px |

Lo que prueba: los dos sistemas de la institución comparten fondo, neutros y tipografía, y se distinguen sólo
por el color; el sitio sigue siendo la identidad base de Kapiuara. El acento pedido (`teal`) salió
ajustado por esquema a dos valores distintos, que es la máquina de contraste haciendo su trabajo. Y
la píldora del portal llegó a los tokens derivados (`899.1px` es `999px × 0,9`), así que el preset
propio entra igual de hondo que el incluido.

**L7** — Dos defectos de integración que aparecieron **sólo al vestir** `gestion-v2`, los dos
invisibles antes porque la identidad base es casi blanca:

1. Ninguna de sus raíces usaba `fullscreen`, y el default de `KapiRoot` es EMBEBER (`kapi--embed`):
   el fondo cálido de la institución quedaba definido en el token y **sin pintar**. Arreglado en las
   cuatro raíces que SON la página.
2. Las dos tipografías del preset **no las carga nadie**, así que la familia cae a Roboto en
   silencio. No se arregló: `DEMO-portal` las trae con un `<link>` a Google Fonts, y eso manda la IP
   de cada usuario a un tercero. Es una decisión del dueño, pendiente.

**L8** — Pendiente que bloquea a T4: `DEMO-portal` declara `^0.43.0` porque pasa un preset de
institución propio, que la 0.42 no acepta. **La 0.43.0 no está publicada.** Hoy corre con la
librería enlazada local (`file:`) en `node_modules` únicamente; `package.json` declara la versión
honesta, así que un `pnpm install` limpio falla al resolver en vez de instalar una versión
equivocada en silencio. `DEMO-portal` no es un repo git, así que no hay commit suyo.

**L9** — Decisión del dueño sobre tipografías, 2026-12-02, textual: _«haceo de la mejro forma para
que la libirar siprote todo sola no qeuir ocosa como fdspewdente de fuente extenr asimepre de
ultiam desaxargal»_ y _«me gutraba roboto»_. O sea: que la librería lo soporte todo sola, nada
dependiente de una fuente externa, y de última que se descargue. Resuelto en `541424e9`:

- Dos entradas opt-in nuevas con el mecanismo que ya existía (`scripts/standalone-css.mjs` copia la
  hoja **verbatim**, sin pasarla por Vite, así el `@import` lo resuelve el bundler del consumidor):
  `@kapiuara/ui/fonts.css` (Roboto Variable) y `@kapiuara/ui/fonts-<institución>.css` (Public Sans +
  Bricolage Grotesque). Peers **opcionales**, como ya lo era Roboto: la regla de cero dependencias
  de runtime no se toca.
- El agujero que tapa: `fonts.css` existía pero era **del demo**, fuera de `exports`. La librería
  nombraba cuatro familias y no publicaba forma de servir ninguna.

**L10** — El defecto que esto destapó, y es el más caro de encontrar: **`@fontsource-variable/x`
registra la familia con sufijo `" Variable"`.** El preset nombraba `"Public Sans"` y el paquete
registra `"Public Sans Variable"`: no enganchan. Medido en `DEMO-portal` con el navegador: las dos
fuentes en `document.fonts`, **cero** pedidos a Google, y todo el texto en **Times New Roman**. Es el
mismo modo de falla de siempre: el navegador cae al genérico sin avisar y la captura se ve «bien».
Arreglado nombrando la familia variable primero y la estática detrás, que es el orden que
`--kapi-font` ya usaba con Roboto. El gate se endureció: un paquete `-variable` sólo acredita la
familia con sufijo.

**L11** — Lo que el gate exige, y lo que a propósito NO: sólo la **primera** familia de cada stack
tiene que tener hoja publicada. Las de atrás son degradación elegante («si justo tenés la
estática»), y exigirlas obligaría a publicar una hoja por cada fallback que alguien liste.

**L12** — Estado verificado de `DEMO-portal` tras el arreglo, leído del navegador:
`{"pedidosAGoogle": 0, "cuerpoEnKapi": "Public Sans Variable", "titulo": "Bricolage Grotesque
Variable"}`, con los woff2 emitidos como assets propios del build (26,8 kB y 41,3 kB). Regresión
visual de la librería: 495 verdes y **cero fotos movidas**, sólo se reselló la huella.

**L13** — Dos defectos más de consumidor, los dos del mismo modo silencioso:

1. `kapiuara-site` **descargaba Nunito y nunca la usaba**: nada pisaba `--kapi-font` y ningún CSS
   del sitio nombraba esa familia, así que bajaba la fuente entera y renderizaba en `system-ui`.
   Pasa a Roboto, que es la que el token pide y la que el dueño prefiere (`3ea22d5`).
2. `gestion-v2` ya tiene las dos fuentes (`3e52073`) pero **todavía no se aplican**: usa la 0.42
   de npm, cuyo preset nombra la familia sin sufijo. Anotado en el código; se resuelve al subir a
   la 0.43 y ahí se borran las dos importaciones a favor de `@kapiuara/ui/fonts-<institución>.css`.

**L14** — Trampa de herramienta, para no repetirla: para ver la librería sin publicar, `link:` **no
sirve** — el symlink hace que la librería resuelva su propio React y la app muere con
`Cannot read properties of null (reading 'useMemo')`, dos copias de React. Va `file:`, que copia al
store y deduplica los peers; el precio es que hay que **reinstalar después de cada build** de la
librería, porque la copia no se actualiza sola. Y si falta un paquete de fuente, el build del
consumidor **se cae en PostCSS** al no resolver el `@import`: ruidoso, que es el modo de falla
correcto.
