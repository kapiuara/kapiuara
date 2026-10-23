import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { POINT_MENU_PLACEMENT } from "../../hooks/rightClick";
import { usePlacement } from "../../hooks/usePlacement";
import { actionableIndexes } from "./menuButtonLogic";
import { focusedMenuIndex, initialMenuFocus, menuKeyIntent, nextEnabledIndex } from "./menuKeyboardLogic";
import { useLabels } from "../locale/CapyLocaleProvider";
import type { CapyLabelsOverride } from "../labelsLogic";
import { joinClasses, type CapyRootProps } from "../rootProps";
import "./overlays.css";

/** Ítem de un menú de acciones (CapyContextMenu, CapyMenuButton, menús de CapyTable y CapyShell). */
export type CapyMenuItem =
  | { sep: true }
  | { sep?: false; header: string }
  | {
      sep?: false | undefined;
      label: string;
      icon?: ReactNode | undefined;
      onClick?: (() => void) | undefined;
      danger?: boolean | undefined;
      /** Atenuado y no ejecutable: anuncia `aria-disabled`, ignora click/Enter y las flechas lo saltean. */
      disabled?: boolean | undefined;
    };

/** `className`/`style`/`id` van al menú (`role="menu"`); la posición calculada gana sobre `style`. */
export type CapyContextMenuProps = CapyRootProps & {
  /** Muestra u oculta el menú (controlado). Con `false` no se monta nada. */
  open: boolean;
  /** Posición (clientX/clientY) donde se abrió; se clampea al viewport. */
  x: number;
  /** Coordenada vertical (clientY) donde se abrió; se clampea al viewport. */
  y: number;
  /** Ítems del menú, en orden (acciones y separadores). */
  items: CapyMenuItem[];
  /** Pedido de cierre (Escape, click afuera o tras elegir un ítem). El padre pone `open={false}`. */
  onClose: () => void;
  /** Nombre accesible del menú (`aria-label`). Sin la prop usa `labels.menu`. */
  "aria-label"?: string | undefined;
  /** Textos fijos (clave `contextMenu`). */
  labels?: CapyLabelsOverride<CapyContextMenuLabels> | undefined;
};

export type CapyContextMenuLabels = { menu: string };

export const DEFAULT_CONTEXT_MENU_LABELS: CapyContextMenuLabels = { menu: "Menú contextual" };

/** Clases de un ítem accionable (compartidas por CapyContextMenu y CapyMenuButton). */
export const menuItemClass = (item: {
  danger?: boolean | undefined;
  disabled?: boolean | undefined;
}): string => joinClasses("capy-ctxmenu__item", item.danger && "is-danger", item.disabled && "is-disabled");

const MENU_WIDTH = 210;
const ITEM_HEIGHT = 40;
const MENU_PADDING = 14;

/**
 * Menú contextual custom (Suave). Se abre con doble click derecho (ver
 * `useGlobalRightClick` / `useDragScroll({ onMenu })`). Controlado con `open` + `onClose`: cada
 * apertura monta el menú de cero (el foco va al primer ítem y vuelve al cerrar).
 */
export const CapyContextMenu = ({ open, ...props }: CapyContextMenuProps) =>
  open ? <ContextMenuList {...props} /> : null;

const ContextMenuList = ({
  x,
  y,
  items,
  onClose,
  className,
  style,
  id,
  labels,
  "aria-label": ariaLabel
}: Omit<CapyContextMenuProps, "open">) => {
  const tx = useLabels("contextMenu", DEFAULT_CONTEXT_MENU_LABELS, labels);
  const menuRef = useRef<HTMLDivElement>(null);
  const enabled = actionableIndexes(items);

  const focusItem = (index: number) => {
    menuRef.current?.querySelector<HTMLElement>(`[data-menu-index="${index}"]`)?.focus();
  };

  // Al montar: guarda dónde estaba el foco y lo lleva al primer ítem. Al desmontar lo devuelve,
  // salvo que el foco ya se haya ido a otro lado (Tab).
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const menu = menuRef.current;
    focusItem(initialMenuFocus(enabled));
    return () => {
      const active = document.activeElement;
      const focusLost = !active || active === document.body || (menu?.contains(active) ?? false);
      if (focusLost && previous?.isConnected) previous.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on mount
  }, []);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const intent = menuKeyIntent(event.key);
    if (intent.kind === "move") {
      event.preventDefault();
      focusItem(nextEnabledIndex(focusedMenuIndex(document.activeElement), intent.dir, enabled));
    } else if (intent.kind === "close") {
      if (intent.returnFocus) {
        event.preventDefault();
        event.stopPropagation();
      }
      onClose();
    }
  };

  // Motor único con ancla punto: tamaño medido (el estimado sólo mientras no hay medida), acotado en
  // ambos ejes y sin vuelta. Visible desde el primer render: el primer ítem toma el foco al montar.
  const { placement, update } = usePlacement({
    open: true,
    anchor: () => ({ x, y }),
    floatingRef: menuRef,
    estimate: { width: MENU_WIDTH, height: items.length * ITEM_HEIGHT + MENU_PADDING },
    ...POINT_MENU_PLACEMENT,
    hideUntilPlaced: false
  });
  useLayoutEffect(() => {
    update();
  }, [x, y, items.length, update]);
  const left = placement?.left ?? x;
  const top = placement?.top ?? y;

  return (
    <>
      <div
        className="capy-ctxmenu__backdrop"
        onMouseDown={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      {/* left/top/width son dinámicos (posición del cursor): el único inline inevitable */}
      <div
        id={id}
        className={joinClasses("capy-ctxmenu", className)}
        style={{ ...style, left, top, width: MENU_WIDTH }}
        role="menu"
        aria-label={ariaLabel ?? tx.menu}
        ref={menuRef}
        onKeyDown={onMenuKeyDown}
      >
        {items.map((it, i) =>
          it.sep ? (
            <div key={`s${i}`} role="separator" className="capy-ctxmenu__sep" />
          ) : "header" in it ? (
            <div key={`h${i}`} role="presentation" className="capy-ctxmenu__header">
              {it.header}
            </div>
          ) : (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              data-menu-index={i}
              aria-disabled={it.disabled ? "true" : undefined}
              className={menuItemClass(it)}
              onClick={() => {
                if (it.disabled) return;
                it.onClick?.();
                onClose();
              }}
            >
              {it.icon}
              {it.label}
            </button>
          )
        )}
      </div>
    </>
  );
};
