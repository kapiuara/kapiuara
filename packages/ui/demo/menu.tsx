import {
  AppWindow,
  Compass,
  Database,
  LayoutList,
  Layers,
  PanelsTopLeft,
  Settings,
  TextCursorInput,
  Type
} from "lucide-react";
import type { KapiNavNode } from "@kapiuara/ui";

const ICON = { size: 21, strokeWidth: 1.8 } as const;

/** Una página del catálogo: su ruta (`grupo/sección` de `CATALOG`), su nombre y otras palabras para buscarla. */
const page = (id: string, label: string, keywords = ""): KapiNavNode => ({
  id,
  label,
  ...(keywords ? { keywords: keywords.split(" ") } : {})
});
const group = (id: string, label: string, children: KapiNavNode[]): KapiNavNode => ({
  id: `menu/${id}`,
  label,
  children
});

/**
 * MENÚ del catálogo: en qué orden y bajo qué título se ve cada página. Va aparte de `CATALOG`, que dice qué
 * dibuja cada ruta: así reordenar el menú no mueve rutas ni las fotos de la regresión visual, que se llaman
 * como la ruta. Al sumar una sección en `CATALOG`, súmala también acá (`menu.test.ts` avisa si falta).
 *
 * Los `keywords` son los componentes de la página y los nombres con que alguien la buscaría.
 */
export const MENU: KapiNavNode[] = [
  {
    id: "fundamentos",
    label: "Fundamentos",
    shortLabel: "Base",
    icon: <Type {...ICON} />,
    children: [
      group("texto", "Texto", [
        page("fundamentos/tipografia", "Tipografía", "letra fuente"),
        page("fundamentos/texto", "Texto y cajas", "KapiText KapiTitle KapiAnchor KapiBox KapiCenter enlace"),
        page("fundamentos/prosa", "Prosa y notas", "KapiCallout lectura artículo"),
        page("fundamentos/prosa-tablas", "Tablas en prosa", "lectura artículo")
      ]),
      group("estilo", "Estilo", [
        page("fundamentos/familias-tono", "Familias de tono", "color tone"),
        page("estructura/tamanos", "Tamaños", "size"),
        page("estructura/densidad", "Densidad", "density compacto"),
        page("estructura/personalizar-partes", "Personalizar por partes", "classNames slots estilos")
      ]),
      group("referencia", "Referencia", [
        page("fundamentos/playground", "Zona de pruebas", "playground"),
        page("fundamentos/props", "Referencia de props", "documentación"),
        page(
          "fundamentos/documentacion",
          "Piezas para documentar",
          "KapiToc KapiCodeBlock KapiDiff KapiPropsForm KapiPrevNext KapiHighlight código"
        ),
        page("hooks/hooks", "Hooks y utilidades", "useKapi")
      ])
    ]
  },
  {
    id: "formularios",
    label: "Formularios",
    shortLabel: "Campos",
    icon: <TextCursorInput {...ICON} />,
    children: [
      group("campos", "Campos", [
        page(
          "inputs/campos",
          "Todos los campos",
          "KapiInput KapiTextarea KapiSelect KapiDatePicker KapiDateRangePicker KapiCalendar KapiCheckbox KapiRadio KapiSwitch KapiCheckCard KapiChecklist KapiSegmented KapiFileUpload KapiSlider KapiNumberStepper KapiRating KapiDniInput KapiCuitInput KapiCurrencyInput KapiPasswordRequirements fecha calendario archivo selector interruptor contraseña"
        ),
        page("inputs/validacion", "Errores de campo", "KapiField KapiPinInput validación"),
        page("inputs/grupo", "Grupo de campos", "KapiInputGroup"),
        page(
          "inputs/botones",
          "Botones",
          "KapiButton KapiFieldset KapiList KapiDragHandle KapiUnstyledButton"
        ),
        page("inputs/filas-repetibles", "Filas repetibles", "KapiRepeater"),
        page("inputs/verificacion", "Verificación humana", "KapiTurnstile captcha")
      ]),
      group("elegir", "Buscar y elegir", [
        page("inputs/autocompletado", "Autocompletado", "KapiAutocomplete"),
        page("inputs/etiquetas", "Etiquetas de texto", "KapiTagInput"),
        page("inputs/busqueda-facetada", "Búsqueda facetada", "KapiFacetedSearch filtros")
      ]),
      group("encuestas", "Encuestas", [
        page(
          "inputs/encuesta",
          "Preguntas",
          "KapiScale KapiRating KapiSlider KapiRangeSlider KapiChoiceList KapiErrorSummary encuesta deslizador rango escala"
        ),
        page(
          "inputs/encuesta-grillas",
          "Grillas y orden",
          "KapiMatrix KapiRankList KapiConstantSum KapiSaveStatus encuesta"
        ),
        page("inputs/matriz-preferencias", "Matriz de preferencias", "KapiSettingsMatrix")
      ]),
      group("editores", "Editores", [
        page("inputs/editor-bloques", "Editor de bloques", "KapiBlockEditor"),
        page("inputs/texto-variables", "Texto con variables", "KapiVariableText plantilla")
      ])
    ]
  },
  {
    id: "datos",
    label: "Datos",
    icon: <Database {...ICON} />,
    children: [
      group("tablas", "Tablas", [
        page("data/tabla", "Tabla", "KapiTable KapiDataTable KapiDescriptionList"),
        page("data/tabla-filtros", "Con buscador y filtros", "KapiFilterTable"),
        page(
          "data/tabla-tools",
          "Columnas, barra de filtros y exportar",
          "KapiFilterBar KapiTableFilter redimensionar resize excel"
        ),
        page("data/tabla-seleccion", "Selección por rango", "KapiBulkBar"),
        page("data/tabla-masivas", "Acciones masivas", "KapiBulkBar"),
        page("data/tabla-expandible", "Filas expandibles"),
        page("data/tabla-totales", "Totales y celdas combinadas", "KapiSheet planilla"),
        page("data/table-fill", "Al alto de la pantalla", "fill"),
        page("data/personas-card", "Como tarjetas", "personas card"),
        page("data/paginacion", "Paginación", "KapiPagination")
      ]),
      group("analisis", "Filtrar y resumir", [
        page("data/condiciones", "Filtro por condiciones", "KapiConditionBuilder operador"),
        page("data/elegir-columnas", "Elegir columnas", "KapiColumnPicker"),
        page("data/tabla-dinamica", "Tabla dinámica", "KapiPivot")
      ]),
      group("graficos", "Gráficos", [
        page("data/graficos", "Barras", "KapiBarChart gráfico"),
        page("data/graficos-lineas", "Líneas", "KapiLineChart KapiSparkline gráfico"),
        page("data/graficos-torta", "Torta", "KapiPieChart gráfico"),
        page("data/graficos-partes", "Partes de un total", "KapiBarChart gráfico"),
        page("data/graficos-dispersion", "Dispersión", "KapiScatterChart gráfico"),
        page("data/graficos-mapa", "Mapa de calor", "KapiHeatmap gráfico")
      ]),
      group("fechas", "Calendario y recientes", [
        page("data/calendario-eventos", "Calendario de eventos", "KapiEventCalendar agenda"),
        page("data/recientes", "Vistos hace poco", "useRecent recientes permisos")
      ])
    ]
  },
  {
    id: "navegacion",
    label: "Navegación",
    icon: <Compass {...ICON} />,
    children: [
      group("moverse", "Moverse", [
        page("estructura/nav", "Barra de navegación", "KapiNav KapiNavLink underline pills"),
        page("estructura/tabs-breadcrumb", "Pestañas y migas", "KapiTabs KapiBreadcrumb"),
        page("estructura/arbol", "Árbol", "KapiTree"),
        page("estructura/acordeon", "Acordeón", "KapiAccordion"),
        page("estructura/pasos", "Pasos", "KapiSteps circuito"),
        page(
          "estructura/navegacion",
          "Asistente y paneles",
          "KapiWizard KapiContextPanel KapiCollapsiblePanel"
        ),
        page("display/nav-badge", "Aviso en un ítem", "KapiNavBadge badge")
      ]),
      group("menu", "Menú de la app", [
        page("estructura/nav-modelo", "Desde un modelo", "KapiNavPanel KapiNavRail useKapiNav"),
        page("estructura/panel-group", "Grupo plegable", "KapiPanelGroup KapiPanelList"),
        page("estructura/panel-mini", "Panel plegado", "KapiContextSlot KapiMiniNav mini"),
        page("estructura/panel-derecho", "Panel derecho", "KapiContextSlot redimensionable"),
        page("estructura/marcador-borde", "Marcador de borde", "KapiEdgeTab"),
        page("estructura/external-nav", "Hacia otro sistema", "externa KapiAccessCard"),
        page("estructura/menu-cuenta", "Menú de cuenta", "KapiAccountMenu usuario perfil")
      ])
    ]
  },
  {
    id: "estructura",
    label: "Estructura",
    shortLabel: "Páginas",
    icon: <PanelsTopLeft {...ICON} />,
    children: [
      group("marco", "Marco de la app", [
        page("estructura/marco-app", "Marco de aplicación", "KapiAppFrame"),
        page("estructura/shell", "Con y sin barra lateral", "KapiShell KapiRail"),
        page("estructura/cabecera-app", "Cabecera de la app", "KapiAppBar KapiAppLauncher KapiSearchTrigger"),
        page("estructura/marco-institucional", "Marco institucional", "KapiAccentPicker marca"),
        page("estructura/acceso-portada", "Acceso, portada y pie", "KapiAuthLayout KapiAppFooter login")
      ]),
      group("distribucion", "Distribución", [
        page(
          "estructura/primitivas",
          "Filas, columnas y grillas",
          "KapiStack KapiCluster KapiGrid KapiSplit KapiBox KapiVisible primitivas"
        ),
        page("estructura/masonry", "Mosaico", "KapiMasonry"),
        page("estructura/scroll-area", "Área con scroll", "KapiScrollArea"),
        page("estructura/divisor", "Divisor", "KapiDivider"),
        page("estructura/header-colapsable", "Cabecera de página", "KapiPageHeader colapsable")
      ]),
      group("tarjetas", "Tarjetas", [
        page("estructura/card", "Tarjeta", "KapiCard"),
        page("estructura/lista-tarjetas", "Lista de tarjetas", "KapiCardList cargar más"),
        page("estructura/producto", "Producto y barra inferior", "KapiProductCard KapiBottomNav")
      ]),
      group("celular", "Celular", [
        page("estructura/celular", "En el celular", "móvil"),
        page("estructura/responsive", "Celular y tableta", "responsive móvil")
      ])
    ]
  },
  {
    id: "ventanas",
    label: "Ventanas y avisos",
    shortLabel: "Avisos",
    icon: <Layers {...ICON} />,
    children: [
      group("ventanas", "Ventanas", [
        page(
          "overlays/dialogos",
          "Ventana, confirmación y cajón",
          "KapiModal KapiConfirm KapiOffcanvas KapiLoading"
        ),
        page("overlays/split-modal", "Ventana con desglose", "KapiSplitModal modal"),
        page("overlays/canvas-form", "Formulario en un cajón", "KapiCanvasForm offcanvas"),
        page("overlays/offcanvas-resize", "Cajón redimensionable", "KapiOffcanvas"),
        page("overlays/grow", "Apertura desde el botón", "grow animación")
      ]),
      group("menus", "Menús y ayudas", [
        page("overlays/menu-contextual", "Menú contextual", "KapiContextMenu KapiMenuButton"),
        page(
          "overlays/popovers",
          "Desplegable, globo de ayuda y visor",
          "KapiPopover KapiTooltip KapiToolbar KapiViewport KapiPhotoView KapiShapeSheet dropdown"
        ),
        page(
          "overlays/command-palette",
          "Paleta de comandos",
          "KapiCommandPalette KapiShortcutsHelp ctrl atajos"
        ),
        page("overlays/flotantes", "Botón flotante", "KapiFab"),
        page("overlays/tour", "Recorrido guiado", "KapiTour")
      ]),
      group("avisos", "Avisos", [
        page("overlays/toasts-alertas", "Avisos y alertas", "KapiToastContainer KapiAlert toast"),
        page("estructura/notificaciones", "Notificaciones", "KapiNotificationList KapiNotificationBell"),
        page("overlays/notificaciones-push", "Notificaciones del navegador", "KapiPushNotice push"),
        page("overlays/sin-conexion", "Sin conexión", "KapiOfflineBanner offline")
      ]),
      group("estados", "Carga y estados", [
        page("overlays/progress", "Progreso", "KapiProgress progress"),
        page("overlays/skeleton", "Carga con esqueleto", "KapiSkeleton skeleton"),
        page("overlays/empty", "Estado vacío", "KapiEmpty"),
        page("overlays/cuenta-regresiva", "Cuenta regresiva", "KapiCountdown")
      ])
    ]
  },
  {
    id: "contenido",
    label: "Contenido",
    icon: <LayoutList {...ICON} />,
    children: [
      group("mostrar", "Mostrar datos", [
        page(
          "display/stat-timeline",
          "Indicador y línea de tiempo",
          "KapiStat KapiTimeline KapiAvatar KapiAvatarGroup KapiIconTile KapiTruncate KapiFlowFrame"
        ),
        page("display/descripcion-tag", "Descripción y etiquetas", "KapiDescriptionList KapiTag KapiList"),
        page("display/barra-rangos", "Barra de rangos", "KapiRangeBar"),
        page("display/termino-anotado", "Término anotado", "KapiAnnotation")
      ]),
      group("documentos", "Documentos", [
        page(
          "display/adjuntos-comentarios",
          "Adjuntos y comentarios",
          "KapiFileList KapiFileViewer KapiComment KapiCommentComposer archivo pdf"
        ),
        page("display/historial-versiones", "Historial de versiones", "KapiVersionHistory"),
        page("display/vista-correo", "Vista previa de un correo", "KapiMailPreview mail")
      ]),
      group("chat", "Chat", [
        page("chat/list", "Conversaciones", "KapiChatList chat"),
        page("chat/thread", "Hilo de mensajes", "KapiChatThread KapiChatDivider chat"),
        page("chat/bubble", "Mensaje", "KapiMessageBubble chat burbuja"),
        page("chat/composer", "Campo de escritura", "KapiComposer chat"),
        page("chat/typing", "Está escribiendo", "KapiTypingIndicator chat")
      ])
    ]
  },
  {
    id: "pantallas",
    label: "Pantallas",
    icon: <AppWindow {...ICON} />,
    children: [
      page("pantallas/portal", "Portal", "usuario"),
      page("pantallas/personas", "Personas · listado"),
      page("pantallas/persona", "Persona · detalle"),
      page("pantallas/tramites-inicio", "Trámites · mi trabajo"),
      page("pantallas/tramites", "Trámites · listado"),
      page("pantallas/tramite", "Trámites · detalle"),
      page("pantallas/responsable", "Responsable · mi panel"),
      page("pantallas/planilla", "Planilla de asistencia"),
      page("pantallas/inscripcion", "Inscripción · solicitante"),
      page("pantallas/chat", "Chat · mensajería"),
      page("pantallas/compendio-inicio", "Compendio · portada"),
      page("pantallas/compendio", "Compendio · buscador"),
      page("pantallas/politica", "Compendio · política")
    ]
  },
  {
    id: "config",
    label: "Configuración",
    icon: <Settings {...ICON} />,
    pinned: "end",
    children: [
      page("config/apariencia", "Apariencia", "tema color fuente oscuro"),
      page("config/idioma", "Idioma, semana y derecha a izquierda", "RTL KapiLocaleProvider")
    ]
  }
];
