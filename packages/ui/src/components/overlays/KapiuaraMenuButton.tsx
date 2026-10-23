import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { resolveKapiuaraRoot } from "../../hooks/kapiuaraRoot";
import { usePlacement } from "../../hooks/usePlacement";
import { KapiuaraButton, type KapiuaraButtonVariant } from "../inputs/KapiuaraButton";
import { menuItemClass, type KapiuaraMenuItem } from "./KapiuaraContextMenu";
import { ACTION_MENU_PLACEMENT, nextMenuIndex, type MenuNavKey } from "./menuButtonLogic";
import "./overlays.css";
import { joinClasses, type KapiuaraRootProps } from "../rootProps";

/** `className`/`style`/`id` go to the wrapper `<span>` around the trigger (the menu is portaled). */
export type KapiuaraMenuButtonProps = KapiuaraRootProps & {
  /** Texto del botón disparador. */
  label: ReactNode;
  /** Ítems del menú que se abre al hacer click, en orden. */
  items: KapiuaraMenuItem[];
  /** Icon (lucide-react) shown before the label. */
  icon?: ReactNode;
  /** Variante visual del botón disparador (la de `KapiuaraButton`). */
  variant?: KapiuaraButtonVariant;
  /** Nombre accesible del botón disparador (p. ej. si `label` es solo un ícono). */
  "aria-label"?: string;
  /** `up` prefers opening upwards; it still flips when it does not fit. */
  drop?: "down" | "up";
};

const MENU_GAP = 6;

/**
 * Button that opens an action menu anchored to its left or right edge (whichever has room). The menu is portaled to `.kapiuara`
 * (escapes overflow), positioned `fixed` and flips up/down when it does not fit.
 */
export const KapiuaraMenuButton = ({
  label,
  items,
  icon,
  variant = "default",
  "aria-label": ariaLabel,
  drop = "down",
  className,
  style: wrapStyle,
  id
}: KapiuaraMenuButtonProps) => {
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) btnRef.current?.focus();
  }, []);

  const focusItem = (index: number) => {
    menuRef.current?.querySelector<HTMLElement>(`[data-menu-index="${index}"]`)?.focus();
  };

  // Shared engine: measured on open, on every scroll (capture: nested scrollers) / resize and size change.
  // Same rule as `placeActionMenu` plus the horizontal clamp (`shift`). Not hidden while unmeasured: the
  // first item takes focus on open.
  const {
    placement: pos,
    style,
    update
  } = usePlacement({
    open,
    anchor: btnRef,
    floatingRef: menuRef,
    ...ACTION_MENU_PLACEMENT,
    side: drop === "up" ? "top" : "bottom",
    offset: MENU_GAP,
    hideUntilPlaced: false
  });
  useLayoutEffect(() => {
    if (open) update();
  }, [open, items.length, update]);

  // Outside click: the menu is portaled, so it is not a DOM child of the wrapper.
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (target && (wrapRef.current?.contains(target) || menuRef.current?.contains(target))) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Move focus into the menu once it is mounted.
  useEffect(() => {
    if (open) focusItem(nextMenuIndex(-1, "first", items));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [open]);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, MenuNavKey> = {
      ArrowDown: "next",
      ArrowUp: "prev",
      Home: "first",
      End: "last"
    };
    const dir = keys[event.key];
    if (dir) {
      event.preventDefault();
      const focused = document.activeElement?.getAttribute("data-menu-index");
      focusItem(nextMenuIndex(focused === null || focused === undefined ? -1 : Number(focused), dir, items));
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === "Tab") {
      close(false);
    }
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    } else if (event.key === "Escape" && open) {
      event.stopPropagation();
      close(true);
    }
  };

  const menuRoot = open ? resolveKapiuaraRoot(wrapRef.current) : null;

  return (
    <span ref={wrapRef} id={id} className={joinClasses("kapiuara-menubtn", className)} style={wrapStyle}>
      <KapiuaraButton
        ref={btnRef}
        variant={variant}
        icon={icon}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onTriggerKeyDown}
      >
        {label}
        <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
      </KapiuaraButton>

      {menuRoot &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            className={`kapiuara-ctxmenu kapiuara-menubtn__menu kapiuara-menubtn__menu--${pos?.side === "top" ? "top" : "bottom"} kapiuara-menubtn__menu--${pos?.align === "end" ? "right" : "left"}`}
            style={style}
            onKeyDown={onMenuKeyDown}
          >
            {items.map((it, i) =>
              it.sep ? (
                <div key={`s${i}`} role="separator" className="kapiuara-ctxmenu__sep" />
              ) : "header" in it ? (
                <div key={`h${i}`} role="presentation" className="kapiuara-ctxmenu__header">
                  {it.header}
                </div>
              ) : (
                <button
                  key={`${it.label}-${i}`}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  data-menu-index={i}
                  aria-disabled={it.disabled ? "true" : undefined}
                  className={menuItemClass(it)}
                  onClick={() => {
                    if (it.disabled) return;
                    close(true);
                    it.onClick?.();
                  }}
                >
                  {it.icon}
                  {it.label}
                </button>
              )
            )}
          </div>,
          menuRoot
        )}
    </span>
  );
};
