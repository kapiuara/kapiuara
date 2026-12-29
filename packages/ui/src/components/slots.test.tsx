import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../hooks/useMediaQuery";
import { axe } from "../test/axe";
import { setMediaMatches } from "../test/matchMedia";
import { renderKapi } from "../test/renderKapi";
import { KapiPageHeader, PAGE_HEADER_PHONE_QUERY } from "./layout/KapiPageHeader";
import { KapiCodeBlock } from "./display/KapiCodeBlock";
import { KapiCallout } from "./display/KapiCallout";
import { KapiPerson } from "./display/KapiPerson";
import { KapiDiff } from "./display/KapiDiff";
import { KapiHighlight } from "./display/KapiHighlight";
import { KapiToc } from "./navigation/KapiToc";
import { KapiPrevNext } from "./navigation/KapiPrevNext";
import { KapiFlowNode } from "./display/KapiFlow";
import { KapiEdgeTab } from "./navigation/KapiEdgeTab";
import { KapiTree } from "./navigation/KapiTree";
import { KapiAccordion } from "./navigation/KapiAccordion";
import { KapiCollapsiblePanel } from "./navigation/KapiCollapsiblePanel";
import { FILTER_BAR_PHONE_QUERY, KapiFilterBar, KapiFilterBarGroup } from "./inputs/KapiFilterBar";
import { KapiTurnstile } from "./inputs/KapiTurnstile";
import { KapiFilterChips } from "./navigation/KapiFilterChips";
import { KapiSteps } from "./navigation/KapiSteps";
import { KapiTabs } from "./navigation/KapiTabs";
import { KapiNav } from "./navigation/KapiNav";
import { KapiWizard } from "./navigation/KapiWizard";
import { KapiRepeater, KapiRepeaterCell, KapiRepeaterTotal } from "./inputs/KapiRepeater";
import { KapiTableFilter } from "./data/KapiTableFilter";
import type { KapiTreeNode } from "./navigation/treeLogic";
import { KapiAccessCard } from "./layout/KapiAccessCard";
import { KapiActionList } from "./display/KapiActionList";
import { KapiProductCard } from "./layout/KapiProductCard";
import { KapiBottomNav } from "./navigation/KapiBottomNav";
import { KapiAccountMenu } from "./layout/KapiAccountMenu";
import { KapiCard } from "./layout/KapiCard";
import { KapiContextSlot } from "./layout/KapiContextSlot";
import { KapiPanelItem, KapiPanelList } from "./layout/KapiPanelParts";
import { KapiContextPanel } from "./navigation/KapiContextPanel";
import { MiniNavItem } from "./navigation/MiniNavItem";
import { KapiPanelGroup } from "./navigation/KapiPanelGroup";
import { KapiContextMenu } from "./overlays/KapiContextMenu";
import { KapiDivider } from "./layout/KapiDivider";
import { KapiMasonry } from "./layout/KapiMasonry";
import { KapiNotificationBell } from "./layout/KapiNotificationBell";
import { KapiCardList } from "./layout/KapiCardList";
import { KapiNotificationList } from "./layout/KapiNotificationList";
import { KapiScrollArea } from "./layout/KapiScrollArea";
import { KapiRail } from "./layout/KapiRail";
import { KapiAppFrame } from "./layout/KapiAppFrame";
import { KapiAppBar } from "./layout/KapiAppBar";
import { KapiAccountButton } from "./layout/KapiAccountButton";
import { KapiAppLauncher } from "./layout/KapiAppLauncher";
import { KapiAuthLayout } from "./layout/KapiAuthLayout";
import { KapiAppFooter } from "./layout/KapiAppFooter";
import { KapiBrandLoader } from "./feedback/KapiBrandLoader";
import { KapiShell } from "./layout/KapiShell";
import { KapiModal } from "./overlays/KapiModal";
import { KapiSelect } from "./inputs/KapiSelect";
import { KapiAutocomplete } from "./inputs/KapiAutocomplete";
import { KapiButton } from "./inputs/KapiButton";
import { KapiCheckCard } from "./inputs/KapiCheckCard";
import { KapiChecklist } from "./inputs/KapiChecklist";
import { KapiFacetedSearch } from "./inputs/KapiFacetedSearch";
import type { KapiFacet } from "./inputs/facetedSearchLogic";
import { KapiFileUpload } from "./inputs/KapiFileUpload";
import { KapiCheckbox } from "./inputs/KapiCheckbox";
import { KapiField } from "./inputs/KapiField";
import { KapiInput } from "./inputs/KapiInput";
import { KapiInputGroup } from "./inputs/KapiInputGroup";
import { KapiCalendar } from "./inputs/KapiCalendar";
import { KapiDatePicker } from "./inputs/KapiDatePicker";
import { KapiDateRangePicker } from "./inputs/KapiDateRangePicker";
import { KapiNumberStepper } from "./inputs/KapiNumberStepper";
import { KapiPinInput } from "./inputs/KapiPinInput";
import { KapiPasswordRequirements } from "./inputs/KapiPasswordRequirements";
import { passwordDigitRule, passwordMinLengthRule } from "./inputs/passwordRulesLogic";
import { KapiRating } from "./inputs/KapiRating";
import { KapiScale } from "./inputs/KapiScale";
import { KapiChoiceList } from "./inputs/KapiChoiceList";
import { KAPI_CHOICE_OTHER } from "./inputs/choiceListLogic";
import { KapiErrorSummary } from "./feedback/KapiErrorSummary";
import { KapiSaveStatus } from "./feedback/KapiSaveStatus";
import { KapiMatrix } from "./inputs/KapiMatrix";
import { KapiSettingsMatrix } from "./inputs/KapiSettingsMatrix";
import { KapiBlockEditor } from "./inputs/KapiBlockEditor";
import { KapiVariableText } from "./inputs/KapiVariableText";
import { KapiMailPreview } from "./display/KapiMailPreview";
import { KapiVersionHistory } from "./display/KapiVersionHistory";
import { KapiPushNotice } from "./feedback/KapiPushNotice";
import { KapiRankList } from "./inputs/KapiRankList";
import { KapiConstantSum } from "./inputs/KapiConstantSum";
import { KapiSearchChip } from "./inputs/KapiSearchChip";
import { KapiSegmented } from "./inputs/KapiSegmented";
import { KapiAccentPicker } from "./inputs/KapiAccentPicker";
import { KapiRangeSlider } from "./inputs/KapiRangeSlider";
import { KapiSlider } from "./inputs/KapiSlider";
import { KapiSwitch } from "./inputs/KapiSwitch";
import { KapiTagInput } from "./inputs/KapiTagInput";
import { KapiTable } from "./data/KapiTable";
import { KapiDataTable } from "./data/KapiDataTable";
import { KapiPagination } from "./data/KapiPagination";
import { KapiEventCalendar, type KapiCalendarEvent } from "./data/KapiEventCalendar";
import { KapiAlert } from "./feedback/KapiAlert";
import { KapiCountdown } from "./feedback/KapiCountdown";
import { KapiEmpty } from "./feedback/KapiEmpty";
import { KapiAvatarGroup } from "./display/KapiAvatarGroup";
import { KapiAnnotation } from "./display/KapiAnnotation";
import { KapiBadge } from "./display/KapiBadge";
import { KapiComment } from "./display/KapiComment";
import { KapiCommentComposer } from "./display/KapiCommentComposer";
import { KapiDescriptionList } from "./display/KapiDescriptionList";
import { KapiFileItem } from "./display/KapiFileItem";
import { KapiFileViewer } from "./display/KapiFileViewer";
import { KapiStat } from "./display/KapiStat";
import { KapiTag } from "./display/KapiTag";
import { KapiTimeline } from "./display/KapiTimeline";
import { KapiTruncate } from "./display/KapiTruncate";
import { KapiMessageBubble } from "./chat/KapiMessageBubble";
import { KapiComposer } from "./chat/KapiComposer";
import { KapiChatDivider } from "./chat/KapiChatDivider";
import { KapiChatList } from "./chat/KapiChatList";
import { KapiChatThread } from "./chat/KapiChatThread";
import { KapiTypingIndicator } from "./chat/KapiTypingIndicator";
import { KapiBarChart } from "./data/KapiBarChart";
import { KapiLineChart } from "./data/KapiLineChart";
import { KapiScatterChart } from "./data/KapiScatterChart";
import { KapiPieChart } from "./data/KapiPieChart";
import { KapiSeriesSwatch } from "./data/KapiSeriesSwatch";
import { KapiSparkline } from "./data/KapiSparkline";
import { KapiHeatmap } from "./data/KapiHeatmap";
import { KapiPivot } from "./data/KapiPivot";
import { KapiColumnPicker } from "./data/KapiColumnPicker";
import { KapiConditionBuilder } from "./data/KapiConditionBuilder";
import { KapiToastContainer } from "./feedback/KapiToastContainer";
import { kapiToast, toastStore } from "./feedback/toastStore";
import { KapiFab } from "./feedback/KapiFab";
import { KapiProgress } from "./feedback/KapiProgress";
import { KapiRangeAxis, KapiRangeBar, KapiRangeLegend } from "./display/KapiRangeBar";
import { KapiTour } from "./feedback/KapiTour";
import { KapiBulkBar } from "./feedback/KapiBulkBar";
import { KapiOfflineBanner } from "./feedback/KapiOfflineBanner";
import { KapiUnsavedBar } from "./feedback/KapiUnsavedBar";
import { KapiShortcutsHelp } from "./overlays/KapiShortcutsHelp";
import { KapiCommandPalette } from "./overlays/KapiCommandPalette";
import { KapiConfirm } from "./overlays/KapiConfirm";
import { KapiViewport } from "./overlays/KapiViewport";
import { KapiImageViewer } from "./overlays/KapiImageViewer";
import { KapiLoading } from "./overlays/KapiLoading";
import { KapiMenuButton } from "./overlays/KapiMenuButton";
import { KapiShapeSheet } from "./overlays/KapiShapeSheet";
import { KapiOffcanvas } from "./overlays/KapiOffcanvas";
import { KapiSplitModal } from "./overlays/KapiSplitModal";
import { KapiTooltip } from "./overlays/KapiTooltip";
import { hotkeyRegistry } from "../hooks/hotkeyRegistry";
import { KAPI_SLOTS, type KapiClassNames, type KapiSlotComponent } from "./slotCatalog";
import { slotName } from "./slotsLogic";

/*
 * El DOM real del override por partes. `slotCoverage.test.ts` mira el código; esto mira lo que se
 * dibuja: por cada componente con partes declaradas, se le pasa un `classNames` con una marca por
 * parte y se exige que CADA parte aparezca en el DOM con su `data-slot` estable, su clase interna (el
 * contrato viejo) y la marca del consumidor. Una parte declarada que el componente no dibuja, o que
 * dibuja sin `data-slot`, o que ignora `classNames`, falla acá nombrando componente y parte.
 */

type Marks<C extends KapiSlotComponent> = KapiClassNames<C>;

const marks = <C extends KapiSlotComponent>(component: C): Marks<C> =>
  Object.fromEntries(
    Object.keys(KAPI_SLOTS[component]).map((part) => [part, `x-${component}-${part}`])
  ) as Marks<C>;

const aCelular = () => act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
const aEscritorio = () =>
  act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false }));

const rows = [
  { id: "1", name: "Ana" },
  { id: "2", name: "Beto" }
];
const columns = [{ key: "name" as const, label: "Nombre" }];
const options = [
  {
    label: "Letras",
    options: [
      { value: "a", label: "A" },
      { value: "b", label: "B" }
    ]
  },
  { label: "Números", options: [{ value: "1", label: "Uno" }] }
];

// El registro de atajos es un singleton de módulo y `KapiShortcutsHelp` dibuja sus partes sólo si
// hay al menos un atajo con descripción: sin esto, su fixture no tendría ninguna fila que medir.
hotkeyRegistry.register({ combo: "mod+k", description: "Buscar", group: "Navegación" });

// El store de toasts es global al módulo: lo que deja un fixture lo vería el siguiente test.
afterEach(() => act(() => toastStore.getSnapshot().forEach((t) => toastStore.remove(t.id))));

/*
 * Geometría simulada para `KapiScrollArea`: en jsdom `clientWidth`/`scrollWidth` valen 0, así que
 * no habría ningún borde con más contenido y las zonas de paginado (la parte `edge`) no se
 * dibujarían nunca. Se simula con getters en el prototipo, igual que en `KapiScrollArea.test.tsx`, y
 * tiene que estar puesta ANTES del render porque la primera medición es sincrónica en el layout
 * effect — de ahí que la llame el fixture y no un `after`. Con `scrollLeft` en 0 sobra contenido
 * sólo al final, que es la zona que alcanza para la parte.
 */
const SCROLL_GEO = { clientWidth: 200, scrollWidth: 1000, clientHeight: 100, scrollHeight: 500 } as const;
const conGeometriaDeScroll = () => {
  for (const key of Object.keys(SCROLL_GEO) as Array<keyof typeof SCROLL_GEO>)
    Object.defineProperty(HTMLElement.prototype, key, {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains("kapi-scroll-area__viewport") ? SCROLL_GEO[key] : 0;
      }
    });
};
// Repone el getter de jsdom (devuelve 0) para no contaminar al resto del archivo.
afterEach(() => {
  for (const key of Object.keys(SCROLL_GEO))
    Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => 0 });
});

const BELL_NOW = new Date("2026-03-12T12:00:00.000Z");
const BELL_ITEMS = [
  {
    id: "a",
    title: "Recordatorio",
    description: "Vence mañana",
    date: "2026-03-12T11:00:00.000Z",
    icon: <span>•</span>
  }
];

/** El ítem con todo: origen, motivo con enlace y acciones. */
const RICH_NOTIFICATIONS = BELL_ITEMS.map((item) => ({
  ...item,
  source: { id: "s", label: "Agenda" },
  reason: { text: "Porque sigues este tema.", href: "/avisos" },
  actions: [{ id: "read", label: "Marcar como leída" }]
}));

const BAR_CATS = ["Ene", "Feb", "Mar"];
const PIE_SLICES = [
  { id: "a", label: "Activo", value: 60 },
  { id: "p", label: "Pasivo", value: 40 }
];
const BAR_SERIES = [
  { id: "a", label: "Norte", values: [3, 5, 4] },
  { id: "b", label: "Sur", values: [2, 4, 6] }
];
const SCATTER_SERIES = [
  {
    id: "a",
    label: "Grupo A",
    points: [
      { x: 1, y: 2 },
      { x: 2, y: 4 }
    ]
  },
  {
    id: "b",
    label: "Grupo B",
    points: [
      { x: 3, y: 1 },
      { x: 4, y: 3 }
    ]
  }
];
const HEAT_ROWS = ["Lun", "Mar"];
const HEAT_COLS = ["AM", "PM"];
const HEAT_VALUES = [
  [1, 5],
  [3, 9]
];

/** Columna copiable: es lo único que dibuja el envoltorio de celda (`cell`/`cellValue`/`cellCopy`). */
const COPY_COLUMNS = [
  { key: "name" as const, label: "Nombre", copyable: true, secondary: () => "Segunda línea" }
];

/* Mes fijo: ni el calendario ni su captura dependen de la fecha de hoy. */
const EVCAL_MONTH = new Date(2026, 10, 1);

/* Mes fijo del calendario y los dos pickers (noviembre de 2026): nada depende de la fecha de hoy. */
const DP_MONTH = new Date(2026, 10, 1);
const EVCAL_EVENTS: KapiCalendarEvent[] = [
  { id: "a", title: "Mesa de examen", start: new Date(2026, 10, 10), slot: 2, detail: "Aula 3" },
  { id: "b", title: "Inscripción", start: new Date(2026, 10, 10), end: new Date(2026, 10, 12), slot: 3 },
  { id: "c", title: "Consejo", start: new Date(2026, 10, 10) }
];

const CHECKLIST_ITEMS = [
  { id: "a", label: "Alta", text: "Alta", description: "Crea el legajo" },
  { id: "b", label: "Baja", text: "Baja" }
];
const FACETS: KapiFacet[] = [
  {
    key: "estado",
    label: "Estado",
    kind: "list",
    options: [{ value: "pend", label: "Pendiente", count: 4 }],
    apply: () => {}
  }
];
const DATE_FACETS: KapiFacet[] = [{ key: "desde", label: "Fecha desde", kind: "date", apply: () => {} }];
/** Un archivo que se "pega" en la zona: es la única puerta que no necesita un diálogo del sistema. */
const unArchivo = (name: string) => new File(["x"], name, { type: "image/png" });

type Fixture = {
  /** Cada render aporta un subconjunto de las partes; la unión tiene que dar todas. */
  renders: Array<{ ui: ReactElement; after?: (r: ReturnType<typeof renderKapi>) => Promise<void> | void }>;
};

const EmptiedBlocks = ({ classNames }: { classNames: Marks<"blockEditor"> }) => {
  const [blocks, setBlocks] = useState([{ id: "a", type: "line" }]);
  return (
    <KapiBlockEditor
      value={blocks}
      onChange={setBlocks}
      types={{ line: { label: "Línea" } }}
      classNames={classNames}
    />
  );
};

const FIXTURES: { [C in KapiSlotComponent]: (m: Marks<C>) => Fixture } = {
  alert: (m) => ({
    // `onClose` dibuja el botón de cerrar; sin él esa parte no existe.
    renders: [
      {
        ui: (
          <KapiAlert
            title="Atención"
            onClose={() => {}}
            action={<button type="button">Revisar</button>}
            classNames={m}
          >
            Revisá los datos
          </KapiAlert>
        )
      }
    ]
  }),
  avatarGroup: (m) => ({
    // Más ítems que `max`, que es lo único que dibuja el "+N".
    renders: [
      {
        ui: (
          <KapiAvatarGroup
            max={2}
            items={[{ name: "Ana" }, { name: "Beto" }, { name: "Cris" }, { name: "Dani" }]}
            classNames={m}
          />
        )
      }
    ]
  }),
  countdown: (m) => ({
    // Fecha lejana y fija: con el plazo vencido el componente esconde el prefijo.
    renders: [{ ui: <KapiCountdown to="2099-01-01T00:00:00.000Z" prefix="Cierra en" classNames={m} /> }]
  }),
  empty: (m) => ({
    renders: [
      {
        ui: (
          <KapiEmpty
            icon={<span>•</span>}
            title="Sin resultados"
            description="Probá con otro filtro"
            action={<button type="button">Limpiar</button>}
            classNames={m}
          />
        )
      }
    ]
  }),
  messageBubble: (m) => ({
    // Saliente con hora y estado (autor sólo se dibuja en entrantes): dos renders cubren todas las partes.
    renders: [
      {
        ui: (
          <KapiMessageBubble author="Ana" reply="Cita" media={<span>img</span>} time="10:42" classNames={m}>
            Hola
          </KapiMessageBubble>
        )
      },
      {
        ui: (
          <KapiMessageBubble outgoing time="10:43" status="read" classNames={m}>
            Chau
          </KapiMessageBubble>
        )
      }
    ]
  }),
  composer: (m) => ({
    // `leading` dibuja el `side`; sin él esa parte no existe.
    renders: [{ ui: <KapiComposer onSubmit={() => {}} leading={<span>+</span>} classNames={m} /> }]
  }),
  chatDivider: (m) => ({ renders: [{ ui: <KapiChatDivider classNames={m}>Hoy</KapiChatDivider> }] }),
  chatList: (m) => ({
    renders: [
      {
        ui: (
          <KapiChatList
            items={[{ id: "a", name: "Ana", preview: "Hola", time: "10:42" }]}
            activeId="a"
            classNames={m}
          />
        )
      }
    ]
  }),
  chatThread: (m) => ({
    // La píldora sólo existe con el hilo despegado del fondo y mensajes sin ver. jsdom no calcula
    // layout (el hilo siempre está "al fondo"), así que se simulan las métricas a mano y se vuelve a
    // renderizar, igual que `KapiChatThread.test.tsx`.
    renders: [
      {
        ui: <KapiChatThread classNames={m}>x</KapiChatThread>,
        after: ({ container, rerender }) => {
          const scroll = container.querySelector<HTMLElement>('[data-slot="chatThread-scroll"]')!;
          for (const [key, value] of Object.entries({ scrollTop: 0, scrollHeight: 1000, clientHeight: 200 }))
            Object.defineProperty(scroll, key, { configurable: true, writable: true, value });
          rerender(
            <KapiChatThread classNames={m} unseen={3}>
              x
            </KapiChatThread>
          );
        }
      }
    ]
  }),
  typingIndicator: (m) => ({
    renders: [{ ui: <KapiTypingIndicator names={["Ana"]} classNames={m} /> }]
  }),
  barChart: (m) => ({
    // Tres renders porque las partes viven en estados distintos: el gráfico con dos series (la
    // leyenda sólo existe con más de una), la vista de tabla y el estado vacío.
    renders: [
      {
        ui: (
          <KapiBarChart
            title="Ventas"
            axisLabel="Unidades"
            categories={BAR_CATS}
            series={BAR_SERIES}
            classNames={m}
          />
        )
      },
      {
        ui: (
          <KapiBarChart
            title="Ventas"
            categories={BAR_CATS}
            series={BAR_SERIES}
            defaultView="table"
            classNames={m}
          />
        )
      },
      { ui: <KapiBarChart title="Ventas" categories={[]} series={[]} classNames={m} /> },
      // `center` only exists in the diverging form.
      {
        ui: <KapiBarChart title="Ventas" categories={BAR_CATS} series={BAR_SERIES} diverging classNames={m} />
      }
    ]
  }),
  lineChart: (m) => ({
    // El área sólo se dibuja con UNA serie y la etiqueta del extremo sólo con varias: son dos
    // gráficos distintos. Más la tabla y el vacío, como en las barras.
    renders: [
      {
        ui: (
          <KapiLineChart
            title="Tendencia"
            categories={BAR_CATS}
            series={BAR_SERIES.slice(0, 1)}
            area
            classNames={m}
          />
        )
      },
      { ui: <KapiLineChart title="Tendencia" categories={BAR_CATS} series={BAR_SERIES} classNames={m} /> },
      {
        ui: (
          <KapiLineChart
            title="Tendencia"
            categories={BAR_CATS}
            series={BAR_SERIES}
            defaultView="table"
            classNames={m}
          />
        )
      },
      { ui: <KapiLineChart title="Tendencia" categories={[]} series={[]} classNames={m} /> }
    ]
  }),
  scatterChart: (m) => ({
    renders: [
      { ui: <KapiScatterChart title="Dispersión" series={SCATTER_SERIES} classNames={m} /> },
      {
        ui: <KapiScatterChart title="Dispersión" series={SCATTER_SERIES} defaultView="table" classNames={m} />
      },
      { ui: <KapiScatterChart title="Dispersión" series={[]} classNames={m} /> }
    ]
  }),
  pieChart: (m) => ({
    // El centro sólo existe en el anillo; más la tabla y el vacío, como en las barras.
    renders: [
      { ui: <KapiPieChart title="Composición" slices={PIE_SLICES} variant="donut" classNames={m} /> },
      { ui: <KapiPieChart title="Composición" slices={PIE_SLICES} defaultView="table" classNames={m} /> },
      { ui: <KapiPieChart title="Composición" slices={[]} classNames={m} /> }
    ]
  }),
  seriesSwatch: (m) => ({
    renders: [{ ui: <KapiSeriesSwatch series={2} label="Gastos" classNames={m} /> }]
  }),
  sparkline: (m) => ({
    // `area` dibuja el relleno; `last` (por defecto) el punto final.
    renders: [{ ui: <KapiSparkline values={[3, 5, 4, 8]} area classNames={m} /> }]
  }),
  heatmap: (m) => ({
    renders: [
      {
        ui: (
          <KapiHeatmap
            title="Actividad"
            rows={HEAT_ROWS}
            columns={HEAT_COLS}
            values={HEAT_VALUES}
            rowValue={(row) => row.total}
            formatValue={(value) => `${value} %`}
            classNames={m}
          />
        )
      },
      {
        ui: (
          <KapiHeatmap
            title="Actividad"
            rows={HEAT_ROWS}
            columns={HEAT_COLS}
            values={HEAT_VALUES}
            defaultView="table"
            classNames={m}
          />
        )
      },
      { ui: <KapiHeatmap title="Actividad" rows={[]} columns={[]} values={[]} classNames={m} /> }
    ]
  }),
  pivot: (m) => ({
    renders: [
      {
        ui: (
          <KapiPivot
            data={[{ a: "x", b: "y", n: 1 }]}
            dimensions={[
              { key: "a", label: "A" },
              { key: "b", label: "B" }
            ]}
            measures={[{ key: "n", label: "N" }]}
            defaultValue={{ rows: ["a", "b"], columns: [], measures: ["n"], filters: {} }}
            classNames={m}
          />
        ),
        // El panel es lo que abre un chip; el otro botón «A» es el encabezado que ordena.
        after: async ({ user, baseElement }) => {
          await user.click(within(baseElement).getByRole("button", { name: "A", expanded: false }));
        }
      },
      { ui: <KapiPivot data={[]} dimensions={[]} measures={[]} classNames={m} /> }
    ]
  }),
  conditionBuilder: (m) => ({
    renders: [
      {
        ui: (
          <KapiConditionBuilder
            columns={[{ key: "a", label: "A", type: "text" }]}
            defaultValue={[{ id: "1", join: "and", column: "a", op: "contains", value: "x" }]}
            classNames={m}
          />
        )
      }
    ]
  }),
  columnPicker: (m) => ({
    renders: [
      {
        ui: (
          <KapiColumnPicker
            columns={[{ key: "a", label: "A", type: "number" }]}
            defaultValue={[{ key: "a" }]}
            classNames={m}
          />
        ),
        after: async ({ user, baseElement }) => {
          await user.click(within(baseElement).getByRole("button", { name: "A" }));
        }
      },
      { ui: <KapiColumnPicker columns={[]} classNames={m} /> }
    ]
  }),
  toast: (m) => ({
    // El store es global: se vacía antes y después. Hace falta uno `danger` (va al grupo `urgent`) y
    // otro con descripción y acción (las dos partes opcionales); el resto sale de cualquier aviso.
    renders: [
      {
        ui: <KapiToastContainer classNames={m} />,
        after: () => {
          act(() => {
            kapiToast.show({
              tone: "danger",
              title: "Falló",
              description: "Reintentá",
              action: { label: "Reintentar", onClick: () => {} },
              duration: Infinity
            });
            kapiToast.show({ tone: "success", title: "Guardado", duration: Infinity });
          });
        }
      }
    ]
  }),
  fab: (m) => ({
    // Un solo render con dos FAB: el speed-dial (acciones) y el que abre un panel con título. Van juntos
    // y no en dos renders porque `KapiFab` portalea a la PRIMERA raíz `.kapi` del documento: un segundo
    // render dibujaría el suyo en el contenedor del primero y el scope de este no lo vería.
    renders: [
      {
        ui: (
          <>
            <KapiFab
              defaultOpen
              label="Acciones"
              actions={[{ label: "Nuevo", icon: <span>+</span> }]}
              classNames={m}
            />
            <KapiFab
              defaultOpen
              label="Herramientas"
              panel={<span>Contenido</span>}
              panelTitle="Herramientas"
              classNames={m}
            />
          </>
        )
      }
    ]
  }),
  progress: (m) => ({
    // Barra y anillo dibujan partes distintas; `label` y `showValue` abren `head`/`value`/`center`.
    renders: [
      { ui: <KapiProgress value={40} label="Avance" showValue classNames={m} /> },
      { ui: <KapiProgress variant="circle" value={40} label="Avance" showValue classNames={m} /> }
    ]
  }),
  rangebar: (m) => ({
    renders: [
      {
        ui: (
          <KapiRangeBar min={6} max={20} segments={[{ from: 8, to: 15, label: "Horario" }]} classNames={m} />
        )
      }
    ]
  }),
  rangelegend: (m) => ({
    renders: [{ ui: <KapiRangeLegend items={[{ label: "Fichado" }]} classNames={m} /> }]
  }),
  rangeaxis: (m) => ({
    renders: [{ ui: <KapiRangeAxis min={6} max={20} ticks={[6, 13, 20]} classNames={m} /> }]
  }),
  tour: (m) => ({
    // El paso apunta a un elemento que tiene que existir: sin él el tour se cierra solo.
    renders: [
      {
        ui: (
          <>
            <button type="button" id="slots-tour-target">
              Objetivo
            </button>
            <KapiTour
              open
              onClose={() => {}}
              steps={[
                { element: "#slots-tour-target", title: "Paso uno", description: "Acá" },
                { element: "#slots-tour-target", title: "Paso dos", description: "Y acá" }
              ]}
              classNames={m}
            />
          </>
        )
      }
    ]
  }),
  bulkBar: (m) => ({
    renders: [
      {
        ui: (
          <KapiBulkBar count={2} onClear={() => {}} classNames={m}>
            <button type="button">Eliminar</button>
          </KapiBulkBar>
        )
      }
    ]
  }),
  offlineBanner: (m) => ({
    renders: [{ ui: <KapiOfflineBanner forceOffline classNames={m} /> }]
  }),
  unsavedBar: (m) => ({
    renders: [{ ui: <KapiUnsavedBar count={3} onDiscard={() => {}} onSave={() => {}} classNames={m} /> }]
  }),
  shortcutsHelp: (m) => ({
    // La lista sale del registro de atajos, que es un singleton de módulo: se da de alta uno al
    // cargar el archivo (ver arriba) para que haya una fila que medir.
    renders: [{ ui: <KapiShortcutsHelp open onClose={() => {}} mac={false} classNames={m} /> }]
  }),
  commandPalette: (m) => ({
    // Con comandos salen `group`, `groupLabel`, `item` y sus tres contenidos; sin grupos sale `empty`.
    // Van juntas en UN render: la paleta portalea a la PRIMERA raíz `.kapi` del documento, y un segundo
    // `renderKapi` dibujaría la suya en el contenedor del primero.
    renders: [
      {
        ui: (
          <>
            <KapiCommandPalette
              open
              onClose={() => {}}
              groups={[
                {
                  id: "ir",
                  label: "Ir a",
                  commands: [
                    {
                      id: "inicio",
                      label: "Inicio",
                      icon: <span>i</span>,
                      trailing: <span>G I</span>,
                      onSelect: () => {}
                    }
                  ]
                }
              ]}
              classNames={m}
            />
            <KapiCommandPalette open onClose={() => {}} groups={[]} classNames={m} />
          </>
        )
      }
    ]
  }),
  confirm: (m) => ({
    // `error` e `input` dependen de su prop: sin ellas no se dibujan.
    renders: [
      {
        ui: (
          <KapiConfirm
            open
            title="¿Seguro?"
            message="Detalle"
            input={{ label: "Motivo" }}
            error="No se pudo"
            onConfirm={() => {}}
            onClose={() => {}}
            classNames={m}
          />
        )
      }
    ]
  }),
  viewport: (m) => ({
    renders: [
      {
        ui: (
          <KapiViewport contentWidth={100} contentHeight={100} classNames={m}>
            <span>Plano</span>
          </KapiViewport>
        )
      }
    ]
  }),
  imageViewer: (m) => ({
    // Con dos imágenes salen `count`, `prev` y `next`; la primera trae pie.
    renders: [
      {
        ui: (
          <KapiImageViewer
            open
            onClose={() => {}}
            images={[
              { src: "a.png", alt: "Primera", caption: "Pie", width: 100, height: 100 },
              { src: "b.png", alt: "Segunda", width: 100, height: 100 }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  loading: (m) => ({
    renders: [{ ui: <KapiLoading open message="Procesando" classNames={m} /> }]
  }),
  menuButton: (m) => ({
    renders: [
      {
        ui: (
          <KapiMenuButton label="Acciones" items={[{ label: "Editar", onClick: () => {} }]} classNames={m} />
        )
      }
    ]
  }),
  shapeSheet: (m) => ({
    renders: [
      {
        ui: (
          <KapiShapeSheet title="Nuevo" defaultOpen classNames={m}>
            <button type="button">Dentro</button>
          </KapiShapeSheet>
        )
      }
    ]
  }),
  offcanvas: (m) => ({
    // `resize` pide `resizable`; el acompañante necesita título y `onClose` para dibujar su cabecera
    // completa, además de subtítulo y pie. `side="right"` es el único lado que lo admite junto al resize.
    renders: [
      {
        ui: (
          <KapiOffcanvas
            open
            onClose={() => {}}
            title="Panel"
            subtitle="Sub"
            footer={<span>Pie</span>}
            resizable
            companion={{
              open: true,
              title: "Acompañante",
              subtitle: "Sub acompañante",
              footer: <span>Pie acompañante</span>,
              onClose: () => {},
              children: <span>Contenido</span>
            }}
            classNames={m}
          >
            Cuerpo
          </KapiOffcanvas>
        )
      }
    ]
  }),
  tree: (m) => {
    const NODOS: KapiTreeNode[] = [
      {
        id: "fac",
        label: "Facultades",
        children: [{ id: "ing", label: "Ingeniería" }]
      },
      // Con `loading` sale el spinner; con `hasChildren` el nodo es expandible y tiene chevron.
      { id: "car", label: "Carreras", hasChildren: true, loading: true }
    ];
    return {
      renders: [
        // Expandido: raíz, grupo, nodo, fila, chevron y etiqueta, más el spinner del que carga.
        { ui: <KapiTree aria-label="Unidades" nodes={NODOS} defaultExpandedIds={["fac"]} classNames={m} /> },
        // Dentro de una rama: el encabezado con volver y su nombre.
        {
          ui: (
            <KapiTree
              aria-label="Unidades"
              nodes={NODOS}
              opensAsBranch={() => true}
              defaultBranchId="fac"
              classNames={m}
            />
          )
        },
        {
          // El botón de reintentar sólo existe después de que una carga falle.
          ui: (
            <KapiTree
              aria-label="Unidades"
              nodes={[{ id: "fac", label: "Facultades", hasChildren: true }]}
              loadChildren={() => Promise.reject(new Error("502"))}
              classNames={m}
            />
          ),
          after: async ({ user, container }) => {
            within(container).getByRole("treeitem", { name: "Facultades" }).focus();
            await user.keyboard("{ArrowRight}");
            await waitFor(() => expect(container.querySelector('[data-slot="tree-retry"]')).not.toBeNull());
          }
        },
        {
          // El campo de renombrar aparece con F2.
          ui: (
            <KapiTree
              aria-label="Unidades"
              nodes={[{ id: "fac", label: "Facultades" }]}
              onRename={() => {}}
              classNames={m}
            />
          ),
          after: async ({ user, container }) => {
            within(container).getByRole("treeitem", { name: "Facultades" }).focus();
            await user.keyboard("{F2}");
            await waitFor(() => expect(container.querySelector('[data-slot="tree-rename"]')).not.toBeNull());
          }
        },
        {
          // El botón de acciones necesita que el nodo tenga alguna.
          ui: (
            <KapiTree
              aria-label="Unidades"
              nodes={[{ id: "fac", label: "Facultades", count: 3 }]}
              renderIcon={() => <svg />}
              nodeActions={() => [{ label: "Borrar" }]}
              classNames={m}
            />
          )
        },
        {
          // El buscador, y el aviso de que nada coincide.
          ui: (
            <KapiTree
              aria-label="Unidades"
              nodes={[{ id: "fac", label: "Facultades" }]}
              searchable
              classNames={m}
            />
          ),
          after: async ({ user, container }) => {
            await user.type(within(container).getByRole("searchbox"), "zzz");
          }
        }
      ]
    };
  },
  accordion: (m) => ({
    // Con un ítem abierto salen la región y su contenido; cerrado no se dibujan.
    renders: [
      {
        ui: (
          <KapiAccordion
            items={[
              { id: "a", title: "Inscripción", content: <p>Cómo inscribirse</p> },
              { id: "b", title: "Becas", content: <p>Requisitos</p> }
            ]}
            defaultOpenIds={["a"]}
            classNames={m}
          />
        )
      }
    ]
  }),
  collapsiblePanel: (m) => ({
    // Las dos caras del panel se excluyen: `strip` sólo existe plegado, `head`/`body` sólo abierto.
    renders: [
      {
        ui: (
          <KapiCollapsiblePanel header={<b>Detalle</b>} aria-label="Detalle" classNames={m}>
            <p>Cuerpo</p>
          </KapiCollapsiblePanel>
        )
      },
      {
        ui: (
          <KapiCollapsiblePanel
            collapsed
            header={<b>Detalle</b>}
            strip={<span>Avisos</span>}
            aria-label="Detalle"
            classNames={m}
          >
            <p>Cuerpo</p>
          </KapiCollapsiblePanel>
        )
      }
    ]
  }),
  filterPill: (m) => ({
    // El contador sólo se dibuja con `count`.
    renders: [
      {
        ui: (
          <KapiFilterChips
            aria-label="Filtrar"
            items={[
              { id: "todo", label: "Todo", count: 12 },
              { id: "mio", label: "Míos" }
            ]}
            defaultValue="todo"
            classNames={m}
          />
        )
      }
    ]
  }),
  steps: (m) => ({
    // `button` necesita `onSelect` (sin él los pasos no son clickeables) y `description` un `description`.
    renders: [
      {
        ui: (
          <KapiSteps
            aria-label="Circuito"
            steps={[
              { id: "ini", label: "Iniciado", description: "Ya se cargó" },
              { id: "rev", label: "En revisión" }
            ]}
            current="rev"
            onSelect={() => {}}
            classNames={m}
          />
        )
      }
    ]
  }),
  tabs: (m) => ({
    // El número de la pestaña sale sólo con `count`.
    renders: [
      {
        ui: (
          <KapiTabs
            aria-label="Secciones"
            items={[
              { id: "docs", label: "Documentos", count: 3 },
              { id: "hist", label: "Historial" }
            ]}
            value="docs"
            onChange={() => {}}
            classNames={m}
          />
        )
      }
    ]
  }),
  nav: (m) => ({
    // El indicador sólo existe con `underline`/`pills` (el default es `underline`).
    renders: [
      {
        ui: (
          <KapiNav
            aria-label="Secciones"
            items={[
              { id: "a", label: "Altas", href: "/a" },
              { id: "b", label: "Bajas", href: "/b" }
            ]}
            activeId="a"
            classNames={m}
          />
        )
      },
      {
        // La forma agrupada, plegable y con buscador; buscar algo que no está dibuja el vacío.
        ui: (
          <KapiNav
            aria-label="Secciones"
            groups={[{ id: "g", label: "General", items: [{ id: "a", label: "Altas" }] }]}
            activeId="a"
            collapsible
            searchable
            classNames={m}
          />
        )
      },
      {
        ui: (
          <KapiNav
            aria-label="Secciones"
            groups={[{ id: "g", label: "General", items: [{ id: "a", label: "Altas" }] }]}
            searchable
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.type(container.querySelector("input")!, "zzz");
        }
      }
    ]
  }),
  wizard: (m) => ({
    /* Las dos orientaciones dibujan partes DISTINTAS, no las mismas movidas: en horizontal la barra
       es `steps`/`step`, en vertical es `rail`/`verticalStep`/`dot`. Hacen falta los dos renders. */
    renders: [
      {
        ui: (
          <KapiWizard
            titleAs="h2"
            steps={[
              { title: "Datos", desc: "Quién sos", content: <p>Uno</p> },
              { title: "Adjuntos", content: <p>Dos</p> }
            ]}
            classNames={m}
          />
        )
      },
      {
        ui: (
          <KapiWizard
            orientation="vertical"
            steps={[
              { title: "Datos", desc: "Quién sos", content: <p>Uno</p> },
              { title: "Adjuntos", content: <p>Dos</p> }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  tableFilter: (m) => ({
    // El contador sólo se dibuja con `count` Y filtro activo: sin texto no hay nada que contar.
    renders: [
      {
        ui: (
          <KapiTableFilter
            value={{ text: "juan", column: null }}
            onChange={() => {}}
            columns={[
              { key: "nombre", label: "Nombre" },
              { key: "dni", label: "DNI" }
            ]}
            count={{ shown: 2, total: 40 }}
            label="Buscar"
            classNames={m}
          />
        )
      }
    ]
  }),
  splitModal: (m) => ({
    // Con `aside` abierto salen el panel lateral y su cabecera; `split` y las partes de la tarjeta
    // principal salen de cualquier render.
    renders: [
      {
        ui: (
          <KapiSplitModal
            open
            title="Principal"
            subtitle="Sub"
            footer={<span>Pie</span>}
            onClose={() => {}}
            aside={{
              open: true,
              title: "Lateral",
              footer: <span>Pie lateral</span>,
              onClose: () => {},
              children: <span>Detalle</span>
            }}
            classNames={m}
          >
            Cuerpo
          </KapiSplitModal>
        )
      }
    ]
  }),
  person: (m) => ({
    renders: [{ ui: <KapiPerson name="Ana Pérez" detail="ana@example.org" classNames={m} /> }]
  }),
  flowNode: (m) => ({
    renders: [
      { ui: <KapiFlowNode title="Firmada" subtitle="12/03" icon={<svg />} aside="x2" classNames={m} /> }
    ]
  }),
  prevNext: (m) => ({
    renders: [
      {
        ui: (
          <KapiPrevNext
            prev={{ title: "Alta", href: "/alta" }}
            next={{ title: "Baja", href: "/baja" }}
            classNames={m}
          />
        )
      }
    ]
  }),
  callout: (m) => ({
    renders: [
      {
        ui: (
          <KapiCallout title="Título" classNames={m}>
            Contenido
          </KapiCallout>
        )
      }
    ]
  }),
  codeBlock: (m) => ({
    renders: [{ ui: <KapiCodeBlock code={"a\nb"} title="archivo.ts" lineNumbers classNames={m} /> }]
  }),
  diff: (m) => ({
    renders: [
      // Dos renders: el primero trae el cuerpo con sus tramos, el segundo el aviso de "sin
      // diferencias", que es la única parte que no aparece cuando sí las hay.
      {
        ui: (
          <KapiDiff
            // El cambio va DESPUÉS de un tramo largo igual: así hay líneas ocultas antes y
            // aparece el aviso `skip`, que con el cambio al principio nunca se dibuja.
            before={Array.from({ length: 12 }, (_, i) => `x${i}`).join("\n") + "\nviejo"}
            after={Array.from({ length: 12 }, (_, i) => `x${i}`).join("\n") + "\nnuevo"}
            context={1}
            classNames={m}
          />
        )
      },
      { ui: <KapiDiff before="igual" after="igual" classNames={m} /> }
    ]
  }),
  highlight: (m) => ({
    renders: [{ ui: <KapiHighlight text="un trámite" query="trámite" classNames={m} /> }]
  }),
  edgetab: (m) => ({
    // Con `icon`, porque esa parte sólo se dibuja cuando hay ícono.
    renders: [
      {
        ui: <KapiEdgeTab label="Índice" icon={<svg />} classNames={m} />
      }
    ]
  }),
  toc: (m) => ({
    renders: [
      {
        ui: (
          <KapiToc heading="En esta página" items={[{ id: "a", label: "Uno" }]} activeId="a" classNames={m} />
        )
      }
    ]
  }),
  card: (m) => ({
    renders: [
      {
        ui: (
          <KapiCard
            title="Título"
            actions={<button type="button">Acción</button>}
            footer="Pie"
            classNames={m}
          >
            Cuerpo
          </KapiCard>
        )
      }
    ]
  }),
  productCard: (m) => ({
    // Dos renders: con `logo` sale la imagen; sin logo, `symbol` dentro del recuadro. La acción
    // (`href`) dibuja `name`; `unavailable`, `status`.
    renders: [
      {
        ui: (
          <KapiProductCard
            name="Biblioteca"
            description="Préstamos y reservas"
            meta="v2.1"
            logo="/logo.svg"
            badges={<span>Nueva</span>}
            actions={<button type="button">Favorita</button>}
            href="/biblioteca"
            unavailable
            classNames={m}
          />
        )
      },
      // Sin logo y con `symbol`: la imagen del símbolo dentro del recuadro.
      { ui: <KapiProductCard name="Biblioteca" symbol="/simbolo.svg" classNames={m} /> }
    ]
  }),
  bottomNav: (m) => ({
    renders: [
      {
        ui: (
          <KapiBottomNav
            items={[{ id: "a", label: "Inicio", icon: <span>•</span> }]}
            activeId="a"
            classNames={m}
          />
        )
      }
    ]
  }),
  actionList: (m) => ({
    // Una fila con todo (bajada y estado) dibuja las partes; buscar algo que no está, el vacío.
    renders: [
      {
        ui: (
          <KapiActionList
            searchable
            groups={[
              {
                id: "g",
                label: "Cuenta",
                items: [
                  { id: "a", title: "Vincular", description: "Asocia el usuario", tag: <span>Nuevo</span> }
                ]
              }
            ]}
            classNames={m}
          />
        )
      },
      {
        ui: <KapiActionList searchable items={[{ id: "a", title: "Vincular" }]} classNames={m} />,
        after: async ({ user, container }) => {
          await user.type(container.querySelector("input")!, "zzz");
        }
      }
    ]
  }),
  accessCard: (m) => ({
    // Con `href` sale como `<a>`; `description` y el chevron (sin `external`) completan las partes.
    renders: [
      {
        ui: (
          <KapiAccessCard
            icon={<span>•</span>}
            title="Trámites"
            description="Seguimiento de expedientes"
            href="/tramites"
            classNames={m}
          />
        )
      }
    ]
  }),
  accentPicker: (m) => ({
    // El selector propio aparece por defecto, así que una sola pasada dibuja las cinco partes.
    renders: [{ ui: <KapiAccentPicker classNames={m} /> }]
  }),
  turnstile: (m) => {
    // `message` y `retry` sólo existen con un error: un `render` que no devuelve id lo provoca sin red.
    (globalThis as { turnstile?: unknown }).turnstile = { render: () => undefined, reset() {}, remove() {} };
    return {
      renders: [
        {
          ui: <KapiTurnstile siteKey="1x00000000000000000000AA" classNames={m} />,
          after: async ({ container }) => {
            await waitFor(() =>
              expect(container.querySelector('[data-slot="turnstile-retry"]')).not.toBeNull()
            );
          }
        }
      ]
    };
  },
  filterBar: (m) => ({
    // `count` y `clear` piden filtros activos; `more` sólo se dibuja abierta.
    renders: [
      {
        ui: (
          <KapiFilterBar
            classNames={m}
            search={<input aria-label="Buscar" />}
            pinned={<span>obligatorio</span>}
            more={<span>más</span>}
            actions={<button type="button">Agregar</button>}
            activeCount={2}
            onClear={() => {}}
            defaultExpanded
          >
            <span>filtro</span>
            <KapiFilterBarGroup>
              <span>desde</span>
              <span>hasta</span>
            </KapiFilterBarGroup>
          </KapiFilterBar>
        )
      },
      {
        // `layout="grid"`: la grilla de los filtros (`grid`) y su celda final (`gridEnd`).
        ui: (
          <KapiFilterBar
            classNames={m}
            layout="grid"
            pinned={<span>obligatorio</span>}
            more={<span>más</span>}
            activeCount={1}
            onClear={() => {}}
          >
            <span>filtro</span>
          </KapiFilterBar>
        )
      },
      {
        // En el teléfono: la última acción a la vista (`lead`) y las demás detrás del ⋯ (`overflow`,
        // que abre `overflowMenu`). `tools` es el lugar vacío donde una tabla acopla las suyas.
        ui: (
          <KapiFilterBar
            classNames={m}
            search={<input aria-label="Buscar" />}
            actions={
              <>
                <button type="button">Exportar</button>
                <button type="button">Agregar</button>
              </>
            }
          />
        ),
        after: async ({ user, baseElement }) => {
          act(() => setMediaMatches({ [FILTER_BAR_PHONE_QUERY]: true }));
          await user.click(within(baseElement).getByRole("button", { name: "Más acciones" }));
        }
      }
    ]
  }),
  accountMenu: (m) => ({
    // `badge` pide `notificationsCount > 0`; el separador y la fila de tema son ítems fijos.
    // `itemHeader` sale de un `header` en `items` (los ítems en sí los dibuja el renderer
    // compartido y salen con las partes de `contextMenu`).
    renders: [
      {
        ui: (
          <KapiAccountMenu
            open
            onClose={() => {}}
            user={{ name: "Ana Pérez", email: "ana@example.com", role: "Administración" }}
            notificationsCount={3}
            items={[{ header: "Atajos" }, { label: "Ayuda" }]}
            classNames={m}
          />
        )
      }
    ]
  }),
  panelItem: (m) => ({
    // `lead`/`icon`/`label` existen sólo CON ícono: sin él el texto es hijo directo del ítem.
    renders: [
      {
        ui: (
          <KapiPanelList>
            <KapiPanelItem icon={<span>•</span>} classNames={m}>
              Listado
            </KapiPanelItem>
          </KapiPanelList>
        )
      }
    ]
  }),
  panelList: (m) => ({
    renders: [
      {
        ui: (
          <KapiPanelList classNames={m}>
            <KapiPanelItem active>Listado</KapiPanelItem>
          </KapiPanelList>
        )
      }
    ]
  }),
  miniNavItem: (m) => ({
    // Sin `icon` se dibuja la inicial; `icon` (el recuadro) va siempre.
    renders: [{ ui: <MiniNavItem label="Desarrollo" classNames={m} /> }]
  }),
  contextPanel: (m) => ({
    // `resize` pide `resizable`; el ítem "reciente" (bloque `kapi-ctxrec`) pide `detail`/`initials`.
    renders: [
      {
        ui: (
          <KapiContextPanel
            title="Trámites"
            actions={<button type="button">Nuevo</button>}
            resizable
            activeId="altas"
            sections={[
              {
                id: "s1",
                label: "Gestión",
                items: [
                  { id: "altas", label: "Altas" },
                  { id: "ana", label: "Ana Pérez", detail: "Hace 2 días", initials: "AP" }
                ]
              }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  panelGroup: (m) => ({
    // `count` sale del contador de la cabecera; `body`/`list`/`item` piden el grupo abierto.
    renders: [
      {
        ui: (
          <KapiPanelGroup
            label="Expedientes"
            count={92}
            icon={<span>•</span>}
            defaultOpen
            activeId="abiertos"
            items={[{ id: "abiertos", label: "Abiertos", count: 12 }]}
            classNames={m}
          />
        )
      }
    ]
  }),
  contextMenu: (m) => ({
    /*
     * Un solo render con todas las formas de ítem: encabezado, separador, ítem con atajo y
     * descripción (`text`/`label`/`description`/`shortcut`), ítem marcable (`check`) y uno con
     * submenú (`chevron`); con un ícono en «Copiar», los demás guardan su lugar (`iconGap`). El renderer de ítems es compartido, así que estas partes son las mismas
     * que emiten `KapiMenuButton` y los `items` de `KapiAccountMenu`.
     */
    renders: [
      {
        ui: (
          <KapiContextMenu
            open
            x={10}
            y={10}
            onClose={() => {}}
            items={[
              { header: "Archivo" },
              { sep: true },
              { label: "Copiar", shortcut: "Control+C", description: "Copia la fila", icon: <svg /> },
              { label: "Ver columnas", checked: false },
              { label: "Exportar", items: [{ label: "CSV" }] }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  contextSlot: (m) => ({
    // `resize` existe sólo con `resizable`, abierto y en escritorio; `reopen` sale con el modo plegado
    // por defecto (`hidden`); `tools`, `body` y `footer` sólo con sus props; `bar` sólo en celular.
    renders: [
      {
        ui: (
          <KapiContextSlot title="Filtros" resizable defaultOpen tools="buscar" footer="pie" classNames={m}>
            panel
          </KapiContextSlot>
        )
      },
      {
        ui: <KapiContextSlot title="Filtros" classNames={m} />,
        after: () => aCelular()
      }
    ]
  }),
  divider: (m) => ({
    // El rótulo existe sólo en la forma horizontal con `label`.
    renders: [{ ui: <KapiDivider label="o" classNames={m} /> }]
  }),
  masonry: (m) => ({
    renders: [
      {
        ui: (
          <KapiMasonry classNames={m}>
            <div>uno</div>
            <div>dos</div>
          </KapiMasonry>
        )
      }
    ]
  }),
  notificationBell: (m) => ({
    /*
     * Dos renders: `state` ocupa el LUGAR de la lista (cargando o vacío), así que no puede salir en
     * el mismo que `list`. El primero abre el panel con una notificación sin leer, con ícono, bajada
     * y fecha (de ahí `icon`, `body`, `itemTitle`, `description`, `date` y `dot`), más los dos
     * botones de texto y el pie; el segundo sólo el aviso de carga. `now` fijo: la fecha es relativa.
     */
    renders: [
      {
        ui: (
          <KapiNotificationBell
            defaultOpen
            items={BELL_ITEMS}
            now={BELL_NOW}
            onMarkAllRead={() => {}}
            onViewAll={() => {}}
            classNames={m}
          />
        )
      },
      // Origen, motivo y acciones (la fila) y las pestañas.
      { ui: <KapiNotificationBell defaultOpen tabs items={RICH_NOTIFICATIONS} classNames={m} /> },
      { ui: <KapiNotificationBell defaultOpen loading items={[]} now={BELL_NOW} classNames={m} /> }
    ]
  }),
  cardList: (m) => ({
    renders: [
      {
        ui: (
          <KapiCardList
            items={["a"]}
            getId={(id) => id}
            renderItem={(id) => id}
            total={3}
            onLoadMore={() => {}}
            classNames={m}
          />
        )
      }
    ]
  }),
  notificationList: (m) => ({
    renders: [
      {
        ui: (
          <KapiNotificationList
            selectable
            items={RICH_NOTIFICATIONS}
            now={BELL_NOW}
            onLoadMore={() => {}}
            classNames={m}
          />
        )
      },
      // Las siluetas ocupan el lugar de la lista.
      { ui: <KapiNotificationList loading items={[]} classNames={m} /> }
    ]
  }),
  scrollArea: (m) => {
    conGeometriaDeScroll();
    return { renders: [{ ui: <KapiScrollArea classNames={m}>contenido ancho</KapiScrollArea> }] };
  },
  modal: (m) => ({
    renders: [
      {
        ui: (
          <KapiModal
            open
            title="Título"
            subtitle="Subtítulo"
            footer={<span>Pie</span>}
            onClose={() => {}}
            classNames={m}
          >
            Cuerpo
          </KapiModal>
        )
      }
    ]
  }),
  table: (m) => ({
    // `mobileCards` con una columna ordenable dibuja el «Ordenar por» del modo tarjeta (`cardSort*`);
    // con orden activo, porque sin orden no hay botón de dirección (`cardSortDirection`).
    renders: [
      {
        ui: (
          <KapiTable
            columns={[{ key: "name" as const, label: "Nombre", sortable: true }]}
            rows={rows}
            keyField="id"
            selectable
            selectedIds={["1", "2"]}
            onSelectedIdsChange={() => {}}
            dataset={{ total: 50, onSelect: () => {} }}
            toolbar={<span>Herramientas</span>}
            pagination={{ page: 1, pageSize: 2, total: 50, onPageChange: () => {} }}
            mobileCards
            sort={{ key: "name", direction: "asc" }}
            classNames={m}
          />
        )
      },
      {
        /* La barra con una acción desplegable: el texto del botón es `toolbarLabel` y su flecha
           `toolbarChevron`. Sin `toolbarActions` ninguno de los dos existe. */
        ui: (
          <KapiTable
            columns={columns}
            rows={rows}
            keyField="id"
            columnToggle
            toolbarActions={[
              {
                id: "export",
                label: "Exportar",
                items: [{ id: "pdf", label: "PDF", onAction: () => {} }]
              }
            ]}
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          // El menú de columnas y su fondo sólo se dibujan abierto.
          await user.click(within(container).getByRole("button", { name: /columnas/i }));
          await waitFor(() =>
            expect(container.querySelector('[data-slot="table-columns-menu"]')).not.toBeNull()
          );
        }
      },
      {
        /* Las partes que dibuja la fila: `renderSubComponent` dibuja el botón de expandir, una
           columna `copyable` el envoltorio de celda, y `actions`/`rowMenu` la columna de acciones
           con su botón ⋯. */
        ui: (
          <KapiTable
            columns={COPY_COLUMNS}
            rows={rows}
            keyField="id"
            renderSubComponent={(r) => <span>Detalle de {r.name}</span>}
            actions={() => <button type="button">Ver</button>}
            rowMenu={() => [{ id: "del", label: "Borrar", onAction: () => {} }]}
            classNames={m}
          />
        )
      }
    ]
  }),
  dataTable: (m) => ({
    // Una columna copiable dibuja el envoltorio de celda; `actions` dibuja la caja de acciones;
    // `mobileCards` con una columna ordenable y orden activo: el «Ordenar por» completo, con dirección.
    renders: [
      {
        ui: (
          <KapiDataTable
            columns={COPY_COLUMNS.map((c) => ({ ...c, sortable: true }))}
            rows={rows}
            keyField="id"
            actions={() => <button type="button">Ver</button>}
            mobileCards
            sort={{ key: "name", direction: "asc" }}
            classNames={m}
          />
        )
      }
    ]
  }),
  pagination: (m) => ({
    // `pageSizeOptions` + `onPageSizeChange` dibujan la caja del tamaño de página.
    renders: [
      {
        ui: (
          <KapiPagination
            page={2}
            pageSize={10}
            total={50}
            onPageChange={() => {}}
            pageSizeOptions={[10, 20]}
            onPageSizeChange={() => {}}
            classNames={m}
          />
        )
      },
      {
        /* `pages` y `gap` son de la tira numerada, y el salto sólo aparece con páginas de sobra:
           20 páginas con la actual en el medio. En `variant="range"` no existen. */
        ui: (
          <KapiPagination
            variant="numbered"
            page={10}
            pageSize={10}
            total={200}
            onPageChange={() => {}}
            classNames={m}
          />
        )
      }
    ]
  }),
  eventCalendar: (m) => ({
    renders: [
      {
        /* Mes con «+N»: con el popover abierto entran también las partes del evento en su forma de
           lista (`eventRange` con el evento de varios días, `eventDetail` con el que trae `detail`). */
        ui: (
          <KapiEventCalendar
            events={EVCAL_EVENTS}
            month={EVCAL_MONTH}
            maxPerDay={2}
            onEventClick={() => {}}
            classNames={m}
          />
        ),
        after: async ({ user, baseElement }) => {
          await user.click(within(baseElement).getByRole("button", { name: /más/ }));
          await waitFor(() =>
            expect(baseElement.querySelector('[data-slot="eventCalendar-popover"]')).not.toBeNull()
          );
        }
      },
      {
        // Vista de lista: el `<ul>`, su ítem y la fecha de cada línea.
        ui: <KapiEventCalendar events={EVCAL_EVENTS} month={EVCAL_MONTH} defaultView="list" classNames={m} />
      },
      {
        // Un mes sin nada agendado: es lo único que dibuja el aviso de vacío.
        ui: (
          <KapiEventCalendar
            events={EVCAL_EVENTS}
            month={new Date(2026, 0, 1)}
            defaultView="list"
            classNames={m}
          />
        )
      },
      {
        // Vista de año: los doce mini-meses.
        ui: <KapiEventCalendar events={EVCAL_EVENTS} month={EVCAL_MONTH} defaultView="year" classNames={m} />
      }
    ]
  }),
  select: (m) => ({
    renders: [
      {
        // Múltiple con búsqueda: etiquetas, input, limpiar, spinner y el menú entero.
        ui: (
          <KapiSelect
            multiple
            searchable
            clearable
            aria-label="Letras"
            options={options}
            value={["a", "b"]}
            onChange={() => {}}
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.click(container.querySelector<HTMLElement>('[data-slot="select-input"]')!);
        }
      },
      {
        // El chip múltiple: el primer valor y cuántos más.
        ui: (
          <KapiSelect
            multiple
            variant="chip"
            aria-label="Letras del filtro"
            options={options}
            value={["a", "b"]}
            onChange={() => {}}
            classNames={m}
          />
        )
      },
      {
        // Cargando: el spinner del disparador.
        ui: (
          <KapiSelect
            loading
            searchable
            aria-label="Cargando"
            options={options}
            value={null}
            onChange={() => {}}
            classNames={m}
          />
        )
      },
      {
        // Sin coincidencias: el mensaje de estado del menú.
        ui: (
          <KapiSelect
            searchable
            aria-label="Buscar"
            options={options}
            value={null}
            onChange={() => {}}
            emptyMessage="Nada"
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.type(container.querySelector<HTMLElement>('[data-slot="select-input"]')!, "zzz");
        }
      },
      {
        // Chip sin búsqueda: ícono, rótulo, valor único y el combobox.
        ui: (
          <KapiSelect
            variant="chip"
            searchable={false}
            icon={<span>i</span>}
            chipLabel="Estado"
            aria-label="Estado"
            options={options}
            value="a"
            onChange={() => {}}
            classNames={m}
          />
        )
      },
      {
        ui: (
          <KapiSelect
            aria-label="Vacío"
            options={options}
            placeholder="Elegí"
            value={null}
            onChange={() => {}}
            classNames={m}
          />
        )
      }
    ]
  }),
  authLayout: (m) => ({
    renders: [
      {
        ui: (
          <KapiAuthLayout
            classNames={m}
            brand="Marca"
            bandActions={<button type="button">Tema</button>}
            eyebrow="Acceso único"
            headline="Una cuenta"
            lead="Ingresa una vez."
            aside={<p>Acceso</p>}
            footer="Pie"
            formTitle="Ingresar"
            formSubtitle="Usa tu correo."
          >
            <p>Formulario</p>
          </KapiAuthLayout>
        )
      }
    ]
  }),
  appFooter: (m) => ({
    renders: [
      {
        ui: <KapiAppFooter classNames={m} copyright="© 2026" links={<a href="/a">Ayuda</a>} version="v1" />
      }
    ]
  }),
  brandLoader: (m) => ({
    renders: [{ ui: <KapiBrandLoader classNames={m} logo={<svg width="10" height="10" />} /> }]
  }),
  appBar: (m) => ({
    // Un render con todas las zonas; `brandHref` vuelve `brand` un enlace con el título adentro.
    renders: [
      {
        ui: (
          <KapiAppBar
            classNames={m}
            leading={<button type="button">Panel</button>}
            brand={<span aria-hidden="true">◆</span>}
            title="Producto"
            shortTitle="Prod."
            brandHref="/"
            nav={<nav aria-label="Secciones">nav</nav>}
            search={<input type="search" aria-label="Buscar" />}
            actions={<button type="button">Ayuda</button>}
            account={<button type="button">Cuenta</button>}
          />
        )
      }
    ]
  }),
  accountButton: (m) => ({
    renders: [
      { ui: <KapiAccountButton classNames={m} user={{ name: "Ana Pérez", email: "ana@ejemplo.com" }} /> }
    ]
  }),
  appLauncher: (m) => ({
    // Abierto, con título y una app no disponible (de ahí `heading` y `dot`).
    renders: [
      {
        ui: (
          <KapiAppLauncher
            classNames={m}
            defaultOpen
            heading="Apps"
            items={[
              { id: "a", label: "Correo", icon: <span>✉</span> },
              { id: "b", label: "Notas", unavailable: true }
            ]}
          />
        )
      }
    ]
  }),
  frame: (m) => ({
    renders: [
      {
        ui: (
          <KapiAppFrame
            classNames={m}
            header={<span>Cabecera</span>}
            headerHeight={52}
            panel={<nav aria-label="Secciones">panel</nav>}
            contentWidth="lg"
            footer={<p>pie</p>}
          >
            <p>Una página con cabecera y panel.</p>
          </KapiAppFrame>
        )
      }
    ]
  }),
  shell: (m) => ({
    renders: [
      {
        ui: (
          <KapiShell classNames={m} panel={<KapiContextSlot title="Filtros">panel</KapiContextSlot>}>
            <p>Una página sin cabecera.</p>
          </KapiShell>
        ),
        after: () => aCelular()
      }
    ]
  }),
  rail: (m) => ({
    renders: [
      {
        ui: (
          <KapiRail
            brand={<span>Logo</span>}
            footer={<span>Pie</span>}
            activeId="b"
            classNames={m}
            items={[
              { id: "a", label: "Inicio", icon: <span>i</span>, pinned: "start" },
              { separator: true },
              { id: "b", label: "Altas", icon: <span>i</span> },
              { id: "c", label: "Cuenta", icon: <span>i</span>, pinned: "end" }
            ]}
          />
        )
      }
    ]
  }),
  pageheader: (m) => ({
    renders: [
      {
        ui: (
          <KapiShell panel={<KapiContextSlot title="Filtros">panel</KapiContextSlot>}>
            <KapiPageHeader
              title="Página"
              back={{ onClick: () => {} }}
              leading={<span>AP</span>}
              subtitle="Sub"
              meta="Meta"
              actions={
                <>
                  <button type="button">Exportar</button>
                  <button type="button">Ir</button>
                </>
              }
              breadcrumbs={[{ label: "Inicio", href: "/" }, { label: "Página" }]}
              classNames={m}
            />
          </KapiShell>
        ),
        // En el teléfono queda una acción y el ⋯ (`overflow`), que abre `overflowMenu`.
        after: async ({ user, baseElement }) => {
          act(() =>
            setMediaMatches({
              [SHELL_MOBILE_QUERY]: true,
              [SHELL_NARROW_QUERY]: true,
              [PAGE_HEADER_PHONE_QUERY]: true
            })
          );
          await user.click(within(baseElement).getByRole("button", { name: "Más acciones" }));
        }
      }
    ]
  }),
  autocomplete: (m) => ({
    // El menú se abre al enfocar: con texto que coincide sale la marca del resaltado, sin ninguna
    // coincidencia sale el aviso de vacío, y el spinner sólo existe en el modo asíncrono mientras el
    // pedido no volvió (en el modo con `options` no hay nada que esperar).
    renders: [
      {
        ui: (
          <KapiAutocomplete aria-label="Unidad" options={["Ana", "Beto"]} defaultValue="an" classNames={m} />
        ),
        after: async ({ user, container }) => {
          await user.click(container.querySelector("input")!);
          await waitFor(() =>
            expect(container.ownerDocument.querySelector('[data-slot="autocomplete-menu"]')).not.toBeNull()
          );
        }
      },
      {
        ui: <KapiAutocomplete aria-label="Unidad" options={[]} classNames={m} />,
        after: async ({ user, container }) => {
          await user.click(container.querySelector("input")!);
          await waitFor(() =>
            expect(container.ownerDocument.querySelector('[data-slot="autocomplete-status"]')).not.toBeNull()
          );
        }
      },
      {
        // Un `loadOptions` que nunca resuelve deja el componente cargando: el texto tiene que venir
        // de arranque, porque con la búsqueda vacía el loader no pide nada y no hay spinner.
        ui: (
          <KapiAutocomplete
            aria-label="Unidad"
            defaultValue="an"
            loadOptions={() => new Promise<readonly string[]>(() => {})}
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.click(container.querySelector("input")!);
          await waitFor(() =>
            expect(container.querySelector('[data-slot="autocomplete-spinner"]')).not.toBeNull()
          );
        }
      }
    ]
  }),
  button: (m) => ({
    // Las dos partes existen sólo con `loading`: sin él el botón dibuja sus hijos pelados.
    renders: [
      {
        ui: (
          <KapiButton loading classNames={m}>
            Guardar
          </KapiButton>
        )
      }
    ]
  }),
  checkCard: (m) => ({
    renders: [
      {
        ui: (
          <KapiCheckCard
            label="Mensual"
            description="Se cobra cada mes"
            checked
            icon={<span />}
            classNames={m}
          />
        )
      }
    ]
  }),
  checklist: (m) => ({
    // `empty` y la lista se excluyen: o hay ítems visibles, o está el aviso de vacío.
    renders: [
      {
        ui: (
          <KapiChecklist
            aria-label="Trámites"
            items={[...CHECKLIST_ITEMS, { id: "c", label: "Cambio" }]}
            defaultValue={["a"]}
            label="Trámites"
            selectAll
            collapse={1}
            classNames={m}
          />
        )
      },
      {
        ui: <KapiChecklist aria-label="Trámites" items={[]} label="Trámites" selectAll classNames={m} />
      }
    ]
  }),
  facetedSearch: (m) => ({
    // Tres estados distintos de la misma barra: el menú con las facetas, el menú con las opciones de
    // una faceta elegida, y el hueco de la fecha (que cierra el menú).
    renders: [
      {
        ui: (
          <KapiFacetedSearch
            facets={FACETS}
            chips={[{ key: "e", label: "Estado", value: "Pendiente", onRemove: () => {} }]}
            onText={() => {}}
            onClearAll={() => {}}
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.click(container.querySelector("input")!);
          await waitFor(() => expect(within(container).getByText("Estado")).toBeInTheDocument());
        }
      },
      {
        ui: <KapiFacetedSearch facets={FACETS} chips={[]} onText={() => {}} classNames={m} />,
        after: async ({ user, container }) => {
          await user.click(container.querySelector("input")!);
          await user.click(within(container).getByText("Estado"));
          await waitFor(() => expect(within(container).getByText("Pendiente")).toBeInTheDocument());
        }
      },
      {
        // Un texto que ninguna opción tiene: el aviso ocupa el lugar de la lista.
        ui: <KapiFacetedSearch facets={FACETS} chips={[]} onText={() => {}} classNames={m} />,
        after: async ({ user, container }) => {
          await user.click(container.querySelector("input")!);
          await user.click(within(container).getByText("Estado"));
          await user.type(container.querySelector("input")!, "zzz");
          await waitFor(() => expect(within(container).getByRole("status")).toBeInTheDocument());
        }
      },
      {
        ui: <KapiFacetedSearch facets={DATE_FACETS} chips={[]} onText={() => {}} classNames={m} />,
        after: async ({ user, container }) => {
          await user.click(container.querySelector("input")!);
          await user.click(within(container).getByText("Fecha desde"));
          await waitFor(() =>
            expect(container.querySelector('[data-slot="facetedSearch-date"]')).not.toBeNull()
          );
        }
      }
    ]
  }),
  fileUpload: (m) => ({
    // La lista de archivos no existe hasta que hay alguno: se pegan, que es la única de las tres
    // puertas (elegir, arrastrar, pegar) que no abre un diálogo del sistema.
    renders: [
      {
        ui: <KapiFileUpload paste progress={() => 40} classNames={m} />,
        after: async ({ container }) => {
          fireEvent.paste(within(container).getByRole("button"), {
            clipboardData: { files: [unArchivo("acta.png")], items: [], types: ["Files"] }
          });
          await waitFor(() => expect(within(container).getByText("acta.png")).toBeInTheDocument());
        }
      },
      // El estado y «Reintentar» sólo existen en una fila con `status`, y el segundo sólo con `onRetry`.
      {
        ui: (
          <KapiFileUpload
            files={[{ id: "e", name: "acta.png", status: "error", error: "Sin conexión" }]}
            onRetry={() => {}}
            classNames={m}
          />
        )
      }
    ]
  }),
  check: (m) => ({
    // Las dos partes existen SÓLO con `help`: sin descripción la etiqueta es texto directo.
    renders: [{ ui: <KapiCheckbox label="Superadmin" help="Control total." classNames={m} /> }]
  }),
  field: (m) => ({
    // `required` es la única parte; la etiqueta y la ayuda se alcanzan por elemento o por receta.
    renders: [
      {
        ui: (
          <KapiField label="Mail" htmlFor="campo-mail" required classNames={m}>
            <input id="campo-mail" />
          </KapiField>
        )
      }
    ]
  }),
  input: (m) => ({
    // El atajo y el botón de limpiar se excluyen por definición: el `<kbd>` sólo se dibuja con el
    // campo vacío y el botón sólo con valor.
    renders: [
      {
        ui: (
          <KapiInput
            aria-label="Monto"
            type="password"
            startIcon={<span>$</span>}
            endIcon={<span>i</span>}
            prefix="ARS"
            suffix="kg"
            reveal
            clearable
            value="x"
            onChange={() => {}}
            classNames={m}
          />
        )
      },
      {
        ui: <KapiInput aria-label="Buscar" shortcut="/" value="" onChange={() => {}} classNames={m} />
      }
    ]
  }),
  numberStepper: (m) => ({
    renders: [{ ui: <KapiNumberStepper label="Cantidad" defaultValue={2} classNames={m} /> }]
  }),
  passwordRequirements: (m) => ({
    renders: [
      {
        ui: (
          <KapiPasswordRequirements
            aria-label="Requisitos"
            value="Ab1"
            rules={[passwordMinLengthRule(8), passwordDigitRule()]}
            classNames={m}
          />
        )
      }
    ]
  }),
  pinInput: (m) => ({
    renders: [{ ui: <KapiPinInput label="Código" length={4} classNames={m} /> }]
  }),
  scale: (m) => ({
    // Los rótulos por punto dibujan `text`; los extremos, `ends`/`start`/`end`.
    renders: [
      {
        ui: (
          <KapiScale
            aria-label="Acuerdo"
            points={[
              { value: 1, label: "Nada" },
              { value: 2, label: "Mucho" }
            ]}
            startLabel="Nada"
            endLabel="Mucho"
            classNames={m}
          />
        )
      }
    ]
  }),
  choiceList: (m) => ({
    // La imagen dibuja `media`; «Otro» elegido, su campo (`other`); `max`, la ayuda (`hint`).
    renders: [
      {
        ui: (
          <KapiChoiceList
            label="Medios"
            multiple
            max={2}
            other
            defaultValue={[KAPI_CHOICE_OTHER]}
            options={[
              {
                id: "a",
                label: "Radio",
                image: { src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", alt: "Radio" }
              }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  matrix: (m) => ({
    // `mark` only exists on a row listed in `invalidRows`.
    renders: [
      {
        ui: (
          <KapiMatrix
            label="Servicios"
            rows={[{ id: "a", label: "Atención" }]}
            columns={[{ id: "si", label: "Sí", description: "Siempre" }]}
            invalidRows={["a"]}
            classNames={m}
          />
        )
      }
    ]
  }),
  settingsMatrix: (m) => ({
    renders: [
      {
        ui: (
          <KapiSettingsMatrix
            rows={[
              { id: "a", label: "Pedido listo", description: "Para retirar", group: "g", unavailable: ["y"] },
              { id: "b", label: "Comprobante", group: "g", locked: true },
              { id: "c", label: "Entrega", group: "g" }
            ]}
            columns={[
              { id: "x", label: "Correo", description: "Una vez por día" },
              { id: "y", label: "Push" }
            ]}
            groups={[{ id: "g", label: "Pedidos", description: "Compras" }]}
            saving={[{ rowId: "a", columnId: "x" }]}
            renderCell={({ row, column }) =>
              row.id === "c" && column.id === "y" ? <button type="button">Elegir</button> : undefined
            }
            classNames={m}
          />
        )
      }
    ]
  }),
  blockEditor: (m) => ({
    renders: [
      {
        ui: (
          <KapiBlockEditor
            value={[
              { id: "a", type: "text" },
              { id: "b", type: "text" }
            ]}
            onChange={() => {}}
            types={{
              text: {
                label: "Párrafo",
                icon: "¶",
                create: () => ({}),
                summary: () => "Hola",
                render: () => "Campos"
              }
            }}
            errors={[{ blockId: "a", message: "Falta el texto" }]}
            defaultOpenId="a"
            max={2}
            classNames={m}
          />
        )
      },
      {
        ui: <EmptiedBlocks classNames={m} />,
        after: async ({ user, findByRole }) => {
          await user.click(await findByRole("button", { name: "Más: Línea, bloque 1" }));
          await user.click(await findByRole("menuitem", { name: "Quitar" }));
          await findByRole("button", { name: "Deshacer" });
        }
      }
    ]
  }),
  variableText: (m) => ({
    renders: [
      {
        ui: (
          <KapiVariableText
            aria-label="Asunto"
            variables={[{ name: "a", label: "Nombre", group: "Persona", example: "Ana", required: true }]}
            defaultValue="{{a}} {{b}}"
            classNames={m}
          />
        ),
        after: async ({ user, findByRole }) => {
          await user.click(await findByRole("button", { name: "Insertar variable" }));
          await findByRole("listbox");
        }
      },
      {
        ui: <KapiVariableText aria-label="Asunto" variables={[]} classNames={m} />,
        after: async ({ user, findByRole }) => {
          await user.click(await findByRole("button", { name: "Insertar variable" }));
          await screen.findByText("Sin resultados");
        }
      }
    ]
  }),
  mailPreview: (m) => ({
    renders: [
      {
        ui: (
          <KapiMailPreview
            html='<img src="https://a.example/x.png">'
            subject="Hola"
            sender="Tienda"
            scheme="dark"
            classNames={m}
          />
        ),
        // axe entra en cada iframe visible, y jsdom no le da una ventana al que está aislado.
        after: ({ container }) => {
          container.querySelector("iframe")!.hidden = true;
        }
      },
      { ui: <KapiMailPreview text="Hola" classNames={m} /> },
      { ui: <KapiMailPreview text="Hola" loading classNames={m} /> }
    ]
  }),
  versionHistory: (m) => {
    const props = {
      versions: [
        { id: "2", label: "Versión 2", author: "Ana", note: "Cambió el asunto" },
        { id: "1", label: "Versión 1", author: "Luis" }
      ],
      currentId: "2",
      loadText: () => "Hola",
      onLoadMore: () => {},
      classNames: m
    };
    // Los diálogos van a la primera raíz `.kapi`: se saca la que dejó vacía el render anterior.
    const clean = () => document.querySelectorAll(".kapi:empty").forEach((el) => el.remove());
    return {
      renders: [
        { ui: <KapiVersionHistory versions={[]} loading classNames={m} /> },
        {
          ui: <KapiVersionHistory {...props} />,
          after: async ({ user }) => {
            clean();
            await user.click(screen.getByRole("button", { name: "Ver Versión 1" }));
            await screen.findByText("Hola");
          }
        },
        {
          ui: <KapiVersionHistory {...props} />,
          after: async ({ user }) => {
            clean();
            await user.click(screen.getByRole("button", { name: "Comparar Versión 1" }));
            await screen.findByRole("combobox", { name: "Antes" });
          }
        }
      ]
    };
  },
  pushNotice: (m) => ({
    renders: [{ ui: <KapiPushNotice status="blocked" error="Sin conexión." classNames={m} /> }]
  }),
  repeater: (m) => ({
    renders: [
      {
        ui: (
          <KapiRepeater
            label="Imputaciones"
            columns={[
              { id: "cuenta", label: "Cuenta" },
              { id: "monto", label: "Monto", width: 160 }
            ]}
            defaultValue={[{ cuenta: "A", monto: 1 }]}
            createRow={() => ({ cuenta: "", monto: 0 })}
            renderRow={(row) => (
              <>
                <KapiRepeaterCell column="cuenta">
                  <KapiInput defaultValue={row.cuenta} />
                </KapiRepeaterCell>
                <KapiRepeaterCell column="monto">
                  <KapiInput defaultValue={String(row.monto)} />
                </KapiRepeaterCell>
              </>
            )}
            footer={<KapiRepeaterTotal column="monto">1</KapiRepeaterTotal>}
            classNames={m}
          />
        )
      }
    ]
  }),
  rankList: (m) => ({
    // Unranked start draws `confirm`; a value with `max` draws `divider` and the second list.
    renders: [
      {
        ui: (
          <KapiRankList
            label="Prioridades"
            options={[
              { id: "a", label: "A", description: "Detalle" },
              { id: "b", label: "B" }
            ]}
            classNames={m}
          />
        )
      },
      {
        ui: (
          <KapiRankList
            label="Prioridades"
            max={1}
            defaultValue={["a", "b"]}
            options={[
              { id: "a", label: "A" },
              { id: "b", label: "B" }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  constantSum: (m) => ({
    // `icon` only exists when the sum matches or exceeds the total.
    renders: [
      {
        ui: (
          <KapiConstantSum
            label="Reparto"
            total={10}
            defaultValue={{ a: 10 }}
            options={[{ id: "a", label: "A" }]}
            classNames={m}
          />
        )
      }
    ]
  }),
  saveStatus: (m) => ({
    // `time` lives in `saved` and `retry` in `error`.
    renders: [
      { ui: <KapiSaveStatus status="saved" savedAt={0} now={new Date(60_000)} classNames={m} /> },
      { ui: <KapiSaveStatus status="error" onRetry={() => {}} classNames={m} /> }
    ]
  }),
  errorSummary: (m) => ({
    // `label` es opcional por error: con él se dibuja esa parte.
    renders: [
      {
        ui: (
          <>
            <KapiErrorSummary
              errors={[{ id: "nombre", label: "Nombre", message: "Completa el nombre" }]}
              classNames={m}
            />
            <input id="nombre" aria-label="Nombre" />
          </>
        )
      }
    ]
  }),
  rating: (m) => ({
    // `fill` sólo existe en las estrellas llenas: con 0 no hay ninguna.
    // `hint` sólo con `valueLabels`.
    renders: [
      {
        ui: (
          <KapiRating
            aria-label="Calificación"
            value={3}
            valueLabels={["Mal", "Regular", "Bien", "Muy bien", "Excelente"]}
            classNames={m}
          />
        )
      }
    ]
  }),
  searchChip: (m) => ({
    // El botón de limpiar aparece sólo con valor.
    renders: [{ ui: <KapiSearchChip aria-label="Buscar" defaultValue="ana" classNames={m} /> }]
  }),
  segmented: (m) => ({
    // `variant="both"` dibuja ícono y texto; el contador necesita `count`. Con `variant="icon"` el
    // botón quedaría dentro de un `KapiTooltip`, que no hace falta para medir las partes.
    renders: [
      {
        ui: (
          <KapiSegmented
            aria-label="Vista"
            variant="both"
            items={[
              { id: "a", label: "Activos", icon: <span>•</span>, count: 4 },
              { id: "b", label: "Todos", icon: <span>•</span> }
            ]}
            defaultValue="a"
            classNames={m}
          />
        )
      }
    ]
  }),
  rangeSlider: (m) => ({
    renders: [
      {
        ui: (
          <KapiRangeSlider
            label="Horas"
            showValue
            defaultValue={[20, 60]}
            marks={20}
            startLabel="Pocas"
            endLabel="Muchas"
            classNames={m}
          />
        )
      }
    ]
  }),
  slider: (m) => ({
    // La fila de arriba existe con `label` o con `showValue`; el `<output>` sólo con `showValue`.
    // Los extremos (`ends`/`end`) sólo con `startLabel` o `endLabel`.
    renders: [
      {
        ui: (
          <KapiSlider
            label="Zoom"
            showValue
            defaultValue={40}
            marks={20}
            startLabel="Poco"
            endLabel="Mucho"
            classNames={m}
          />
        )
      }
    ]
  }),
  switch: (m) => ({
    // Con `help`: `text` y `help` sólo existen cuando hay descripción, igual que en la casilla.
    renders: [{ ui: <KapiSwitch label="Notificaciones" help="Te avisamos por mail." classNames={m} /> }]
  }),
  tagInput: (m) => ({
    // El mensaje de rechazo lo dibuja un valor que `validate` no acepta.
    renders: [
      {
        ui: (
          <KapiTagInput
            aria-label="Correos"
            defaultValue={["ana@x.com"]}
            validate={(t) => (t.includes("@") ? null : "Ingresa un correo válido")}
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.type(within(container).getByRole("textbox"), "nope{Enter}");
          await waitFor(() => expect(within(container).getByRole("alert")).toBeInTheDocument());
        }
      }
    ]
  }),

  annotation: (m) => ({
    /*
     * Dos renders: el popover (que es el único modo con `pop`/`title`/`body`) abierto con el mouse
     * sobre el envoltorio, y el tooltip, donde la raíz es el término envuelto por `KapiTooltip`.
     */
    renders: [
      {
        ui: (
          <KapiAnnotation info="Sigla" popover={{ title: "CUIT", body: "Clave única" }} classNames={m}>
            CUIT
          </KapiAnnotation>
        ),
        after: ({ container }) => {
          fireEvent.mouseEnter(container.querySelector(".kapi-annotation-wrap")!);
        }
      },
      {
        ui: (
          <KapiAnnotation info="Clave única" classNames={m}>
            CUIT
          </KapiAnnotation>
        )
      }
    ]
  }),
  badge: (m) => ({
    // `dot` e `icon` sólo se dibujan con su prop.
    renders: [
      {
        ui: (
          <KapiBadge dot icon={<svg />} tone="danger" classNames={m}>
            3
          </KapiBadge>
        )
      }
    ]
  }),
  comment: (m) => ({
    /*
     * `meta`, `actions` y `replies` existen sólo con su prop (o con hijos). La respuesta anidada
     * recibe el mismo `classNames` a propósito: es otro `KapiComment`, así que emite las mismas
     * partes, y sin la marca el barrido de abajo la contaría como una raíz sin retocar.
     */
    renders: [
      {
        ui: (
          <KapiComment
            author="Ana"
            date="2026-03-12T10:00:00.000Z"
            now={new Date("2026-03-12T10:05:00.000Z")}
            meta="editado"
            actions={<button type="button">Responder</button>}
            body="Falta la constancia."
            classNames={m}
          >
            <KapiComment author="Beto" body="La subo hoy." classNames={m} />
          </KapiComment>
        )
      }
    ]
  }),
  commentComposer: (m) => ({
    renders: [{ ui: <KapiCommentComposer aria-label="Comentario" onSubmit={() => {}} classNames={m} /> }]
  }),
  descriptionList: (m) => ({
    renders: [
      {
        ui: (
          <KapiDescriptionList
            items={[
              { label: "Legajo", value: "12345" },
              { label: "Carrera", value: "Ingeniería" }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  fileItem: (m) => ({
    // Va dentro de un `<ul>` porque es un `<li>`; `status` y `actions` necesitan su prop.
    renders: [
      {
        ui: (
          <ul>
            <KapiFileItem
              name="constancia.pdf"
              mimeType="application/pdf"
              size={1536}
              date="2026-03-12T10:00:00.000Z"
              details={["Constancia"]}
              status={<span>Verificado</span>}
              actions={<button type="button">Quitar</button>}
              classNames={m}
            />
          </ul>
        )
      }
    ]
  }),
  fileViewer: (m) => ({
    /*
     * Tres renders, porque el cuerpo tiene tres formas: el PDF dibuja `frame` y, dentro del
     * `<object>`, las cuatro partes del aviso alternativo; la imagen dibuja `image`; y un tipo que
     * el navegador no muestra dibuja el aviso suelto.
     */
    renders: [
      { ui: <KapiFileViewer src="/doc.pdf" fileName="constancia.pdf" classNames={m} /> },
      { ui: <KapiFileViewer src="/foto.png" fileName="foto.png" classNames={m} /> },
      { ui: <KapiFileViewer src="/datos.zip" fileName="datos.zip" classNames={m} /> }
    ]
  }),
  stat: (m) => ({
    // `body` existe sólo con `icon`: sin ícono el contenido es hijo directo de la raíz.
    renders: [
      {
        ui: (
          <KapiStat
            label="Inscriptos"
            value="128"
            note="+12 esta semana"
            icon={<span>•</span>}
            classNames={m}
          />
        )
      }
    ]
  }),
  tag: (m) => ({
    // `icon` y `remove` existen sólo con su prop.
    renders: [
      {
        ui: (
          <KapiTag icon={<span>•</span>} onRemove={() => {}} classNames={m}>
            Becado
          </KapiTag>
        )
      }
    ]
  }),
  timeline: (m) => ({
    renders: [
      {
        ui: (
          <KapiTimeline
            items={[
              { text: "Presentado", date: "12 mar 2026", tone: "success" },
              { text: "En revisión", date: "13 mar 2026" }
            ]}
            classNames={m}
          />
        )
      }
    ]
  }),
  truncate: (m) => ({
    /*
     * `text` siempre; la raíz también. El envoltorio del tooltip no es una parte (`KapiTooltip` no
     * reenvía `data-*`), así que no hace falta forzar el estado truncado: en jsdom `scrollWidth` es 0
     * y el tooltip no se monta.
     */
    renders: [{ ui: <KapiTruncate text="Un nombre muy largo que no entra" classNames={m} /> }]
  }),
  tooltip: (m) => ({
    /* La burbuja está en el DOM aunque esté cerrada (es un `popover="manual"`), así que no hace
       falta abrirlo: lo que se mide es el marcado, no la visibilidad. */
    renders: [
      {
        ui: (
          <KapiTooltip label="Ayuda" classNames={m}>
            <button type="button">?</button>
          </KapiTooltip>
        )
      }
    ]
  }),
  inputGroup: (m) => ({
    /* La única parte es el segmento estático, y lo monta el consumidor: su `classNames` llega por
       el contexto del grupo, no por su `className`. */
    renders: [
      {
        ui: (
          <KapiInputGroup aria-label="Monto" classNames={m}>
            <KapiInputGroup.Addon>$</KapiInputGroup.Addon>
            <KapiInput aria-label="Valor" />
          </KapiInputGroup>
        )
      }
    ]
  }),
  calendar: (m) => ({
    // Siempre visible: las siete partes salen de un solo render.
    renders: [{ ui: <KapiCalendar defaultMonth={DP_MONTH} classNames={m} /> }]
  }),
  datePicker: (m) => ({
    renders: [
      {
        /* `variant="chip"` dibuja la etiqueta de adentro del campo y `mode="datetime"` las columnas
           de hora; el calendario y el pie sólo existen con el popover abierto. */
        ui: (
          <KapiDatePicker
            mode="datetime"
            variant="chip"
            chipLabel="Fecha"
            defaultValue={DP_MONTH}
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.click(within(container).getByRole("button", { name: "Abrir selector" }));
          await waitFor(() =>
            expect(container.querySelector('[data-slot="datePicker-popover"]')).not.toBeNull()
          );
        }
      },
      {
        // Un texto que no se acepta, en un campo sin `label`: el motivo se escribe debajo.
        ui: <KapiDatePicker aria-label="Fecha" classNames={m} />,
        after: async ({ user, container }) => {
          await user.type(within(container).getByLabelText("Fecha"), "99");
          await user.tab();
          await waitFor(() =>
            expect(container.querySelector('[data-slot="datePicker-reason"]')).not.toBeNull()
          );
        }
      }
    ]
  }),
  dateRangePicker: (m) => ({
    renders: [
      {
        /* Abierto y con UNA sola punta elegida: la fila de punta abierta (`openEnded`) sólo existe
           en ese estado, que es el que hace la pregunta «¿desde el 10 en adelante o hasta el 10?». */
        ui: (
          <KapiDateRangePicker
            variant="chip"
            chipLabel="Período"
            defaultValue={{ from: DP_MONTH, to: null }}
            classNames={m}
          />
        ),
        after: async ({ user, container }) => {
          await user.click(within(container).getByRole("button", { name: "Abrir selector" }));
          await waitFor(() =>
            expect(container.querySelector('[data-slot="dateRangePicker-open-ended"]')).not.toBeNull()
          );
        }
      },
      {
        // Un texto que no se acepta, en un campo sin `label`: el motivo se escribe debajo.
        ui: <KapiDateRangePicker aria-label="Fecha" classNames={m} />,
        after: async ({ user, container }) => {
          await user.type(within(container).getByLabelText("Fecha"), "99");
          await user.tab();
          await waitFor(() =>
            expect(container.querySelector('[data-slot="dateRangePicker-reason"]')).not.toBeNull()
          );
        }
      }
    ]
  })
};

describe("override por partes: DOM", () => {
  it("cada componente del catálogo tiene su fixture (no se declara una parte sin probarla)", () => {
    expect(Object.keys(FIXTURES).sort()).toEqual(Object.keys(KAPI_SLOTS).sort());
  });

  for (const component of Object.keys(KAPI_SLOTS) as KapiSlotComponent[]) {
    it(`${component}: toda parte declarada se dibuja con data-slot, su clase y la del consumidor`, async () => {
      aEscritorio();
      const seen = new Set<string>();
      const fixture = (FIXTURES[component] as (m: Marks<typeof component>) => Fixture)(marks(component));
      for (const render of fixture.renders) {
        const result = renderKapi(render.ui);
        await render.after?.(result);
        const scope = result.baseElement;
        for (const el of scope.querySelectorAll<HTMLElement>(`[data-slot^="${component}"]`)) {
          const name = el.getAttribute("data-slot")!;
          for (const [part, cls] of Object.entries(KAPI_SLOTS[component] as Record<string, string | null>)) {
            if (slotName(component, part) !== name) continue;
            seen.add(part);
            expect(el, `${component}.${part}: falta la marca del consumidor`).toHaveClass(
              `x-${component}-${part}`
            );
            if (cls)
              expect(el, `${component}.${part}: perdió su clase interna`).toHaveClass(...cls.split(" "));
          }
        }
        expect(await axe(result.container)).toHaveNoViolations();
        result.unmount();
      }
      const missing = Object.keys(KAPI_SLOTS[component]).filter((part) => !seen.has(part));
      expect(
        missing,
        `${component}: partes declaradas que no se dibujan con data-slot: ${missing.join(", ")}`
      ).toEqual([]);
    });
  }

  it("sin classNames no cambia el DOM de siempre: las clases internas siguen y no sobra ninguna", () => {
    const { container } = renderKapi(<KapiCard title="T">x</KapiCard>);
    const head = container.querySelector('[data-slot="card-header"]');
    expect(head?.className).toBe("kapi-panelcard__head");
    expect(container.querySelector('[data-slot="card"]')?.className).toBe("kapi-card kapi-panelcard");
  });

  it("el classNames de una parte no se cuela en otra", () => {
    const { container } = renderKapi(
      <KapiCard title="T" footer="F" classNames={{ header: "solo-header" }}>
        x
      </KapiCard>
    );
    expect(container.querySelector('[data-slot="card-header"]')).toHaveClass("solo-header");
    expect(container.querySelector('[data-slot="card-footer"]')).not.toHaveClass("solo-header");
    expect(container.querySelector('[data-slot="card-body"]')).not.toHaveClass("solo-header");
  });

  it("className de la raíz y classNames.root se suman (ninguno pisa al otro)", () => {
    const { container } = renderKapi(
      <KapiCard className="viejo" classNames={{ root: "nuevo" }}>
        x
      </KapiCard>
    );
    expect(container.querySelector('[data-slot="card"]')).toHaveClass("kapi-card", "viejo", "nuevo");
  });

  it("el ítem de un rail con `render`/`href` también lleva data-slot y la clase del consumidor", () => {
    const { container } = renderKapi(
      <KapiRail
        classNames={{ item: "mi-item" }}
        items={[{ id: "a", label: "Inicio", icon: <span>i</span>, href: "/" }]}
      />
    );
    const item = container.querySelector('[data-slot="rail-item"]');
    expect(item?.tagName).toBe("A");
    expect(item).toHaveClass("kapi-rail__item", "mi-item");
  });

  it("la tabla con un aviso de dataset vacío no deja clase suelta, sólo el data-slot", () => {
    const { container } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        keyField="id"
        selectable
        selectedIds={[]}
        onSelectedIdsChange={() => {}}
        dataset={{ total: 50, onSelect: () => {} }}
        classNames={{ datasetNotice: "mi-aviso" }}
      />
    );
    const notice = container.querySelector('[data-slot="table-dataset-notice"]');
    expect(notice).not.toBeNull();
    expect(notice?.hasAttribute("class")).toBe(false);
  });
});
