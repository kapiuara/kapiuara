import { lazy, type ComponentType, type ReactNode } from "react";
import {
  AppWindow,
  MessageCircle,
  Navigation,
  Settings,
  Table2,
  TextCursorInput,
  Type,
  Layers,
  LayoutList,
  Wrench
} from "lucide-react";

/**
 * Cada vista es un chunk aparte: se baja al entrar a su sección, no al abrir la demo. App.tsx envuelve
 * la sección en un `Suspense` con el aviso de carga (`data-demo-loading`), que la regresión visual
 * espera que desaparezca antes de capturar.
 */
const view = <K extends string>(load: () => Promise<{ [P in K]: ComponentType }>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

const ButtonsDemo = view(() => import("./views/ButtonsDemo"), "ButtonsDemo");
const PropsReferenceDemo = view(() => import("./views/PropsReferenceDemo"), "PropsReferenceDemo");
const PlaygroundDemo = view(() => import("./views/PlaygroundDemo"), "PlaygroundDemo");
const ContextMenuDemo = view(() => import("./views/ContextMenuDemo"), "ContextMenuDemo");
const LayoutDemo = view(() => import("./views/LayoutDemo"), "LayoutDemo");
const AppFrameDemo = view(() => import("./views/AppFrameDemo"), "AppFrameDemo");
const AuthLayoutDemo = view(() => import("./views/AuthLayoutDemo"), "AuthLayoutDemo");
const AppBarDemo = view(() => import("./views/AppBarDemo"), "AppBarDemo");
const MarcoInstitucionalDemo = view(() => import("./views/MarcoInstitucionalDemo"), "MarcoInstitucionalDemo");
const InputsDemo = view(() => import("./views/InputsDemo"), "InputsDemo");
const FieldErrorDemo = view(() => import("./views/FieldErrorDemo"), "FieldErrorDemo");
const InputGroupDemo = view(() => import("./views/InputGroupDemo"), "InputGroupDemo");
const SurveyDemo = view(() => import("./views/SurveyDemo"), "SurveyDemo");
const SettingsMatrixDemo = view(() => import("./views/SettingsMatrixDemo"), "SettingsMatrixDemo");
const VariableTextDemo = view(() => import("./views/VariableTextDemo"), "VariableTextDemo");
const BlockEditorDemo = view(() => import("./views/BlockEditorDemo"), "BlockEditorDemo");
const MailPreviewDemo = view(() => import("./views/MailPreviewDemo"), "MailPreviewDemo");
const VersionHistoryDemo = view(() => import("./views/VersionHistoryDemo"), "VersionHistoryDemo");
const SurveyGridsDemo = view(() => import("./views/SurveyGridsDemo"), "SurveyGridsDemo");
const FormRowsDemo = view(() => import("./views/FormRowsDemo"), "FormRowsDemo");
const DialogsDemo = view(() => import("./views/DialogsDemo"), "DialogsDemo");
const SplitModalDemo = view(() => import("./views/SplitModalDemo"), "SplitModalDemo");
const PopoversDemo = view(() => import("./views/PopoversDemo"), "PopoversDemo");
const PushNoticeDemo = view(() => import("./views/PushNoticeDemo"), "PushNoticeDemo");
const ToastsAlertsDemo = view(() => import("./views/FeedbackDemo"), "ToastsAlertsDemo");
const SkeletonDemo = view(() => import("./views/FeedbackDemo"), "SkeletonDemo");
const CountdownDemo = view(() => import("./views/FeedbackDemo"), "CountdownDemo");
const FabDemo = view(() => import("./views/FeedbackDemo"), "FabDemo");
const TourDemo = view(() => import("./views/FeedbackDemo"), "TourDemo");
const ChartsDemo = view(() => import("./views/ChartsDemo"), "ChartsDemo");
const HeatmapDemo = view(() => import("./views/HeatmapDemo"), "HeatmapDemo");
const PivotDemo = view(() => import("./views/PivotDemo"), "PivotDemo");
const ConditionsDemo = view(() => import("./views/ConditionsDemo"), "ConditionsDemo");
const ColumnPickerDemo = view(() => import("./views/PivotDemo"), "ColumnPickerDemo");
const PartsDemo = view(() => import("./views/PartsDemo"), "PartsDemo");
const EventCalendarDemo = view(() => import("./views/EventCalendarDemo"), "EventCalendarDemo");
const LineChartDemo = view(() => import("./views/LineChartDemo"), "LineChartDemo");
const ScatterChartDemo = view(() => import("./views/ScatterChartDemo"), "ScatterChartDemo");
const PieChartDemo = view(() => import("./views/PieChartDemo"), "PieChartDemo");
const DataDemo = view(() => import("./views/DataDemo"), "DataDemo");
const PersonasCardDemo = view(() => import("./views/PersonasCardDemo"), "PersonasCardDemo");
const NavigationDemo = view(() => import("./views/NavigationDemo"), "NavigationDemo");
const PanelMiniDemo = view(() => import("./views/PanelMiniDemo"), "PanelMiniDemo");
const StepsDemo = view(() => import("./views/StepsDemo"), "StepsDemo");
const ConfigDemo = view(() => import("./views/ConfigDemo"), "ConfigDemo");
const TextPrimitivesDemo = view(() => import("./views/TextPrimitivesDemo"), "TextPrimitivesDemo");
const ToneFamiliesDemo = view(() => import("./views/ToneFamiliesDemo"), "ToneFamiliesDemo");
const DocToolingDemo = view(() => import("./views/DocToolingDemo"), "DocToolingDemo");
const ProseDemo = view(() => import("./views/ProseDemo"), "ProseDemo");
const ProseTablesDemo = view(() => import("./views/ProseDemo"), "ProseTablesDemo");
const SheetDemo = view(() => import("./views/SheetDemo"), "SheetDemo");
const TypographyDemo = view(() => import("./views/TypographyDemo"), "TypographyDemo");
const NavDemo = view(() => import("./views/NavDemo"), "NavDemo");
const TabsBreadcrumbDemo = view(() => import("./views/TabsBreadcrumbDemo"), "TabsBreadcrumbDemo");
const ProgressDemo = view(() => import("./views/ProgressDemo"), "ProgressDemo");
const RangeBarDemo = view(() => import("./views/RangeBarDemo"), "RangeBarDemo");
const CardDemo = view(() => import("./views/CardDemo"), "CardDemo");
const CardListDemo = view(() => import("./views/CardListDemo"), "CardListDemo");
const ProductCardDemo = view(() => import("./views/ProductCardDemo"), "ProductCardDemo");
const DisplayDemo = view(() => import("./views/DisplayDemo"), "DisplayDemo");
const FilesCommentsDemo = view(() => import("./views/DisplayDemo"), "FilesCommentsDemo");
const PaginationDemo = view(() => import("./views/PaginationDemo"), "PaginationDemo");
const I18nDemo = view(() => import("./views/I18nDemo"), "I18nDemo");
const AccordionDemo = view(() => import("./views/AccordionDemo"), "AccordionDemo");
const TreeDemo = view(() => import("./views/TreeDemo"), "TreeDemo");
const EmptyDemo = view(() => import("./views/EmptyDemo"), "EmptyDemo");
const OfflineDemo = view(() => import("./views/OfflineDemo"), "OfflineDemo");
const DescriptionTagDemo = view(() => import("./views/DescriptionTagDemo"), "DescriptionTagDemo");
const DividerDemo = view(() => import("./views/DividerDemo"), "DividerDemo");
const PartsStylingDemo = view(() => import("./views/PartsStylingDemo"), "PartsStylingDemo");
const DensityDemo = view(() => import("./views/DensityDemo"), "DensityDemo");
const SizesDemo = view(() => import("./views/SizesDemo"), "SizesDemo");
const MasonryDemo = view(() => import("./views/MasonryDemo"), "MasonryDemo");
const ScrollAreaDemo = view(() => import("./views/ScrollAreaDemo"), "ScrollAreaDemo");
const NotificationsDemo = view(() => import("./views/NotificationsDemo"), "NotificationsDemo");
const AccountMenuDemo = view(() => import("./views/AccountMenuDemo"), "AccountMenuDemo");
const ExternalNavDemo = view(() => import("./views/ExternalNavDemo"), "ExternalNavDemo");
const HooksDemo = view(() => import("./views/HooksDemo"), "HooksDemo");
const AutocompleteDemo = view(() => import("./views/AutocompleteDemo"), "AutocompleteDemo");
const TagInputDemo = view(() => import("./views/TagInputDemo"), "TagInputDemo");
const TurnstileDemo = view(() => import("./views/TurnstileDemo"), "TurnstileDemo");
const FacetedSearchDemo = view(() => import("./views/FacetedSearchDemo"), "FacetedSearchDemo");
const CanvasFormDemo = view(() => import("./views/CanvasFormDemo"), "CanvasFormDemo");
const LayoutPrimitivesDemo = view(() => import("./views/LayoutPrimitivesDemo"), "LayoutPrimitivesDemo");
const CommandPaletteDemo = view(() => import("./views/CommandPaletteDemo"), "CommandPaletteDemo");
const TableToolsDemo = view(() => import("./views/TableToolsDemo"), "TableToolsDemo");
const FilterTableDemo = view(() => import("./views/FilterTableDemo"), "FilterTableDemo");
const TableSelectionDemo = view(() => import("./views/TableSelectionDemo"), "TableSelectionDemo");
const TableBulkDemo = view(() => import("./views/TableBulkDemo"), "TableBulkDemo");
const TableFillDemo = view(() => import("./views/TableFillDemo"), "TableFillDemo");
const TableExpandDemo = view(() => import("./views/TableExpandDemo"), "TableExpandDemo");
const RecentDemo = view(() => import("./views/RecentDemo"), "RecentDemo");
const OffcanvasResizeDemo = view(() => import("./views/OffcanvasResizeDemo"), "OffcanvasResizeDemo");
const GrowDemo = view(() => import("./views/GrowDemo"), "GrowDemo");
const AnnotationDemo = view(() => import("./views/AnnotationDemo"), "AnnotationDemo");
const NavBadgeDemo = view(() => import("./views/NavBadgeDemo"), "NavBadgeDemo");
const ResponsiveDemo = view(() => import("./views/ResponsiveDemo"), "ResponsiveDemo");
const PhoneDemo = view(() => import("./views/PhoneDemo"), "PhoneDemo");
const CollapsingHeaderDemo = view(() => import("./views/CollapsingHeaderDemo"), "CollapsingHeaderDemo");
const RightPanelDemo = view(() => import("./views/RightPanelDemo"), "RightPanelDemo");
const EdgeTabDemo = view(() => import("./views/EdgeTabDemo"), "EdgeTabDemo");
const PanelGroupDemo = view(() => import("./views/PanelGroupDemo"), "PanelGroupDemo");
const NavModelDemo = view(() => import("./views/NavModelDemo"), "NavModelDemo");
const ChatBubbleDemo = view(() => import("./views/ChatBubbleDemo"), "ChatBubbleDemo");
const ChatThreadDemo = view(() => import("./views/ChatThreadDemo"), "ChatThreadDemo");
const ChatComposerDemo = view(() => import("./views/ChatComposerDemo"), "ChatComposerDemo");
const ChatListDemo = view(() => import("./views/ChatListDemo"), "ChatListDemo");
const ChatTypingDemo = view(() => import("./views/ChatTypingDemo"), "ChatTypingDemo");

export type CatalogSection = { id: string; label: string; render?: () => ReactNode };
/** `screens`: el grupo son pantallas completas (con su propio panel de contexto), no un catálogo de componentes. */
export type CatalogGroup = {
  id: string;
  label: string;
  /** Short label for the phone bottom bar. */
  shortLabel?: string;
  icon: ReactNode;
  sections: CatalogSection[];
  screens?: boolean;
};

const ICON = { size: 21, strokeWidth: 1.8 } as const;

/**
 * CATÁLOGO del playground, agrupado por tema (misma agrupación que src/components).
 * Para sumar un componente: agrega una sección en su grupo con un `render` que
 * muestre sus variantes. Los grupos vacíos muestran un placeholder.
 */
export const CATALOG: CatalogGroup[] = [
  {
    id: "fundamentos",
    label: "Fundamentos",
    shortLabel: "Base",
    icon: <Type {...ICON} />,
    sections: [
      { id: "tipografia", label: "Tipografía", render: () => <TypographyDemo /> },
      { id: "texto", label: "Texto y cajas", render: () => <TextPrimitivesDemo /> },
      { id: "familias-tono", label: "Familias de tono", render: () => <ToneFamiliesDemo /> },
      { id: "documentacion", label: "Documentación", render: () => <DocToolingDemo /> },
      { id: "prosa", label: "Prosa y notas", render: () => <ProseDemo /> },
      { id: "prosa-tablas", label: "Tablas en prosa", render: () => <ProseTablesDemo /> },
      { id: "playground", label: "Playground", render: () => <PlaygroundDemo /> },
      { id: "props", label: "Referencia de props", render: () => <PropsReferenceDemo /> }
    ]
  },
  {
    id: "inputs",
    label: "Inputs",
    icon: <TextCursorInput {...ICON} />,
    sections: [
      { id: "campos", label: "Inputs", render: () => <InputsDemo /> },
      { id: "validacion", label: "Errores de campo", render: () => <FieldErrorDemo /> },
      { id: "grupo", label: "Grupo de inputs", render: () => <InputGroupDemo /> },
      { id: "encuesta", label: "Encuesta", render: () => <SurveyDemo /> },
      { id: "encuesta-grillas", label: "Encuesta · grillas", render: () => <SurveyGridsDemo /> },
      { id: "matriz-preferencias", label: "Matriz de preferencias", render: () => <SettingsMatrixDemo /> },
      { id: "texto-variables", label: "Texto con variables", render: () => <VariableTextDemo /> },
      { id: "editor-bloques", label: "Editor de bloques", render: () => <BlockEditorDemo /> },
      { id: "filas-repetibles", label: "Filas repetibles", render: () => <FormRowsDemo /> },
      { id: "autocompletado", label: "Autocompletado", render: () => <AutocompleteDemo /> },
      { id: "etiquetas", label: "Etiquetas de texto", render: () => <TagInputDemo /> },
      { id: "busqueda-facetada", label: "Búsqueda facetada", render: () => <FacetedSearchDemo /> },
      { id: "botones", label: "Botones", render: () => <ButtonsDemo /> },
      { id: "verificacion", label: "Verificación (Turnstile)", render: () => <TurnstileDemo /> }
    ]
  },
  {
    id: "data",
    label: "Data",
    icon: <Table2 {...ICON} />,
    sections: [
      { id: "tabla", label: "Tabla", render: () => <DataDemo /> },
      { id: "tabla-totales", label: "Tabla: totales y celdas combinadas", render: () => <SheetDemo /> },
      { id: "tabla-filtros", label: "Tabla: buscador y filtros", render: () => <FilterTableDemo /> },
      { id: "tabla-tools", label: "Tabla: columnas y resize", render: () => <TableToolsDemo /> },
      { id: "tabla-seleccion", label: "Tabla: selección por rango", render: () => <TableSelectionDemo /> },
      { id: "tabla-masivas", label: "Tabla: acciones masivas", render: () => <TableBulkDemo /> },
      { id: "table-fill", label: "Tabla: llenar alto", render: () => <TableFillDemo /> },
      { id: "tabla-expandible", label: "Tabla: filas expandibles", render: () => <TableExpandDemo /> },
      { id: "personas-card", label: "Personas (estilo card)", render: () => <PersonasCardDemo /> },
      { id: "paginacion", label: "Paginación", render: () => <PaginationDemo /> },
      { id: "recientes", label: "Recientes (con permisos)", render: () => <RecentDemo /> },
      { id: "graficos", label: "Gráficos: barras", render: () => <ChartsDemo /> },
      { id: "graficos-lineas", label: "Gráficos: líneas", render: () => <LineChartDemo /> },
      { id: "graficos-dispersion", label: "Gráficos: dispersión", render: () => <ScatterChartDemo /> },
      { id: "graficos-torta", label: "Gráficos: torta", render: () => <PieChartDemo /> },
      { id: "graficos-mapa", label: "Gráficos: mapa de calor", render: () => <HeatmapDemo /> },
      { id: "tabla-dinamica", label: "Tabla dinámica", render: () => <PivotDemo /> },
      { id: "condiciones", label: "Filtro por condiciones", render: () => <ConditionsDemo /> },
      { id: "elegir-columnas", label: "Elegir columnas", render: () => <ColumnPickerDemo /> },
      { id: "graficos-partes", label: "Gráficos: partes de un total", render: () => <PartsDemo /> },
      { id: "calendario-eventos", label: "Calendario de eventos", render: () => <EventCalendarDemo /> }
    ]
  },
  {
    id: "estructura",
    label: "Estructura",
    shortLabel: "Layout",
    icon: <Navigation {...ICON} />,
    sections: [
      { id: "navegacion", label: "Wizard y paneles", render: () => <NavigationDemo /> },
      { id: "panel-mini", label: "Panel plegado (mini)", render: () => <PanelMiniDemo /> },
      { id: "marcador-borde", label: "Marcador de borde", render: () => <EdgeTabDemo /> },
      { id: "tabs-breadcrumb", label: "Tabs y breadcrumb", render: () => <TabsBreadcrumbDemo /> },
      { id: "nav", label: "Nav (underline, pills, tabs)", render: () => <NavDemo /> },
      { id: "pasos", label: "Pasos (circuito)", render: () => <StepsDemo /> },
      { id: "acordeon", label: "Acordeón", render: () => <AccordionDemo /> },
      { id: "arbol", label: "Árbol", render: () => <TreeDemo /> },
      { id: "panel-group", label: "Grupo de panel (plegable)", render: () => <PanelGroupDemo /> },
      { id: "shell", label: "Shell (con / sin rail)", render: () => <LayoutDemo /> },
      { id: "marco-app", label: "Marco de aplicación", render: () => <AppFrameDemo /> },
      { id: "marco-institucional", label: "Marco institucional", render: () => <MarcoInstitucionalDemo /> },
      { id: "acceso-portada", label: "Acceso, portada y pie", render: () => <AuthLayoutDemo /> },
      { id: "cabecera-app", label: "Cabecera de app", render: () => <AppBarDemo /> },
      { id: "card", label: "Card", render: () => <CardDemo /> },
      { id: "producto", label: "Tarjeta de producto y barra inferior", render: () => <ProductCardDemo /> },
      { id: "divisor", label: "Divisor", render: () => <DividerDemo /> },
      { id: "personalizar-partes", label: "Personalizar por partes", render: () => <PartsStylingDemo /> },
      { id: "tamanos", label: "Tamaños", render: () => <SizesDemo /> },
      { id: "densidad", label: "Densidad", render: () => <DensityDemo /> },
      { id: "lista-tarjetas", label: "Lista de tarjetas", render: () => <CardListDemo /> },
      { id: "masonry", label: "Masonry", render: () => <MasonryDemo /> },
      { id: "scroll-area", label: "Scroll area", render: () => <ScrollAreaDemo /> },
      { id: "menu-cuenta", label: "Menú de cuenta", render: () => <AccountMenuDemo /> },
      { id: "notificaciones", label: "Notificaciones", render: () => <NotificationsDemo /> },
      { id: "external-nav", label: "Navegación externa", render: () => <ExternalNavDemo /> },
      {
        id: "primitivas",
        label: "Primitivas (Stack, Cluster, Grid)",
        render: () => <LayoutPrimitivesDemo />
      },
      { id: "responsive", label: "Responsive (mobile/tablet)", render: () => <ResponsiveDemo /> },
      { id: "celular", label: "En el celular", render: () => <PhoneDemo /> },
      {
        id: "header-colapsable",
        label: "Header colapsable (scroll)",
        render: () => <CollapsingHeaderDemo />
      },
      { id: "panel-derecho", label: "Panel derecho (redimensionable)", render: () => <RightPanelDemo /> },
      { id: "nav-modelo", label: "Navegación desde un modelo", render: () => <NavModelDemo /> }
    ]
  },
  {
    id: "overlays",
    label: "Overlays",
    icon: <Layers {...ICON} />,
    sections: [
      { id: "menu-contextual", label: "Menú contextual", render: () => <ContextMenuDemo /> },
      { id: "dialogos", label: "Modal, confirm y offcanvas", render: () => <DialogsDemo /> },
      { id: "split-modal", label: "Modal con desglose", render: () => <SplitModalDemo /> },
      { id: "canvas-form", label: "Formulario en offcanvas", render: () => <CanvasFormDemo /> },
      { id: "offcanvas-resize", label: "Offcanvas redimensionable", render: () => <OffcanvasResizeDemo /> },
      { id: "grow", label: "Animación grow-from-button", render: () => <GrowDemo /> },
      { id: "command-palette", label: "Command palette (Ctrl+K)", render: () => <CommandPaletteDemo /> },
      { id: "popovers", label: "Dropdown, tooltip y más", render: () => <PopoversDemo /> },
      { id: "toasts-alertas", label: "Toasts y alertas", render: () => <ToastsAlertsDemo /> },
      { id: "skeleton", label: "Skeleton", render: () => <SkeletonDemo /> },
      { id: "cuenta-regresiva", label: "Cuenta regresiva", render: () => <CountdownDemo /> },
      { id: "flotantes", label: "Flotantes (FAB)", render: () => <FabDemo /> },
      { id: "tour", label: "Tour guiado", render: () => <TourDemo /> },
      { id: "progress", label: "Progress", render: () => <ProgressDemo /> },
      { id: "empty", label: "Estado vacío", render: () => <EmptyDemo /> },
      { id: "sin-conexion", label: "Sin conexión", render: () => <OfflineDemo /> },
      { id: "notificaciones-push", label: "Notificaciones push", render: () => <PushNoticeDemo /> }
    ]
  },
  {
    id: "display",
    label: "Display",
    icon: <LayoutList {...ICON} />,
    sections: [
      { id: "stat-timeline", label: "Stat y timeline", render: () => <DisplayDemo /> },
      { id: "descripcion-tag", label: "Descripción y tags", render: () => <DescriptionTagDemo /> },
      { id: "termino-anotado", label: "Término anotado", render: () => <AnnotationDemo /> },
      { id: "barra-rangos", label: "Barra de rangos", render: () => <RangeBarDemo /> },
      { id: "nav-badge", label: "Badge de navegación", render: () => <NavBadgeDemo /> },
      { id: "adjuntos-comentarios", label: "Adjuntos y comentarios", render: () => <FilesCommentsDemo /> },
      { id: "vista-correo", label: "Vista previa de un correo", render: () => <MailPreviewDemo /> },
      { id: "historial-versiones", label: "Historial de versiones", render: () => <VersionHistoryDemo /> }
    ]
  },
  {
    id: "chat",
    label: "Chat",
    icon: <MessageCircle {...ICON} />,
    sections: [
      { id: "bubble", label: "Burbuja de mensaje", render: () => <ChatBubbleDemo /> },
      { id: "thread", label: "Hilo de mensajes", render: () => <ChatThreadDemo /> },
      { id: "composer", label: "Campo de escritura", render: () => <ChatComposerDemo /> },
      { id: "list", label: "Lista de conversaciones", render: () => <ChatListDemo /> },
      { id: "typing", label: "Está escribiendo", render: () => <ChatTypingDemo /> }
    ]
  },
  {
    id: "hooks",
    label: "Hooks / Utilidades",
    icon: <Wrench {...ICON} />,
    sections: [{ id: "hooks", label: "Hooks y utilidades", render: () => <HooksDemo /> }]
  },
  {
    id: "config",
    label: "Configuración",
    icon: <Settings {...ICON} />,
    sections: [
      { id: "apariencia", label: "Apariencia (tema, colores, fuente)", render: () => <ConfigDemo /> },
      { id: "idioma", label: "Idioma, semana y RTL", render: () => <I18nDemo /> }
    ]
  },
  {
    id: "pantallas",
    label: "Pantallas",
    icon: <AppWindow {...ICON} />,
    screens: true,
    // Ejemplos: pantallas reales que componen los componentes (sección aparte del catálogo).
    sections: [
      { id: "portal", label: "Portal (usuario normal)" },
      { id: "personas", label: "Personas · listado" },
      { id: "persona", label: "Persona · detalle" },
      { id: "tramites-inicio", label: "Trámites · mi trabajo" },
      { id: "tramites", label: "Trámites · listado" },
      { id: "tramite", label: "Trámites · detalle" },
      { id: "responsable", label: "Responsable · mi panel" },
      { id: "planilla", label: "Planilla de asistencia" },
      { id: "inscripcion", label: "Inscripción · solicitante" },
      { id: "chat", label: "Chat · mensajería" },
      { id: "compendio-inicio", label: "Compendio · portada" },
      { id: "compendio", label: "Compendio · buscador" },
      { id: "politica", label: "Compendio · política" }
    ]
  }
];
