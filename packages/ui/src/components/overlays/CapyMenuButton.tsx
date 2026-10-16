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
import { resolveSuaveRoot } from "../../hooks/suaveRoot";
import { CapyButton, type CapyButtonVariant } from "../inputs/CapyButton";
import type { CapyContextMenuItem } from "./CapyContextMenu";
import {
  clampMenuLeft,
  nextMenuIndex,
  placeActionMenu,
  type MenuButtonPlacement,
  type MenuNavKey
} from "./menuButtonLogic";
import "./overlays.css";

export type CapyMenuButtonProps = {
  label: ReactNode;
  items: CapyContextMenuItem[];
  /** Icon (lucide-react) shown before the label. */
  icon?: ReactNode;
  variant?: CapyButtonVariant;
  "aria-label"?: string;
  /** `up` prefers opening upwards; it still flips when it does not fit. */
  drop?: "down" | "up";
};

const MENU_GAP = 6;

/**
 * Button that opens an action menu anchored to its left or right edge (whichever has room). The menu is portaled to `.capy-suave`
 * (escapes overflow), positioned `fixed` and flips up/down when it does not fit.
 */
export const CapyMenuButton = ({
  label,
  items,
  icon,
  variant = "default",
  "aria-label": ariaLabel,
  drop = "down"
}: CapyMenuButtonProps) => {
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<MenuButtonPlacement>({ top: 0, left: 0, placement: "bottom" });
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

  // Measure on open and on every scroll (capture: nested scrollers) / resize.
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const btn = btnRef.current;
      if (!btn) return;
      const placed = placeActionMenu(
        btn.getBoundingClientRect(),
        { width: menuRef.current?.offsetWidth ?? 0, height: menuRef.current?.offsetHeight ?? 0 },
        { width: window.innerWidth, height: window.innerHeight },
        MENU_GAP,
        drop
      );
      setPos({
        ...placed,
        left: clampMenuLeft(placed.left, menuRef.current?.offsetWidth ?? 0, window.innerWidth)
      });
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, drop, items.length]);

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

  const menuRoot = open ? resolveSuaveRoot(wrapRef.current) : null;

  return (
    <span ref={wrapRef} className="capy-menubtn">
      <CapyButton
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
      </CapyButton>

      {menuRoot &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            className={`capy-ctxmenu capy-menubtn__menu capy-menubtn__menu--${pos.placement} capy-menubtn__menu--${pos.align ?? "left"}`}
            style={{ top: pos.top, left: pos.left }}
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
                  key={`${it.label}-${i}`}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  data-menu-index={i}
                  className={`capy-ctxmenu__item${it.danger ? " is-danger" : ""}`}
                  onClick={() => {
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

export default CapyMenuButton;
