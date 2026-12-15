# Pautas de UX (documentación adicional)

Catálogo de pautas de UX, movimiento, interfaz de apps y paletas, copiado tal cual del proyecto
[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (licencia MIT, texto en
`LICENSE-ui-ux-pro-max`), fijado en el commit `16ee3db4d23d`. Sirve como **lista de consulta y de
auditoría**, no como autoridad: si una pauta choca con una decisión de kapiuara (`CLAUDE.md`), gana
la decisión, que tiene su porqué y su gate.

| Archivo             | Qué trae                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| `ux-guidelines.csv` | 141 pautas: categoría, problema, plataforma, qué hacer, qué no, ejemplos y severidad            |
| `motion.csv`        | Pautas de animación y movimiento                                                                |
| `app-interface.csv` | Pautas de interfaz de aplicaciones                                                              |
| `colors.csv`        | 194 paletas por tipo de producto (primario, acento, fondo, tarjeta, borde, destructivo, anillo) |

Los CSV no se editan: son la copia de la fuente. Para actualizarlos se vuelven a bajar de un commit
nuevo y se cambia el commit de arriba. Lo propio de kapiuara va en este README.

## Cómo se usa

- **Auditar un componente o una app:** recorrer las categorías que aplican (las de mapas, UI
  espacial, sostenibilidad e IA casi nunca aplican a la librería) y para cada pauta decidir si está
  cubierta, si es un hueco o si no aplica, con evidencia: código, o la ruta del demo en Chromium.
- **Paletas:** `colors.csv` da candidatos de acento por tipo de producto. Un candidato no se usa tal
  cual: pasa por `resolveAccent`, que lo ajusta a AA en cada esquema, y se mira en el navegador.
- **Contraste, movimiento y área táctil no se auditan a mano:** ya los sostienen gates (abajo).

## Estado en kapiuara (auditoría del 2026-12-04, sobre la 0.47.0)

### Ya cubiertas por un gate

| Pautas (No)                       | Gate                                                             |
| --------------------------------- | ---------------------------------------------------------------- |
| 7, 9, 12, 99 movimiento reducido  | gate de movimiento al tope de `kapi.css` + `motionLifts.test.ts` |
| 8, 14 duración y curva            | tokens `--kapi-dur-*` / `--kapi-ease`                            |
| 36, 76 contraste de color         | `visual/a11y.spec.ts` (axe con `color-contrast` en Chromium)     |
| 38, 40, 41, 43 ARIA y teclado     | axe en los tests DOM + `visual/a11y.spec.ts`                     |
| 22, 66, 104 área táctil           | `touch.css` + `controlHeights.test.ts` + `visual/wcag.spec.ts`   |
| 69 scroll horizontal en celular   | `visual/mobile.spec.ts`                                          |
| 15 capas (z-index)                | tokens `--kapi-z-*`                                              |
| 48, 52 peso y división del código | `preserveModules` + techo de bytes de `check:package`            |

### Huecos encontrados y cerrados

Los diez huecos de la auditoría se cerraron en la 0.48.0, cada uno con su test (los de CSS en
`packages/ui/src/styles/uxGaps048.test.ts`, el resto junto a su componente):

| Pautas (No)  | Componente                           | Cómo se cerró                                                                              |
| ------------ | ------------------------------------ | ------------------------------------------------------------------------------------------ |
| 31, 134      | `KapiButton`                         | Deshabilitado (nativo o `aria-disabled`) se desvanece y muestra el cursor de no permitido. |
| 32, 100, 109 | `KapiButton` con `loading`           | Ya no usa `disabled` nativo: conserva el foco, con `aria-disabled` y el click frenado.     |
| 28, 102      | `KapiAppFrame`                       | El contenido (`tabIndex=-1`) es un destino de foco, no un control: no dibuja anillo.       |
| 62           | `KapiInput`, `KapiTextarea`          | Sólo lectura: relleno suave y borde punteado, con la tinta normal.                         |
| 100, 17      | `KapiContextSlot` (botón de reabrir) | `inert` mientras el panel está abierto: fuera del tab y del árbol de accesibilidad.        |
| 120          | `KapiTagInput`, `KapiAutocomplete`   | Enter en plena composición de un IME confirma el texto, no agrega ni elige.                |
| 111          | Toda la librería                     | La raíz `.kapi` hereda `overflow-wrap: break-word` (no cambia el tamaño de las tablas).    |
| 11           | `KapiTable`                          | El hover de fila va dentro de `@media (hover: hover)`.                                     |
| 116          | `KapiRail` (barra inferior)          | `shortLabel` por ítem (y por nodo de `KapiNavNode`): la etiqueta de la barra de celular.   |
| 22           | `KapiTabs`                           | `.kapi-tab` entra al piso táctil de `touch.css` (`--kapi-tap`) con puntero grueso.         |

### Huecos de `KapiEdgeTab` (auditoría del 2026-12-05, sobre la rama `feat/contrato-de-familia`)

El componente se escribió antes de que estas pautas estuvieran en el repo, así que se auditó aparte.
Cinco huecos cerrados y uno abierto:

| Pautas (No) | Qué pasaba                                                                                                                                                                                  | Cómo se cerró                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 11          | El `:hover` estaba sin guarda de puntero: en táctil un tap deja la sombra PEGADA, porque el dedo no tiene «salir del elemento»                                                              | El `:hover` pasó a `@media (hover: hover)`; el `:focus-visible` queda afuera, porque en táctil existe con un teclado externo  |
| 116, 113    | El `text-overflow: ellipsis` del label era **código muerto**: un flex item trae `min-width: auto` y sin un techo de ancho nunca se encoge                                                   | `min-width: 0` en el label y `max-width: 40vw` en la raíz, así el corte ocurre y se ve                                        |
| 17          | Se pegaba al borde del viewport, no del área segura: con un notch quedaba debajo                                                                                                            | `max(env(safe-area-inset-left), env(safe-area-inset-right))`, el mayor de los dos porque acá el lado es lógico                |
| 102         | Nada probaba que el anillo de foco del respaldo de `kapi.css` siguiera llegando (declarar `outline` acá lo apagaría, y la sombra no lo reemplaza)                                           | Un test lee el CSS y exige que no se declare `outline`                                                                        |
| 36, 76      | **El texto del marcador era ilegible: contraste 1.28:1** donde AA pide 4.5:1. Pintaba `color: var(--kapi-primary-ink)` sobre `background: var(--kapi-primary)`, o sea violeta sobre violeta | `--kapi-primary-fg` (`#fff`), que es la tinta del primario SÓLIDO; `-ink` es el primario oscurecido y va sobre el tinte `-bg` |

**Hueco abierto — pautas 2 y 17 (`docs/pendientes.md`):** el marcador tapa contenido y no reserva su
espacio. El botón de reabrir de `KapiContextSlot` sí lo hace: publica `--kapi-reopen-space` y
`shell.css` lo suma al `padding` del contenido. `KapiEdgeTab` no puede copiarlo tal cual porque se
usa suelto, fuera del Shell, y una custom property hereda hacia abajo, nunca hacia arriba (ver
`docs/integracion.md`, punto 3). Cerrarlo pide decidir el mecanismo, así que queda anotado.

**Sobre el último:** lo encontró el gate, no la auditoría a mano, y por eso la tabla de arriba lo
lista como cubierto por `visual/a11y.spec.ts`. Vale anotar el modo de falla: `pnpm check` entero
pasaba en verde con un texto invisible, porque `src/test/axe.ts` desactiva `color-contrast` (jsdom
no resuelve colores computados). La regla del par vale para toda la librería: **`--kapi-X-fg` va
sobre el color sólido, `--kapi-X-ink` va sobre el tinte `--kapi-X-bg`**; cruzarlos da ~1:1. Se buscó
el mismo cruce en el resto de `src` y no hay ningún otro caso.

Un hueco nuevo se anota en una tabla igual a esta, y sale en el mismo commit que el arreglo y su test.
