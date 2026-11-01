import type { ReactNode } from "react";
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
import { ButtonsDemo } from "./views/ButtonsDemo";
import { PropsReference } from "./views/PropsReference";
import { Playground } from "./views/Playground";
import { ContextMenuDemo } from "./views/ContextMenuDemo";
import { LayoutDemo } from "./views/LayoutDemo";
import { InputsDemo } from "./views/InputsDemo";
import { InputGroupDemo } from "./views/InputGroupDemo";
import { DialogsDemo } from "./views/DialogsDemo";
import { SplitModalDemo } from "./views/SplitModalDemo";
import { PopoversDemo } from "./views/PopoversDemo";
import { ToastsAlertsDemo, SkeletonDemo, CountdownDemo, FabDemo, TourDemo } from "./views/FeedbackDemo";
import { ChartsDemo } from "./views/ChartsDemo";
import { HeatmapDemo } from "./views/HeatmapDemo";
import { PartsDemo } from "./views/PartsDemo";
import { EventCalendarDemo } from "./views/EventCalendarDemo";
import { LineChartDemo } from "./views/LineChartDemo";
import { DataDemo } from "./views/DataDemo";
import { PersonasCardDemo } from "./views/PersonasCardDemo";
import { NavigationDemo } from "./views/NavigationDemo";
import { StepsDemo } from "./views/StepsDemo";
import { ConfigDemo } from "./views/ConfigDemo";
import { TypographyDemo } from "./views/TypographyDemo";
import { TabsBreadcrumbDemo } from "./views/TabsBreadcrumbDemo";
import { ProgressDemo } from "./views/ProgressDemo";
import { CardDemo } from "./views/CardDemo";
import { DisplayDemo, FilesCommentsDemo } from "./views/DisplayDemo";
import { PaginationDemo } from "./views/PaginationDemo";
import { AccordionDemo } from "./views/AccordionDemo";
import { TreeDemo } from "./views/TreeDemo";
import { EmptyDemo } from "./views/EmptyDemo";
import { OfflineDemo } from "./views/OfflineDemo";
import { DescriptionTagDemo } from "./views/DescriptionTagDemo";
import { DividerDemo } from "./views/DividerDemo";
import { MasonryDemo } from "./views/MasonryDemo";
import { ScrollAreaDemo } from "./views/ScrollAreaDemo";
import { AccountMenuDemo } from "./views/AccountMenuDemo";
import { ExternalNavDemo } from "./views/ExternalNavDemo";
import { HooksDemo } from "./views/HooksDemo";
import { AutocompleteDemo } from "./views/AutocompleteDemo";
import { TagInputDemo } from "./views/TagInputDemo";
import { FacetedSearchDemo } from "./views/FacetedSearchDemo";
import { CanvasFormDemo } from "./views/CanvasFormDemo";
import { LayoutPrimitivesDemo } from "./views/LayoutPrimitivesDemo";
import { CommandPaletteDemo } from "./views/CommandPaletteDemo";
import { TableToolsDemo } from "./views/TableToolsDemo";
import { TableSelectionDemo } from "./views/TableSelectionDemo";
import { TableBulkDemo } from "./views/TableBulkDemo";
import { TableFillDemo } from "./views/TableFillDemo";
import { RecentDemo } from "./views/RecentDemo";
import { OffcanvasResizeDemo } from "./views/OffcanvasResizeDemo";
import { GrowDemo } from "./views/GrowDemo";
import { AnnotationDemo } from "./views/AnnotationDemo";
import { NavBadgeDemo } from "./views/NavBadgeDemo";
import { ResponsiveDemo } from "./views/ResponsiveDemo";
import { CollapsingHeaderDemo } from "./views/CollapsingHeaderDemo";
import { RightPanelDemo } from "./views/RightPanelDemo";
import { PanelGroupDemo } from "./views/PanelGroupDemo";
import { ChatBubbleDemo } from "./views/ChatBubbleDemo";
import { ChatThreadDemo } from "./views/ChatThreadDemo";
import { ChatComposerDemo } from "./views/ChatComposerDemo";
import { ChatListDemo } from "./views/ChatListDemo";
import { ChatTypingDemo } from "./views/ChatTypingDemo";

export type CatalogSection = { id: string; label: string; render?: () => ReactNode };
/** `screens`: el grupo son pantallas completas (con su propio panel de contexto), no un catálogo de componentes. */
export type CatalogGroup = {
  id: string;
  label: string;
  icon: ReactNode;
  sections: CatalogSection[];
  screens?: boolean;
};

const ICON = { size: 21, strokeWidth: 1.8 } as const;

/**
 * CATÁLOGO del playground, agrupado por tema (misma agrupación que src/components).
 * Para sumar un componente: agregá una sección en su grupo con un `render` que
 * muestre sus variantes. Los grupos vacíos muestran un placeholder.
 */
export const CATALOG: CatalogGroup[] = [
  {
    id: "fundamentos",
    label: "Fundamentos",
    icon: <Type {...ICON} />,
    sections: [
      { id: "tipografia", label: "Tipografía", render: () => <TypographyDemo /> },
      { id: "playground", label: "Playground", render: () => <Playground /> },
      { id: "props", label: "Referencia de props", render: () => <PropsReference /> }
    ]
  },
  {
    id: "inputs",
    label: "Inputs",
    icon: <TextCursorInput {...ICON} />,
    sections: [
      { id: "campos", label: "Inputs", render: () => <InputsDemo /> },
      { id: "grupo", label: "Grupo de inputs", render: () => <InputGroupDemo /> },
      { id: "autocompletado", label: "Autocompletado", render: () => <AutocompleteDemo /> },
      { id: "etiquetas", label: "Etiquetas de texto", render: () => <TagInputDemo /> },
      { id: "busqueda-facetada", label: "Búsqueda facetada", render: () => <FacetedSearchDemo /> },
      { id: "botones", label: "Botones", render: () => <ButtonsDemo /> }
    ]
  },
  {
    id: "data",
    label: "Data",
    icon: <Table2 {...ICON} />,
    sections: [
      { id: "tabla", label: "Tabla", render: () => <DataDemo /> },
      { id: "tabla-tools", label: "Tabla: columnas y resize", render: () => <TableToolsDemo /> },
      { id: "tabla-seleccion", label: "Tabla: selección por rango", render: () => <TableSelectionDemo /> },
      { id: "tabla-masivas", label: "Tabla: acciones masivas", render: () => <TableBulkDemo /> },
      { id: "table-fill", label: "Tabla: llenar alto", render: () => <TableFillDemo /> },
      { id: "personas-card", label: "Personas (estilo card)", render: () => <PersonasCardDemo /> },
      { id: "paginacion", label: "Paginación", render: () => <PaginationDemo /> },
      { id: "recientes", label: "Recientes (con permisos)", render: () => <RecentDemo /> },
      { id: "graficos", label: "Gráficos: barras", render: () => <ChartsDemo /> },
      { id: "graficos-lineas", label: "Gráficos: líneas", render: () => <LineChartDemo /> },
      { id: "graficos-mapa", label: "Gráficos: mapa de calor", render: () => <HeatmapDemo /> },
      { id: "graficos-partes", label: "Gráficos: partes de un total", render: () => <PartsDemo /> },
      { id: "calendario-eventos", label: "Calendario de eventos", render: () => <EventCalendarDemo /> }
    ]
  },
  {
    id: "estructura",
    label: "Estructura",
    icon: <Navigation {...ICON} />,
    sections: [
      { id: "navegacion", label: "Wizard y paneles", render: () => <NavigationDemo /> },
      { id: "tabs-breadcrumb", label: "Tabs y breadcrumb", render: () => <TabsBreadcrumbDemo /> },
      { id: "pasos", label: "Pasos (circuito)", render: () => <StepsDemo /> },
      { id: "acordeon", label: "Acordeón", render: () => <AccordionDemo /> },
      { id: "arbol", label: "Árbol", render: () => <TreeDemo /> },
      { id: "panel-group", label: "Grupo de panel (plegable)", render: () => <PanelGroupDemo /> },
      { id: "shell", label: "Shell (con / sin rail)", render: () => <LayoutDemo /> },
      { id: "card", label: "Card", render: () => <CardDemo /> },
      { id: "divisor", label: "Divisor", render: () => <DividerDemo /> },
      { id: "masonry", label: "Masonry", render: () => <MasonryDemo /> },
      { id: "scroll-area", label: "Scroll area", render: () => <ScrollAreaDemo /> },
      { id: "menu-cuenta", label: "Menú de cuenta", render: () => <AccountMenuDemo /> },
      { id: "external-nav", label: "Navegación externa", render: () => <ExternalNavDemo /> },
      {
        id: "primitivas",
        label: "Primitivas (Stack, Cluster, Grid)",
        render: () => <LayoutPrimitivesDemo />
      },
      { id: "responsive", label: "Responsive (mobile/tablet)", render: () => <ResponsiveDemo /> },
      {
        id: "header-colapsable",
        label: "Header colapsable (scroll)",
        render: () => <CollapsingHeaderDemo />
      },
      { id: "panel-derecho", label: "Panel derecho (redimensionable)", render: () => <RightPanelDemo /> }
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
      { id: "sin-conexion", label: "Sin conexión", render: () => <OfflineDemo /> }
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
      { id: "nav-badge", label: "Badge de navegación", render: () => <NavBadgeDemo /> },
      { id: "adjuntos-comentarios", label: "Adjuntos y comentarios", render: () => <FilesCommentsDemo /> }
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
      { id: "apariencia", label: "Apariencia (tema, colores, fuente)", render: () => <ConfigDemo /> }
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
