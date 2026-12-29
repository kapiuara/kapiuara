import { createRef, useRef, type ReactElement, type Ref } from "react";
import { describe, expect, it } from "vitest";
import * as Library from "../index";
import { renderKapi } from "../test/renderKapi";

// Inventario de `ref` en runtime (S6): cada componente público del barrel se monta con un
// `createRef` y `className`/`id` de prueba, y el ref tiene que apuntar al elemento documentado.
// Regla: el ref llega al mismo elemento que `className` (la raíz plana o la superficie visible de
// `KapiRootProps`); en los controles de formulario llega al enfocable, que es el que recibe `id`
// (contrato de campo). Un componente público nuevo que no esté en la tabla pone este test en rojo;
// que acepte `ref` en sus props lo exige `refInventory.types.test.tsx` (pnpm typecheck).

const {
  KapiAccessCard,
  KapiActionList,
  KapiAppBar,
  KapiAppLauncher,
  KapiAccountButton,
  KapiAppFrame,
  KapiAppFooter,
  KapiAuthLayout,
  KapiBrandLoader,
  KapiSkipLink,
  KapiAccordion,
  KapiAccountMenu,
  KapiAlert,
  KapiAnchor,
  KapiAnnotation,
  KapiAutocomplete,
  KapiAvatar,
  KapiAvatarGroup,
  KapiBadge,
  KapiBarChart,
  KapiPieChart,
  KapiSeriesSwatch,
  KapiBottomNav,
  KapiBox,
  KapiBreadcrumb,
  KapiBulkBar,
  KapiButton,
  KapiCalendar,
  KapiCanvasForm,
  KapiCard,
  KapiCardAction,
  KapiCardBody,
  KapiCardFooter,
  KapiCardHeader,
  KapiCenter,
  KapiChatDivider,
  KapiChatList,
  KapiChatThread,
  KapiCheckbox,
  KapiCheckCard,
  KapiChecklist,
  KapiCluster,
  KapiCodeBlock,
  KapiCallout,
  KapiCol,
  KapiCollapse,
  KapiCopyButton,
  KapiCollapsiblePanel,
  KapiCollapsiblePanelStripItem,
  KapiCommandPalette,
  KapiComment,
  KapiCommentComposer,
  KapiComposer,
  KapiConfirm,
  KapiContextMenu,
  KapiContextPanel,
  KapiContextSlot,
  KapiCountdown,
  KapiCuitInput,
  KapiCurrencyInput,
  KapiDataTable,
  KapiDatePicker,
  KapiDateRangePicker,
  KapiDescriptionList,
  KapiList,
  KapiDiff,
  KapiDivider,
  KapiDniInput,
  KapiEmpty,
  KapiEventCalendar,
  KapiFab,
  KapiFacetedSearch,
  KapiField,
  KapiFileItem,
  KapiFileList,
  KapiFileUpload,
  KapiFileViewer,
  KapiFilterBar,
  KapiTurnstile,
  KapiFilterChips,
  KapiGrid,
  KapiSplit,
  KapiHeatmap,
  KapiPivot,
  KapiColumnPicker,
  KapiConditionBuilder,
  KapiHighlight,
  KapiIconButton,
  KapiIconTile,
  KapiInput,
  KapiInputGroup,
  KapiLineChart,
  KapiLoading,
  KapiMasonry,
  KapiMenuButton,
  KapiMessageBubble,
  KapiModal,
  KapiMiniNavItem,
  KapiNav,
  KapiNavBadge,
  KapiNavItem,
  KapiNavLink,
  KapiNavPanel,
  KapiNavRail,
  KapiNotificationBell,
  KapiCardList,
  KapiNotificationList,
  KapiNumberStepper,
  KapiPinInput,
  KapiOffcanvas,
  KapiOfflineBanner,
  KapiPageHeader,
  KapiPagination,
  KapiPanelDivider,
  KapiPanelGroup,
  KapiPanelHint,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList,
  KapiPanelSearch,
  KapiPhotoView,
  KapiPopover,
  KapiProductCard,
  KapiProgress,
  KapiPropsForm,
  KapiRadio,
  KapiRangeAxis,
  KapiRangeBar,
  KapiRangeLegend,
  KapiRail,
  KapiRailAccount,
  KapiRating,
  KapiScale,
  KapiChoiceList,
  KapiErrorSummary,
  KapiSaveStatus,
  KapiMatrix,
  KapiSettingsMatrix,
  KapiPushNotice,
  KapiBlockEditor,
  KapiVariableText,
  KapiMailPreview,
  KapiVersionHistory,
  KapiRankList,
  KapiRepeater,
  KapiRepeaterCell,
  KapiRepeaterTotal,
  KapiConstantSum,
  KapiNumberInput,
  KapiFilterBarGroup,
  KapiRoot,
  KapiScrollArea,
  KapiSearchChip,
  KapiSegmented,
  KapiAccentPicker,
  KapiPasswordRequirements,
  KapiSelect,
  KapiScatterChart,
  KapiSheet,
  KapiSheetBody,
  KapiSheetCell,
  KapiSheetFoot,
  KapiSheetHead,
  KapiSheetHeaderCell,
  KapiSheetRow,
  KapiShapeSheet,
  KapiShell,
  KapiShortcutsHelp,
  KapiFormSkeleton,
  KapiSkeleton,
  KapiSpinner,
  KapiRangeSlider,
  KapiSlider,
  KapiSparkline,
  KapiSplitModal,
  KapiSplitFallback,
  KapiStack,
  KapiStat,
  KapiSteps,
  KapiSwitch,
  KapiFilterTable,
  KapiTable,
  KapiTableFilter,
  KapiTabPanel,
  KapiTabs,
  KapiTag,
  KapiTagInput,
  KapiText,
  KapiTextarea,
  KapiThemeScript,
  KapiTimeline,
  KapiTitle,
  KapiToastContainer,
  KapiToc,
  KapiPrevNext,
  KapiUnstyledButton,
  KapiFieldset,
  KapiMiniNav,
  KapiPdfPage,
  KapiDragHandle,
  KapiHeadingAnchor,
  KapiFlowEdgeLabel,
  KapiFlowFrame,
  KapiFlowNode,
  KapiProductCardSkeleton,
  KapiImageFrame,
  KapiToolbar,
  KapiToolbarSeparator,
  KapiSearchTrigger,
  KapiVisible,
  KapiPerson,
  KapiEdgeTab,
  KapiViewport,
  KapiImageViewer,
  KapiTooltip,
  KapiTour,
  KapiTree,
  KapiTruncate,
  KapiVisuallyHidden,
  KapiTypingIndicator,
  KapiUnsavedBar,
  KapiWizard
} = Library;

/** Componentes sin elemento propio (no aceptan `className` ni `ref`); ver el test de tipos. */
const NO_OWN_ELEMENT = [
  "KapiLocaleProvider",
  "KapiPortalRootProvider",
  "KapiDialogHost",
  "KapiOffcanvasStack",
  "KapiOverlayPortal",
  "KapiContextSections"
];

const C = "refpt";
const ID = "refpt-id";
const P = { className: C, id: ID } as const;
const noop = () => {};

type Entry = {
  /** Monta el componente con el ref y `P` (className + id de prueba). */
  render: (ref: Ref<never>) => ReactElement;
  /** Etiqueta del elemento al que llega el ref. */
  tag: string;
  /**
   * Elemento al que llega: el de `className` (default), el de `id` (enfocable de un control) o, para
   * los que documentan otro destino en su JSDoc, un selector CSS.
   */
  lands?: "className" | "id" | { selector: string };
};

const AnchoredPopover = ({ popRef }: { popRef: Ref<never> }) => {
  const anchor = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchor} type="button">
        Abrir
      </button>
      <KapiPopover {...P} ref={popRef} open anchorRef={anchor} onClose={noop}>
        Hola
      </KapiPopover>
    </>
  );
};

const entries: Record<string, Entry> = {
  // inputs: el ref llega al enfocable (contrato de campo), que es el que recibe `id`.
  KapiButton: {
    render: (r) => (
      <KapiButton {...P} ref={r}>
        Ir
      </KapiButton>
    ),
    tag: "BUTTON"
  },
  KapiHighlight: { render: (r) => <KapiHighlight {...P} text="x" ref={r} />, tag: "SPAN" },
  KapiIconButton: { render: (r) => <KapiIconButton {...P} ref={r} aria-label="Más" />, tag: "BUTTON" },
  KapiInput: { render: (r) => <KapiInput {...P} ref={r} aria-label="A" />, tag: "INPUT", lands: "id" },
  KapiInputGroup: {
    render: (r) => (
      <KapiInputGroup {...P} ref={r} aria-label="Monto">
        <KapiInput aria-label="Valor" />
      </KapiInputGroup>
    ),
    tag: "DIV"
  },
  KapiField: {
    render: (r) => (
      <KapiField {...P} ref={r} label="Nombre">
        <KapiInput />
      </KapiField>
    ),
    tag: "DIV"
  },
  KapiCheckbox: { render: (r) => <KapiCheckbox {...P} ref={r} label="Acepto" />, tag: "INPUT", lands: "id" },
  KapiPropsForm: { render: (r) => <KapiPropsForm {...P} fields={[]} ref={r} />, tag: "DIV" },
  KapiRadio: { render: (r) => <KapiRadio {...P} ref={r} label="Uno" />, tag: "INPUT", lands: "id" },
  KapiSwitch: { render: (r) => <KapiSwitch {...P} ref={r} aria-label="Activo" />, tag: "INPUT", lands: "id" },
  KapiChecklist: {
    render: (r) => <KapiChecklist {...P} ref={r} items={[{ id: "a", label: "A" }]} aria-label="L" />,
    tag: "DIV"
  },
  KapiScale: { render: (r) => <KapiScale {...P} ref={r} aria-label="E" />, tag: "DIV" },
  KapiChoiceList: {
    render: (r) => <KapiChoiceList {...P} ref={r} label="L" options={[{ id: "a", label: "A" }]} />,
    tag: "FIELDSET"
  },
  KapiSaveStatus: { render: (r) => <KapiSaveStatus {...P} ref={r} status="saving" />, tag: "DIV" },
  KapiMatrix: {
    render: (r) => (
      <KapiMatrix
        {...P}
        ref={r}
        label="L"
        rows={[{ id: "a", label: "A" }]}
        columns={[{ id: "x", label: "X" }]}
      />
    ),
    tag: "FIELDSET"
  },
  KapiSettingsMatrix: {
    render: (r) => (
      <KapiSettingsMatrix
        {...P}
        ref={r}
        rows={[{ id: "a", label: "A" }]}
        columns={[{ id: "x", label: "X" }]}
      />
    ),
    tag: "DIV"
  },
  KapiPushNotice: { render: (r) => <KapiPushNotice {...P} ref={r} status="off" />, tag: "DIV" },
  KapiBlockEditor: {
    render: (r) => <KapiBlockEditor {...P} ref={r} value={[]} onChange={() => {}} types={{}} />,
    tag: "DIV"
  },
  KapiVariableText: {
    render: (r) => <KapiVariableText {...P} ref={r} aria-label="Asunto" variables={[]} />,
    tag: "INPUT",
    lands: "id"
  },
  KapiMailPreview: { render: (r) => <KapiMailPreview {...P} ref={r} html="<p>Hola</p>" />, tag: "DIV" },
  KapiVersionHistory: {
    render: (r) => <KapiVersionHistory {...P} ref={r} versions={[{ id: "1", label: "Versión 1" }]} />,
    tag: "DIV"
  },
  KapiRepeater: {
    render: (r) => (
      <KapiRepeater
        {...P}
        ref={r}
        label="L"
        defaultValue={[{ a: 1 }]}
        createRow={() => ({ a: 0 })}
        renderRow={() => null}
      />
    ),
    tag: "FIELDSET"
  },
  KapiRepeaterCell: {
    render: (r) => (
      <KapiRepeaterCell {...P} ref={r} column="a">
        <input />
      </KapiRepeaterCell>
    ),
    tag: "DIV"
  },
  KapiRepeaterTotal: {
    render: (r) => (
      <KapiRepeaterTotal {...P} ref={r}>
        1
      </KapiRepeaterTotal>
    ),
    tag: "DIV"
  },
  KapiRankList: {
    render: (r) => <KapiRankList {...P} ref={r} label="L" options={[{ id: "a", label: "A" }]} />,
    tag: "FIELDSET"
  },
  KapiConstantSum: {
    render: (r) => (
      <KapiConstantSum {...P} ref={r} label="L" total={10} options={[{ id: "a", label: "A" }]} />
    ),
    tag: "FIELDSET"
  },
  KapiNumberInput: {
    render: (r) => <KapiNumberInput {...P} ref={r} aria-label="N" />,
    tag: "INPUT",
    lands: "id"
  },
  KapiFilterBarGroup: { render: (r) => <KapiFilterBarGroup {...P} ref={r} />, tag: "DIV" },
  KapiErrorSummary: {
    render: (r) => (
      <KapiErrorSummary {...P} ref={r} focusOnMount={false} errors={[{ id: "x", message: "M" }]} />
    ),
    tag: "DIV"
  },
  KapiCheckCard: {
    render: (r) => <KapiCheckCard {...P} ref={r} label="T" checked={false} onChange={noop} />,
    tag: "INPUT",
    lands: "id"
  },
  KapiSelect: {
    render: (r) => <KapiSelect {...P} ref={r} options={[]} aria-label="S" />,
    tag: "INPUT",
    lands: "id"
  },
  KapiCalendar: { render: (r) => <KapiCalendar {...P} ref={r} />, tag: "DIV" },
  KapiDatePicker: {
    render: (r) => <KapiDatePicker {...P} ref={r} aria-label="D" />,
    tag: "INPUT",
    lands: "id"
  },
  KapiDateRangePicker: {
    render: (r) => <KapiDateRangePicker {...P} ref={r} aria-label="R" />,
    tag: "INPUT",
    lands: "id"
  },
  KapiDniInput: {
    render: (r) => <KapiDniInput {...P} ref={r} aria-label="DNI" />,
    tag: "INPUT",
    lands: "id"
  },
  KapiCuitInput: {
    render: (r) => <KapiCuitInput {...P} ref={r} aria-label="CUIT" />,
    tag: "INPUT",
    lands: "id"
  },
  KapiCurrencyInput: {
    render: (r) => <KapiCurrencyInput {...P} ref={r} aria-label="Monto" />,
    tag: "INPUT",
    lands: "id"
  },
  // La zona enfocable (`role="button"`) es el `<div>` que recibe `id`.
  KapiFileUpload: { render: (r) => <KapiFileUpload {...P} ref={r} />, tag: "DIV", lands: "id" },
  KapiAccentPicker: { render: (r) => <KapiAccentPicker {...P} ref={r} />, tag: "DIV" },
  KapiPasswordRequirements: {
    render: (r) => (
      <KapiPasswordRequirements
        {...P}
        ref={r}
        value=""
        rules={[{ id: "len", label: "8+", test: (v) => v.length >= 8 }]}
      />
    ),
    tag: "DIV"
  },
  KapiSegmented: {
    render: (r) => (
      <KapiSegmented
        {...P}
        ref={r}
        aria-label="V"
        items={[{ id: "a", label: "A" }]}
        value="a"
        onChange={noop}
      />
    ),
    tag: "DIV"
  },
  // Un `<script>` no lleva `className`: el ref se comprueba por `id`.
  KapiThemeScript: { render: (r) => <KapiThemeScript id={ID} ref={r} />, tag: "SCRIPT", lands: "id" },
  KapiTextarea: {
    render: (r) => <KapiTextarea {...P} ref={r} aria-label="A" />,
    tag: "TEXTAREA",
    lands: "id"
  },
  KapiRangeSlider: {
    render: (r) => <KapiRangeSlider {...P} ref={r} aria-label="A" />,
    tag: "DIV"
  },
  KapiSlider: {
    render: (r) => <KapiSlider {...P} ref={r} aria-label="A" value={1} onChange={noop} />,
    tag: "INPUT",
    lands: "id"
  },
  KapiNumberStepper: {
    render: (r) => <KapiNumberStepper {...P} ref={r} aria-label="N" value={1} onChange={noop} />,
    tag: "INPUT",
    lands: "id"
  },
  KapiPinInput: {
    // El `ref` va a la PRIMERA caja: es la que enfoca el campo.
    render: (r) => <KapiPinInput {...P} ref={r} aria-label="P" />,
    tag: "INPUT",
    // El `id` nombra al GRUPO (es lo que la etiqueta nombra); el `ref` va a la primera caja, que es
    // lo enfocable. Por eso no es `lands: "id"`: son dos elementos distintos a propósito.
    lands: { selector: ".kapi-pin__box" }
  },
  KapiTagInput: {
    render: (r) => <KapiTagInput {...P} ref={r} aria-label="T" value={[]} onChange={noop} />,
    tag: "INPUT",
    lands: "id"
  },
  KapiRating: { render: (r) => <KapiRating {...P} ref={r} value={2} onChange={noop} />, tag: "DIV" },
  KapiAutocomplete: {
    render: (r) => <KapiAutocomplete {...P} ref={r} label="Ciudad" options={[]} value="" onChange={noop} />,
    tag: "INPUT",
    lands: "id"
  },
  KapiSearchChip: {
    render: (r) => <KapiSearchChip {...P} ref={r} value="" onChange={noop} placeholder="Buscar" />,
    tag: "INPUT",
    lands: "id"
  },
  KapiFacetedSearch: {
    render: (r) => <KapiFacetedSearch {...P} ref={r} facets={[]} chips={[]} onText={noop} />,
    tag: "DIV"
  },

  // overlays: el ref llega a la superficie visible (la que recibe `className`).
  KapiContextMenu: {
    render: (r) => (
      <KapiContextMenu {...P} ref={r} open x={10} y={20} items={[{ label: "Copiar" }]} onClose={noop} />
    ),
    tag: "DIV"
  },
  KapiMenuButton: {
    render: (r) => <KapiMenuButton {...P} ref={r} label="Acciones" items={[{ label: "Editar" }]} />,
    tag: "SPAN"
  },
  KapiToc: { render: (r) => <KapiToc {...P} items={[{ id: "a", label: "A" }]} ref={r} />, tag: "NAV" },
  KapiPrevNext: {
    render: (r) => <KapiPrevNext {...P} next={{ title: "B", href: "/b" }} ref={r} />,
    tag: "NAV"
  },
  KapiPerson: { render: (r) => <KapiPerson {...P} name="Ana" ref={r} />, tag: "SPAN" },
  KapiVisible: { render: (r) => <KapiVisible {...P} from="md" ref={r} />, tag: "DIV" },
  KapiSearchTrigger: { render: (r) => <KapiSearchTrigger {...P} label="Buscar" ref={r} />, tag: "BUTTON" },
  KapiToolbar: { render: (r) => <KapiToolbar {...P} aria-label="Controles" ref={r} />, tag: "DIV" },
  KapiToolbarSeparator: { render: (r) => <KapiToolbarSeparator {...P} ref={r} />, tag: "DIV" },
  KapiImageFrame: { render: (r) => <KapiImageFrame {...P} alt="" ref={r} />, tag: "DIV" },
  KapiProductCardSkeleton: { render: (r) => <KapiProductCardSkeleton {...P} ref={r} />, tag: "DIV" },
  KapiFlowFrame: { render: (r) => <KapiFlowFrame {...P} ref={r} />, tag: "DIV" },
  KapiFlowNode: { render: (r) => <KapiFlowNode {...P} title="Nodo" ref={r} />, tag: "DIV" },
  KapiFlowEdgeLabel: { render: (r) => <KapiFlowEdgeLabel {...P} x={0} y={0} ref={r} />, tag: "DIV" },
  KapiHeadingAnchor: { render: (r) => <KapiHeadingAnchor {...P} target="x" ref={r} />, tag: "A" },
  KapiDragHandle: { render: (r) => <KapiDragHandle {...P} ref={r} />, tag: "BUTTON" },
  KapiPdfPage: { render: (r) => <KapiPdfPage {...P} ref={r} />, tag: "DIV" },
  KapiMiniNav: { render: (r) => <KapiMiniNav {...P} aria-label="Secciones" ref={r} />, tag: "UL" },
  KapiFieldset: { render: (r) => <KapiFieldset {...P} ref={r} />, tag: "FIELDSET" },
  KapiUnstyledButton: {
    render: (r) => (
      <KapiUnstyledButton {...P} ref={r}>
        Ir
      </KapiUnstyledButton>
    ),
    tag: "BUTTON"
  },
  KapiViewport: {
    render: (r) => (
      <KapiViewport {...P} ref={r} contentWidth={100} contentHeight={100}>
        <span />
      </KapiViewport>
    ),
    tag: "DIV"
  },
  KapiImageViewer: {
    render: (r) => (
      <KapiImageViewer {...P} ref={r} open onClose={noop} images={[{ src: "data:,", alt: "Una foto" }]} />
    ),
    tag: "DIV"
  },
  KapiTooltip: {
    render: (r) => (
      <KapiTooltip {...P} ref={r} label="Ayuda">
        <button type="button">?</button>
      </KapiTooltip>
    ),
    tag: "SPAN"
  },
  KapiPhotoView: {
    render: (r) => (
      <KapiPhotoView {...P} ref={r} content="MG" label="Foto">
        MG
      </KapiPhotoView>
    ),
    tag: "BUTTON"
  },
  KapiShapeSheet: {
    render: (r) => (
      <KapiShapeSheet {...P} ref={r} title="Rápido" label="Abrir">
        Hola
      </KapiShapeSheet>
    ),
    tag: "DIV"
  },
  KapiModal: { render: (r) => <KapiModal {...P} ref={r} open title="Modal" onClose={noop} />, tag: "DIV" },
  KapiSplitFallback: { render: (r) => <KapiSplitFallback {...P} ref={r} />, tag: "DIV" },
  KapiSplitModal: {
    render: (r) => <KapiSplitModal {...P} ref={r} open title="Detalle" onClose={noop} />,
    tag: "DIV"
  },
  KapiConfirm: {
    render: (r) => <KapiConfirm {...P} ref={r} open title="¿Borrar?" onConfirm={noop} onClose={noop} />,
    tag: "DIV"
  },
  KapiLoading: { render: (r) => <KapiLoading {...P} ref={r} open />, tag: "DIV" },
  KapiOffcanvas: {
    render: (r) => <KapiOffcanvas {...P} ref={r} open title="Panel" onClose={noop} />,
    tag: "DIALOG"
  },
  KapiCanvasForm: {
    render: (r) => (
      <KapiCanvasForm {...P} ref={r} open title="Editar" onClose={noop} onSubmit={noop}>
        x
      </KapiCanvasForm>
    ),
    tag: "DIALOG"
  },
  KapiCommandPalette: {
    render: (r) => <KapiCommandPalette {...P} ref={r} open onClose={noop} groups={[]} />,
    tag: "DIALOG"
  },
  KapiPopover: { render: (r) => <AnchoredPopover popRef={r} />, tag: "DIV" },

  // data
  KapiEventCalendar: { render: (r) => <KapiEventCalendar {...P} ref={r} events={[]} />, tag: "DIV" },
  KapiHeatmap: {
    render: (r) => <KapiHeatmap {...P} ref={r} rows={["a"]} columns={["x"]} values={[[1]]} />,
    tag: "DIV"
  },
  KapiPivot: {
    render: (r) => <KapiPivot {...P} ref={r} data={[]} dimensions={[]} measures={[]} />,
    tag: "DIV"
  },
  KapiColumnPicker: {
    render: (r) => <KapiColumnPicker {...P} ref={r} columns={[]} />,
    tag: "DIV"
  },
  KapiConditionBuilder: {
    render: (r) => <KapiConditionBuilder {...P} ref={r} columns={[]} />,
    tag: "DIV"
  },
  KapiSparkline: { render: (r) => <KapiSparkline {...P} ref={r} values={[1, 2]} />, tag: "SPAN" },
  KapiLineChart: {
    render: (r) => (
      <KapiLineChart {...P} ref={r} categories={["a"]} series={[{ id: "s", label: "S", values: [1] }]} />
    ),
    tag: "DIV"
  },
  KapiBarChart: {
    render: (r) => (
      <KapiBarChart {...P} ref={r} categories={["a"]} series={[{ id: "s", label: "S", values: [1] }]} />
    ),
    tag: "DIV"
  },
  KapiPieChart: {
    render: (r) => <KapiPieChart {...P} ref={r} slices={[{ id: "a", label: "A", value: 1 }]} />,
    tag: "DIV"
  },
  KapiSeriesSwatch: { render: (r) => <KapiSeriesSwatch {...P} ref={r} series={1} />, tag: "SPAN" },
  KapiFilterTable: {
    render: (r) => (
      <KapiFilterTable {...P} ref={r} columns={[{ key: "n", label: "N" }]} rows={[{ id: 1, n: "Ana" }]} />
    ),
    tag: "DIV"
  },
  KapiTable: {
    render: (r) => (
      <KapiTable {...P} ref={r} columns={[{ key: "n", label: "N" }]} rows={[{ id: 1, n: "Ana" }]} />
    ),
    tag: "DIV"
  },
  KapiScatterChart: {
    render: (r) => <KapiScatterChart {...P} title="D" series={[]} ref={r} />,
    tag: "DIV"
  },
  KapiSheet: { render: (r) => <KapiSheet {...P} ref={r} />, tag: "DIV" },
  KapiSheetHead: {
    render: (r) => (
      <KapiSheet>
        <KapiSheetHead {...P} ref={r} />
      </KapiSheet>
    ),
    tag: "THEAD"
  },
  KapiSheetBody: {
    render: (r) => (
      <KapiSheet>
        <KapiSheetBody {...P} ref={r} />
      </KapiSheet>
    ),
    tag: "TBODY"
  },
  KapiSheetFoot: {
    render: (r) => (
      <KapiSheet>
        <KapiSheetFoot {...P} ref={r} />
      </KapiSheet>
    ),
    tag: "TFOOT"
  },
  KapiSheetRow: {
    render: (r) => (
      <KapiSheet>
        <KapiSheetBody>
          <KapiSheetRow {...P} ref={r} />
        </KapiSheetBody>
      </KapiSheet>
    ),
    tag: "TR"
  },
  KapiSheetCell: {
    render: (r) => (
      <KapiSheet>
        <KapiSheetBody>
          <KapiSheetRow>
            <KapiSheetCell {...P} ref={r} />
          </KapiSheetRow>
        </KapiSheetBody>
      </KapiSheet>
    ),
    tag: "TD"
  },
  KapiSheetHeaderCell: {
    render: (r) => (
      <KapiSheet>
        <KapiSheetHead>
          <KapiSheetRow>
            <KapiSheetHeaderCell {...P} ref={r} />
          </KapiSheetRow>
        </KapiSheetHead>
      </KapiSheet>
    ),
    tag: "TH"
  },
  KapiDataTable: {
    render: (r) => (
      <KapiDataTable {...P} ref={r} columns={[{ key: "n", label: "N" }]} rows={[{ id: 1, n: "Ana" }]} />
    ),
    tag: "DIV"
  },
  KapiTableFilter: {
    render: (r) => (
      <KapiTableFilter
        {...P}
        ref={r}
        value={{ text: "", column: null }}
        onChange={noop}
        columns={[{ key: "a", label: "A" }]}
      />
    ),
    tag: "DIV"
  },
  KapiPagination: {
    render: (r) => <KapiPagination {...P} ref={r} page={1} pageSize={10} total={42} onPageChange={noop} />,
    tag: "NAV"
  },

  // display
  KapiBadge: {
    render: (r) => (
      <KapiBadge {...P} ref={r}>
        3
      </KapiBadge>
    ),
    tag: "SPAN"
  },
  KapiAvatar: { render: (r) => <KapiAvatar {...P} ref={r} name="Ana Gómez" />, tag: "SPAN" },
  KapiStat: { render: (r) => <KapiStat {...P} ref={r} label="Alumnos" value={3} />, tag: "DIV" },
  KapiTimeline: { render: (r) => <KapiTimeline {...P} ref={r} items={[{ text: "Alta" }]} />, tag: "OL" },
  KapiList: { render: (r) => <KapiList {...P} ref={r} />, tag: "UL" },
  KapiActionList: {
    render: (r) => <KapiActionList {...P} ref={r} items={[{ id: "a", title: "Acción" }]} />,
    tag: "DIV"
  },
  KapiDescriptionList: {
    render: (r) => <KapiDescriptionList {...P} ref={r} items={[{ label: "CUIT", value: "20-1" }]} />,
    tag: "DL"
  },
  KapiTag: {
    render: (r) => (
      <KapiTag {...P} ref={r}>
        Tag
      </KapiTag>
    ),
    tag: "SPAN"
  },
  KapiIconTile: { render: (r) => <KapiIconTile {...P} ref={r} icon={null} />, tag: "SPAN" },
  KapiAvatarGroup: {
    render: (r) => <KapiAvatarGroup {...P} ref={r} items={[{ name: "Ana" }]} />,
    tag: "DIV"
  },
  KapiAnnotation: {
    render: (r) => (
      <KapiAnnotation {...P} ref={r} info="Clave" popover={{ body: "Detalle" }}>
        CUIT
      </KapiAnnotation>
    ),
    tag: "SPAN"
  },
  KapiFileViewer: { render: (r) => <KapiFileViewer {...P} ref={r} src="/a.pdf" />, tag: "DIV" },
  KapiFileItem: { render: (r) => <KapiFileItem {...P} ref={r} name="a.pdf" />, tag: "LI" },
  KapiFileList: {
    render: (r) => (
      <KapiFileList {...P} ref={r}>
        <KapiFileItem name="a.pdf" />
      </KapiFileList>
    ),
    tag: "UL"
  },
  KapiComment: { render: (r) => <KapiComment {...P} ref={r} author="Ana" body="Hola" />, tag: "ARTICLE" },
  // Los compositores documentan el ref en el `<textarea>` (el enfocable).
  KapiCommentComposer: {
    render: (r) => <KapiCommentComposer {...P} ref={r} onSubmit={noop} />,
    tag: "TEXTAREA",
    lands: { selector: "textarea" }
  },
  KapiTruncate: { render: (r) => <KapiTruncate {...P} ref={r} text="Corto" />, tag: "SPAN" },
  KapiVisuallyHidden: {
    render: (r) => (
      <KapiVisuallyHidden {...P} ref={r}>
        Oculto
      </KapiVisuallyHidden>
    ),
    tag: "SPAN"
  },
  KapiText: { render: (r) => <KapiText {...P} ref={r} />, tag: "P" },
  KapiTitle: { render: (r) => <KapiTitle {...P} ref={r} />, tag: "H2" },
  KapiAnchor: { render: (r) => <KapiAnchor {...P} ref={r} href="#x" />, tag: "A" },

  // chat
  KapiChatDivider: {
    render: (r) => (
      <KapiChatDivider {...P} ref={r}>
        Hoy
      </KapiChatDivider>
    ),
    tag: "DIV"
  },
  KapiChatList: {
    render: (r) => <KapiChatList {...P} ref={r} items={[{ id: "a", name: "Ana" }]} />,
    tag: "DIV"
  },
  KapiComposer: {
    render: (r) => <KapiComposer {...P} ref={r} onSubmit={noop} />,
    tag: "TEXTAREA",
    lands: { selector: "textarea" }
  },
  // Documentado: el ref va al elemento que scrollea.
  KapiChatThread: {
    render: (r) => (
      <KapiChatThread {...P} ref={r}>
        x
      </KapiChatThread>
    ),
    tag: "DIV",
    lands: { selector: ".kapi-chatthread__scroll" }
  },
  KapiMessageBubble: {
    render: (r) => (
      <KapiMessageBubble {...P} ref={r}>
        Hola
      </KapiMessageBubble>
    ),
    tag: "DIV"
  },
  KapiTypingIndicator: { render: (r) => <KapiTypingIndicator {...P} ref={r} names={["Ana"]} />, tag: "DIV" },

  // feedback
  KapiAlert: { render: (r) => <KapiAlert {...P} ref={r} title="Ojo" />, tag: "DIV" },
  KapiToastContainer: { render: (r) => <KapiToastContainer {...P} ref={r} />, tag: "DIV" },
  KapiShortcutsHelp: { render: (r) => <KapiShortcutsHelp {...P} open onClose={noop} ref={r} />, tag: "DIV" },
  KapiFormSkeleton: { render: (r) => <KapiFormSkeleton {...P} ref={r} />, tag: "DIV" },
  KapiSkeleton: { render: (r) => <KapiSkeleton {...P} ref={r} />, tag: "SPAN" },
  KapiSpinner: { render: (r) => <KapiSpinner {...P} ref={r} />, tag: "DIV" },
  KapiFab: { render: (r) => <KapiFab {...P} ref={r} label="Nuevo" />, tag: "DIV" },
  KapiEdgeTab: { render: (r) => <KapiEdgeTab {...P} ref={r} label="Índice" />, tag: "BUTTON" },
  KapiTour: {
    render: (r) => (
      <>
        <div id="paso">A</div>
        <KapiTour
          {...P}
          ref={r}
          open
          onClose={noop}
          steps={[{ element: "#paso", title: "Uno", description: "Paso" }]}
        />
      </>
    ),
    tag: "DIV"
  },
  KapiProgress: { render: (r) => <KapiProgress {...P} ref={r} value={40} aria-label="Avance" />, tag: "DIV" },
  KapiRangeBar: {
    render: (r) => (
      <KapiRangeBar {...P} ref={r} min={0} max={10} segments={[{ from: 2, to: 5 }]} aria-label="Turno" />
    ),
    tag: "DIV"
  },
  KapiRangeLegend: {
    render: (r) => <KapiRangeLegend {...P} ref={r} items={[{ label: "Fichado" }]} />,
    tag: "UL"
  },
  KapiRangeAxis: {
    render: (r) => <KapiRangeAxis {...P} ref={r} min={0} max={10} ticks={[0, 10]} />,
    tag: "DIV"
  },
  KapiEmpty: { render: (r) => <KapiEmpty {...P} ref={r} title="Nada" />, tag: "DIV" },
  KapiCountdown: { render: (r) => <KapiCountdown {...P} ref={r} to={Date.now() + 60_000} />, tag: "SPAN" },
  KapiUnsavedBar: {
    render: (r) => <KapiUnsavedBar {...P} ref={r} count={1} onDiscard={noop} onSave={noop} />,
    tag: "DIV"
  },
  KapiBulkBar: { render: (r) => <KapiBulkBar {...P} ref={r} count={2} onClear={noop} />, tag: "DIV" },
  KapiOfflineBanner: { render: (r) => <KapiOfflineBanner {...P} ref={r} forceOffline />, tag: "DIV" },

  // navigation
  KapiWizard: {
    render: (r) => <KapiWizard {...P} ref={r} steps={[{ title: "Uno", content: "Paso" }]} />,
    tag: "DIV"
  },
  KapiSteps: {
    render: (r) => <KapiSteps {...P} ref={r} aria-label="C" steps={[{ id: "a", label: "A" }]} />,
    tag: "OL"
  },
  KapiContextPanel: {
    render: (r) => (
      <KapiContextPanel
        {...P}
        ref={r}
        title="Panel"
        sections={[{ id: "s", items: [{ id: "a", label: "Uno" }] }]}
      />
    ),
    tag: "ASIDE"
  },
  KapiCollapsiblePanel: {
    render: (r) => (
      <KapiCollapsiblePanel {...P} ref={r}>
        Contenido
      </KapiCollapsiblePanel>
    ),
    tag: "ASIDE"
  },
  KapiCollapsiblePanelStripItem: {
    render: (r) => <KapiCollapsiblePanelStripItem {...P} ref={r} icon={null} label="Filtros" />,
    tag: "BUTTON"
  },
  KapiTabPanel: {
    render: (r) => (
      <KapiTabPanel {...P} ref={r} idBase="t" tabId="a" active>
        Panel
      </KapiTabPanel>
    ),
    tag: "DIV"
  },
  KapiTabs: {
    render: (r) => <KapiTabs {...P} ref={r} items={[{ id: "a", label: "A" }]} value="a" onChange={noop} />,
    tag: "DIV"
  },
  KapiBreadcrumb: {
    render: (r) => <KapiBreadcrumb {...P} ref={r} items={[{ label: "Inicio" }]} />,
    tag: "NAV"
  },
  KapiAccordion: {
    render: (r) => <KapiAccordion {...P} ref={r} items={[{ id: "a", title: "A", content: "x" }]} />,
    tag: "DIV"
  },
  KapiTree: {
    render: (r) => <KapiTree {...P} ref={r} aria-label="Árbol" nodes={[{ id: "a", label: "A" }]} />,
    tag: "UL"
  },
  KapiTurnstile: { render: (r) => <KapiTurnstile {...P} ref={r} siteKey="k" />, tag: "DIV" },
  KapiFilterBar: { render: (r) => <KapiFilterBar {...P} ref={r} />, tag: "DIV" },
  KapiFilterChips: {
    render: (r) => (
      <KapiFilterChips {...P} ref={r} items={[{ id: "a", label: "A" }]} value="a" onChange={noop} />
    ),
    tag: "DIV"
  },
  KapiMiniNavItem: { render: (r) => <KapiMiniNavItem {...P} ref={r} label="Inicio" />, tag: "BUTTON" },
  KapiNav: {
    render: (r) => <KapiNav {...P} ref={r} aria-label="S" items={[{ id: "a", label: "A", href: "/a" }]} />,
    tag: "NAV"
  },
  KapiNavBadge: { render: (r) => <KapiNavBadge {...P} ref={r} value={3} />, tag: "SPAN" },
  KapiNavItem: { render: (r) => <KapiNavItem {...P} ref={r} />, tag: "LI" },
  KapiNavLink: { render: (r) => <KapiNavLink {...P} ref={r} href="/a" />, tag: "A" },
  KapiPanelGroup: {
    render: (r) => <KapiPanelGroup {...P} ref={r} label="Grupo" items={[{ id: "a", label: "A" }]} />,
    tag: "DIV"
  },

  // layout
  KapiShell: {
    render: (r) => (
      <KapiShell {...P} ref={r}>
        Hola
      </KapiShell>
    ),
    tag: "DIV"
  },
  KapiRoot: {
    render: (r) => (
      <KapiRoot {...P} ref={r}>
        Hola
      </KapiRoot>
    ),
    tag: "DIV"
  },
  KapiNavRail: {
    render: (r) => <KapiNavRail {...P} ref={r} tree={[{ id: "x", label: "Inicio" }]} />,
    tag: "NAV"
  },
  KapiNavPanel: {
    render: (r) => (
      <KapiNavPanel
        {...P}
        ref={r}
        tree={[{ id: "x", label: "Inicio", children: [{ id: "y", label: "Uno" }] }]}
        currentId="y"
        defaultOpen
      />
    ),
    tag: "DIV"
  },
  KapiRail: {
    render: (r) => <KapiRail {...P} ref={r} items={[{ id: "x", label: "Inicio", icon: null }]} />,
    tag: "NAV"
  },
  KapiRailAccount: {
    render: (r) => <KapiRailAccount {...P} ref={r} user={{ name: "Ana Pérez" }} />,
    tag: "BUTTON"
  },
  KapiContextSlot: {
    render: (r) => (
      <KapiContextSlot {...P} ref={r} title="Filtros" defaultOpen>
        x
      </KapiContextSlot>
    ),
    tag: "DIV"
  },
  KapiPanelDivider: { render: (r) => <KapiPanelDivider {...P} ref={r} />, tag: "DIV" },
  KapiPanelHint: {
    render: (r) => (
      <KapiPanelHint {...P} ref={r}>
        Ayuda
      </KapiPanelHint>
    ),
    tag: "DIV"
  },
  KapiPanelItem: {
    render: (r) => (
      <KapiPanelItem {...P} ref={r}>
        Ítem
      </KapiPanelItem>
    ),
    tag: "BUTTON"
  },
  KapiPanelLabel: {
    render: (r) => (
      <KapiPanelLabel {...P} ref={r}>
        Sección
      </KapiPanelLabel>
    ),
    tag: "DIV"
  },
  KapiPanelList: {
    render: (r) => (
      <KapiPanelList {...P} ref={r}>
        <KapiPanelItem>Ítem</KapiPanelItem>
      </KapiPanelList>
    ),
    tag: "DIV"
  },
  KapiPanelSearch: { render: (r) => <KapiPanelSearch {...P} ref={r} placeholder="Buscar…" />, tag: "INPUT" },
  KapiCard: { render: (r) => <KapiCard {...P} ref={r} />, tag: "DIV" },
  KapiCardBody: { render: (r) => <KapiCardBody {...P} ref={r} />, tag: "DIV" },
  KapiCardFooter: { render: (r) => <KapiCardFooter {...P} ref={r} />, tag: "DIV" },
  KapiCardHeader: { render: (r) => <KapiCardHeader {...P} ref={r} title="T" />, tag: "DIV" },
  KapiDiff: { render: (r) => <KapiDiff {...P} before="a" after="b" ref={r} />, tag: "DIV" },
  KapiDivider: { render: (r) => <KapiDivider {...P} ref={r} />, tag: "DIV" },
  KapiAccountMenu: {
    render: (r) => (
      <KapiAccountMenu {...P} ref={r} open onClose={noop} user={{ name: "Ana Gómez", email: "a@x" }} />
    ),
    tag: "DIV"
  },
  // Documentado: el ref va al botón de la campana.
  KapiNotificationBell: {
    render: (r) => <KapiNotificationBell {...P} ref={r} items={[]} />,
    tag: "BUTTON",
    lands: { selector: "button" }
  },
  KapiCardList: {
    render: (r) => <KapiCardList {...P} ref={r} items={["a"]} getId={(id) => id} renderItem={(id) => id} />,
    tag: "DIV"
  },
  KapiNotificationList: {
    render: (r) => <KapiNotificationList {...P} ref={r} items={[{ id: "a", title: "Aviso" }]} />,
    tag: "DIV"
  },
  KapiAccessCard: {
    render: (r) => <KapiAccessCard {...P} ref={r} icon={null} title="Ir" href="/x" />,
    tag: "A"
  },
  KapiAppFrame: { render: (r) => <KapiAppFrame {...P} ref={r} />, tag: "DIV" },
  KapiAppBar: { render: (r) => <KapiAppBar {...P} ref={r} title="Producto" />, tag: "DIV" },
  KapiAccountButton: {
    render: (r) => <KapiAccountButton {...P} ref={r} user={{ name: "Ana", email: "a@b.c" }} />,
    tag: "BUTTON",
    lands: { selector: "button" }
  },
  KapiAppLauncher: {
    render: (r) => <KapiAppLauncher {...P} ref={r} items={[]} />,
    tag: "BUTTON",
    lands: { selector: "button" }
  },
  KapiAuthLayout: { render: (r) => <KapiAuthLayout {...P} ref={r} />, tag: "DIV" },
  KapiAppFooter: { render: (r) => <KapiAppFooter {...P} ref={r} version="v1" />, tag: "FOOTER" },
  KapiBrandLoader: { render: (r) => <KapiBrandLoader {...P} ref={r} logo={null} />, tag: "DIV" },
  KapiSkipLink: { render: (r) => <KapiSkipLink {...P} ref={r} />, tag: "A" },
  KapiBottomNav: { render: (r) => <KapiBottomNav {...P} ref={r} items={[]} />, tag: "NAV" },
  KapiCardAction: {
    render: (r) => (
      <KapiCardAction {...P} ref={r} href="/x">
        Ir
      </KapiCardAction>
    ),
    tag: "A"
  },
  KapiProductCard: { render: (r) => <KapiProductCard {...P} ref={r} name="Ir" />, tag: "DIV" },
  KapiStack: { render: (r) => <KapiStack {...P} ref={r} />, tag: "DIV" },
  KapiCluster: { render: (r) => <KapiCluster {...P} ref={r} />, tag: "DIV" },
  KapiCallout: { render: (r) => <KapiCallout {...P} ref={r} />, tag: "DIV" },
  KapiCodeBlock: { render: (r) => <KapiCodeBlock {...P} code="x" ref={r} />, tag: "FIGURE" },
  KapiCol: { render: (r) => <KapiCol {...P} ref={r} />, tag: "DIV" },
  KapiCollapse: { render: (r) => <KapiCollapse {...P} ref={r} />, tag: "DIV" },
  KapiCopyButton: { render: (r) => <KapiCopyButton {...P} value="x" ref={r} />, tag: "BUTTON" },
  KapiBox: { render: (r) => <KapiBox {...P} ref={r} />, tag: "DIV" },
  KapiCenter: { render: (r) => <KapiCenter {...P} ref={r} />, tag: "DIV" },
  KapiGrid: { render: (r) => <KapiGrid {...P} ref={r} />, tag: "DIV" },
  KapiSplit: { render: (r) => <KapiSplit {...P} ref={r} side="Lado" />, tag: "DIV" },
  KapiMasonry: {
    render: (r) => (
      <KapiMasonry {...P} ref={r}>
        x
      </KapiMasonry>
    ),
    tag: "DIV"
  },
  KapiPageHeader: { render: (r) => <KapiPageHeader {...P} ref={r} title="Personas" />, tag: "HEADER" },
  KapiScrollArea: {
    render: (r) => (
      <KapiScrollArea {...P} ref={r}>
        contenido
      </KapiScrollArea>
    ),
    tag: "DIV"
  }
};

describe("ref en los componentes públicos (runtime)", () => {
  it("la tabla cubre todos los componentes públicos del barrel", () => {
    const publicComponents = Object.entries(Library)
      .filter(([name, value]) => /^Kapi/.test(name) && typeof value === "function")
      .map(([name]) => name)
      .filter((name) => !NO_OWN_ELEMENT.includes(name))
      .sort();
    expect(Object.keys(entries).sort()).toEqual(publicComponents);
  });

  it.each(Object.keys(entries))("%s: el ref llega al elemento documentado", (name) => {
    const entry = entries[name]!;
    const ref = createRef<HTMLElement>();
    renderKapi(entry.render(ref as Ref<never>));
    const lands = entry.lands ?? "className";
    const expected =
      lands === "id"
        ? document.getElementById(ID)
        : document.querySelector(lands === "className" ? `.${C}` : lands.selector);
    expect(ref.current).toBeInstanceOf(HTMLElement);
    expect(ref.current).toBe(expected);
    expect(ref.current?.tagName).toBe(entry.tag);
  });
});

describe("ref en las ramas alternativas de render", () => {
  const cases: Array<[string, (ref: Ref<never>) => ReactElement, string]> = [
    [
      "KapiContextPanel plegado",
      (r) => <KapiContextPanel {...P} ref={r} title="Panel" collapsed sections={[]} />,
      "ASIDE"
    ],
    [
      "KapiAccessCard como botón",
      (r) => <KapiAccessCard {...P} ref={r} icon={null} title="Ir" onClick={noop} />,
      "DIV"
    ],
    [
      "KapiAnnotation con tooltip simple",
      (r) => (
        <KapiAnnotation {...P} ref={r} info="Clave">
          CUIT
        </KapiAnnotation>
      ),
      "SPAN"
    ],
    [
      "KapiAnnotation clickeable",
      (r) => (
        <KapiAnnotation {...P} ref={r} info="Clave" popover={{ body: "Detalle" }} onClick={noop}>
          CUIT
        </KapiAnnotation>
      ),
      "BUTTON"
    ]
  ];

  it.each(cases)("%s", (_name, render, tag) => {
    const ref = createRef<HTMLElement>();
    renderKapi(render(ref as Ref<never>));
    expect(ref.current).toBe(document.querySelector(`.${C}`));
    expect(ref.current?.tagName).toBe(tag);
  });

  it("un callback ref recibe el nodo al montar y null al desmontar (refs combinados)", () => {
    const calls: Array<HTMLElement | null> = [];
    const { unmount } = renderKapi(
      <KapiTabs
        {...P}
        ref={(n) => void calls.push(n)}
        items={[{ id: "a", label: "A" }]}
        value="a"
        onChange={noop}
      />
    );
    expect(calls[0]).toBe(document.querySelector(`.${C}`));
    unmount();
    expect(calls.at(-1)).toBeNull();
  });
});
