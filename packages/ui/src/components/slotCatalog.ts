/*
 * Catálogo de PARTES (slots) con estilo propio: la fuente única del contrato de override por partes.
 *
 * Por qué existe. Antes de esto, lo único que un consumidor podía retocar de un componente era su
 * raíz (`className`/`style`). Para pintar distinto el encabezado de una `KapiCard` o la barra de
 * herramientas de una `KapiTable` había que seleccionar clases internas (`.kapi-panelcard__head`)
 * que NO eran contrato: renombrar una era un cambio de patch, y una app que la apuntaba se rompía
 * sin aviso. El resultado de no tener esto es que once fronts sobre la librería se ven iguales.
 *
 * Qué es el contrato. Cada entrada de acá es una parte con TRES caras, las tres estables:
 *   1. `data-slot="<componente>-<parte>"` en el DOM — el selector recomendado, funciona desde una
 *      hoja de estilos normal, sin API de React (`[data-slot="card-header"] { … }`);
 *   2. la prop `classNames={{ <parte>: "mi-clase" }}` del componente — para Tailwind, CSS modules y
 *      la traducción 1 a 1 de `classNames` de Mantine;
 *   3. la clase interna (el valor de esta tabla, p. ej. `kapi-panelcard__head`) — también contrato
 *      mientras figure acá, para no romper a quien ya la apuntaba.
 * Quitar o renombrar una parte, o cambiar su clase, es un cambio de API (breaking): `slotCoverage.test.ts` fija
 * esta tabla nombre por nombre; no se conservan alias del nombre viejo. Una clase interna que NO figura acá sigue sin ser contrato.
 *
 * Reglas de la tabla:
 *   - La clave es el nombre del COMPONENTE, el mismo que va en `data-slot`; `root` es su elemento
 *     raíz (su `data-slot` es sólo el nombre del componente).
 *
 *     **Va en camelCase cuando son dos palabras** (`codeBlock`, `shortcutsHelp`, `avatarGroup`,
 *     `messageBubble`), y por eso sale así en el DOM: `slotName` aplica `kebab()` a la PARTE y
 *     nunca al componente, o sea que el nombre viaja tal cual. Acá decía «minúscula» y era falso
 *     desde que entró `codeBlock`: 8 de las 22 entradas son camelCase. Un comentario que miente
 *     sobre el contrato es peor que no tenerlo, porque el que lo lee declara su componente mal y
 *     arreglarlo después es un breaking.
 *
 *     `pageheader` es la excepción y queda así: es de dos palabras y está en minúscula, o sea que
 *     emite `data-slot="pageheader-…"` mientras su vecino emite `data-slot="codeBlock-…"`.
 *     Corregirlo sería un breaking de la API por una cuestión de prolijidad, así que se anota y no
 *     se toca.
 *   - **Un componente compuesto puede nombrar a un componente interno como una parte PROPIA.** Si
 *     `KapiImageViewer` monta un `KapiViewport` y quiere que ese elemento sea su parte `stage`, le pasa
 *     `{...slot(IMAGE_VIEWER_SLOTS, "stage", classNames)}`: la clase y el `data-slot="imageViewer-stage"`.
 *     El componente interno tiene que dejar que ese `data-slot` que le llega por `rest` **gane** sobre el
 *     suyo (`KapiViewport` lo hace); sin eso el elemento diría `viewport` y la parte quedaría sin
 *     `data-slot`, que es justo la pregunta que el atributo existe para contestar: qué componente lo dibujó.
 *     Es la excepción DELIBERADA a la regla de passthrough del repo, donde `{...rest}` va ANTES de las
 *     props propias para que el consumidor no pise rol, ARIA ni handlers: acá sólo `data-slot` va al revés,
 *     y sólo en el componente que se espera embebido. Un elemento tiene un único `data-slot`: la parte
 *     queda con el nombre del contenedor y deja de ser direccionable como `viewport-root`.
 *
 *     El otro caso es `KapiPaginationFooter` (interno, el pie que comparten `KapiPagination` y
 *     `KapiTable`): pone su `root` antes de `{...rest}`, así que suelto dice `pagination` y dentro de
 *     una tabla dice `table-pagination`. Sus partes de adentro siguen siendo `pagination-*` en los dos
 *     casos, porque las dibuja el mismo código.
 *
 *   - **Un renderer interno compartido por varios dueños públicos recibe las partes RESUELTAS.** El
 *     dueño le pasa los `KapiSlotAttrs` de `slot()` como prop OBLIGATORIA sin default
 *     (`CtxSlidingList`, `KapiCellSlots` de `tableCells.tsx`, `TableRowSlots`): así el `data-slot`
 *     sigue diciendo qué componente dibujó el elemento, y un dueño nuevo no puede olvidarse el
 *     enhebrado —con un default perdería `classNames` en silencio; sin él, el compilador lo reclama—.
 *     Cuando el renderer NO puede recibirlas (no reenvía `data-*`, como `MenuList`), queda UNA tabla
 *     con el nombre del marcado y el costo escrito en su cabecera (`contextMenu`).
 *   - La parte va en camelCase; en el DOM se emite en kebab-case.
 *   - El valor es la clase interna que ya tenía esa parte, o `null` si no tenía ninguna (la parte
 *     sólo se vuelve direccionable). Ni el CSS ni los nombres de clase se tocan: sólo se declaran.
 *   - El `slotCoverage.test.ts` falla si un archivo dibuja una parte con la clase de esta tabla sin
 *     pasar por `slot()`, si una parte declarada no aparece en el DOM, o si un componente cubierto
 *     dibuja una parte nueva sin declararla.
 */

import { CARD_SLOTS } from "./layout/cardSlots";
import { ACCESS_CARD_SLOTS } from "./layout/accessCardSlots";
import { ACTION_LIST_SLOTS } from "./display/actionListSlots";
import { PRODUCT_CARD_SLOTS } from "./layout/productCardSlots";
import { BOTTOM_NAV_SLOTS } from "./navigation/bottomNavSlots";
import { EDGE_TAB_SLOTS } from "./navigation/edgeTabSlots";
import { ACCOUNT_MENU_SLOTS } from "./layout/accountMenuSlots";
import { ACCOUNT_BUTTON_SLOTS } from "./layout/accountButtonSlots";
import { APP_BAR_SLOTS } from "./layout/appBarSlots";
import { APP_LAUNCHER_SLOTS } from "./layout/appLauncherSlots";
import { CONTEXT_SLOT_SLOTS } from "./layout/contextSlotSlots";
import { PANEL_ITEM_SLOTS } from "./layout/panelItemSlots";
import { PANEL_LIST_SLOTS } from "./layout/panelListSlots";
import { DIVIDER_SLOTS } from "./layout/dividerSlots";
import { MASONRY_SLOTS } from "./layout/masonrySlots";
import { NOTIFICATION_BELL_SLOTS } from "./layout/notificationBellSlots";
import { CARD_LIST_SLOTS } from "./layout/cardListSlots";
import { NOTIFICATION_LIST_SLOTS } from "./layout/notificationListSlots";
import { SCROLL_AREA_SLOTS } from "./layout/scrollAreaSlots";
import { CODE_BLOCK_SLOTS } from "./display/codeBlockSlots";
import { CALLOUT_SLOTS } from "./display/calloutSlots";
import { PERSON_SLOTS } from "./display/personSlots";
import { FLOW_NODE_SLOTS } from "./display/flowNodeSlots";
import { DIFF_SLOTS } from "./display/diffSlots";
import { HIGHLIGHT_SLOTS } from "./display/highlightSlots";
import { TOC_SLOTS } from "./navigation/tocSlots";
import { PREV_NEXT_SLOTS } from "./navigation/prevNextSlots";
import { MODAL_SLOTS } from "./overlays/modalSlots";
import { TABLE_SLOTS } from "./data/tableSlots";
import { DATA_TABLE_SLOTS } from "./data/dataTableSlots";
import { PAGINATION_SLOTS } from "./data/paginationSlots";
import { EVENT_CALENDAR_SLOTS } from "./data/eventCalendarSlots";
import { SELECT_SLOTS } from "./inputs/selectSlots";
import { CALENDAR_SLOTS } from "./inputs/calendarSlots";
import { DATE_PICKER_SLOTS } from "./inputs/datePickerSlots";
import { DATE_RANGE_PICKER_SLOTS } from "./inputs/dateRangePickerSlots";
import { INPUT_GROUP_SLOTS } from "./inputs/inputGroupSlots";
import { TOOLTIP_SLOTS } from "./overlays/tooltipSlots";
import { FRAME_SLOTS } from "./layout/frameSlots";
import { SHELL_SLOTS } from "./layout/shellSlots";
import { RAIL_SLOTS } from "./layout/railSlots";
import { PAGEHEADER_SLOTS } from "./layout/pageHeaderSlots";
import { AUTH_LAYOUT_SLOTS } from "./layout/authLayoutSlots";
import { APP_FOOTER_SLOTS } from "./layout/appFooterSlots";
import { BRAND_LOADER_SLOTS } from "./feedback/brandLoaderSlots";
import { ALERT_SLOTS } from "./feedback/alertSlots";
import { COUNTDOWN_SLOTS } from "./feedback/countdownSlots";
import { EMPTY_SLOTS } from "./feedback/emptySlots";
import { SHORTCUTS_HELP_SLOTS } from "./overlays/shortcutsHelpSlots";
import { AVATAR_GROUP_SLOTS } from "./display/avatarGroupSlots";
import { MESSAGE_BUBBLE_SLOTS } from "./chat/messageBubbleSlots";
import { COMPOSER_SLOTS } from "./chat/composerSlots";
import { CHAT_DIVIDER_SLOTS } from "./chat/chatDividerSlots";
import { CHAT_LIST_SLOTS } from "./chat/chatListSlots";
import { CHAT_THREAD_SLOTS } from "./chat/chatThreadSlots";
import { TYPING_INDICATOR_SLOTS } from "./chat/typingIndicatorSlots";
import { BAR_CHART_SLOTS } from "./data/barChartSlots";
import { LINE_CHART_SLOTS } from "./data/lineChartSlots";
import { SCATTER_CHART_SLOTS } from "./data/scatterChartSlots";
import { PIE_CHART_SLOTS } from "./data/pieChartSlots";
import { SERIES_SWATCH_SLOTS } from "./data/seriesSwatchSlots";
import { SPARKLINE_SLOTS } from "./data/sparklineSlots";
import { HEATMAP_SLOTS } from "./data/heatmapSlots";
import { PIVOT_SLOTS } from "./data/pivotSlots";
import { CONDITION_BUILDER_SLOTS } from "./data/conditionBuilderSlots";
import { COLUMN_PICKER_SLOTS } from "./data/columnPickerSlots";
import { TOAST_SLOTS } from "./feedback/toastSlots";
import { FAB_SLOTS } from "./feedback/fabSlots";
import { PROGRESS_SLOTS } from "./feedback/progressSlots";
import { RANGEAXIS_SLOTS, RANGEBAR_SLOTS, RANGELEGEND_SLOTS } from "./display/rangeBarSlots";
import { TOUR_SLOTS } from "./feedback/tourSlots";
import { BULK_BAR_SLOTS } from "./feedback/bulkBarSlots";
import { OFFLINE_BANNER_SLOTS } from "./feedback/offlineBannerSlots";
import { UNSAVED_BAR_SLOTS } from "./feedback/unsavedBarSlots";
import { COMMAND_PALETTE_SLOTS } from "./overlays/commandPaletteSlots";
import { CONTEXT_MENU_SLOTS } from "./overlays/contextMenuSlots";
import { CONFIRM_SLOTS } from "./overlays/confirmSlots";
import { VIEWPORT_SLOTS } from "./overlays/viewportSlots";
import { IMAGE_VIEWER_SLOTS } from "./overlays/imageViewerSlots";
import { LOADING_SLOTS } from "./overlays/loadingSlots";
import { MENU_BUTTON_SLOTS } from "./overlays/menuButtonSlots";
import { SHAPE_SHEET_SLOTS } from "./overlays/shapeSheetSlots";
import { OFFCANVAS_SLOTS } from "./overlays/offcanvasSlots";
import { SPLIT_MODAL_SLOTS } from "./overlays/splitModalSlots";
import { CONTEXT_PANEL_SLOTS } from "./navigation/contextPanelSlots";
import { MINI_NAV_ITEM_SLOTS } from "./navigation/miniNavItemSlots";
import { PANEL_GROUP_SLOTS } from "./navigation/panelGroupSlots";
import { TREE_SLOTS } from "./navigation/treeSlots";
import { ACCORDION_SLOTS } from "./navigation/accordionSlots";
import { COLLAPSIBLE_PANEL_SLOTS } from "./navigation/collapsiblePanelSlots";
import { FILTER_PILL_SLOTS } from "./navigation/filterChipsSlots";
import { STEPS_SLOTS } from "./navigation/stepsSlots";
import { TABS_SLOTS } from "./navigation/tabsSlots";
import { NAV_SLOTS } from "./navigation/navSlots";
import { WIZARD_SLOTS } from "./navigation/wizardSlots";
import { TABLE_FILTER_SLOTS } from "./data/tableFilterSlots";
import { AUTOCOMPLETE_SLOTS } from "./inputs/autocompleteSlots";
import { BUTTON_SLOTS } from "./inputs/buttonSlots";
import { CHECK_CARD_SLOTS } from "./inputs/checkCardSlots";
import { CHECKLIST_SLOTS } from "./inputs/checklistSlots";
import { FACETED_SEARCH_SLOTS } from "./inputs/facetedSearchSlots";
import { FILE_UPLOAD_SLOTS } from "./inputs/fileUploadSlots";
import { CHECK_SLOTS } from "./inputs/checkSlots";
import { FIELD_SLOTS } from "./inputs/fieldSlots";
import { INPUT_SLOTS } from "./inputs/inputSlots";
import { NUMBER_STEPPER_SLOTS } from "./inputs/numberStepperSlots";
import { PIN_INPUT_SLOTS } from "./inputs/pinInputSlots";
import { PASSWORD_REQUIREMENTS_SLOTS } from "./inputs/passwordRulesSlots";
import { RATING_SLOTS } from "./inputs/ratingSlots";
import { SURVEY_SCALE_SLOTS } from "./inputs/surveyScaleSlots";
import { CHOICE_LIST_SLOTS } from "./inputs/choiceListSlots";
import { ERROR_SUMMARY_SLOTS } from "./feedback/errorSummarySlots";
import { MATRIX_SLOTS } from "./inputs/matrixSlots";
import { SETTINGS_MATRIX_SLOTS } from "./inputs/settingsMatrixSlots";
import { BLOCK_EDITOR_SLOTS } from "./inputs/blockEditorSlots";
import { VARIABLE_TEXT_SLOTS } from "./inputs/variableTextSlots";
import { RANK_LIST_SLOTS } from "./inputs/rankListSlots";
import { REPEATER_SLOTS } from "./inputs/repeaterSlots";
import { CONSTANT_SUM_SLOTS } from "./inputs/constantSumSlots";
import { PUSH_NOTICE_SLOTS } from "./feedback/pushNoticeSlots";
import { SAVE_STATUS_SLOTS } from "./feedback/saveStatusSlots";
import { SEARCH_CHIP_SLOTS } from "./inputs/searchChipSlots";
import { SEGMENTED_SLOTS } from "./inputs/segmentedSlots";
import { ACCENT_PICKER_SLOTS } from "./inputs/accentPickerSlots";
import { FILTER_BAR_SLOTS } from "./inputs/filterBarSlots";
import { TURNSTILE_SLOTS } from "./inputs/turnstileSlots";
import { RANGE_SLIDER_SLOTS } from "./inputs/rangeSliderSlots";
import { SLIDER_SLOTS } from "./inputs/sliderSlots";
import { SWITCH_SLOTS } from "./inputs/switchSlots";
import { TAG_INPUT_SLOTS } from "./inputs/tagInputSlots";
import { ANNOTATION_SLOTS } from "./display/annotationSlots";
import { BADGE_SLOTS } from "./display/badgeSlots";
import { COMMENT_SLOTS } from "./display/commentSlots";
import { COMMENT_COMPOSER_SLOTS } from "./display/commentComposerSlots";
import { DESCRIPTION_LIST_SLOTS } from "./display/descriptionListSlots";
import { FILE_ITEM_SLOTS } from "./display/fileItemSlots";
import { FILE_VIEWER_SLOTS } from "./display/fileViewerSlots";
import { STAT_SLOTS } from "./display/statSlots";
import { TAG_SLOTS } from "./display/tagSlots";
import { MAIL_PREVIEW_SLOTS } from "./display/mailPreviewSlots";
import { VERSION_HISTORY_SLOTS } from "./display/versionHistorySlots";
import { TIMELINE_SLOTS } from "./display/timelineSlots";
import { TRUNCATE_SLOTS } from "./display/truncateSlots";

/** El catálogo entero. Cada tabla vive junto a su componente (`<componente>Slots.ts`); esto sólo las junta. */
export const KAPI_SLOTS = {
  card: CARD_SLOTS.parts,
  accessCard: ACCESS_CARD_SLOTS.parts,
  actionList: ACTION_LIST_SLOTS.parts,
  productCard: PRODUCT_CARD_SLOTS.parts,
  bottomNav: BOTTOM_NAV_SLOTS.parts,
  accentPicker: ACCENT_PICKER_SLOTS.parts,
  filterBar: FILTER_BAR_SLOTS.parts,
  turnstile: TURNSTILE_SLOTS.parts,
  accountMenu: ACCOUNT_MENU_SLOTS.parts,
  accountButton: ACCOUNT_BUTTON_SLOTS.parts,
  appBar: APP_BAR_SLOTS.parts,
  appLauncher: APP_LAUNCHER_SLOTS.parts,
  contextSlot: CONTEXT_SLOT_SLOTS.parts,
  panelItem: PANEL_ITEM_SLOTS.parts,
  panelList: PANEL_LIST_SLOTS.parts,
  divider: DIVIDER_SLOTS.parts,
  masonry: MASONRY_SLOTS.parts,
  notificationBell: NOTIFICATION_BELL_SLOTS.parts,
  cardList: CARD_LIST_SLOTS.parts,
  notificationList: NOTIFICATION_LIST_SLOTS.parts,
  scrollArea: SCROLL_AREA_SLOTS.parts,
  codeBlock: CODE_BLOCK_SLOTS.parts,
  callout: CALLOUT_SLOTS.parts,
  person: PERSON_SLOTS.parts,
  flowNode: FLOW_NODE_SLOTS.parts,
  diff: DIFF_SLOTS.parts,
  highlight: HIGHLIGHT_SLOTS.parts,
  toc: TOC_SLOTS.parts,
  prevNext: PREV_NEXT_SLOTS.parts,
  modal: MODAL_SLOTS.parts,
  table: TABLE_SLOTS.parts,
  dataTable: DATA_TABLE_SLOTS.parts,
  pagination: PAGINATION_SLOTS.parts,
  eventCalendar: EVENT_CALENDAR_SLOTS.parts,
  select: SELECT_SLOTS.parts,
  calendar: CALENDAR_SLOTS.parts,
  datePicker: DATE_PICKER_SLOTS.parts,
  dateRangePicker: DATE_RANGE_PICKER_SLOTS.parts,
  inputGroup: INPUT_GROUP_SLOTS.parts,
  tooltip: TOOLTIP_SLOTS.parts,
  frame: FRAME_SLOTS.parts,
  authLayout: AUTH_LAYOUT_SLOTS.parts,
  appFooter: APP_FOOTER_SLOTS.parts,
  brandLoader: BRAND_LOADER_SLOTS.parts,
  shell: SHELL_SLOTS.parts,
  rail: RAIL_SLOTS.parts,
  pageheader: PAGEHEADER_SLOTS.parts,
  alert: ALERT_SLOTS.parts,
  countdown: COUNTDOWN_SLOTS.parts,
  empty: EMPTY_SLOTS.parts,
  shortcutsHelp: SHORTCUTS_HELP_SLOTS.parts,
  avatarGroup: AVATAR_GROUP_SLOTS.parts,
  messageBubble: MESSAGE_BUBBLE_SLOTS.parts,
  composer: COMPOSER_SLOTS.parts,
  chatDivider: CHAT_DIVIDER_SLOTS.parts,
  chatList: CHAT_LIST_SLOTS.parts,
  chatThread: CHAT_THREAD_SLOTS.parts,
  typingIndicator: TYPING_INDICATOR_SLOTS.parts,
  barChart: BAR_CHART_SLOTS.parts,
  lineChart: LINE_CHART_SLOTS.parts,
  scatterChart: SCATTER_CHART_SLOTS.parts,
  pieChart: PIE_CHART_SLOTS.parts,
  seriesSwatch: SERIES_SWATCH_SLOTS.parts,
  sparkline: SPARKLINE_SLOTS.parts,
  heatmap: HEATMAP_SLOTS.parts,
  pivot: PIVOT_SLOTS.parts,
  columnPicker: COLUMN_PICKER_SLOTS.parts,
  conditionBuilder: CONDITION_BUILDER_SLOTS.parts,
  toast: TOAST_SLOTS.parts,
  fab: FAB_SLOTS.parts,
  edgetab: EDGE_TAB_SLOTS.parts,
  progress: PROGRESS_SLOTS.parts,
  rangebar: RANGEBAR_SLOTS.parts,
  rangelegend: RANGELEGEND_SLOTS.parts,
  rangeaxis: RANGEAXIS_SLOTS.parts,
  tour: TOUR_SLOTS.parts,
  bulkBar: BULK_BAR_SLOTS.parts,
  offlineBanner: OFFLINE_BANNER_SLOTS.parts,
  unsavedBar: UNSAVED_BAR_SLOTS.parts,
  commandPalette: COMMAND_PALETTE_SLOTS.parts,
  contextMenu: CONTEXT_MENU_SLOTS.parts,
  confirm: CONFIRM_SLOTS.parts,
  viewport: VIEWPORT_SLOTS.parts,
  imageViewer: IMAGE_VIEWER_SLOTS.parts,
  loading: LOADING_SLOTS.parts,
  menuButton: MENU_BUTTON_SLOTS.parts,
  shapeSheet: SHAPE_SHEET_SLOTS.parts,
  offcanvas: OFFCANVAS_SLOTS.parts,
  splitModal: SPLIT_MODAL_SLOTS.parts,
  tree: TREE_SLOTS.parts,
  contextPanel: CONTEXT_PANEL_SLOTS.parts,
  miniNavItem: MINI_NAV_ITEM_SLOTS.parts,
  panelGroup: PANEL_GROUP_SLOTS.parts,
  accordion: ACCORDION_SLOTS.parts,
  collapsiblePanel: COLLAPSIBLE_PANEL_SLOTS.parts,
  filterPill: FILTER_PILL_SLOTS.parts,
  steps: STEPS_SLOTS.parts,
  tabs: TABS_SLOTS.parts,
  nav: NAV_SLOTS.parts,
  wizard: WIZARD_SLOTS.parts,
  tableFilter: TABLE_FILTER_SLOTS.parts,
  autocomplete: AUTOCOMPLETE_SLOTS.parts,
  button: BUTTON_SLOTS.parts,
  checkCard: CHECK_CARD_SLOTS.parts,
  checklist: CHECKLIST_SLOTS.parts,
  facetedSearch: FACETED_SEARCH_SLOTS.parts,
  fileUpload: FILE_UPLOAD_SLOTS.parts,
  check: CHECK_SLOTS.parts,
  field: FIELD_SLOTS.parts,
  input: INPUT_SLOTS.parts,
  numberStepper: NUMBER_STEPPER_SLOTS.parts,
  pinInput: PIN_INPUT_SLOTS.parts,
  passwordRequirements: PASSWORD_REQUIREMENTS_SLOTS.parts,
  rating: RATING_SLOTS.parts,
  scale: SURVEY_SCALE_SLOTS.parts,
  choiceList: CHOICE_LIST_SLOTS.parts,
  errorSummary: ERROR_SUMMARY_SLOTS.parts,
  matrix: MATRIX_SLOTS.parts,
  settingsMatrix: SETTINGS_MATRIX_SLOTS.parts,
  mailPreview: MAIL_PREVIEW_SLOTS.parts,
  versionHistory: VERSION_HISTORY_SLOTS.parts,
  blockEditor: BLOCK_EDITOR_SLOTS.parts,
  variableText: VARIABLE_TEXT_SLOTS.parts,
  rankList: RANK_LIST_SLOTS.parts,
  repeater: REPEATER_SLOTS.parts,
  constantSum: CONSTANT_SUM_SLOTS.parts,
  pushNotice: PUSH_NOTICE_SLOTS.parts,
  saveStatus: SAVE_STATUS_SLOTS.parts,
  searchChip: SEARCH_CHIP_SLOTS.parts,
  segmented: SEGMENTED_SLOTS.parts,
  rangeSlider: RANGE_SLIDER_SLOTS.parts,
  slider: SLIDER_SLOTS.parts,
  switch: SWITCH_SLOTS.parts,
  tagInput: TAG_INPUT_SLOTS.parts,
  annotation: ANNOTATION_SLOTS.parts,
  badge: BADGE_SLOTS.parts,
  comment: COMMENT_SLOTS.parts,
  commentComposer: COMMENT_COMPOSER_SLOTS.parts,
  descriptionList: DESCRIPTION_LIST_SLOTS.parts,
  fileItem: FILE_ITEM_SLOTS.parts,
  fileViewer: FILE_VIEWER_SLOTS.parts,
  stat: STAT_SLOTS.parts,
  tag: TAG_SLOTS.parts,
  timeline: TIMELINE_SLOTS.parts,
  truncate: TRUNCATE_SLOTS.parts
};

/** Nombre de un componente con partes declaradas (el que va en `data-slot` y en `KAPI_SLOTS`). */
export type KapiSlotComponent = keyof typeof KAPI_SLOTS;

/** Nombres de las partes de un componente (`"header" | "body" | …`). */
export type KapiSlotName<C extends KapiSlotComponent> = keyof (typeof KAPI_SLOTS)[C] & string;

/**
 * Clases por parte: `classNames={{ header: "mi-header" }}`. Se SUMAN a las propias del componente
 * (van al final, así que a igual especificidad ganan por orden), nunca las reemplazan.
 */
export type KapiClassNames<C extends KapiSlotComponent> = {
  [P in KapiSlotName<C>]?: string | undefined;
};
