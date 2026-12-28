import {
  useCallback,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref
} from "react";
import { LayoutGrid } from "lucide-react";
import { logicalKeyOf } from "../../hooks/directionLogic";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { activeElementOf } from "../../hooks/ownerDocument";
import { focusLeaves } from "../inputs/fieldLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS } from "../locale/linkLabels";
import { navLinkProps } from "../navigation/navLinkLogic";
import { KapiEmpty } from "../feedback/KapiEmpty";
import { KapiSpinner } from "../feedback/KapiSpinner";
import { KapiPopover } from "../overlays/KapiPopover";
import { FallbackImage } from "../FallbackImage";
import { renderSlot, type KapiRender } from "../renderSlot";
import { slot } from "../slotsLogic";
import {
  APP_LAUNCHER_PLACEMENT,
  launcherKeyTarget,
  launcherTabLeaves,
  launcherTileLabel
} from "./appLauncherLogic";
import { APP_LAUNCHER_SLOTS } from "./appLauncherSlots";
import "./KapiAppLauncher.css";

/** Una app del lanzador. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiAppLauncherItem<Id extends string = string> = {
  /** Id único de la app (lo que recibe `onSelect` y lo que compara `currentId`). */
  id: Id;
  /** Nombre visible de la app, debajo del ícono. */
  label: string;
  /** Ícono (lucide-react o el logo como nodo). Con `image` sólo se usa si la imagen no carga. */
  icon?: ReactNode;
  /** URL del logo; se dibuja como `<img alt="">` (el nombre lo da `label`). Gana sobre `icon`; si no carga, va `icon` o la inicial. */
  image?: string | undefined;
  /** Destino nativo: el tile es un `<a href>` que navega con carga completa. */
  href?: string | undefined;
  /** El elemento que dibuja el tile: el `<Link>` de tu router (`render: <Link to="/agenda" />`). Gana sobre `href`. */
  render?: KapiRender | undefined;
  /** El destino abre en una pestaña nueva (con aviso para lectores de pantalla). */
  newTab?: boolean | undefined;
  /** No se puede elegir: atenuado, sin foco y salteado por las flechas. */
  disabled?: boolean | undefined;
  /**
   * La app existe pero ahora no responde: lleva un punto de aviso y «no disponible» en el nombre
   * accesible. Se puede elegir igual (la app decide si confirma, avisa o abre).
   */
  unavailable?: boolean | undefined;
  /** Texto secundario: globo al pasar el mouse y descripción accesible del tile. */
  description?: string | undefined;
};

export type KapiAppLauncherLabels = {
  /** Nombre accesible del botón de grilla. */
  trigger: string;
  /** Nombre accesible del panel (sin `heading`). */
  panel: string;
  /**
   * Nombre accesible de cada tile; `{name}` es el nombre visible de la app («Ingresar a {name}»).
   * Sin `{name}`, el texto va antes del nombre: el nombre visible queda siempre adentro (WCAG 2.5.3).
   * El estado («actual», «no disponible») se suma después, entre paréntesis. No se aplica al tile
   * de la app actual, que no es una acción: lleva sólo su nombre y el estado («Portal (actual)»).
   */
  tile: string;
  /** Se suma al nombre de la app actual: «Correo (actual)». */
  current: string;
  /** Se suma al nombre de una app no disponible: «Correo (no disponible)». */
  unavailable: string;
  /** Estado de `loading` sin apps todavía. */
  loading: string;
  /** Estado de `error`: la lista no se pudo cargar. */
  error: string;
};

export const DEFAULT_APP_LAUNCHER_LABELS: KapiAppLauncherLabels = {
  trigger: "Aplicaciones",
  panel: "Aplicaciones",
  tile: "{name}",
  current: "actual",
  unavailable: "no disponible",
  loading: "Cargando aplicaciones",
  error: "No se pudieron cargar las aplicaciones"
};

/**
 * Partes de `KapiAppLauncher` que acepta `classNames`: `root` (el botón), `panel`, `heading`,
 * `grid`, `tile`, `icon`, `label` y `dot`.
 */
export type KapiAppLauncherClassNames = {
  [P in keyof typeof APP_LAUNCHER_SLOTS.parts]?: string | undefined;
};

type OwnKeys = "children" | "type" | "onSelect" | "onChange" | "value" | "defaultValue";

/** Los atributos nativos (`className`, `style`, `id`, `onClick`, `aria-label`…) van al botón de grilla. */
export type KapiAppLauncherProps<Id extends string = string> = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  OwnKeys
> & {
  /** Apps, en el orden de la grilla (de izquierda a derecha y de arriba abajo). */
  items: readonly KapiAppLauncherItem<Id>[];
  /**
   * Se llama con el id de la app elegida y el evento (en un enlace, `preventDefault` frena la
   * navegación nativa). Después el panel se cierra y el foco vuelve al botón.
   */
  onSelect?: ((id: Id, event: ReactMouseEvent<HTMLElement>) => void) | undefined;
  /** Id de la app en la que se está: se marca con `aria-current` y un anillo, y recibe el foco al abrir. */
  currentId?: NoInfer<Id> | undefined;
  /**
   * Columnas de la grilla; las flechas arriba y abajo saltan de a una fila.
   * @default 3
   */
  columns?: number | undefined;
  /** Título visible arriba de la grilla; también nombra el panel. */
  heading?: ReactNode;
  /** Panel abierto (controlado). */
  open?: boolean | undefined;
  /** Panel abierto al montar (no controlado). */
  defaultOpen?: boolean | undefined;
  /** Cambio de apertura (el botón, Escape, clic afuera, sacar el foco o elegir una app). */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /**
   * La lista se está pidiendo (p. ej. se vuelve a pedir en cada apertura). Sin apps, el panel muestra
   * un estado de carga en vez de una grilla vacía; con apps, la grilla queda y se marca `aria-busy`.
   * @default false
   */
  loading?: boolean | undefined;
  /**
   * La lista no se pudo cargar: el panel muestra el error (`KapiEmpty tone="danger"`) en vez de la
   * grilla, con «Reintentar» si hay `onRetry`. Gana sobre `loading`.
   * @default false
   */
  error?: boolean | undefined;
  /** Dibuja «Reintentar» en el estado de `error`. El panel queda abierto: la app vuelve a pedir la lista. */
  onRetry?: (() => void) | undefined;
  /** Textos del botón y del panel. */
  labels?: KapiLabelsOverride<KapiAppLauncherLabels> | undefined;
  /** Clases por parte: `classNames={{ tile: "mi-tile" }}`. Se suman a las propias. */
  classNames?: KapiAppLauncherClassNames | undefined;
  /** Ref al botón de grilla. */
  ref?: Ref<HTMLButtonElement> | undefined;
};

const TILE_SELECTOR = "[data-launcher-index]";

/**
 * Lanzador de apps («waffle»): un botón de grilla que abre un panel con un tile por app (ícono o
 * imagen y nombre), como el de los productos de Google. El panel es un `KapiPopover` (no modal,
 * portaleado y anclado al botón). Al abrir enfoca la app actual o la primera; las flechas recorren
 * la grilla (izquierda/derecha con vuelta, arriba/abajo de a una fila), Home y End van a los
 * extremos; Escape, clic afuera o sacar el foco lo cierran, y elegir una app devuelve el foco al
 * botón.
 */
export function KapiAppLauncher<Id extends string = string>({
  items,
  onSelect,
  currentId,
  columns = 3,
  heading,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  loading = false,
  error = false,
  onRetry,
  labels,
  className,
  classNames,
  onClick,
  ref,
  "aria-label": ariaLabel,
  ...rest
}: KapiAppLauncherProps<Id>) {
  const tx = useLabels("appLauncher", DEFAULT_APP_LAUNCHER_LABELS, labels);
  const link = useLabels("link", DEFAULT_LINK_LABELS);
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const panelId = useId();
  const headingId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const triggerRefs = useMergedRefs(triggerRef, ref);
  const surfaceRef = useRef<HTMLDivElement>(null);

  // El tile que recibe el foco al abrir: la app actual si se puede elegir, si no la primera elegible.
  const startIndex = (() => {
    const current = items.findIndex((it) => it.id === currentId && !it.disabled);
    return current >= 0 ? current : items.findIndex((it) => !it.disabled);
  })();
  const startRef = useRef(startIndex);
  startRef.current = startIndex;

  // La grilla se monta cuando el portal ya tiene destino: ése es el momento de enfocar.
  const focusOnMount = useCallback((grid: HTMLUListElement | null) => {
    grid?.querySelector<HTMLElement>(`[data-launcher-index="${startRef.current}"]`)?.focus();
  }, []);
  // Sin grilla (cargando o con error), el foco va al «Reintentar» o al propio estado: el panel es un
  // diálogo y abrirlo sin mover el foco deja el teclado en el botón, del otro lado del portal.
  const focusStateOnMount = useCallback((state: HTMLDivElement | null) => {
    (state?.querySelector<HTMLElement>("button") ?? state)?.focus();
  }, []);
  const showError = error;
  const showLoading = !error && loading && items.length === 0;
  const cols = { "--kapi-launcher-cols": Math.max(1, Math.floor(columns)) } as Record<string, number>;

  const close = () => setOpen(false);
  const closeAndReturn = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onTriggerClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    setOpen(!open);
  };

  const onGridKeyDown = (event: ReactKeyboardEvent<HTMLUListElement>) => {
    const tiles = [...event.currentTarget.querySelectorAll<HTMLElement>(TILE_SELECTOR)];
    const current = Number(activeElementOf(event.currentTarget)?.getAttribute("data-launcher-index") ?? -1);
    const isDisabled = (i: number) => items[i]?.disabled === true;
    // Tab que se va de la grilla: el foco pasa antes al botón y el panel se cierra. Hacia adelante
    // el Tab nativo sigue desde el botón (el panel vive al final del documento, por portal, y sin
    // esto el foco caería fuera de la página); hacia atrás se queda en el botón.
    if (event.key === "Tab" && launcherTabLeaves(event.shiftKey, current, items.length, isDisabled)) {
      triggerRef.current?.focus();
      close();
      if (event.shiftKey) event.preventDefault();
      return;
    }
    const target = launcherKeyTarget(logicalKeyOf(event), current, items.length, columns, isDisabled);
    if (target === null) return;
    event.preventDefault();
    tiles.find((t) => t.getAttribute("data-launcher-index") === String(target))?.focus();
  };

  // Sacar el foco del panel (Tab al final, clic en otro control) lo cierra sin robar el foco.
  const onPanelBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget && focusLeaves(event.relatedTarget, surfaceRef.current, triggerRef.current))
      close();
  };

  const tile = (item: KapiAppLauncherItem<Id>, index: number) => {
    const isCurrent = currentId !== undefined && item.id === currentId;
    const name = launcherTileLabel(
      item.label,
      { current: isCurrent, unavailable: item.unavailable },
      { tile: tx.tile, current: tx.current, unavailable: tx.unavailable }
    );
    const select = (event: ReactMouseEvent<HTMLElement>) => {
      if (item.disabled) return;
      onSelect?.(item.id, event);
      closeAndReturn();
    };
    // Sin ícono ni logo, la inicial: un tile vacío con sólo el nombre no se reconoce de un vistazo.
    const icon = item.icon ?? (
      <span {...slot(APP_LAUNCHER_SLOTS, "initial", classNames)}>
        {item.label.trim().charAt(0).toUpperCase()}
      </span>
    );
    const content = (
      <>
        <span {...slot(APP_LAUNCHER_SLOTS, "icon", classNames)} aria-hidden="true">
          {item.image ? <FallbackImage src={item.image} fallback={icon} /> : icon}
        </span>
        <span {...slot(APP_LAUNCHER_SLOTS, "label", classNames)}>{item.label}</span>
        {item.unavailable && <span {...slot(APP_LAUNCHER_SLOTS, "dot", classNames)} aria-hidden="true" />}
      </>
    );
    const tileAttrs = slot(
      APP_LAUNCHER_SLOTS,
      "tile",
      classNames,
      isCurrent && "is-current",
      item.unavailable && "is-unavailable"
    );
    const fixed = {
      "data-slot": tileAttrs["data-slot"],
      "data-launcher-index": index,
      "aria-current": isCurrent ? ("true" as const) : undefined,
      title: item.description,
      children: content
    };
    if (item.href === undefined && item.render === undefined)
      return (
        <button
          type="button"
          className={tileAttrs.className}
          {...fixed}
          aria-label={name}
          disabled={item.disabled}
          onClick={select}
        />
      );
    const { propias, fijas } = navLinkProps({
      render: item.render,
      href: item.href,
      newTab: item.newTab,
      disabled: item.disabled
    });
    return renderSlot(
      item.render,
      { className: tileAttrs.className, onClick: select, ...propias },
      { ...fijas, ...fixed, "aria-label": item.newTab ? `${name} ${link.newTab}` : name },
      (props) => <a {...props} />
    );
  };

  return (
    <>
      <button
        {...rest}
        ref={triggerRefs}
        type="button"
        {...slot(APP_LAUNCHER_SLOTS, "root", classNames, className)}
        aria-label={ariaLabel ?? tx.trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={onTriggerClick}
      >
        <LayoutGrid size={20} strokeWidth={1.8} aria-hidden="true" />
      </button>
      <KapiPopover
        ref={surfaceRef}
        id={panelId}
        open={open}
        anchorRef={triggerRef}
        onClose={close}
        {...(heading == null ? { "aria-label": tx.panel } : { "aria-labelledby": headingId })}
        {...APP_LAUNCHER_PLACEMENT}
      >
        <div {...slot(APP_LAUNCHER_SLOTS, "panel", classNames)} onBlur={onPanelBlur}>
          {heading != null && (
            <h2 id={headingId} {...slot(APP_LAUNCHER_SLOTS, "heading", classNames)}>
              {heading}
            </h2>
          )}
          {showError || showLoading ? (
            <div ref={focusStateOnMount} className="kapi-launcher__state" style={cols} tabIndex={-1}>
              {showError ? (
                <KapiEmpty tone="danger" title={tx.error} onRetry={onRetry} />
              ) : (
                <KapiSpinner label={tx.loading} labelVisible />
              )}
            </div>
          ) : (
            <ul
              ref={focusOnMount}
              {...slot(APP_LAUNCHER_SLOTS, "grid", classNames)}
              style={cols}
              aria-busy={loading || undefined}
              onKeyDown={onGridKeyDown}
            >
              {items.map((item, index) => (
                <li key={item.id}>{tile(item, index)}</li>
              ))}
            </ul>
          )}
        </div>
      </KapiPopover>
    </>
  );
}
