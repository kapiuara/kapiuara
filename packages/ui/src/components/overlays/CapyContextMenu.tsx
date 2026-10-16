import type { ReactNode } from "react";
import { clampMenuPosition } from "../../hooks/rightClick";

export type CapyContextMenuItem =
  | { sep: true }
  | { sep?: false; header: string }
  | { sep?: false; label: string; icon?: ReactNode; onClick?: () => void; danger?: boolean };

export type CapyContextMenuProps = {
  /** Posición (clientX/clientY) donde se abrió; se clampea al viewport. */
  x: number;
  y: number;
  items: CapyContextMenuItem[];
  onClose: () => void;
};

const MENU_WIDTH = 210;
const ITEM_HEIGHT = 40;
const MENU_PADDING = 14;

/**
 * Menú contextual custom (Suave). Se abre con doble click derecho (ver
 * `useGlobalRightClick` / `useDragScroll({ onMenu })`). Montalo condicionalmente.
 */
export const CapyContextMenu = ({ x, y, items, onClose }: CapyContextMenuProps) => {
  const viewport =
    typeof window === "undefined"
      ? { width: 1200, height: 800 }
      : { width: window.innerWidth, height: window.innerHeight };
  const { left, top } = clampMenuPosition(
    x,
    y,
    { width: MENU_WIDTH, height: items.length * ITEM_HEIGHT + MENU_PADDING },
    viewport
  );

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
      <div className="capy-ctxmenu" style={{ left, top, width: MENU_WIDTH }} role="menu">
        {items.map((it, i) =>
          it.sep ? (
            <div key={`s${i}`} className="capy-ctxmenu__sep" />
          ) : "header" in it ? (
            <div key={`h${i}`} role="presentation" className="capy-ctxmenu__header">
              {it.header}
            </div>
          ) : (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              className={`capy-ctxmenu__item${it.danger ? " is-danger" : ""}`}
              onClick={() => {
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

export default CapyContextMenu;
