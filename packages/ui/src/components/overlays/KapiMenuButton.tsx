import { useCallback, useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { usePlacement } from "../../hooks/usePlacement";
import { useDismiss } from "../../hooks/useDismiss";
import { useFocusReturn } from "../../hooks/useFocusReturn";
import { useControllableState } from "../../hooks/useControllableState";
import {
  KapiButton,
  type KapiButtonAppearance,
  type KapiButtonSize,
  type KapiButtonTone
} from "../inputs/KapiButton";
import type { KapiMenuItem } from "./KapiContextMenu";
import { ACTION_MENU_PLACEMENT } from "./menuButtonLogic";
import { MenuList } from "./menuList";
import "./KapiContextMenu.css";
import "./KapiMenuButton.css";
import type { KapiRootProps } from "../rootProps";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { MENU_BUTTON_SLOTS as SLOTS } from "./menuButtonSlots";
import { useMergedRefs } from "../../hooks/mergeRefs";

/** Partes de `KapiMenuButton` que acepta `classNames`: `root` (el envoltorio del disparador) y `chevron`. El menú desplegable no es una parte. */
export type KapiMenuButtonClassNames = KapiClassNames<"menuButton">;

/** Props comunes de `KapiMenuButton` (con o sin texto visible). */
type KapiMenuButtonBaseProps = KapiRootProps<HTMLSpanElement> & {
  /** Ítems del menú que se abre al hacer click, en orden. */
  items: readonly KapiMenuItem[];
  /** Ícono (lucide-react) antes del texto; sin `label`, es todo el contenido del botón. */
  icon?: ReactNode;
  /** Color del botón disparador (el `tone` de `KapiButton`). @default "neutral" */
  tone?: KapiButtonTone | undefined;
  /**
   * Forma del botón disparador (el `variant` de `KapiButton`): `solid` · `outline` · `tonal` ·
   * `ghost`. El color va en `tone`, no en la forma.
   * @default "solid"
   */
  variant?: KapiButtonAppearance | undefined;
  /** Tamaño del disparador, la misma escala que `KapiButton`. @default "md" */
  size?: KapiButtonSize | undefined;
  /** Deshabilita el disparador; el menú no se abre (y se cierra si estaba abierto). */
  disabled?: boolean | undefined;
  /** Menú abierto (controlado). Sin la prop, el estado es interno. */
  open?: boolean | undefined;
  /** Estado inicial sin controlar. @default false */
  defaultOpen?: boolean | undefined;
  /** Pide abrir o cerrar (click, flechas, Escape, click afuera o tras elegir un ítem). */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Muestra el chevron después del texto. @default false cuando es solo ícono (`label` omitido y con `icon`), true en otro caso */
  chevron?: boolean | undefined;
  /** `up` prefiere abrir hacia arriba; igual da vuelta si no entra. @default "down" */
  drop?: "down" | "up" | undefined;
  /** Clases por parte: `classNames={{ chevron: "mi-flecha" }}`. Se suman a las propias; `root` se suma a `className`. */
  classNames?: KapiMenuButtonClassNames | undefined;
  /**
   * Clase del `<button>` disparador (se suma a las de `KapiButton`). `className` va a la raíz, así
   * que sin esto ajustar el botón obligaba a escribir `.mi-clase .kapi-btn`, acoplado al marcado.
   */
  triggerClassName?: string | undefined;
};

/**
 * `className`/`style`/`id` van al `<span>` que envuelve al disparador (el menú se portalea). Con `label`
 * el botón muestra texto; sin `label` es un botón cuadrado de solo ícono y `aria-label` es obligatorio.
 */
export type KapiMenuButtonProps = KapiMenuButtonBaseProps &
  (
    | {
        /** Texto del botón disparador. Sin él, el botón es solo ícono (`icon` + `aria-label`). */
        label: ReactNode;
        /** Nombre accesible del botón disparador (p. ej. si `label` no es texto). */
        "aria-label"?: string | undefined;
      }
    | {
        /** Texto del botón disparador. Sin él, el botón es solo ícono (`icon` + `aria-label`). */
        label?: undefined;
        /** Nombre accesible del botón disparador (obligatorio sin `label`). */
        "aria-label": string;
      }
  );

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
  size,
  disabled = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  chevron,
  "aria-label": ariaLabel,
  drop = "down",
  classNames,
  className,
  triggerClassName,
  style: wrapStyle,
  id,
  ref
}: KapiMenuButtonProps) => {
  const menuId = useId();
  const [openState, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const open = openState && !disabled;
  // Solo ícono: `label` omitido y con `icon`. `label={null}` conserva el dibujo previo (botón
  // normal con ícono y chevron), y sin ícono el chevron es el único contenido visible.
  const iconOnly = label === undefined && icon !== undefined && icon !== null;
  const showChevron = chevron ?? !iconOnly;
  const wrapRef = useRef<HTMLSpanElement>(null);
  const wrapRefs = useMergedRefs(wrapRef, ref);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const { restore } = useFocusReturn(open, { container: menuRef, target: btnRef });
  const close = useCallback(
    (returnFocus: boolean) => {
      setOpen(false);
      if (returnFocus) restore();
    },
    [setOpen, restore]
  );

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

  // Escape y click afuera por la pila compartida: el menú es la capa de arriba, así dentro de un modal
  // Escape cierra sólo el menú. El menú se portalea, así que no es hijo del wrapper en el DOM: las dos
  // zonas cuentan como "adentro". Con el foco en el disparador o en el menú (que en el árbol React
  // burbujea por el wrapper), Escape se consume en el wrapper y no llega a los ancestros de la app.
  const onLayerKeyDown = useDismiss(open, {
    zones: [wrapRef, menuRef],
    onDismiss: (reason) => close(reason === "escape")
  });

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    }
  };

  const menuRoot = open ? resolveKapiRoot(wrapRef.current) : null;

  return (
    <span
      ref={wrapRefs}
      id={id}
      {...slot(SLOTS, "root", classNames, className)}
      style={wrapStyle}
      onKeyDown={onLayerKeyDown}
    >
      <KapiButton
        ref={btnRef}
        {...(triggerClassName !== undefined && { className: triggerClassName })}
        {...(tone !== undefined && { tone })}
        {...(variant !== undefined && { variant })}
        {...(size !== undefined && { size })}
        iconOnly={iconOnly}
        disabled={disabled}
        icon={icon}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={onTriggerKeyDown}
      >
        {label}
        {showChevron && (
          <ChevronDown
            {...slot(SLOTS, "chevron", classNames, "kapi-menubtn__chevron")}
            // Los defaults de lucide, como los chevrons de navegación de la librería (tabla, shell,
            // paginación): un consumidor que dibujaba el suyo con lucide no cambia de ancho al migrar.
            size={16}
            strokeWidth={2}
            aria-hidden="true"
          />
        )}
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
