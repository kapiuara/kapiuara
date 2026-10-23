# Changelog — @kapiuara/ui

## Unreleased — Breaking (pre-1.0)

Normalización de la API pública antes del primer consumidor. Se renombra directamente, sin alias
deprecados: TypeScript marca cada uso a migrar.

### Agregado: panel plegado en modo mini

- `collapsedMode?: "hidden" | "mini"` en `KapiuaraContextSlot` y `KapiuaraContextPanel` (default `"hidden"`, sin cambios).
  En mini, plegado en desktop, el panel queda como tira de íconos con tooltip (título · aviso) y avisos en la
  esquina; el clic navega sin desplegar y la cabecera de un `KapiuaraPanelGroup` despliega el panel y abre el grupo.
  `useKapiuaraPanelMini()` y los tipos `KapiuaraPanelMiniState`/`KapiuaraPanelCollapsedMode` para contenido propio.
- `KapiuaraTooltip`: la burbuja abre en la top layer (`popover="manual"`) con coordenadas medidas al abrir
  (`tooltipAnchor`) y sigue al disparador si algo scrollea. Antes era `position: absolute` dentro del disparador:
  la recortaba cualquier contenedor con overflow (el tooltip del rail `compact` quedaba cortado desde que su zona
  del medio scrollea) y la corría el `transform` del panel de un offcanvas.
- Demo: el panel de Trámites usa `collapsedMode="mini"`.

### Agregado: avisos de atención en la navegación

- `KapiuaraNavBadge` (navigation) y `navBadgeView`/`navBadgeA11yText`: contador o `"dot"`, color por rol de
  `KapiuaraBadge`, tope configurable y texto accesible que se suma al nombre del ítem; un 0 no dibuja nada.
- `badge`, `badgeTone` y `badgeLabel` en `KapiuaraRailItem` (burbuja sobre el ícono; en `compact` el aviso va en el
  `aria-label` y el tooltip), `KapiuaraPanelItem`, `KapiuaraContextPanelItem` y `KapiuaraPanelGroup` (cabecera y subítems,
  junto a `count`). Sin ruptura: todo opcional.
- Demo: los avisos de Trámites (`avisos.ts`) alimentan el rail (Pantallas, demorados), el panel y "Mi trabajo"
  desde una sola fuente.

### Agregado: zonas fijas en el rail

- `KapiuaraRailItem.pinned` (`"start" | "end"`): el ítem queda fijo arriba (bajo `brand`) o abajo (sobre `footer`); el
  resto va en `.kapiuara-rail__scroll`, la única zona que scrollea cuando los ítems no entran en el alto (scrollbar
  oculta). `brand` y `footer` siempre quedan fijos. Antes los ítems se comprimían (el logo quedaba como una
  píldora) y los últimos, como «Cuenta», quedaban fuera de la pantalla. En móvil la barra inferior scrollea solo la
  zona del medio, en horizontal. La píldora deslizante recorre la zona del medio; un ítem fijo activo pinta su
  fondo.
- Estructura del `<nav>`: los ítems ya no son hijos directos (van en `.kapiuara-rail__start`, `.kapiuara-rail__scroll` o
  `.kapiuara-rail__end`) y se quita `.kapiuara-rail__spacer`. Un selector del host como `.kapiuara-rail > .kapiuara-rail__item`
  deja de aplicar.

### Agregado: pantallas de Trámites en el demo, KapiuaraSteps y huecos que mostraron

- Demo: grupo «Pantallas» suma «Trámites · mi trabajo», «Trámites · listado» y «Trámites · detalle», basadas en el
  sistema real (tipos con su circuito, áreas, adjuntos, actividad, firmas). Un test DOM recorre los flujos clic a
  clic (`vitest` ahora incluye `demo/**/*.test.tsx`).
- `KapiuaraSteps` (navigation): pasos de solo lectura de un circuito, vertical u horizontal, con `aria-current="step"` y
  clave de textos `steps`.
- `KapiuaraMenuItem.disabled`, `KapiuaraTabItem.count`.
- `KapiuaraFacetedSearch`: `count` por opción, faceta `kind: "dateRange"` (`toDateRangeValue`/`parseDateRangeValue`) y
  `onClearAll` («Limpiar todo»).
- `KapiuaraTable`: se exportan `sortRowsByColumn`, `paginateRows`, `sortRows`, `compareSortValues` y `nextSortState`;
  `exportCsv.rows` exporta el conjunto completo. La exportación usa `downloadBlob`.
- `KapiuaraCheckCard type="radio"` (radio nativo) e `invalid`; dentro de `KapiuaraField` toma ayuda, `invalid` y
  `required`, y ahora muestra anillo de foco.
- `KapiuaraInput shortcut` (`<kbd>` + `aria-keyshortcuts`).
- `KapiuaraFileItem`/`KapiuaraFileList`, `KapiuaraComment` y `KapiuaraCommentComposer` (clave de textos `commentComposer`).
- `kapiuaraToast.*(mensaje, { duration, action })`: toast con un botón de acción (dura 6 s por defecto).
- `hooks`: `formatFileSize`, `formatRelativeTime`, `formatDate`, `isoDateTime`. `KapiuaraNotificationBell now`,
  `KapiuaraPanelItem icon`.
- `exactOptionalPropertyTypes` activado en los tres paquetes: las props opcionales que se reenvían aceptan
  `undefined` explícito (solo amplía tipos). Nuevo tipo `KapiuaraLabelsOverride<L>` para `labels`.

### Agregado: diálogos imperativos, select async/creatable y renombre de marca

- `kapiuaraConfirm(options)` → `Promise<boolean>`, `kapiuaraAlert(options)` → `Promise<void>` y `kapiuaraLoading(message?)`
  (`{ update, close }`, más `kapiuaraLoading.run(tarea, message?)`), mostrados por `KapiuaraDialogHost` (se monta una vez;
  cola FIFO; la carga se oculta mientras haya un diálogo visible; `console.warn` si se encola sin host). El aviso
  usa `acceptLabel`. Nueva clave de textos `dialog`. `KapiuaraConfirm.css` suma los íconos `info` y `error`.
- Diálogos a la par de SweetAlert: abrir `kapiuaraConfirm`/`kapiuaraAlert` cierra las cargas de `kapiuaraLoading()` (las de
  `kapiuaraLoading.run` se ocultan y vuelven al responder); `kapiuaraConfirm({ onConfirm })` corre una acción asíncrona con spinner en el botón y deja el
  error adentro para reintentar; `kapiuaraCloseDialogs()` resuelve la cola como cerrada y cierra las cargas;
  `KapiuaraConfirm` suma las variantes `info` y `question` (labels "Aceptar" / "Sí"), las props `loading` y `error`, y
  el label `error` ("No se pudo completar la acción"). Ruptura: `KapiuaraConfirmLabels` suma claves requeridas
  (`error` y las de las variantes nuevas) y `KapiuaraConfirmVariant` suma `info` y `question`; un tipo propio que los
  enumere de forma exhaustiva tiene que sumarlos.
- `KapiuaraSelect`: `loadOptions(query, { signal })` + `loadDelay` (búsqueda remota con debounce y aborto de pedidos
  viejos; un error se reintenta al reabrir) y `onCreate(text)` (opción "Crear", sin reentradas mientras su promesa
  corre). `options` pasa a ser opcional. Labels nuevos: `loadError`, `createError`, `create`.
- `KapiuaraNotificationBell` (layout): campana con badge de no leídas (`max`, "9+") y panel portaleado con la lista
  (resaltado de no leídas, fecha relativa, enlaces con `href`), "Marcar todas como leídas", "Ver todas", estados
  vacío y de carga, y teclado con flechas. Nueva clave de textos `notificationBell`; se exportan `bellTriggerLabel`
  y `NOTIFICATION_BELL_PLACEMENT`. Una fecha inválida no rompe el panel (el ítem se muestra sin fecha).
- `pnpm rename-brand <nuevo> [--dry-run]` renombra la marca (`kapiuara`/`Kapiuara`/`KAPIUARA`) en contenido y rutas de todo el
  repo; un test exige que no aparezca con otra capitalización.
- `KapiuaraFileViewer` (PDF, imagen, texto u otro con descarga; acepta URL o Blob, clave de textos `fileViewer`),
  `useObjectUrl(blob)` y los helpers `downloadBlob`, `fileNameFromContentDisposition` (RFC 6266), `fileKind` y
  `fileNameFromUrl`, sin dependencias nuevas. El visor rechaza URLs con esquemas no permitidos (`javascript:`…).

### Cambiado: API de selección, ids genéricos y tipos con prefijo (ruptura)

Estado controlado con el patrón `X`/`defaultX`/`onXChange(x)`; el valor principal de un control de elección
sigue siendo `value`/`onChange(value)`; las listas de navegación usan `activeId` + `onSelect(id)` (la app es
dueña del activo, normalmente desde el router). Sin alias deprecados: TypeScript marca cada uso a migrar.

| Componente / tipo                                                                                     | Antes                              | Ahora                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `KapiuaraTabs`                                                                                        | `active`                           | `value`                                                                                                                                       |
| `KapiuaraTabs`                                                                                        | `ariaLabel`                        | `aria-label` (nativo)                                                                                                                         |
| `KapiuaraFilterChips`                                                                                 | `ariaLabel`                        | `aria-label` (nativo)                                                                                                                         |
| `KapiuaraBreadcrumb`                                                                                  | `ariaLabel` (deprecada)            | `aria-label` (nativo)                                                                                                                         |
| `KapiuaraProgress`                                                                                    | `ariaLabel`                        | `aria-label` (nativo; nombra al `progressbar`, no al contenedor)                                                                              |
| `KapiuaraAnnotation`                                                                                  | `ariaLabel`                        | `aria-label` (nativo; nombra al término)                                                                                                      |
| `KapiuaraModal`, `KapiuaraSplitModal`                                                                 | `ariaLabel`, `ariaLabelledBy`      | `aria-label`, `aria-labelledby` (nativos; `aria-label` nombra al diálogo aunque haya título visible)                                          |
| `KapiuaraAutocomplete`                                                                                | `inputRef`                         | `ref` (llega al `<input>`)                                                                                                                    |
| `KapiuaraTree`                                                                                        | `onSelect(selected, node)`         | `onSelectedChange(selected, node)`                                                                                                            |
| `KapiuaraTable`                                                                                       | `onSelectionChange(ids)`           | `onSelectedIdsChange(ids)`                                                                                                                    |
| `KapiuaraTable`                                                                                       | `onExpandedChange(ids)`            | `onExpandedIdsChange(ids)`                                                                                                                    |
| `KapiuaraAccordion`                                                                                   | `onChange(openIds)`                | `onOpenIdsChange(openIds)`                                                                                                                    |
| `KapiuaraPanelGroup`                                                                                  | `active` y `onSelect` en cada ítem | `activeId` y `onSelect(id)` en el componente                                                                                                  |
| `KapiuaraContextPanel` / `KapiuaraContextSections`                                                    | `active` y `onSelect` en cada ítem | `activeId` y `onSelect(id)` en el componente                                                                                                  |
| `Column<T>`                                                                                           | `Column<T>`                        | `KapiuaraTableColumn<T>`                                                                                                                      |
| `SortDirection` · `SortState` · `SortValue`                                                           | sin prefijo                        | `KapiuaraTableSortDirection` · `KapiuaraTableSortState` · `KapiuaraTableSortValue`                                                            |
| `ColumnVisibility` · `ColumnWidths`                                                                   | sin prefijo                        | `KapiuaraTableColumnVisibility` · `KapiuaraTableColumnWidths`                                                                                 |
| `TableFilter`                                                                                         | `TableFilter`                      | `KapiuaraTableFilterState` (`KapiuaraTableFilter` es el componente)                                                                           |
| `PaginationInfo` · `PaginationInput`                                                                  | sin prefijo                        | `KapiuaraPaginationInfo` · `KapiuaraPaginationInput`                                                                                          |
| `ToastItem` · `ToastStore` · `ToastStoreOptions` · `ToastVariant`                                     | sin prefijo                        | `KapiuaraToastItem` · `KapiuaraToastStore` · `KapiuaraToastStoreOptions` · `KapiuaraToastVariant`                                             |
| `CountdownBucket` · `CountdownLabels` · `CountdownTarget` · `CountdownToneMap` · `CountdownUnitForms` | sin prefijo                        | `KapiuaraCountdownBucket` · `KapiuaraCountdownLabels` · `KapiuaraCountdownTarget` · `KapiuaraCountdownToneMap` · `KapiuaraCountdownUnitForms` |
| `OfflineBannerPhase`                                                                                  | sin prefijo                        | `KapiuaraOfflineBannerPhase`                                                                                                                  |
| `TagClassesInput`                                                                                     | sin prefijo                        | `KapiuaraTagClassesInput`                                                                                                                     |
| `AnnotationUnderline` · `AnnotationTone` · `AnnotationRole`                                           | sin prefijo                        | `KapiuaraAnnotationUnderline` · `KapiuaraAnnotationTone` · `KapiuaraAnnotationRole`                                                           |
| `FacetKeyAction` · `FacetMenuItem`                                                                    | sin prefijo                        | `KapiuaraFacetKeyAction` · `KapiuaraFacetMenuItem`                                                                                            |
| `AccessCardTone` · `AccessCardAffordance`                                                             | sin prefijo                        | `KapiuaraAccessCardTone` · `KapiuaraAccessCardAffordance`                                                                                     |
| `BreadcrumbItemKind` · `ContextPanelSide`                                                             | sin prefijo                        | `KapiuaraBreadcrumbItemKind` · `KapiuaraContextPanelSide`                                                                                     |

- **Ids genéricos** (`Id extends string = string`, inferido de los ítems, sin escribir el argumento de tipo):
  `KapiuaraTabs`, `KapiuaraFilterChips`, `KapiuaraRail`, `KapiuaraPanelGroup`, `KapiuaraContextPanel`/`KapiuaraContextSections`,
  `KapiuaraAccordion` y `KapiuaraTree` (y sus tipos de ítem: `KapiuaraTabItem<Id>`, `KapiuaraFilterChipItem<Id>`,
  `KapiuaraRailItem<Id>`, `KapiuaraPanelGroupItem<Id>`, `KapiuaraContextPanelItem<Id>`, `KapiuaraAccordionItem<Id>`). Con un
  setter tipado (`(v: View) => void`) un id ajeno no compila.
- **`KapiuaraTreeNode<T, Id>`** suma `data?: T`: el árbol no lo lee y lo devuelve tipado en `onSelectedChange`,
  `onExpand` y `renderLabel`.
- **`KapiuaraTableColumn<T>`**: sin `render`, `key` es `keyof T & string` (un error de tipeo no compila); con
  `render`, `key` es libre. `copyValue`/`filterValue`/`csvValue` devuelven `KapiuaraTableCellValue`
  (`string | number | boolean | null | undefined`) en vez de `unknown`.
- Con un solo `activeId`, `KapiuaraContextPanel` marca un único ítem activo entre todas sus secciones.

### Cambiado: abrir y cerrar overlays y paneles (ruptura)

Un solo contrato: los overlays descartables son controlados con `open: boolean` + `onClose()` (Escape, fondo,
X y Cancelar llaman a `onClose`; es requerido donde el usuario puede cerrar). Los paneles persistentes usan
`X` / `defaultX` / `onXChange(x)`.

| Componente / tipo               | Antes                                                                                     | Ahora                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `KapiuaraModal`                 | montaje condicional (`{open && <KapiuaraModal …/>}`)                                      | `open` (requerido)                                    |
| `KapiuaraSplitModal`            | montaje condicional                                                                       | `open` (requerido)                                    |
| `KapiuaraContextMenu`           | montaje condicional                                                                       | `open` (requerido)                                    |
| `KapiuaraConfirm`               | `onCancel`                                                                                | `onClose`                                             |
| `useUnsavedGuard().dialogProps` | `onCancel`                                                                                | `onClose`                                             |
| `KapiuaraPopover`               | `onClose?` (opcional)                                                                     | `onClose` (requerido)                                 |
| `KapiuaraCollapsiblePanel`      | `onToggle(collapsed)`                                                                     | `onCollapsedChange(collapsed)`                        |
| `KapiuaraContextPanel`          | `onToggle(collapsed)` y `onCollapse()` (deprecado)                                        | `onCollapsedChange(collapsed)`                        |
| Ítem de menú                    | `MenuItem` (data) y `KapiuaraContextMenuItem` (overlays)                                  | `KapiuaraMenuItem` (overlays)                         |
| Portal                          | `OverlayPortal`, `OverlayPortalProps`                                                     | `KapiuaraOverlayPortal`, `KapiuaraOverlayPortalProps` |
| Posicionamiento                 | `PlacePopoverOptions` y `Popover{Align,Anchor,Flip,Placement,Point,Rect,Side,Size,Width}` | `KapiuaraPlacePopoverOptions` y `KapiuaraPopover…`    |

- Sin cambios (ya cumplían): `KapiuaraOffcanvas`, `KapiuaraCanvasForm`, `KapiuaraCommandPalette`, `KapiuaraTour`,
  `KapiuaraAccountMenu` (`open` + `onClose`), `KapiuaraContextSlot` y `KapiuaraPanelGroup`
  (`open`/`defaultOpen`/`onOpenChange`). `KapiuaraOffcanvasStack` es imperativo (`push`/`close`) y conserva el
  `onClose` opcional de cada panel como aviso.
- Cada apertura de `KapiuaraModal`, `KapiuaraSplitModal` y `KapiuaraContextMenu` monta el contenido de cero, igual que el
  montaje condicional de antes (foco inicial, estado interno).
- `KapiuaraCollapsiblePanel` sigue omitiendo el `onToggle` nativo: un `onToggle` sin migrar es error de tipos (no se ignora en silencio).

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
- JSDoc nuevo en props que no lo tenían: `KapiuaraRootProps` (`className`/`style`/`id`), `KapiuaraSelect` y `KapiuaraTable`.
- JSDoc en todas las props propias de los componentes exportados (no queda ninguna "Sin descripción"); lo exige
  el test `scripts/propsDocCoverage.test.mjs`.

### Agregado: `KapiuaraTagInput` (sin ruptura)

- Campo de varios valores de texto (inputs) que produce `string[]` (`value`/`defaultValue`,
  `onChange(values)`): cada valor queda como un `KapiuaraTag` quitable. Confirma con Enter, coma, pegando una
  lista (comas o renglones) o al salir del control; Retroceso con el texto vacío quita la última etiqueta.
- `validate(text) => string | null` por etiqueta (sólo un mensaje no vacío rechaza; `""` cuenta como válido), `maxTags`, duplicados rechazados sin distinguir
  mayúsculas (`allowDuplicates`, `caseSensitive`): lo rechazado queda en el texto con el mensaje en un
  `role="alert"` enlazado por `aria-describedby`.
- Contrato de campo: `name` (un `<input type="hidden">` por valor), `onBlur` cuando el foco sale de todo el
  control, `ref` al input de texto, `invalid`/`required` y `KapiuaraField`. Textos en la clave `tagInput`
  (`DEFAULT_TAG_INPUT_LABELS`; el × se nombra "Quitar {etiqueta}"). Lógica pura en `tagInputLogic.ts`
  (interna: sus helpers no se exportan).

### Agregado: `KapiuaraTree` (sin ruptura)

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
  Lógica pura en `treeLogic.ts` (interna: sus helpers no se exportan; sólo el tipo `KapiuaraTreeNode`).

### Corregido: accesibilidad detectada por los tests DOM (sin ruptura)

- `KapiuaraDropdown`: el `listbox` no tenía nombre accesible (axe `aria-input-field-name`). Ahora toma el del chip
  (`aria-labelledby`) y el chip apunta al menú abierto con `aria-controls`.
- `KapiuaraCollapsiblePanel` y `KapiuaraContextPanel`: al plegar o desplegar, el botón que se tocaba se reemplaza
  por su contraparte y el foco se perdía (quedaba en `body`). Ahora el foco pasa al botón nuevo
  (Desplegar/Plegar). Si un padre controlado rechaza el toggle, el pedido de foco se descarta: un cambio
  programático posterior de `collapsed` no mueve el foco.
- `KapiuaraSlider`: con `formatValue`, el valor formateado ahora se anuncia (`aria-valuetext` en el range); antes
  el lector leía el número crudo.
- `KapiuaraPagination`: anterior/siguiente pasan de `disabled` nativo a `aria-disabled="true"` en los extremos
  (siguen enfocables e ignoran la activación), así el foco no se pierde al llegar a la primera o la última
  página. El aspecto inactivo se mantiene (`.kapiuara-tablefoot__btn[aria-disabled="true"]`).
- `KapiuaraTable`: el mismo arreglo en los botones anterior/siguiente de su paginación (`aria-disabled` + se ignora
  la activación): el foco no se pierde al llegar a la primera o la última página.

### Agregado: teclado entre cabeceras de `KapiuaraAccordion` (sin ruptura)

- Flechas Arriba/Abajo (con vuelta) y Home/End mueven el foco entre las cabeceras habilitadas del acordeón
  (patrón APG); no abren ni cierran. Con Alt/Ctrl/Meta/Shift no hacen nada (quedan para atajos del
  navegador o del host) y en acordeones anidados cada uno recorre sólo sus propias cabeceras.

### Cambiado: handlers del consumidor encadenados con `preventDefault`

- `KapiuaraTabs` (`onKeyDown`) y `KapiuaraFacetedSearch` (`onMouseDown`): el handler del consumidor corre primero;
  si llama a `preventDefault()`, el componente saltea su comportamiento interno (navegar entre pestañas /
  enfocar y abrir el campo). Sin `preventDefault` no cambia nada.

### Agregado: los textos restantes pasan por el locale (sin ruptura)

- Nuevas claves de `KapiuaraLabelRegistry`, cada una con su `DEFAULT_<X>_LABELS` exportado: `tag` (`remove`),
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
  no muestra nada. `KapiuaraCanvasForm` y `useUnsavedGuard` no suman prop `labels`: se configuran desde el
  provider. Los textos por defecto en español no cambian.

### Agregado: passthrough verificado en el resto del DS (sin ruptura)

- `passthrough.test.tsx` cubre ahora tabla, grupos, acordeón, chips, tabs, paleta, offcanvas (y su pila),
  popover, modal, select, selectores de fecha, inputs enmascarados, las piezas solo de props de
  display/layout y los wrappers de inputs.
- Raíz plana con resto de atributos nativos: `KapiuaraInputGroup` (antes solo `aria-label`/`aria-labelledby`/
  `className`/`style`), `KapiuaraAccordion`, `KapiuaraFilterChips` y `KapiuaraTabs` (en ambos `aria-label` nativo gana
  sobre `ariaLabel`; el `onKeyDown` de `KapiuaraTabs` se encadena), `KapiuaraPanelLabel`/`KapiuaraPanelDivider`/
  `KapiuaraPanelHint`/`KapiuaraPanelList` (antes solo `children`) y `KapiuaraCollapsiblePanelStripItem` (en el `<button>`).
- `KapiuaraRootProps`: `KapiuaraTable` (en `.kapiuara-table-shell`) y `KapiuaraCommandPalette` (en el `<dialog>`) suman
  `style`/`id`.
- `style` nuevo: `KapiuaraPopover` (la posición calculada gana), `KapiuaraSelect`, `KapiuaraDatePicker` y
  `KapiuaraDateRangePicker` (en el envoltorio; `id` sigue siendo el del control). `KapiuaraSlider` ya no descarta
  el `style` del consumidor (se combina con `--kapiuara-slider-pct`).
- **Cambio de comportamiento:** `KapiuaraPanelItem` esparce el resto de atributos antes de sus props propias,
  así que un `aria-current` pasado por el consumidor ya no pisa el que sale de `active` (`"page"` o nada):
  manda `active`, como en el resto del DS (el ARIA propio gana).
- `KapiuaraContextSections` queda fuera: es un fragmento sin elemento raíz.

### Agregado: passthrough nativo en los componentes que faltaban (sin ruptura)

- Raíz plana (`Omit<HTMLAttributes<…>, …>` + resto de atributos nativos, sin pisar rol/ARIA/handlers
  propios): `KapiuaraPagination` (en el `<nav>`; `aria-label` gana sobre `labels.nav`), `KapiuaraTableFilter` y
  `KapiuaraFacetedSearch` (en la región `role="search"`; el `onMouseDown` del consumidor se encadena),
  `KapiuaraField` (en el contenedor), `KapiuaraPageHeader` (en el `<header>`) y `KapiuaraShell` (en la raíz
  `.kapiuara-suave`; las variables del tema ganan sobre `style`).
- `KapiuaraFileUpload`: nueva prop `style` en el envoltorio (como `className`); `id` sigue siendo el de la
  zona enfocable, así que el passthrough de la raíz no lo incluye.
- `KapiuaraOffcanvas` (y `KapiuaraCanvasForm`, que lo envuelve): `style` e `id` (`KapiuaraRootProps`) en el
  `<dialog>`, donde ya caía `className`; las variables calculadas (tamaño, empuje) ganan sobre `style`.
- `KapiuaraSplitModal`: `id` llega a la tarjeta principal (ya aceptaba `className`/`style`).

### Agregado: contrato de campo en controles de selección (sin ruptura)

- `KapiuaraCheckbox`, `KapiuaraSwitch` y `KapiuaraRadio` leen el `KapiuaraField` que los envuelve: ayuda
  (`aria-describedby`), `aria-invalid` (con `status="err"`) y `aria-required`; el checkbox y el switch
  también toman su id, así el label del campo los nombra. El radio no toma el id (los de un grupo
  comparten el campo) y se nombra con su `label`.
- Nueva prop `invalid?: boolean` en los tres. Precedencia: `aria-*` propios > `invalid`/`required` >
  `KapiuaraField`. `name`, `onBlur` y `ref` siguen yendo al `<input>` nativo.

### Cambiado: `onBlur` y `name` en Select y selectores de fecha

- `KapiuaraSelect`, `KapiuaraDatePicker` y `KapiuaraDateRangePicker` aceptan `onBlur`, que se dispara solo cuando
  el foco sale del control (pasar a su menú portaleado o a su calendario no cuenta). Si el foco estaba
  dentro del calendario, cerrarlo con un click afuera lo libera y dispara `onBlur`; si estaba en el campo
  de texto, el componente no toca el foco: `onBlur` llega solo si el click afuera mueve el foco (igual
  que un input nativo).
- **Ruptura:** `name` de `KapiuaraDatePicker` ya no va al campo de texto (enviaba `dd/mm/aaaa`): ahora es un
  `<input type="hidden">` con el valor como lo serializa el input nativo (`yyyy-mm-dd`, `hh:mm` o
  `yyyy-mm-ddThh:mm` según `mode`). `KapiuaraDateRangePicker` envía `name.from` y `name.to` en `yyyy-mm-dd`.
  Ambos se deshabilitan con el componente. La serialización vive en `formDateValue(date, mode)` (`datePickerLogic`, interno).
- `KapiuaraSelect` ya enviaba su valor por `name` (un input por valor con `multiple`); no cambia.

### Agregado: contrato de campo en controles de valor (sin ruptura)

- `KapiuaraSlider`, `KapiuaraSegmented`, `KapiuaraRating` y `KapiuaraFileUpload` leen el `KapiuaraField` que los envuelve
  (id, nombre, ayuda, `aria-invalid`; `aria-required` salvo en `KapiuaraFileUpload`, donde no es válido en
  `role="button"`) y suman `invalid?: boolean`. `onChange(value)` no cambia.
- `name` con participación en formularios nativos: `KapiuaraSlider` lo pasa al range nativo; `KapiuaraSegmented`
  y `KapiuaraRating` renderizan un `<input type="hidden">` con el valor (el de `KapiuaraRating` se deshabilita con
  el componente); `KapiuaraFileUpload` lo pone en su `<input type="file">` y lo sincroniza con la lista
  (también lo arrastrado) vía `DataTransfer`; sin `DataTransfer` el host arma el `FormData` desde `onChange`.
- `onBlur`: `KapiuaraSegmented` lo dispara solo cuando el foco sale del grupo; `KapiuaraRating` y
  `KapiuaraFileUpload` cuando sale del elemento enfocable.
- `ref`: `KapiuaraSegmented` (al `radiogroup`), `KapiuaraRating` (a la raíz) y `KapiuaraFileUpload` (a la zona
  enfocable). `KapiuaraFileUpload` también acepta `id` y `aria-describedby`.
- `KapiuaraFileUpload`: el `<input type="file">` sale de la zona `role="button"` (era un control interactivo
  anidado) y lleva `hidden`.
- `KapiuaraSlider` y `KapiuaraRating` también aceptan `required`.

### Agregado: `KapiuaraLocaleProvider` (sin ruptura)

- `KapiuaraLocaleProvider` (`locale`, `labels`), `useLabels`, `useKapiuaraLocale` y los tipos `KapiuaraLabelRegistry`,
  `KapiuaraLabelOverrides` y `KapiuaraLocaleProviderProps`. Un solo lugar para localizar o pisar el copy del DS.
  Precedencia: defaults < provider < prop `labels`. Sin provider, nada cambia.
- Los 22 componentes con `labels` resuelven sus textos con `useLabels`. `KapiuaraDatePicker` y
  `KapiuaraDateRangePicker` comparten la clave `calendar`.
- Corrección: en `KapiuaraTable`, `KapiuaraTableFilter`, `KapiuaraPagination`, `KapiuaraTour` y `KapiuaraCountdown` una
  clave de `labels` en `undefined` ya no borra el default.
- `compareSortValues` y `sortRows` aceptan un `locale` opcional; `KapiuaraTable` usa el del provider.

### Agregado: plurales y nombres por locale (sin ruptura)

- `KapiuaraCountdown`: las unidades (`day`, `hour`, `minute`, `second`, con formas por categoría de
  `Intl.PluralRules`: `one`/`other` y opcionales `few`/`many`…), la conjunción (`conjunction`) y
  `lessThanSecond` se suman a `labels` (clave `countdown`) como claves opcionales: un objeto con las
  tres claves de antes sigue compilando y lo que falta sale de los defaults. El plural usa el `locale`
  del provider (`es` sin provider), salvo para las unidades por defecto en castellano, que siempre usan
  las reglas de `es`. `formatDuration(ms, labels?, locale?)` y `describe(ms, labels?, locale?)` suman
  parámetros opcionales; la salida en español no cambia. Nuevos exports: `DEFAULT_COUNTDOWN_LABELS`,
  `DEFAULT_COUNTDOWN_LOCALE` y el tipo `CountdownUnitForms`.
- `KapiuaraDatePicker`: meses y días (`months`, `weekdays`, `weekdayNames`) salen de
  `Intl.DateTimeFormat` con el `locale` del provider (cacheado por locale). Sin provider se usan los
  nombres en castellano de siempre; en castellano los meses quedan en minúscula. Siempre calendario
  gregoriano y dígitos latinos (`calendar: "gregory"`, `numberingSystem: "latn"`), aunque el locale
  use otro (fa-IR, ar-SA). Nuevas funciones en
  `datePickerLogic`: `calendarNames(locale?)` y `localizedCalendarLabels(locale?)`.
- `KapiuaraDateRangePicker` también toma meses y días del `locale` del provider. `calendarNames`,
  `localizedCalendarLabels` y el tipo `KapiuaraCalendarNames` se exportan desde el paquete.
- `calendarDayLabel(date, labels?, locale?)`: con un locale no castellano el nombre accesible de cada
  día sale de `Intl.DateTimeFormat` ("Monday, October 19, 2026"); en castellano o sin locale sigue el
  molde "lunes 19 de octubre de 2026". `KapiuaraCalendarGrid` le pasa el locale del provider.

### Agregado: entrada CSS con capa (opt-in, sin ruptura)

- `@kapiuara/ui/styles.layered.css` (`dist/suave.layered.css`): todo `suave.css` dentro de `@layer kapiuara`
  (`@charset`/`@import` quedan fuera de la capa), generado en `build` por `scripts/layer-css.mjs` (transformación pura y testeada en
  `scripts/layerCss.mjs`).
  Las reglas sin capa del host le ganan sin importar la especificidad, y los `!important` se invierten
  (el gate de movimiento y las reglas móviles de `KapiuaraTable` dejan de imponerse a `!important` sin
  capa). `styles.css` sigue sin capa y sin cambios.

### Cambiado: el acento recolorea los derivados del primario (sin ruptura)

- `--kapiuara-primary-ink`, `--kapiuara-primary-soft` (y `--kapiuara-primary-bg`) y `--kapiuara-primary-border` dejan de
  ser hex fijos: se derivan de `--kapiuara-primary` con `color-mix`, en claro y en oscuro. Lo mismo las
  sombras teñidas en claro (`--kapiuara-shadow-primary`, `-primary-hover`, `-fab`, `-fab-main`, `-shape`).
  Un acento propio (`setAccent` o `--kapiuara-primary` en la raíz) ya no deja texto, fondos ni bordes en
  violeta. Con el violeta por defecto la diferencia queda por debajo de ΔE OKLab 0,02.
- Quien pisaba esos tokens a mano puede seguir haciéndolo; quien dependía de que no siguieran al
  acento tiene que fijarlos.

### Cambiado: Nunito pasa a peer opcional

- `@fontsource-variable/nunito` sale de `dependencies`: ahora es `peerDependency` opcional (y
  `devDependency` del demo). La app que use Nunito la instala e importa ella misma, como ya pedía el
  README; sin ella `--kapiuara-font` cae a `system-ui`. Las dependencias de runtime quedan en `lucide-react`.

### Agregado: más textos por locale y copy neutro (sin ruptura)

- Nuevas claves en `KapiuaraLabelRegistry`, cada una con su `DEFAULT_<X>_LABELS` y tipo exportados:
  `link` (`newTab`, compartida por `KapiuaraPanelGroup`, `KapiuaraContextPanel`/`KapiuaraContextSections`,
  `KapiuaraRail` y `KapiuaraAccessCard`), `wizard` (`finish`, `cancel`, `back`, `next`), `fab` (`action`),
  `rail` (`navigation`), `rating` (`rating`, `of`) y `cuitInput` (`invalid`). Esos componentes suman
  la prop `labels` (salvo `KapiuaraCuitInput`, cuyo `labels` es el de `KapiuaraInput`: por instancia se usa
  `invalidMessage`). Las props de texto previas (`finishLabel`, `label`, `aria-label`, `invalidMessage`…)
  siguen ganando; ya no tienen default propio. En `KapiuaraWizard` un `null` explícito sigue sin renderizar
  texto: sólo `undefined` cae a `labels`.
- `KapiuaraRating` deja de tener el "de" fijo en su nombre accesible: sale de `labels.of`.
- Copy por defecto en español neutro (tuteo en vez de voseo): "Arrastra archivos o elige"
  (`KapiuaraFileUpload`), "Elige la fecha de inicio/fin" (`KapiuaraDateRangePicker`), "CUIT inválido: revisa el
  dígito verificador" (`KapiuaraCuitInput`) y "Tienes cambios sin guardar" / "Si sales ahora…"
  (`useUnsavedGuard`). Si un test del host buscaba el texto viejo, hay que actualizarlo.

### Cambiado: `KapiuaraBreadcrumb` y rezagados del passthrough (sin ruptura)

- `KapiuaraBreadcrumb`: `ref` (al `<nav>`) y rest completo de atributos nativos (`id`, `style`, `data-*`,
  `aria-*`…) aplicado antes de las props propias. Su nombre accesible sale de `labels.navigation`
  (clave `breadcrumb`, `DEFAULT_BREADCRUMB_LABELS`, default "Ubicación") o del `aria-label` nativo.
  `ariaLabel` sigue andando pero queda deprecado.
- Rest completo también en `KapiuaraDivider` y `KapiuaraRating`; `className`/`style`/`id` en la raíz de
  `KapiuaraPanelGroup` y en el enlace o botón de `KapiuaraAccessCard`.

### Exports

- Se eliminan todos los `export default` (componentes y hooks). Importar siempre por nombre:
  `import KapiuaraButton from …` → `import { KapiuaraButton } from "@kapiuara/ui"`. Lo impone ESLint
  (`no-restricted-syntax`).

### Booleanos con estilo nativo

- `KapiuaraSelect`: `isMulti` → `multiple`, `isSearchable` → `searchable`, `isClearable` → `clearable`,
  `isDisabled` → `disabled`, `isLoading` → `loading`.
- `KapiuaraTable`: `isLoading` → `loading`.

### Identificadores en inglés

- `KapiuaraDatePicker`: `tipo` → `mode`, con valores `"fecha"` → `"date"`, `"hora"` → `"time"` y
  `"datetime"` igual. El tipo `KapiuaraDatePickerTipo` pasa a `KapiuaraDatePickerMode`.
- `KapiuaraConfirm`: `variante` → `variant`. También `UnsavedGuardDialogProps.variante` → `variant`
  (las props que `useUnsavedGuard` le pasa a `KapiuaraConfirm`).
- `KapiuaraLoading`: `mensaje` → `message`.

### `KapiuaraSelect` tipado por modo

- `KapiuaraSelectProps` es ahora una unión según `multiple`: en modo simple `value`/`defaultValue` son
  `string | null` y `onChange(value: string | null)`; con `multiple` son `string[]` y
  `onChange(value: string[])`. Un `onChange` que esperaba `string | string[] | null` debe tiparse
  según el modo (y ya no hacen falta casts). Genérico opcional `V extends string` para estrechar el
  valor a una unión literal: `KapiuaraSelectProps<T, V>`. Nuevos tipos `KapiuaraSelectSingleProps`,
  `KapiuaraSelectMultiProps` y `KapiuaraSelectBaseProps`.

### `ref` como prop (React 19)

- `KapiuaraButton`, `KapiuaraIconButton`, `KapiuaraInput`, `KapiuaraTextarea`, `KapiuaraSwitch`, `KapiuaraSlider`,
  `KapiuaraCheckCard`, `KapiuaraCheckbox` y `KapiuaraRadio` dejan `forwardRef`: `ref` es una prop más, declarada
  en cada `XxxProps`. El uso en JSX no cambia; sí el tipo del componente (ya no es un
  `ForwardRefExoticComponent`).

### Passthrough de atributos nativos (sin ruptura)

- Todo componente acepta `className`, `style` e `id`. Los de raíz plana aceptan además el resto de
  los atributos nativos (`data-*`, `aria-*`, handlers), que se aplican antes de las props propias:
  nunca pisan el rol, el ARIA ni los handlers que el componente necesita, y `className` se suma a las
  clases base.
- Rest completo: `KapiuaraAnnotation`, `KapiuaraDescriptionList`, `KapiuaraTimeline`, `KapiuaraAlert`,
  `KapiuaraBulkBar`, `KapiuaraCountdown`, `KapiuaraProgress`, `KapiuaraUnsavedBar`, `KapiuaraSkeleton`,
  `KapiuaraOfflineBanner`, `KapiuaraSegmented`, `KapiuaraRail`, `KapiuaraCollapsiblePanel`, `KapiuaraWizard` y
  `KapiuaraDropdown`.
- `className`/`style`/`id` en la superficie visible (cada JSDoc dice en qué elemento): `KapiuaraFab`,
  `KapiuaraToastContainer`, `KapiuaraTour`, `KapiuaraAccountMenu`, `KapiuaraContextSlot`, `KapiuaraContextPanel`,
  `KapiuaraConfirm`, `KapiuaraContextMenu`, `KapiuaraLoading`, `KapiuaraMenuButton`, `KapiuaraPhotoView`,
  `KapiuaraShapeSheet` y `KapiuaraTooltip`. `KapiuaraModal` suma `id` (en la tarjeta).
- `aria-label` nativo queda fuera del tipo donde el componente es dueño del nombre: `KapiuaraAnnotation`
  (usar `ariaLabel`), `KapiuaraCountdown` (lo da `detail`), `KapiuaraBulkBar` y `KapiuaraUnsavedBar` (usar
  `labels.region`) y `KapiuaraProgress` (usar `label` o `ariaLabel`, que nombran al `progressbar`; el
  resto de `aria-*` va al contenedor). En `KapiuaraAnnotation`, un `aria-describedby` propio se suma al
  del popover en vez de perderse.
