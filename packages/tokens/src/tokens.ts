// GENERADO desde tokens.css por scripts/gen-tokens.mjs. No editar a mano: corré
// `pnpm --filter @kapiuara/tokens gen`. `pnpm check` falla si este archivo quedó desactualizado.

/** Nombre de un token CSS del design system. */
export type KapiTokenName =
  | "--kapi-bg"
  | "--kapi-card"
  | "--kapi-surface"
  | "--kapi-line"
  | "--kapi-soft"
  | "--kapi-border"
  | "--kapi-border-control"
  | "--kapi-divider"
  | "--kapi-tab"
  | "--kapi-sk-base"
  | "--kapi-sk-shine"
  | "--kapi-ease"
  | "--kapi-dur-fast"
  | "--kapi-dur-base"
  | "--kapi-dur-slow"
  | "--kapi-z-base"
  | "--kapi-z-sticky"
  | "--kapi-z-drawer"
  | "--kapi-z-modal"
  | "--kapi-z-dropdown"
  | "--kapi-z-popover"
  | "--kapi-z-toast"
  | "--kapi-z-tooltip"
  | "--kapi-primary"
  | "--kapi-primary-ink"
  | "--kapi-primary-soft"
  | "--kapi-primary-fg"
  | "--kapi-band-bg"
  | "--kapi-band-fg"
  | "--kapi-mark"
  | "--kapi-indicator"
  | "--kapi-primary-bg"
  | "--kapi-primary-border"
  | "--kapi-ink"
  | "--kapi-ink-2"
  | "--kapi-ink-3"
  | "--kapi-muted"
  | "--kapi-muted-2"
  | "--kapi-success"
  | "--kapi-success-bg"
  | "--kapi-success-fg"
  | "--kapi-success-border"
  | "--kapi-info"
  | "--kapi-info-bg"
  | "--kapi-info-fg"
  | "--kapi-info-border"
  | "--kapi-warning"
  | "--kapi-warning-bg"
  | "--kapi-warning-fg"
  | "--kapi-warning-border"
  | "--kapi-danger"
  | "--kapi-danger-bg"
  | "--kapi-danger-fg"
  | "--kapi-danger-border"
  | "--kapi-neutral"
  | "--kapi-neutral-fg"
  | "--kapi-neutral-bg"
  | "--kapi-neutral-border"
  | "--kapi-tip-bg"
  | "--kapi-tip-fg"
  | "--kapi-rail-bar-h"
  | "--kapi-radius"
  | "--kapi-radius-xs"
  | "--kapi-radius-inner"
  | "--kapi-radius-sm"
  | "--kapi-radius-ctl-sm"
  | "--kapi-radius-md"
  | "--kapi-radius-group"
  | "--kapi-radius-lg"
  | "--kapi-radius-xl"
  | "--kapi-radius-pill"
  | "--kapi-radius-box"
  | "--kapi-radius-check"
  | "--kapi-radius-surface"
  | "--kapi-radius-squircle"
  | "--kapi-space-1"
  | "--kapi-space-2"
  | "--kapi-space-3"
  | "--kapi-space-4"
  | "--kapi-space-5"
  | "--kapi-space-6"
  | "--kapi-space-7"
  | "--kapi-space-8"
  | "--kapi-space-9"
  | "--kapi-space-10"
  | "--kapi-space-11"
  | "--kapi-space-12"
  | "--kapi-space-14"
  | "--kapi-space-16"
  | "--kapi-space-18"
  | "--kapi-space-xs"
  | "--kapi-space-sm"
  | "--kapi-space-md"
  | "--kapi-space-lg"
  | "--kapi-space-xl"
  | "--kapi-space-2xl"
  | "--kapi-space-3xl"
  | "--kapi-width-sm"
  | "--kapi-width-md"
  | "--kapi-width-lg"
  | "--kapi-width-xl"
  | "--kapi-width-narrow"
  | "--kapi-width-form"
  | "--kapi-width-reading"
  | "--kapi-height-row"
  | "--kapi-height-card"
  | "--kapi-height-panel"
  | "--kapi-height-viewer"
  | "--kapi-scroll-offset"
  | "--kapi-lh-tight"
  | "--kapi-lh-normal"
  | "--kapi-lh-relaxed"
  | "--kapi-lh-loose"
  | "--kapi-fs-3xs"
  | "--kapi-fs-2xs"
  | "--kapi-fs-caption"
  | "--kapi-fs-xs"
  | "--kapi-fs-sm"
  | "--kapi-fs-base"
  | "--kapi-fs-body"
  | "--kapi-fs-md"
  | "--kapi-fs-ctl-lg"
  | "--kapi-fs-lg"
  | "--kapi-fs-xl"
  | "--kapi-fs-2xl"
  | "--kapi-fs-3xl"
  | "--kapi-fs-4xl"
  | "--kapi-fs-5xl"
  | "--kapi-ctl-h-xs"
  | "--kapi-ctl-h-sm"
  | "--kapi-ctl-h"
  | "--kapi-ctl-h-lg"
  | "--kapi-ctl-h-xl"
  | "--kapi-ctl-h-md"
  | "--kapi-row-y"
  | "--kapi-pageheader-pad-y"
  | "--kapi-pageheader-title-fs"
  | "--kapi-tap"
  | "--kapi-scroll-fade"
  | "--kapi-mask-opaque"
  | "--kapi-font"
  | "--kapi-font-mono"
  | "--kapi-font-heading"
  | "--kapi-shadow-xs"
  | "--kapi-shadow-seg"
  | "--kapi-shadow-seg-acct"
  | "--kapi-shadow-knob"
  | "--kapi-shadow-header"
  | "--kapi-shadow-footer"
  | "--kapi-shadow-card"
  | "--kapi-shadow-card-hover"
  | "--kapi-shadow-sm"
  | "--kapi-shadow-pop"
  | "--kapi-shadow-tip"
  | "--kapi-shadow-menu"
  | "--kapi-shadow-menu-lg"
  | "--kapi-shadow-lg"
  | "--kapi-shadow-calendar"
  | "--kapi-shadow-ctxmenu"
  | "--kapi-shadow-acct"
  | "--kapi-shadow-tour"
  | "--kapi-shadow-dialog"
  | "--kapi-shadow-offcanvas"
  | "--kapi-shadow-cmdk"
  | "--kapi-shadow-photo"
  | "--kapi-shadow-modal"
  | "--kapi-shadow-ctxslot"
  | "--kapi-shadow-ctxslot-reopen"
  | "--kapi-shadow-fab-label"
  | "--kapi-shadow-fab-act"
  | "--kapi-shadow-primary"
  | "--kapi-shadow-primary-hover"
  | "--kapi-shadow-danger"
  | "--kapi-shadow-fab"
  | "--kapi-shadow-fab-main"
  | "--kapi-shadow-shape"
  | "--kapi-shadow-shape-open"
  | "--kapi-ring"
  | "--kapi-ring-success"
  | "--kapi-ring-danger"
  | "--kapi-scrim"
  | "--kapi-scrim-soft"
  | "--kapi-scrim-tour"
  | "--kapi-scrim-drawer"
  | "--kapi-scrim-cmdk"
  | "--kapi-scrim-strong"
  | "--kapi-on-scrim"
  | "--kapi-edge-shade"
  | "--kapi-series-1"
  | "--kapi-series-2"
  | "--kapi-series-3"
  | "--kapi-series-4"
  | "--kapi-series-5"
  | "--kapi-series-6"
  | "--kapi-series-7"
  | "--kapi-series-8"
  | "--kapi-seq-1"
  | "--kapi-seq-2"
  | "--kapi-seq-3"
  | "--kapi-seq-4"
  | "--kapi-seq-5"
  | "--kapi-chart-surface"
  | "--kapi-code-bg"
  | "--kapi-code-keyword"
  | "--kapi-code-string"
  | "--kapi-code-number"
  | "--kapi-code-comment"
  | "--kapi-code-function"
  | "--kapi-code-type"
  | "--kapi-code-property"
  | "--kapi-code-punctuation"
  | "--kapi-code-variable";

/** Valores del tema claro, por nombre de token. Espejo del bloque `.kapi` de tokens.css. */
export const tokens: Readonly<Record<KapiTokenName, string>> = {
  "--kapi-bg": "#f4f2fb",
  "--kapi-card": "#ffffff",
  "--kapi-surface": "#f6f5fd",
  "--kapi-line": "#ece8f7",
  "--kapi-soft": "#faf9fe",
  "--kapi-border": "#e7e3f4",
  /** El borde de un CONTROL (casilla, radio, interruptor) no es decoración: es el único indicio de que ahí hay algo que se puede tocar, y WCAG 1.4.11 le pide 3:1 contra lo que tenga al lado. `--kapi-border` no sirve: está derivado para separar superficies, donde 1.2:1 alcanza, y sobre blanco da 1.13:1. Este sale del decorativo caminando hacia `--kapi-ink` sólo hasta cruzar el 3:1, así que conserva el tono del tema en vez de ser un gris ajeno. Claro 3.04:1. */
  "--kapi-border-control": "#8e899f",
  "--kapi-divider": "#f2eff9",
  "--kapi-tab": "#eeedf3",
  "--kapi-sk-base": "#e9e6f3",
  "--kapi-sk-shine": "#f8f6ff",
  /** Movimiento: curva y duraciones compartidas por todo el sistema (indicadores, hovers, overlays). No cambian con el tema. Respetadas por prefers-reduced-motion. */
  "--kapi-ease": "cubic-bezier(0.4, 0, 0.2, 1)",
  "--kapi-dur-fast": "0.15s",
  "--kapi-dur-base": "0.28s",
  "--kapi-dur-slow": "0.4s",
  /** Jerarquía de capas (z-index). Subí por esta escala; no inventes números sueltos. Cada overlay toma el token de su capa y, si hay sub-capas internas, suma offsets chicos (p. ej. backdrop = var(--kapi-z-modal), diálogo = calc(var(--kapi-z-modal) + 1)). */
  "--kapi-z-base": "0",
  /** headers sticky de tabla, rails fijos */
  "--kapi-z-sticky": "100",
  /** offcanvas y paneles laterales (+ su backdrop) */
  "--kapi-z-drawer": "500",
  /** modales, confirm, split-modal (+ backdrop) */
  "--kapi-z-modal": "1000",
  /** menús: select, dropdown, context menu, menu button — ARRIBA del modal (un select dentro de un modal se ve) */
  "--kapi-z-dropdown": "1500",
  /** popovers interactivos (annotation) */
  "--kapi-z-popover": "1800",
  /** toasts */
  "--kapi-z-toast": "2000",
  /** tooltips (lo más alto) */
  "--kapi-z-tooltip": "2100",
  /** Color de marca. ink / soft / border se derivan de --kapi-primary con color-mix, así un acento propio (useKapiTheme o un --kapi-primary en la raíz) recolorea todo. Las proporciones dejan el violeta por defecto a un ΔE OKLab despreciable de los hex fijos que había antes de que se derivaran. Acá iban esos tres hex como referencia y se sacaron al mover la marca: eran los derivados del primario VIEJO, así que quedaban mintiendo, y cualquier terna que se escriba vuelve a quedar vieja en el próximo cambio de color. Igual que el anillo, se resuelven en .kapi: redefinir --kapi-primary más abajo no los cambia. El tono es 252°, y está elegido midiendo, no a ojo. Antes era 238,7°: el mismo decimal que el `indigo-500` de Tailwind, que es el violeta por defecto de media web. Pero el problema no era parecerse a algo, era que 238,7° dejaba al primario FUERA de su propia familia: los neutros de este sistema (bg 253,3°, surface 247,5°, ink 251,1°) y las 68 sombras violetas (245–253°, con valores literales que no derivan de acá) viven todas en 245–253°, y el primario tiraba hacia el azul. Encima quedaba a 32° de --kapi-info (206,8°), el par más cercano de la paleta y el que más se cruza en pantalla: un botón primario adentro de una alerta informativa. 252° lo trae al centro de su familia y sube la separación con info a 45°. No se va más lejos (el arco libre llega hasta danger, 347,3°) justamente por las sombras literales: un primario en púrpura las dejaría desincronizadas. La luz se resolvió para que el contraste quede IGUAL que antes, no parecido: blanco sobre el primario 5,50 y primario sobre bg 4,96, así el gate de contraste de `visual/a11y.spec.ts` mide lo mismo y ningún componente hay que retocarlo. En oscuro manda OTRA restricción, y hay que mirarla: `--kapi-series-1` es `var(--kapi-primary)`, y la paleta categórica exige que cada slot caiga en una banda de L OKLab (0,48–0,67 en oscuro). Resolver el oscuro por contraste daba L 0,673 y ponía esa regla en rojo. Así que el oscuro se resolvió igualando la L OKLab del valor anterior (0,6693, que ya estaba al borde de la banda); el contraste contra la card queda en 5,31 en vez de 5,40, bien por encima del piso. */
  "--kapi-primary": "#6c4fdf",
  "--kapi-primary-ink": "color-mix(in oklab, var(--kapi-primary) 89%, #000)",
  "--kapi-primary-soft": "color-mix(in srgb, var(--kapi-primary) 12%, var(--kapi-card))",
  /** Tinta sobre el primario SÓLIDO (`background: var(--kapi-primary)`). NO es la pareja de `-bg`, que es el tinte al 12%: la tinta de ese es `--kapi-primary-ink`. Juntarlos da blanco sobre lavanda, 1.18:1. La misma regla vale para los `-fg` semánticos más abajo. */
  "--kapi-primary-fg": "#fff",
  /** Banda de marca: el lado de color de un ingreso o una portada (`KapiAuthLayout`). En claro es el acento pleno; en oscuro se hunde en el fondo de la página, para que no encandile al lado de una página oscura y su borde lejano llegue al fondo sin un corte brusco. */
  "--kapi-band-bg": "linear-gradient(160deg, var(--kapi-primary), var(--kapi-primary-ink))",
  "--kapi-band-fg": "var(--kapi-primary-fg)",
  /** Color de MARCA, separado del de acción: la franja del marco (`--kapi-mark`) y los indicadores del activo (`--kapi-indicator`: subrayado de la navegación, barra del índice y del árbol). Sin marca propia son el primario, como siempre. La marca no se oscurece hasta AA (es decoración al lado de un texto que ya se lee); el indicador sí exige 3:1 (WCAG 1.4.11): `deriveTheme` lo deja en el primario si la marca no llega. Se resuelven en .kapi, igual que los de arriba. */
  "--kapi-mark": "var(--kapi-primary)",
  "--kapi-indicator": "var(--kapi-mark)",
  "--kapi-primary-bg": "var(--kapi-primary-soft)",
  "--kapi-primary-border": "color-mix(in srgb, var(--kapi-primary) 28%, var(--kapi-card))",
  "--kapi-ink": "#342f4a",
  "--kapi-ink-2": "#4a4766",
  /** Rampa de énfasis: ink → ink-2 → ink-3 → muted → muted-2, cada uno más claro que el anterior. Desde ink-3 la banda es estrecha a propósito: los tres tienen que pasar 4.5:1 sobre la superficie clara más luminosa, y el techo de eso es #666385. La diferencia entre ellos la termina de hacer el tamaño y el peso del texto, no sólo el color. */
  "--kapi-ink-3": "#585577",
  "--kapi-muted": "#5f5c7e",
  "--kapi-muted-2": "#666385",
  "--kapi-success": "#137a44",
  "--kapi-success-bg": "#e6f6ee",
  "--kapi-success-fg": "#fff",
  "--kapi-success-border": "#b5e3cb",
  "--kapi-info": "#1b649f",
  "--kapi-info-bg": "#e4f2fb",
  "--kapi-info-fg": "#fff",
  "--kapi-info-border": "#b6d9f1",
  "--kapi-warning": "#9a580b",
  "--kapi-warning-bg": "#fdf0e0",
  "--kapi-warning-fg": "#fff",
  "--kapi-warning-border": "#f1d3a6",
  /** Los `-fg` semánticos siguen la regla de `--kapi-primary-fg`: son la tinta sobre SU color sólido, nunca un color de texto suelto. Para texto va el token base (--kapi-danger…). */
  "--kapi-danger": "#b02240",
  "--kapi-danger-bg": "#fde8ef",
  "--kapi-danger-fg": "#fff",
  "--kapi-danger-border": "#f5bccb",
  "--kapi-neutral": "#666385",
  "--kapi-neutral-fg": "#fff",
  "--kapi-neutral-bg": "#f1f0f6",
  "--kapi-neutral-border": "#e0dded",
  /** Tooltip: superficie invertida (oscura en claro, clara en oscuro) para que siempre contraste. */
  "--kapi-tip-bg": "#2a2740",
  "--kapi-tip-fg": "#fff",
  /** Alto de la barra inferior del rail en móvil (≤ 768px, ítem táctil + padding; ver shell.css). Los overlays anclados abajo (menú de cuenta) se apoyan encima de ella. */
  "--kapi-rail-bar-h": "88px",
  "--kapi-radius": "16px",
  /** Escala de radios. --kapi-radius (16px) sigue siendo el de las cards. Los pasos intermedios con rol propio (inner / ctl-sm / group) existen porque se repiten en muchos componentes. */
  "--kapi-radius-xs": "6px",
  /** elementos internos de un control chico (chips, clear) */
  "--kapi-radius-inner": "7px",
  "--kapi-radius-sm": "8px",
  /** controles chicos y filas de lista (btn--sm, chips, ítems de ctx) */
  "--kapi-radius-ctl-sm": "9px",
  "--kapi-radius-md": "10px",
  /** contenedores de segmentados, tabs y menús */
  "--kapi-radius-group": "11px",
  "--kapi-radius-lg": "12px",
  "--kapi-radius-xl": "14px",
  "--kapi-radius-pill": "999px",
  /** Forma de los controles que son una caja (casilla y textarea), donde una pastilla está mal. Es el ancla del tier `box`; no lleva override oscuro. */
  "--kapi-radius-box": "10px",
  /** Esquina de la casilla (no de las demás esquinas chicas, que siguen en --kapi-radius-xs). Es un paso del tier `box`, 0,6 de su ancla; sin override oscuro. */
  "--kapi-radius-check": "6px",
  /** Radio de las superficies flotantes (modal, toast, caja de carga): un tier aparte de la escala de controles. */
  "--kapi-radius-surface": "18px",
  /** Forma de los controles cuadrados de tamaño fijo: en porcentaje escala con el control; un tema puede llevarlo a 50% para volverlos círculos. */
  "--kapi-radius-squircle": "32%",
  /** Escala de espaciado (padding, margin, gap) sobre una unidad de 2px: --kapi-space-N = N × 2px. Los valores impares (1, 3, 5, 7, 9, 11, 13…) quedan crudos a propósito: compensan bordes de 1px o son ajustes ópticos fuera de la grilla. */
  "--kapi-space-1": "2px",
  "--kapi-space-2": "4px",
  "--kapi-space-3": "6px",
  "--kapi-space-4": "8px",
  "--kapi-space-5": "10px",
  "--kapi-space-6": "12px",
  "--kapi-space-7": "14px",
  "--kapi-space-8": "16px",
  "--kapi-space-9": "18px",
  "--kapi-space-10": "20px",
  "--kapi-space-11": "22px",
  "--kapi-space-12": "24px",
  "--kapi-space-14": "28px",
  "--kapi-space-16": "32px",
  "--kapi-space-18": "36px",
  /** Espacios con nombre (xs · sm · md · lg · xl): alias de la escala numérica para `gap` y `pad` de las primitivas de layout (`gap="md"`). Los píxeles son los de Mantine (10 · 12 · 16 · 20 · 32), de donde vienen los fronts que se migran: un `gap="md"` copiado tal cual mide lo mismo. */
  "--kapi-space-xs": "var(--kapi-space-5)",
  "--kapi-space-sm": "var(--kapi-space-6)",
  "--kapi-space-md": "var(--kapi-space-8)",
  "--kapi-space-lg": "var(--kapi-space-10)",
  "--kapi-space-xl": "var(--kapi-space-16)",
  /** Pasos de sección, para el relleno de una portada o una franja de página (`padY="3xl"`): 48 y 88px. En un teléfono `@kapiuara/ui` los baja a 32 y 48px. */
  "--kapi-space-2xl": "48px",
  "--kapi-space-3xl": "88px",
  /** Columna angosta: un formulario o un texto corto. */
  "--kapi-width-sm": "640px",
  /** Columna media: lectura cómoda, un detalle con su formulario. */
  "--kapi-width-md": "880px",
  /** Columna ancha: la página de un portal (la de un portal de usuario). */
  "--kapi-width-lg": "1180px",
  /** Columna muy ancha: tablas y tableros que necesitan aire sin ir de borde a borde. */
  "--kapi-width-xl": "1440px",
  /** Anchos con nombre de uso: un formulario corto o un aviso (narrow), un formulario de una columna (form) y la medida de lectura de un texto largo (reading). */
  "--kapi-width-narrow": "420px",
  "--kapi-width-form": "620px",
  "--kapi-width-reading": "720px",
  /** Altos con nombre de uso: el piso de una fila de estado (row), una espera dentro de una tarjeta (card), un visor dentro de una tarjeta (panel: un diagrama, un archivo) y un visor principal de la página (viewer: un PDF, un circuito). Los de visor se acotan al alto de la ventana para no empujar el resto fuera de vista. */
  "--kapi-height-row": "64px",
  "--kapi-height-card": "160px",
  "--kapi-height-panel": "min(52vh, 460px)",
  "--kapi-height-viewer": "min(70vh, 640px)",
  /** Aire arriba de un destino de ancla (`#seccion`, un salto del índice): el título no queda pegado al borde ni debajo de una cabecera pegajosa. Una app con cabecera sticky lo sube a su alto. */
  "--kapi-scroll-offset": "12px",
  /** Interlineado: tight para títulos y rótulos, normal para la interfaz, relaxed para la prosa y loose para la lectura larga de un texto normativo. */
  "--kapi-lh-tight": "1.25",
  "--kapi-lh-normal": "1.5",
  "--kapi-lh-relaxed": "1.65",
  "--kapi-lh-loose": "1.8",
  /** Escala tipográfica (valores exactos del diseño portado). caption / body / ctl-lg son pasos con rol: texto secundario de opciones, texto de cuerpo de ítems ricos y campo grande. */
  "--kapi-fs-3xs": "10.5px",
  "--kapi-fs-2xs": "11px",
  "--kapi-fs-caption": "11.5px",
  "--kapi-fs-xs": "12px",
  "--kapi-fs-sm": "12.5px",
  "--kapi-fs-base": "13px",
  "--kapi-fs-body": "13.5px",
  "--kapi-fs-md": "14px",
  "--kapi-fs-ctl-lg": "14.5px",
  "--kapi-fs-lg": "15px",
  "--kapi-fs-xl": "17px",
  "--kapi-fs-2xl": "19px",
  "--kapi-fs-3xl": "22px",
  "--kapi-fs-4xl": "28px",
  /** Tamaño de exhibición: el título de una portada o una página de presentación. */
  "--kapi-fs-5xl": "36px",
  /** Escala de tamaños de control (xs / sm / md / lg / xl): inputs, selects y botones la comparten, así decís el tamaño y todos los controles coinciden. md es el default (--kapi-ctl-h). Pasos de 8px; cambiás estas líneas y escala todo el sistema. */
  "--kapi-ctl-h-xs": "24px",
  "--kapi-ctl-h-sm": "32px",
  "--kapi-ctl-h": "40px",
  "--kapi-ctl-h-lg": "48px",
  "--kapi-ctl-h-xl": "56px",
  /** El paso md con el nombre de la escala: el mismo valor que --kapi-ctl-h (y lo sigue con la densidad). */
  "--kapi-ctl-h-md": "var(--kapi-ctl-h)",
  /** Sangría vertical de una celda de tabla. Es el mismo eje que los altos de control —qué tan apretada está la interfaz— pero una tabla no es un control, así que necesita su propio token: densityRows.test.ts comprueba que la celda lo lea y que se mueva con la densidad. */
  "--kapi-row-y": "13px",
  /** Relleno vertical de la banda de `KapiPageHeader` en reposo. Es espacio puro, así que sigue a la densidad como `--kapi-row-y` (un token con valor en px: el gate los compara en px). Colapsada, hero y plain traen su propio relleno y no lo leen. */
  "--kapi-pageheader-pad-y": "20px",
  /** Tamaño del título de `KapiPageHeader` en reposo. A propósito FUERA de los bloques de densidad: es jerarquía tipográfica, no espacio, y `compact` no debe cambiar la escala de lectura de la página. Existe para que el consumidor lo pise sin replicar el selector del componente. Colapsado y bajo 560px el título usa su propio tamaño y tampoco lo lee. */
  "--kapi-pageheader-title-fs": "var(--kapi-fs-4xl)",
  /** Objetivo táctil mínimo: con puntero grueso (touch.css) los controles e íconos llegan a este tamaño (WCAG 2.5.5). */
  "--kapi-tap": "44px",
  /** Fade de bordes de un scroller (KapiScrollArea, KapiTabs): ancho del degradé y de la zona de click-para-paginar. La máscara sólo usa el canal alfa: el color es irrelevante (sin override oscuro). */
  "--kapi-scroll-fade": "32px",
  "--kapi-mask-opaque": "#000",
  /** Fuente como token (la @font-face la trae fonts.css). */
  "--kapi-font": '"Roboto Variable", "Roboto", system-ui, sans-serif',
  /** código y teclas */
  "--kapi-font-mono": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  /** Titulares. Por defecto es la misma del cuerpo: una marca con DOS familias (una de titulares y otra de texto) la declara con `brandTheme.fontHeading` y sólo entonces se separan. */
  "--kapi-font-heading": "var(--kapi-font)",
  /** botón activo de un toggle (persp, topnav) */
  "--kapi-shadow-xs": "0 1px 3px color-mix(in srgb, var(--kapi-ink) 8%, transparent)",
  /** indicador del segmented */
  "--kapi-shadow-seg": "0 1px 3px color-mix(in srgb, var(--kapi-ink) 10%, transparent)",
  /** opción activa del menú de cuenta */
  "--kapi-shadow-seg-acct": "0 1px 3px color-mix(in srgb, var(--kapi-ink) 12%, transparent)",
  /** perilla de switch y slider */
  "--kapi-shadow-knob": "0 1px 3px rgba(0, 0, 0, 0.2)",
  /** page header colapsado */
  "--kapi-shadow-header": "0 2px 8px rgb(0 0 0 / 0.08)",
  /** barra de acciones al pie (modal completo) */
  "--kapi-shadow-footer": "0 -2px 8px rgb(0 0 0 / 0.08)",
  "--kapi-shadow-card":
    "0 1px 2px color-mix(in srgb, var(--kapi-ink) 6%, transparent), 0 6px 18px color-mix(in srgb, var(--kapi-ink) 6%, transparent)",
  /** card interactiva en hover: un paso más de elevación */
  "--kapi-shadow-card-hover":
    "0 2px 4px color-mix(in srgb, var(--kapi-ink) 8%, transparent), 0 12px 28px color-mix(in srgb, var(--kapi-ink) 12%, transparent)",
  /** barras flotantes (bulk, unsaved, offline) */
  "--kapi-shadow-sm": "0 8px 24px color-mix(in srgb, var(--kapi-ink) 18%, transparent)",
  /** popover y anotación */
  "--kapi-shadow-pop": "0 8px 24px rgb(0 0 0 / 14%)",
  "--kapi-shadow-tip":
    "0 8px 20px color-mix(in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 30%, transparent)",
  /** menú de select y autocomplete */
  "--kapi-shadow-menu": "0 12px 30px color-mix(in srgb, var(--kapi-ink) 18%, transparent)",
  /** menú y toast */
  "--kapi-shadow-menu-lg": "0 14px 34px color-mix(in srgb, var(--kapi-ink) 22%, transparent)",
  /** .kapi-pop */
  "--kapi-shadow-lg": "0 16px 40px color-mix(in srgb, var(--kapi-ink) 24%, transparent)",
  /** popup del date picker */
  "--kapi-shadow-calendar": "0 16px 40px color-mix(in srgb, var(--kapi-ink) 22%, transparent)",
  "--kapi-shadow-ctxmenu":
    "0 16px 40px color-mix(in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 24%, transparent)",
  "--kapi-shadow-acct":
    "0 18px 44px color-mix(in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 28%, transparent)",
  "--kapi-shadow-tour":
    "0 20px 50px color-mix(in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 32%, transparent)",
  /** loading */
  "--kapi-shadow-dialog":
    "0 24px 60px color-mix(in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 30%, transparent)",
  "--kapi-shadow-offcanvas":
    "0 24px 60px color-mix(in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 28%, transparent)",
  "--kapi-shadow-cmdk": "0 24px 60px color-mix(in srgb, var(--kapi-ink) 28%, transparent)",
  "--kapi-shadow-photo": "0 24px 70px rgba(0, 0, 0, 0.45)",
  /** modal y split-modal */
  "--kapi-shadow-modal":
    "0 30px 70px color-mix(in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 40%, transparent)",
  /** panel contextual flotante (móvil) */
  "--kapi-shadow-ctxslot": "0 0 40px color-mix(in srgb, var(--kapi-ink) 25%, transparent)",
  "--kapi-shadow-ctxslot-reopen": "0 4px 14px color-mix(in srgb, var(--kapi-ink) 18%, transparent)",
  "--kapi-shadow-fab-label":
    "0 6px 16px color-mix(in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 22%, transparent)",
  "--kapi-shadow-fab-act": "0 6px 16px color-mix(in srgb, var(--kapi-ink) 16%, transparent)",
  /** Sombras teñidas de primario / peligro (botones, FAB, grow-from-button). */
  "--kapi-shadow-primary": "0 4px 12px color-mix(in srgb, var(--kapi-primary) 25%, transparent)",
  "--kapi-shadow-primary-hover": "0 6px 16px color-mix(in srgb, var(--kapi-primary) 32%, transparent)",
  "--kapi-shadow-danger": "0 4px 12px rgba(176, 34, 64, 0.22)",
  "--kapi-shadow-fab": "0 4px 12px color-mix(in srgb, var(--kapi-primary) 30%, transparent)",
  "--kapi-shadow-fab-main": "0 10px 28px color-mix(in srgb, var(--kapi-primary) 42%, transparent)",
  "--kapi-shadow-shape":
    "0 4px 8px color-mix(in srgb, var(--kapi-primary) 26%, transparent), 0 10px 24px color-mix(in srgb, var(--kapi-primary) 20%, transparent)",
  "--kapi-shadow-shape-open": "0 18px 44px color-mix(in srgb, var(--kapi-ink) 24%, transparent)",
  /** Anillo de foco de los campos: derivado del color de estado, sigue al acento y al tema. Se resuelve en .kapi: un --kapi-primary redefinido más abajo en el árbol no lo cambia (el acento de useKapiTheme va en la raíz, así que sí lo sigue). */
  "--kapi-ring": "0 0 0 3px color-mix(in srgb, var(--kapi-primary) 14%, transparent)",
  "--kapi-ring-success": "0 0 0 3px color-mix(in srgb, var(--kapi-success) 15%, transparent)",
  "--kapi-ring-danger": "0 0 0 3px color-mix(in srgb, var(--kapi-danger) 15%, transparent)",
  /** modal, loading, offcanvas */
  "--kapi-scrim": "color-mix(in srgb, var(--kapi-ink) 42%, transparent)",
  /** offcanvas anidado */
  "--kapi-scrim-soft": "color-mix(in srgb, var(--kapi-ink) 20%, transparent)",
  /** spotlight del tour */
  "--kapi-scrim-tour": "color-mix(in srgb, var(--kapi-ink) 55%, transparent)",
  /** panel contextual (móvil) */
  "--kapi-scrim-drawer":
    "color-mix( in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 45%, transparent )",
  "--kapi-scrim-cmdk": "color-mix(in srgb, var(--kapi-ink) 36%, transparent)",
  /** visor de foto */
  "--kapi-scrim-strong":
    "color-mix( in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 60%, transparent )",
  /** Tinta sobre un scrim: los scrims son oscuros en los dos temas, así que no lleva override. */
  "--kapi-on-scrim": "#fff",
  /** degradé de columnas sticky */
  "--kapi-edge-shade": "color-mix( in srgb, color-mix(in srgb, var(--kapi-ink) 40%, #000) 6%, transparent )",
  /** Datos: la paleta de los gráficos. NO reusa los colores de estado, y es a propósito: una serie pintada de --kapi-danger dice "esto está mal" cuando no lo está. Los estados significan algo, las series sólo se distinguen entre sí. El orden es FIJO: la serie N toma siempre --kapi-series-N, así un filtro que cambia la cantidad de series no repinta a las que quedan. No hay slot 9: una novena serie va a "Otros", a múltiplos chicos, o suma una segunda codificación (textura, forma). El slot 1 es la marca, así que un tema que cambia --kapi-primary debería cambiarlo también. Los pares adyacentes se verifican bajo daltonismo en seriesPaletteLogic.test.ts; cambiar un valor a mano sin pasar ese gate pone pnpm check en rojo. */
  "--kapi-series-1": "var(--kapi-primary)",
  "--kapi-series-2": "#eb6834",
  "--kapi-series-3": "#1baf7a",
  "--kapi-series-4": "#eda100",
  "--kapi-series-5": "#e87ba4",
  "--kapi-series-6": "#008300",
  "--kapi-series-7": "#2a78d6",
  "--kapi-series-8": "#e34948",
  /** Secuencial: un solo matiz de claro a oscuro, para magnitud (un heatmap, una escala de intensidad). Un solo matiz, nunca un arcoíris: el arcoíris inventa saltos que el dato no tiene. El paso más claro clarea 2:1 contra la superficie del gráfico, así el extremo bajo se ve. */
  "--kapi-seq-1": "#baadf0",
  "--kapi-seq-2": "#9580e8",
  "--kapi-seq-3": "#6c4fdf",
  "--kapi-seq-4": "#5641ac",
  "--kapi-seq-5": "#3c2d79",
  /** Superficie contra la que se valida la paleta y sobre la que se dibuja. Por defecto la card, que es donde vive un gráfico; un gráfico sobre otro fondo la pisa. La grilla y los ejes NO tienen tokens propios: usan --kapi-divider y --kapi-muted, porque son chrome, no dato. */
  "--kapi-chart-surface": "var(--kapi-card)",
  /** fondo del bloque de código; sigue al tema por la superficie */
  "--kapi-code-bg": "var(--kapi-surface)",
  /** if, const, return */
  "--kapi-code-keyword": "#7b3fc0",
  /** literales de texto */
  "--kapi-code-string": "#17733a",
  /** números, booleanos, null */
  "--kapi-code-number": "#a14a0a",
  /** comentarios */
  "--kapi-code-comment": "#646179",
  /** nombres de función y método */
  "--kapi-code-function": "#1f5db0",
  /** tipos, clases, etiquetas */
  "--kapi-code-type": "#0d6e7a",
  /** propiedades, atributos, claves */
  "--kapi-code-property": "#a12d68",
  /** llaves, comas, operadores */
  "--kapi-code-punctuation": "#575371",
  /** variables ($HOME, $x, --var) */
  "--kapi-code-variable": "#b3261e"
};

/** Overrides del tema oscuro: sólo los tokens que cambian en `.kapi[data-theme="dark"]`. */
export const tokensDark: Readonly<Partial<Record<KapiTokenName, string>>> = {
  "--kapi-bg": "#1e1c29",
  "--kapi-card": "#292636",
  "--kapi-surface": "#332f42",
  "--kapi-line": "#3f3c51",
  "--kapi-soft": "#272435",
  "--kapi-border": "#403d54",
  "--kapi-border-control": "#7c7790",
  "--kapi-divider": "#2a2539",
  "--kapi-tab": "#2a2539",
  "--kapi-sk-base": "#2a2539",
  "--kapi-sk-shine": "#3a3450",
  /** Derivados del primario como en claro. Mismo tono 252° que en claro, pero la luz acá se resolvió por OTRA regla, y la diferencia importa para el próximo que lo toque: igualando la L OKLab del valor anterior (0,6693), NO el contraste. Resolver por contraste daba L 0,673 y sacaba a `--kapi-series-1` —que es `var(--kapi-primary)`— de la banda que exige la paleta categórica en oscuro (0,48–0,67). El contraste contra la card queda en 5,31, no en los 5,40 de antes; sigue bien sobre el piso. */
  "--kapi-primary": "#967ff2",
  "--kapi-primary-ink": "color-mix(in oklab, var(--kapi-primary) 57%, #fff)",
  "--kapi-primary-soft": "color-mix(in oklab, var(--kapi-primary) 16%, var(--kapi-card))",
  /** Misma regla que en claro: `-bg` va con `--kapi-primary-ink`, no con `-fg`. */
  "--kapi-primary-fg": "#14121d",
  "--kapi-band-bg":
    "linear-gradient( 160deg, color-mix(in oklab, var(--kapi-primary) 40%, var(--kapi-bg)), color-mix(in oklab, var(--kapi-primary) 8%, var(--kapi-bg)) )",
  "--kapi-band-fg": "var(--kapi-ink)",
  "--kapi-primary-bg": "var(--kapi-primary-soft)",
  "--kapi-primary-border": "color-mix(in oklab, var(--kapi-primary) 66%, #000)",
  "--kapi-ink": "#ece9f7",
  "--kapi-ink-2": "#cdc9e2",
  "--kapi-ink-3": "#b4afca",
  "--kapi-muted": "#ada8c6",
  "--kapi-muted-2": "#a6a1c2",
  "--kapi-success": "#4ec98a",
  "--kapi-success-bg": "#163020",
  "--kapi-success-fg": "#0f1a14",
  "--kapi-success-border": "#25573a",
  "--kapi-info": "#6bb6ef",
  "--kapi-info-bg": "#16293a",
  "--kapi-info-fg": "#0e1822",
  "--kapi-info-border": "#28526f",
  "--kapi-warning": "#e0a44e",
  "--kapi-warning-bg": "#352810",
  "--kapi-warning-fg": "#1f1608",
  "--kapi-warning-border": "#6a4a1c",
  "--kapi-danger": "#f06a8a",
  "--kapi-danger-bg": "#351521",
  "--kapi-danger-fg": "#1f0b12",
  "--kapi-danger-border": "#6b2a3f",
  "--kapi-neutral": "#a39ebd",
  "--kapi-neutral-fg": "#14121d",
  "--kapi-neutral-bg": "#2a2539",
  "--kapi-neutral-border": "#3a3450",
  "--kapi-tip-bg": "var(--kapi-ink)",
  "--kapi-tip-fg": "var(--kapi-bg)",
  /** Sombras en oscuro: negro neutro (el tinte violeta se ve sucio sobre fondo oscuro), con alfas más altas para que la elevación se lea. Misma geometría que en claro. */
  "--kapi-shadow-xs": "0 1px 3px rgba(0, 0, 0, 0.4)",
  "--kapi-shadow-seg": "0 1px 3px rgba(0, 0, 0, 0.45)",
  "--kapi-shadow-seg-acct": "0 1px 3px rgba(0, 0, 0, 0.45)",
  "--kapi-shadow-knob": "0 1px 3px rgba(0, 0, 0, 0.45)",
  "--kapi-shadow-header": "0 2px 8px rgba(0, 0, 0, 0.4)",
  "--kapi-shadow-footer": "0 -2px 8px rgba(0, 0, 0, 0.4)",
  "--kapi-shadow-card": "0 1px 2px rgba(0, 0, 0, 0.3), 0 6px 18px rgba(0, 0, 0, 0.3)",
  "--kapi-shadow-card-hover": "0 2px 4px rgba(0, 0, 0, 0.45), 0 12px 28px rgba(0, 0, 0, 0.45)",
  "--kapi-shadow-sm": "0 8px 24px rgba(0, 0, 0, 0.5)",
  "--kapi-shadow-pop": "0 8px 24px rgba(0, 0, 0, 0.5)",
  "--kapi-shadow-tip": "0 8px 20px rgba(0, 0, 0, 0.5)",
  "--kapi-shadow-menu": "0 12px 30px rgba(0, 0, 0, 0.5)",
  "--kapi-shadow-menu-lg": "0 14px 34px rgba(0, 0, 0, 0.5)",
  "--kapi-shadow-lg": "0 16px 40px rgba(0, 0, 0, 0.55)",
  "--kapi-shadow-calendar": "0 16px 40px rgba(0, 0, 0, 0.55)",
  "--kapi-shadow-ctxmenu": "0 16px 40px rgba(0, 0, 0, 0.55)",
  "--kapi-shadow-acct": "0 18px 44px rgba(0, 0, 0, 0.6)",
  "--kapi-shadow-tour": "0 20px 50px rgba(0, 0, 0, 0.6)",
  "--kapi-shadow-dialog": "0 24px 60px rgba(0, 0, 0, 0.6)",
  "--kapi-shadow-offcanvas": "0 24px 60px rgba(0, 0, 0, 0.6)",
  "--kapi-shadow-cmdk": "0 24px 60px rgba(0, 0, 0, 0.6)",
  "--kapi-shadow-photo": "0 24px 70px rgba(0, 0, 0, 0.6)",
  "--kapi-shadow-modal": "0 30px 70px rgba(0, 0, 0, 0.6)",
  "--kapi-shadow-ctxslot": "0 0 40px rgba(0, 0, 0, 0.6)",
  "--kapi-shadow-ctxslot-reopen": "0 4px 14px rgba(0, 0, 0, 0.5)",
  "--kapi-shadow-fab-label": "0 6px 16px rgba(0, 0, 0, 0.5)",
  "--kapi-shadow-fab-act": "0 6px 16px rgba(0, 0, 0, 0.5)",
  "--kapi-shadow-primary": "0 4px 12px rgba(0, 0, 0, 0.4)",
  "--kapi-shadow-primary-hover": "0 6px 16px rgba(0, 0, 0, 0.45)",
  "--kapi-shadow-danger": "0 4px 12px rgba(0, 0, 0, 0.4)",
  "--kapi-shadow-fab": "0 4px 12px rgba(0, 0, 0, 0.4)",
  "--kapi-shadow-fab-main": "0 10px 28px rgba(0, 0, 0, 0.5)",
  "--kapi-shadow-shape": "0 4px 8px rgba(0, 0, 0, 0.35), 0 10px 24px rgba(0, 0, 0, 0.35)",
  "--kapi-shadow-shape-open": "0 18px 44px rgba(0, 0, 0, 0.6)",
  /** Los anillos (--kapi-ring*) derivan de los colores de estado: no necesitan override. */
  "--kapi-scrim": "rgba(0, 0, 0, 0.55)",
  "--kapi-scrim-soft": "rgba(0, 0, 0, 0.3)",
  "--kapi-scrim-tour": "rgba(0, 0, 0, 0.65)",
  "--kapi-scrim-drawer": "rgba(0, 0, 0, 0.55)",
  "--kapi-scrim-cmdk": "rgba(0, 0, 0, 0.55)",
  "--kapi-scrim-strong": "rgba(0, 0, 0, 0.7)",
  "--kapi-edge-shade": "rgba(0, 0, 0, 0.35)",
  /** Datos: la paleta oscura se ELIGE, no se invierte. Son sus propios pasos, validados contra la superficie oscura, porque invertir los claros deja series que no llegan a 3:1 contra el fondo y pares que se juntan bajo daltonismo. El orden de los slots es el mismo que en claro. El slot 1 no está acá: es var(--kapi-primary), que ya cambia con el tema. */
  "--kapi-series-2": "#d95926",
  "--kapi-series-3": "#199e70",
  "--kapi-series-4": "#c98500",
  "--kapi-series-5": "#d55181",
  "--kapi-series-6": "#008300",
  "--kapi-series-7": "#3987e5",
  "--kapi-series-8": "#e66767",
  /** Acá el extremo que tiene que clarear 2:1 es el MÁS OSCURO, al revés que en claro. */
  "--kapi-seq-1": "#c9bdf8",
  "--kapi-seq-2": "#b1a0f5",
  "--kapi-seq-3": "#967ff2",
  "--kapi-seq-4": "#8370ce",
  "--kapi-seq-5": "#6b5ca9",
  /** --kapi-chart-surface no lleva override: ya apunta a --kapi-card, que acá es oscura. */
  "--kapi-code-keyword": "#c9a6ff",
  "--kapi-code-string": "#86d39a",
  "--kapi-code-number": "#f0b07a",
  "--kapi-code-comment": "#a7a3bd",
  "--kapi-code-function": "#8dbdff",
  "--kapi-code-type": "#6dd3d3",
  "--kapi-code-property": "#f29cc6",
  "--kapi-code-punctuation": "#c6c2da",
  "--kapi-code-variable": "#ff9c8a"
};
