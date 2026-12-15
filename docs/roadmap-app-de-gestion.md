# Hoja de ruta: kapiuara para migrar una app de gestión

Qué necesita el front de gestión (`gestion-front`) y los otros consumidores (Portal, wiki,
digesto) de `@kapiuara/ui`, y qué hay hoy. Relevado el 2026-12-01 sobre `gestion-front/src`
(unos 1.364 archivos JS/JSX, sin TypeScript) y sobre `@kapiuara/ui` 0.33.1; estados al día con 0.36.0.

## Verificación contra `main` (2026-12-14, `@kapiuara/ui` 2.29.2)

Relevamiento de lo que una app consumidora de gestión (en el texto, «Gestión»), un portal, una wiki
y un digesto le pedían a la librería. Se recuperó de una historia vieja del repo; los nombres de la
institución se quitaron. Abajo quedan las tablas tal cual se relevaron; esta tabla dice qué cambió
desde entonces para los puntos que estaban 🟡 o ❌:

| Necesidad                                                    | Antes | Hoy | Evidencia en `main`                                                            |
| ------------------------------------------------------------ | ----- | --- | ------------------------------------------------------------------------------ |
| Pestañas `underline` / `enclosed`                            | ❌    | 🟡  | `KapiNav` tiene `underline` / `pills` / `tabs`; `KapiTabs` sigue sin `variant` |
| ListGroup                                                    | 🟡    | ✅  | `KapiList`, `KapiActionList`                                                   |
| Exportar a Excel                                             | 🟡    | 🟡  | CSV (`buildCsv`); `toolbar` como función para pedirle la vista al servidor     |
| Tabla dinámica / cubo analítico                              | ❌    | ❌  | —                                                                              |
| Gráfico de dona                                              | 🟡    | 🟡  | Barras, líneas, dispersión, sparkline, heatmap; sigue sin dona                 |
| Editor de texto enriquecido                                  | ❌    | ❌  | —                                                                              |
| Paleta: `onQueryChange`, resaltado, descripción por ítem     | ❌    | ❌  | `KapiCommandPalette` no los tiene                                              |
| Barra inferior suelta                                        | 🟡    | ✅  | `KapiBottomNav`                                                                |
| `KapiToc` con `scrollRoot` y `sticky`                        | ❌    | 🟡  | `sticky` + `offset` sí; `scrollRoot` no                                        |
| Interruptor de tema suelto                                   | 🟡    | 🟡  | `useKapiThemeState` permite armarlo; no hay componente                         |
| Árbol con texto en varias líneas y guías                     | ❌    | ✅  | `KapiTree wrap` / `guides`                                                     |
| `KapiStack` / `KapiCluster` con otro elemento                | ❌    | 🟡  | `as` (elemento); sin `render` para un `<Link>`                                 |
| Grilla de N columnas por breakpoint                          | ❌    | ✅  | `KapiGrid columns` + `KapiCol span` por breakpoint                             |
| Botón de copiar con aspecto de enlace + `copyText` exportado | 🟡    | 🟡  | `KapiCopyButton variant="link"`; `copyText` no está en el barrel               |
| Botón sin estilo                                             | ❌    | ✅  | `KapiUnstyledButton`                                                           |
| `KapiSheet` con aspecto de tabla común                       | ❌    | ❌  | Sin verificar más allá de `striped`                                            |
| `KapiCode` en línea                                          | 🟡    | ✅  | `KapiText as="code"`                                                           |
| `KapiAlert` con tono neutro                                  | ❌    | ✅  | `KapiAlertTone` incluye `neutral`                                              |
| `KapiBadge` con variante `outline`                           | ❌    | ❌  | Aspectos `subtle` / `solid` / `plain`                                          |
| `KapiList`                                                   | ❌    | ✅  | `KapiList`                                                                     |

La decisión «lo común de la institución va en kapiuara como preset» de la sección de decisiones
quedó **revertida** en la 0.44.0: la librería no trae ninguna institución y cada app escribe su
`KapiInstitutionPreset` (ver `CLAUDE.md`).

## Qué usa gestión hoy

- **reactstrap 9 sobre Bootstrap 5** en 754 archivos: es la base. Los más usados son `Button`
  (256), `Row`/`Col` (~245), `Card`/`CardBody` (~195), `Input` (154), `Label` (151), `Badge`
  (139), `Alert` (118), `Spinner` (112), `Form` (64), `Table` (54), `Modal*` (~25), `Nav`/
  `TabContent` (~22), `UncontrolledTooltip` (18).
- **lucide-react** en 483 archivos (169 íconos distintos): ya es el set de kapiuara.
- **react-hook-form** en 170 archivos (423 `Controller`, sin librería de esquemas).
- **react-select** en 147 archivos (31 multi; la búsqueda remota está escrita a mano con
  `onInputChange` en 11).
- **sweetalert2**, envuelto en `useCustomAlert`, en **208 archivos**: es la confirmación.
- **react-data-table-component**, envuelto en `@core/components/tables`, en 93 archivos: filtros,
  paginación (~69), orden (~47), columnas visibles (~21), selección (5), exportar Excel (exceljs,
  29 archivos vía `useExcelExport`) y CSV.
- Menores: react-hot-toast (24), chart.js (13), flatpickr (5), bs-stepper (8 vía `wizard`),
  FullCalendar (1), Quill (1), react-markdown (1), react-window (12 vía `tabla-virtualizada`).
- Componentes propios reutilizables: `breadcrumbs` (63), `modal-form` (54), `avatar` (41),
  `canvas-form` (31), `fullscreen-modal` (23), `analytical-cube` (11, tabla dinámica con árbol),
  `ui-loader` (8), `stats-card` (5), `option-card` (4), `countdown` (4), `timeline` (2), y el
  embrión de design system `layouts/v2` (RailNav, ContextPanel, AccountMenu, V2Table…), que es el
  antecedente directo de kapiuara.
- Hoy **no importa `@kapiuara/*` en ningún archivo**.

## Cobertura

Estado: ✅ existe · 🟡 parcial · ❌ falta. Nivel atómico: T token · A átomo · M molécula ·
O organismo · P plantilla.

| Necesidad (origen)                                                                | En kapiuara                                                                                    | Estado | Nivel |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------ | ----- |
| Grilla `Row`/`Col` (gestión)                                                      | `KapiGrid`, `KapiCol`, `KapiStack`, `KapiCluster`                                              | ✅     | P     |
| Tarjeta (gestión)                                                                 | `KapiCard` + `Header`/`Body`/`Footer`                                                          | ✅     | M     |
| Tarjeta como enlace, con `as`/`render` (wiki, Portal)                             | `KapiCard render` (desde 0.34), `KapiAccessCard`                                               | ✅     | M     |
| Botón, botón de ícono, grupo (gestión)                                            | `KapiButton`, `KapiIconButton`, `KapiInputGroup`                                               | ✅     | A     |
| Input, textarea, label, checkbox, switch, radio (gestión)                         | `KapiInput`, `KapiTextarea`, `KapiField`, `KapiCheckbox`, `KapiSwitch`, `KapiRadio`            | ✅     | A     |
| Contraseña con mostrar/ocultar (gestión)                                          | `KapiInput reveal`                                                                             | ✅     | A     |
| Compatibilidad con react-hook-form `Controller` (gestión)                         | contrato de campo: `name`, `onBlur`, `ref`, `invalid`                                          | ✅     | M     |
| Select simple, múltiple y con búsqueda remota (gestión)                           | `KapiSelect` (`multiple`, `loadOptions`), `KapiAutocomplete`, `KapiTagInput`                   | ✅     | M     |
| Badge / píldora de estado (gestión)                                               | `KapiBadge`, `KapiTag`                                                                         | ✅     | A     |
| Alerta (gestión)                                                                  | `KapiAlert`                                                                                    | ✅     | M     |
| Callout de documentación: borde izquierdo, ícono, contenido rico (wiki)           | `KapiCallout` (desde 0.35)                                                                     | ✅     | M     |
| Spinner, skeleton, overlay de carga (gestión)                                     | `KapiSpinner`, `KapiSkeleton`, `KapiLoading`                                                   | ✅     | A     |
| Modal, pantalla completa, offcanvas con formulario (gestión)                      | `KapiModal` (`size="full"`), `KapiOffcanvas`, `KapiCanvasForm`                                 | ✅     | O     |
| Modal que conserva el contenido mientras anima la salida (Portal)                 | `useExitPresence` congela los hijos en la salida (desde 0.34)                                  | ✅     | O     |
| Confirmación imperativa, reemplazo de sweetalert2 (208 archivos)                  | `kapiConfirm()` + `KapiDialogHost`                                                             | ✅     | O     |
| Toast (gestión)                                                                   | `KapiToastContainer` + store                                                                   | ✅     | M     |
| Pestañas (gestión)                                                                | `KapiTabs`, `KapiNav` (compuesto, como reactstrap)                                             | ✅     | M     |
| Pestañas con aspecto `underline` / `enclosed` (wiki)                              | `KapiTabs` sólo tiene `size`                                                                   | ❌     | M     |
| Wizard / stepper (gestión)                                                        | `KapiWizard`, `KapiSteps`                                                                      | ✅     | O     |
| Tooltip, popover, dropdown, menú contextual (gestión)                             | `KapiTooltip`, `KapiPopover`, `KapiMenuButton`, `KapiContextMenu`                              | ✅     | M     |
| Anclaje de popovers dentro de contenedores con scroll (Portal)                    | `usePlacement` escucha scroll en captura                                                       | ✅     | —     |
| Menú de cuenta anclado a su disparador fuera del rail (Portal)                    | `KapiAccountMenu placement` (desde 0.34)                                                       | ✅     | O     |
| Acordeón, collapse (gestión)                                                      | `KapiAccordion`, `KapiCollapse`                                                                | ✅     | M     |
| ListGroup (gestión, 59 archivos)                                                  | `KapiPanelList`, `KapiDescriptionList` cubren parte                                            | 🟡     | M     |
| Progreso, timeline, countdown, avatar, estadística (gestión)                      | `KapiProgress`, `KapiTimeline`, `KapiCountdown`, `KapiAvatar`, `KapiStat`                      | ✅     | A/M   |
| Tarjetas de opción seleccionables (gestión)                                       | `KapiCheckCard`                                                                                | ✅     | M     |
| Breadcrumb y encabezado de página (gestión, 63)                                   | `KapiBreadcrumb`, `KapiPageHeader`                                                             | ✅     | M     |
| Tabla con modo servidor, filtros, orden, columnas, selección, CSV (gestión, 93)   | `KapiTable` / `KapiDataTable` + toolbar, `KapiFacetedSearch`                                   | ✅     | O     |
| Exportar a Excel (gestión, 29)                                                    | sólo CSV; Excel requiere una dependencia                                                       | 🟡     | —     |
| Tabla virtualizada (gestión, 12)                                                  | `KapiTable` virtual, `KapiSheet`                                                               | ✅     | O     |
| Tabla dinámica / cubo analítico (gestión, 11)                                     | —                                                                                              | ❌     | O     |
| Fecha y rango de fechas (gestión)                                                 | `KapiDatePicker`, `KapiDateRangePicker`, `KapiCalendar`                                        | ✅     | M     |
| Calendario de eventos (gestión, 1)                                                | `KapiEventCalendar`                                                                            | ✅     | O     |
| Subida de archivos (gestión)                                                      | `KapiFileUpload`, `KapiFileList`, `KapiFileViewer`                                             | ✅     | M     |
| Gráficos (gestión, 16)                                                            | `KapiBarChart`, `KapiLineChart`, `KapiScatterChart`, `KapiSparkline`, `KapiHeatmap` (sin dona) | 🟡     | O     |
| Editor de texto enriquecido (gestión, 3)                                          | —                                                                                              | ❌     | O     |
| Layout: rail, panel de contexto, cuenta, tour, guarda de cambios (gestión v2)     | `KapiShell`, `KapiRail`, `KapiContextPanel`, `KapiAccountMenu`, `KapiTour`, `KapiUnsavedBar`   | ✅     | P     |
| Paleta de comandos (gestión)                                                      | `KapiCommandPalette`                                                                           | ✅     | O     |
| Paleta: `onQueryChange`, resaltado del texto buscado, descripción por ítem (wiki) | —                                                                                              | ❌     | O     |
| Barra inferior de pestañas para apps móviles, suelta (Portal)                     | sólo el rail dentro de `KapiShell`                                                             | 🟡     | O     |
| Índice `KapiToc` con `scrollRoot` y `sticky` (wiki, digesto)                      | mide contra la ventana                                                                         | ❌     | M     |
| Tablas de prosa: marco con scroll, cabecera teñida, rayado, densa (wiki, digesto) | `prose.css`: marco, cabecera teñida; scroll y variantes opt-in (desde 0.35)                    | ✅     | T/A   |
| Reglas de impresión de la prosa (digesto)                                         | `prose.css` con `@media print` (desde 0.35)                                                    | ✅     | T     |
| `KapiRoot` siguiendo al sistema + interruptor de tema (wiki)                      | sigue al sistema por defecto; no hay interruptor suelto                                        | 🟡     | A     |
| `KapiCodeBlock` con barra más chica (wiki)                                        | `KapiCodeBlock size="sm"` (desde 0.35)                                                         | ✅     | M     |
| Cajón / `KapiContextSlot` que cierra con Esc (wiki)                               | el slot en modo cajón cierra con Esc (desde 0.34)                                              | ✅     | O     |
| Árbol con texto en varias líneas y guías por nivel (wiki)                         | siempre elipsis, sin guías                                                                     | ❌     | O     |

**Cuenta:** 47 necesidades: 36 ✅, 5 🟡, 6 ❌ (con 0.36.0; en 0.33.1 eran 28 ✅, 9 🟡, 10 ❌, 2 de ellas bugs).

## Lo que pidió la migración del Digesto

Piezas que el Digesto resolvió con reemplazos locales (`frontend/src/kapi-pendiente/`) y que
tienen que pasar a la librería:

| Necesidad                                                                                                                                         | Estado hoy                                                                                | Nivel |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----- |
| `KapiStack` / `KapiCluster` con `render` (`nav`, `li`, `<Link>`)                                                                                  | sólo `div`                                                                                | P     |
| Grilla de N columnas iguales por breakpoint (`cols={{ base, sm, md, lg }}`)                                                                       | `KapiGrid` con `cols` fijo o `min`                                                        | P     |
| `KapiAnchor underline="hover" \| "never"`: tipado pero sin estilo                                                                                 | ✅ desde 0.36                                                                             | A     |
| Botón de copiar con aspecto de enlace + `copyText` exportado                                                                                      | `KapiCopyButton`                                                                          | 🟡    | A   |
| Botón sin estilo (reset accesible)                                                                                                                | —                                                                                         | A     |
| Marco simple: cabecera + barra lateral que se pliega en celular                                                                                   | ✅ desde 0.41 (`KapiAppFrame` + `KapiAppBar` + `KapiNavPanel`, ver «Marco institucional») | P     |
| `KapiNavLink` para el menú lateral                                                                                                                | ✅ desde 0.33 (verificar con su uso)                                                      | M     |
| `KapiSheet` con aspecto de tabla común (cabecera sin mayúsculas, celdas que parten, ancho mínimo con scroll)                                      | aspecto de planilla fijo                                                                  | O     |
| `KapiCode` en línea y bloque simple                                                                                                               | `.kapi-code` (clase) y `KapiCodeBlock`                                                    | 🟡    | A   |
| `KapiAlert` con tono neutro                                                                                                                       | sólo cuatro tonos                                                                         | M     |
| `KapiBadge` con variante `outline`                                                                                                                | `subtle` / `solid`                                                                        | A     |
| `KapiList` (lista con ícono/marcador)                                                                                                             | —                                                                                         | M     |
| `brandTheme` no puede fijar los colores derivados (bordes, texto apagado, divisores, fondos de alerta): van inline y la app necesita `!important` | ✅ desde 0.36 (`tokens`)                                                                  | T     |
| `KapiOffcanvas` ocupa todo el ancho ≤768px sin opción                                                                                             | ✅ desde 0.36 (`fullWidthBelow`)                                                          | O     |
| `KapiNumberStepper` no puede quedar vacío                                                                                                         | ✅ desde 0.36 (`allowEmpty`)                                                              | A     |
| `KapiSelect` no se puede deseleccionar (verificar `clearable`)                                                                                    | ✅ desde 0.36 (`allowDeselect`)                                                           | M     |

Prioridad: los dos bugs (`underline` y `brandTheme`) y lo que comparten Portal y wiki. Los dos
bugs y los tres huecos de formulario salieron en 0.36.0.

## Orden de trabajo

Prioridad por lo que más destraba a la vez a Portal, wiki, digesto y gestión:

1. **Contenido de documentación** (wiki, digesto): `KapiCallout`, tablas de prosa, reglas de
   impresión, barra chica de `KapiCodeBlock`.
2. **Bugs que hoy fuerzan parches en los consumidores**: `KapiAccountMenu` anclado al disparador,
   Esc en `KapiContextSlot`, contenido congelado en la salida del modal.
3. **Navegación de documentación**: `KapiToc` con `scrollRoot`/`sticky`, `KapiTabs` con
   `variant`, árbol con `wrap` y guías, paleta con `onQueryChange`/resaltado/descripción.
4. **Composición**: `KapiCard` con `render` y como enlace, interruptor de tema.
5. **Gestión pesada** (cada una es un proyecto): barra inferior suelta, ListGroup, gráfico de
   dona, exportación a Excel (necesita decidir si entra una dependencia peer), tabla dinámica,
   editor enriquecido.

## Decisiones de diseño pendientes (del dueño)

No se resuelven en el código; quedan anotadas:

- ~~**Lenguaje visual nuevo y colores de marca.**~~ Decidido el 2026-12-02 (0.41.0): lo común de la
  institución va en kapiuara como preset (`institution="<institución>"`: neutros, tipografía y radios) y cada
  sistema elige su color con `accent` (doce presets validados o un color propio). Así se ven de la
  misma familia y se distinguen entre sí; ninguna app define colores propios.
- **Aspecto del callout frente a la alerta:** si conviven dos estilos (alerta teñida y callout con
  borde) o uno reemplaza al otro.
- **Excel:** sumar `exceljs` como peer opcional, o dejar la exportación en la app.
- **Editor enriquecido y tabla dinámica:** construir propio o envolver una librería como peer.
- **Gráfico de dona** y qué paleta categórica usan los gráficos.

## Marco institucional (0.41.0)

Un solo marco para todos los sistemas, con todo opcional (README, «Marco institucional»):

| Combinación                            | Quién                  | Cómo                                                        |
| -------------------------------------- | ---------------------- | ----------------------------------------------------------- |
| Sólo barra superior                    | Portal, Trámites       | `KapiAppFrame header` + `contentWidth`                      |
| Superior + lateral                     | Gestión, Digesto       | `panel={<KapiNavPanel />}` (lista o `collapsedMode="mini"`) |
| Superior + inferior en el celular      | Portal                 | `bottomNav={<KapiBottomNav />}`                             |
| Lateral que pasa a cajón en el celular | Gestión, Digesto, wiki | `KapiContextSlot`/`KapiNavPanel` (Esc, fondo o elegir)      |

Pendiente en los consumidores: el Portal todavía mide a mano el menú de cuenta y dibuja su propia barra
inferior (`PortalLayout.jsx`); el Digesto usa `kapi-pendiente/gestion-MarcoApp.tsx` y
`gestion-EnlaceNav.tsx`; la wiki arma su cáscara con `KapiContextSlot` suelto. Los tres pueden pasar a
`KapiAppFrame` + `KapiAppBar` + `KapiAccountButton` + `KapiBottomNav`/`KapiNavPanel` y borrar ese código.
