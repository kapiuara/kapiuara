import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { usePlacement } from "../../hooks/usePlacement";
import { useOutsidePress } from "../../hooks/useOutsidePress";
import { KapiButton, type KapiButtonAppearance, type KapiButtonTone } from "../inputs/KapiButton";
import type { KapiLegacyButtonVariant } from "../tone";
import type { KapiMenuItem } from "./KapiContextMenu";
import { ACTION_MENU_PLACEMENT } from "./menuButtonLogic";
import { MenuList } from "./menuList";
import "./overlays.css";
import { joinClasses, type KapiRootProps } from "../rootProps";
import { useMergedRefs } from "../../hooks/mergeRefs";

/** `className`/`style`/`id` go to the wrapper `<span>` around the trigger (the menu is portaled). */
export type KapiMenuButtonProps = KapiRootProps<HTMLSpanElement> & {
  /** Texto del botón disparador. */
  label: ReactNode;
  /** Ítems del menú que se abre al hacer click, en orden. */
  items: KapiMenuItem[];
  /** Icon (lucide-react) shown before the label. */
  icon?: ReactNode;
  /** Color del botón disparador (el `tone` de `KapiButton`). @default "neutral" */
  tone?: KapiButtonTone | undefined;
  /**
   * Forma del botón disparador (el `variant` de `KapiButton`): `solid` · `outline` · `tonal` ·
   * `ghost`. Los valores viejos que mezclan color y forma (`tonal-primary`…) están deprecados: el
   * color va en `tone`.
   * @default "solid"
   */
  variant?: KapiButtonAppearance | KapiLegacyButtonVariant | undefined;
  /** Nombre accesible del botón disparador (p. ej. si `label` es solo un ícono). */
  "aria-label"?: string;
  /** `up` prefers opening upwards; it still flips when it does not fit. */
  drop?: "down" | "up";
};

const MENU_GAP = 6;

/**
 * Button that opens an action menu anchored to its left or right edge (whichever has room). The menu is portaled to `.kapi`
 * (escapes overflow), positioned `fixed` and flips up/down when it does not fit.
 */
export const KapiMenuButton = ({
  label,
  items,
  icon,
  tone,
  variant,
  "aria-label": ariaLabel,
  drop = "down",
  className,
  style: wrapStyle,
  id,
  ref
}: KapiMenuButtonProps) => {
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const wrapRefs = useMergedRefs(wrapRef, ref);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) btnRef.current?.focus();
  }, []);

  // Shared engine: measured on open, on every scroll (capture: nested scrollers) / resize and size change.
  // Edge align by available room, flip, and the horizontal clamp (`shift`). Not hidden while unmeasured:
  // the first item takes focus on open.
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
  useOutsidePress(open, [wrapRef, menuRef], () => setOpen(false));

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    } else if (event.key === "Escape" && open) {
      event.stopPropagation();
      close(true);
    }
  };

  const menuRoot = open ? resolveKapiRoot(wrapRef.current) : null;

  return (
    <span ref={wrapRefs} id={id} className={joinClasses("kapi-menubtn", className)} style={wrapStyle}>
      <KapiButton
        ref={btnRef}
        {...(tone !== undefined && { tone })}
        {...(variant !== undefined && { variant })}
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
      </KapiButton>

      {menuRoot &&
        createPortal(
          <MenuList
            ref={menuRef}
            id={menuId}
            className={`kapi-ctxmenu kapi-menubtn__menu kapi-menubtn__menu--${pos?.side === "top" ? "top" : "bottom"} kapi-menubtn__menu--${pos?.align === "end" ? "right" : "left"}`}
            style={style}
            items={items}
            focusRequest={1}
            onClose={close}
            onActivate={(item, event) => {
              if (!item.keepOpen) close(true);
              item.onClick?.(event);
            }}
          />,
          menuRoot
        )}
    </span>
  );
};
