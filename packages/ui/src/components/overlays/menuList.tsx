import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
  type RefObject
} from "react";
import { Check, ChevronRight, Circle } from "lucide-react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { usePlacement } from "../../hooks/usePlacement";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import { useTypeahead } from "../../hooks/useTypeahead";
import { DEFAULT_LINK_LABELS } from "../locale/linkLabels";
import { useLabels } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CONTEXT_MENU_SLOTS } from "./contextMenuSlots";
import "./KapiContextMenu.css";
import "./scrollShade.css";
import { renderSlot, type SlotProps } from "../renderSlot";
import type { KapiMenuItemTone } from "../tone";
import type { KapiMenuItem } from "./KapiContextMenu";
import {
  actionableIndexes,
  isActionMenuItem,
  matchMenuTypeahead,
  menuIconColumn,
  menuItemRole,
  submenuKeyAction,
  type MenuActionItem
} from "./menuButtonLogic";
import {
  initialMenuFocus,
  isTypeaheadKey,
  menuKeyIntent,
  nextEnabledIndex,
  TYPEAHEAD_MS
} from "./menuKeyboardLogic";
import { logicalKeyOf } from "../../hooks/directionLogic";
import { activeElementOf } from "../../hooks/ownerDocument";

/** Pausa del hover antes de abrir o cambiar de submenú (evita abrirlos al pasar el puntero de largo). */
export const SUBMENU_HOVER_MS = 200;

/** Submenú al costado del ítem padre (derecha, o izquierda si no entra), alineado a su borde superior. */
const SUBMENU_PLACEMENT = { side: "right", align: "start", offset: 4, flip: "auto", shift: true } as const;

/**
 * Clases de un ítem accionable (compartidas por KapiContextMenu y KapiMenuButton).
 *
 * La clase base sale de la tabla de partes y no de un literal: así el gate de cobertura no la lee
 * como una parte escrita a mano, y renombrarla es un solo lugar.
 */
export const menuItemClass = (item: {
  tone?: KapiMenuItemTone | undefined;
  disabled?: boolean | undefined;
  current?: boolean | undefined;
}): string =>
  joinClasses(
    CONTEXT_MENU_SLOTS.parts.item,
    item.tone === "danger" && "is-danger",
    item.disabled && "is-disabled",
    item.current && "is-current"
  );

export type MenuListProps = {
  items: readonly KapiMenuItem[];
  /** Activación de un ítem hoja: cada menú decide el orden entre `onClick` y su cierre (y `keepOpen`). */
  onActivate: (item: MenuActionItem, event: MouseEvent<HTMLElement>) => void;
  /**
   * Tab en el menú raíz (`returnFocus` false) o un cierre desde un ítem. El Escape del menú raíz no
   * pasa por acá: lo toma la pila compartida de `useDismiss` del dueño (que llama a su cierre, vía
   * `onKeyDown` o en el documento); la lista no lo consume, así las capas anidadas se respetan.
   */
  onClose: (returnFocus: boolean) => void;
  /** Cambia → enfoca el primer ítem accionable. `0` no enfoca (submenú abierto con hover). */
  focusRequest: number;
  /** Solo en un submenú: vuelve al ítem padre (ArrowLeft / Escape). */
  onBack?: (() => void) | undefined;
  /** Después del teclado propio de la lista (el handler de capa de `useDismiss` del dueño). */
  onKeyDown?: ((event: KeyboardEvent<HTMLDivElement>) => void) | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
  id?: string | undefined;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  "aria-label"?: string | undefined;
  "aria-labelledby"?: string | undefined;
  /**
   * Clases por parte del menú contextual, que le pasa su dueño público. El renderer es uno solo
   * para los tres menús, así que las partes son las de `contextMenu` (ver `contextMenuSlots.ts`).
   */
  classNames?: KapiClassNames<"contextMenu"> | undefined;
};

/** Submenú abierto (índice del ítem padre) y su pedido de foco (`0`: abierto con hover, sin foco). */
type SubmenuState = { index: number; focus: number } | null;

/**
 * Submenús de una lista de ítems: refs de cada ítem por índice, cuál está abierto, apertura con
 * teclado/click/hover (pausa `SUBMENU_HOVER_MS`) y vuelta al ítem padre. Lo comparten `MenuList` y los
 * menús con contenido mixto que dibujan sus ítems con `MenuEntry` (KapiAccountMenu).
 */
export const useMenuSubmenus = (items: readonly KapiMenuItem[]) => {
  const itemEls = useRef<(HTMLElement | null)[]>([]);
  const subRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [sub, setSub] = useState<SubmenuState>(null);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const focusItem = (index: number) => itemEls.current[index]?.focus();

  const openSub = (index: number, focus: boolean) =>
    setSub((prev) => ({
      index,
      focus: focus ? (prev?.focus ?? 0) + 1 : prev?.index === index ? prev.focus : 0
    }));

  const closeSub = () => {
    if (sub === null) return;
    // Si el foco estaba adentro del submenú, vuelve al ítem padre (si no, quedaría en el body).
    if (subRef.current?.contains(activeElementOf(subRef.current))) focusItem(sub.index);
    setSub(null);
  };

  const hasSubmenu = (index: number): boolean => {
    const it = items[index];
    return it !== undefined && isActionMenuItem(it) && !it.disabled && (it.items?.length ?? 0) > 0;
  };

  const onItemEnter = (index: number) => {
    clearTimeout(hoverTimer.current);
    if (sub?.index === index) return;
    hoverTimer.current = setTimeout(() => {
      if (hasSubmenu(index)) openSub(index, false);
      else closeSub();
    }, SUBMENU_HOVER_MS);
  };

  const onItemLeave = () => clearTimeout(hoverTimer.current);

  /** Props de `MenuEntry` que dependen del estado de submenús, para el ítem `i` de `items`. */
  const entryProps = (i: number) => ({
    itemRef: (el: HTMLElement | null) => {
      itemEls.current[i] = el;
    },
    subOpen: sub?.index === i && hasSubmenu(i),
    subFocus: sub?.index === i ? sub.focus : 0,
    subRef,
    onToggleSub: () => (sub?.index === i ? closeSub() : openSub(i, true)),
    onBackFromSub: () => {
      setSub(null);
      focusItem(i);
    },
    onEnter: () => onItemEnter(i),
    onLeave: onItemLeave
  });

  return { itemEls, focusItem, sub, openSub, closeSub, hasSubmenu, entryProps };
};

/**
 * Renderer único de los ítems de menú (`role="menu"` + ítems): navegación con flechas, Home/End y
 * typeahead, enlaces, ítems marcables, atajos, descripciones y submenús. Lo usan KapiContextMenu y
 * KapiMenuButton (y, a través de ellos, los menús de KapiTable y KapiShell).
 */
export const MenuList = ({
  items,
  onActivate,
  onClose,
  focusRequest,
  onBack,
  onKeyDown: onLayerKeyDown,
  ref,
  id,
  className,
  classNames,
  style,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy
}: MenuListProps) => {
  const link = useLabels("link", DEFAULT_LINK_LABELS);
  // Señal de "sigue más abajo" (menú y submenú): el menú es la caja con sombra y además aloja el submenú
  // `fixed`, así que no lleva máscara (recortaría las dos cosas) sino el degradé de `scrollShade.css`.
  const { ref: edgesRef, edges } = useScrollEdges<HTMLDivElement>({ axis: "y" });
  const menuRefs = useMergedRefs(ref, edgesRef);
  const typeahead = useTypeahead(TYPEAHEAD_MS);
  const subs = useMenuSubmenus(items);
  const { itemEls, focusItem, openSub, hasSubmenu } = subs;
  const enabled = actionableIndexes(items);
  const nested = onBack !== undefined;
  // Si algún ítem trae ícono, los demás guardan su lugar y los textos quedan en columna.
  const icons = menuIconColumn(items);
  const missingIcons = icons.missing.join("|");
  useEffect(() => {
    if (missingIcons === "" || process.env.NODE_ENV === "production") return;
    console.warn(
      `Menú con íconos en algunos ítems y no en otros (${missingIcons.split("|").join(", ")}): ` +
        "los textos quedan alineados, pero un menú lleva ícono en todos sus ítems o en ninguno."
    );
  }, [missingIcons]);

  useEffect(() => {
    if (focusRequest > 0) focusItem(initialMenuFocus(enabled));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a focus is requested
  }, [focusRequest]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const focused = activeElementOf(event.currentTarget);
    const from = itemEls.current.findIndex((el) => el !== null && el === focused);
    const handled = () => {
      event.preventDefault();
      // Un submenú está dentro del DOM del padre: lo que maneja no sube al menú padre.
      if (nested) event.stopPropagation();
    };
    const intent = menuKeyIntent(event.key);
    if (intent.kind === "move") {
      handled();
      focusItem(nextEnabledIndex(from, intent.dir, enabled));
      return;
    }
    const subAction = submenuKeyAction(logicalKeyOf(event), {
      hasSubmenu: from >= 0 && hasSubmenu(from),
      nested
    });
    if (subAction === "open") {
      handled();
      openSub(from, true);
      return;
    }
    if (subAction === "back") {
      handled();
      onBack?.();
      return;
    }
    if (intent.kind === "close") {
      if (nested) return; // Tab sube al menú raíz, que cierra todo.
      // Escape: lo toma `useDismiss` del dueño (su handler de capa, o el documento).
      if (intent.returnFocus) return onLayerKeyDown?.(event);
      onClose(false);
      return;
    }
    if (isTypeaheadKey(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = matchMenuTypeahead(items, from, typeahead(event.key));
      if (match >= 0) {
        handled();
        focusItem(match);
      }
    }
  };

  return (
    <div
      ref={menuRefs}
      id={id}
      role="menu"
      className={joinClasses(className, "kapi-shade-y")}
      data-edge-start={edges.start ? "" : undefined}
      data-edge-end={edges.end ? "" : undefined}
      style={style}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
    >
      {items.map((it, i) => {
        if (it.sep)
          return (
            <div key={`s${i}`} role="separator" {...slot(CONTEXT_MENU_SLOTS, "separator", classNames)} />
          );
        if ("header" in it)
          return (
            <div key={`h${i}`} role="presentation" {...slot(CONTEXT_MENU_SLOTS, "header", classNames)}>
              {it.header}
            </div>
          );
        return (
          <MenuEntry
            key={it.id ?? `m${i}`}
            {...subs.entryProps(i)}
            item={it}
            index={i}
            iconGap={icons.reserve}
            newTabLabel={link.newTab}
            onActivate={onActivate}
            onClose={onClose}
            classNames={classNames}
          />
        );
      })}
    </div>
  );
};

export type MenuEntryProps = {
  item: MenuActionItem;
  index: number;
  /** Otro ítem del menú trae ícono: sin uno propio, este guarda su lugar. */
  iconGap?: boolean | undefined;
  newTabLabel: string;
  itemRef: (el: HTMLElement | null) => void;
  subOpen: boolean;
  subFocus: number;
  subRef: RefObject<HTMLDivElement | null>;
  onToggleSub: () => void;
  onBackFromSub: () => void;
  onActivate: MenuListProps["onActivate"];
  onClose: MenuListProps["onClose"];
  onEnter: () => void;
  onLeave: () => void;
  /** Clases por parte que le pasa el menú dueño (partes de `contextMenu`). */
  classNames?: KapiClassNames<"contextMenu"> | undefined;
};

/**
 * Un ítem accionable (botón o enlace, marcable, con submenú). `MenuList` lo usa para cada ítem; un menú
 * con contenido mixto (KapiAccountMenu) lo usa directo, con `useMenuSubmenus`, sin otro renderer.
 */
export const MenuEntry = ({
  item,
  index,
  iconGap = false,
  newTabLabel,
  itemRef,
  subOpen,
  subFocus,
  subRef,
  onToggleSub,
  onBackFromSub,
  onActivate,
  onClose,
  onEnter,
  onLeave,
  classNames
}: MenuEntryProps) => {
  const itemId = useId();
  const descId = useId();
  const anchorRef = useRef<HTMLElement | null>(null);
  const role = menuItemRole(item);
  const checkable = role !== "menuitem";
  const subItems = item.items !== undefined && item.items.length > 0 ? item.items : null;
  const newTab = item.href !== undefined && item.target === "_blank";
  const ariaLabel =
    typeof item.label !== "string" && item.textValue !== undefined
      ? newTab
        ? `${item.textValue} ${newTabLabel}`
        : item.textValue
      : undefined;

  const setRef = (el: HTMLElement | null) => {
    anchorRef.current = el;
    itemRef(el);
  };

  const onClick = (event: MouseEvent<HTMLElement>) => {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (subItems) {
      event.preventDefault();
      onToggleSub();
      return;
    }
    onActivate(item, event);
  };

  const shared = {
    id: subItems ? itemId : undefined,
    role,
    tabIndex: -1,
    "data-menu-index": index,
    "data-menu-id": item.id,
    "aria-disabled": item.disabled ? ("true" as const) : undefined,
    "aria-current": item.current ? ("true" as const) : undefined,
    "aria-checked": checkable ? item.checked === true : undefined,
    "aria-keyshortcuts": item.shortcut,
    "aria-describedby": item.description !== undefined ? descId : undefined,
    "aria-haspopup": subItems ? ("menu" as const) : undefined,
    "aria-expanded": subItems ? subOpen : undefined,
    "aria-label": ariaLabel,
    ...slot(
      CONTEXT_MENU_SLOTS,
      "item",
      classNames,
      menuItemClass(item),
      checkable && "is-checkable",
      subOpen && "is-open"
    ),
    onClick,
    onMouseEnter: onEnter,
    onMouseLeave: onLeave
  };

  const content = (
    <>
      {checkable && (
        <span {...slot(CONTEXT_MENU_SLOTS, "check", classNames)} aria-hidden="true">
          {item.checked === true &&
            (role === "menuitemradio" ? (
              <Circle size={8} fill="currentColor" strokeWidth={0} />
            ) : (
              <Check size={15} strokeWidth={2.4} />
            ))}
        </span>
      )}
      {item.icon ??
        (iconGap && <span {...slot(CONTEXT_MENU_SLOTS, "iconGap", classNames)} aria-hidden="true" />)}
      {item.description !== undefined ? (
        <span {...slot(CONTEXT_MENU_SLOTS, "text", classNames)}>
          {/* La clase vestigial va como extra: no la estiliza ningún CSS, pero se sigue emitiendo. */}
          <span {...slot(CONTEXT_MENU_SLOTS, "label", classNames, "kapi-ctxmenu__label")}>{item.label}</span>
          {/* Oculta del nombre: llega como descripción (aria-describedby). */}
          <span id={descId} {...slot(CONTEXT_MENU_SLOTS, "description", classNames)} aria-hidden="true">
            {item.description}
          </span>
        </span>
      ) : (
        item.label
      )}
      {newTab && ariaLabel === undefined && (
        <>
          {/* El espacio separa el aviso del texto en el nombre accesible (un flex no lo dibuja). */}{" "}
          <span className="kapi-sr-only">{newTabLabel}</span>
        </>
      )}
      {item.shortcut !== undefined && (
        <kbd {...slot(CONTEXT_MENU_SLOTS, "shortcut", classNames)} aria-hidden="true">
          {item.shortcut}
        </kbd>
      )}
      {subItems && (
        <ChevronRight
          {...slot(CONTEXT_MENU_SLOTS, "chevron", classNames, "kapi-flip-rtl")}
          size={15}
          strokeWidth={2.2}
          aria-hidden="true"
        />
      )}
    </>
  );

  // `render`: el elemento es el del consumidor (el `<Link>` de su router). Lo que el menú necesita para
  // funcionar (rol, navegación por teclado, estado ARIA) va como `fijas` y no se negocia; clase y handlers
  // se fusionan con la regla de siempre.
  const { className: shareClass, onClick: shareClick, onMouseEnter, onMouseLeave, ...shareFijas } = shared;
  const element =
    item.render !== undefined && !subItems ? (
      renderSlot(
        item.render,
        { className: shareClass, onClick: shareClick, onMouseEnter, onMouseLeave } as SlotProps,
        { ...shareFijas, ref: setRef, children: content } as SlotProps,
        (props) => <a {...props} />
      )
    ) : item.href !== undefined && !subItems ? (
      <a
        ref={setRef}
        {...shared}
        href={item.disabled ? undefined : item.href}
        target={item.target}
        rel={item.rel ?? (newTab ? "noopener noreferrer" : undefined)}
        download={item.download}
      >
        {content}
      </a>
    ) : (
      <button ref={setRef} type="button" {...shared}>
        {content}
      </button>
    );

  if (!subItems) return element;
  return (
    <div role="none" className="kapi-ctxmenu__subwrap">
      {element}
      {subOpen && (
        <Submenu
          items={subItems}
          anchorRef={anchorRef}
          menuRef={subRef}
          labelledBy={itemId}
          focusRequest={subFocus}
          onBack={onBackFromSub}
          onActivate={onActivate}
          onClose={onClose}
          classNames={classNames}
        />
      )}
    </div>
  );
};

type SubmenuProps = {
  items: readonly KapiMenuItem[];
  anchorRef: RefObject<HTMLElement | null>;
  menuRef: RefObject<HTMLDivElement | null>;
  labelledBy: string;
  focusRequest: number;
  onBack: () => void;
  onActivate: MenuListProps["onActivate"];
  onClose: MenuListProps["onClose"];
  classNames?: KapiClassNames<"contextMenu"> | undefined;
};

/** Submenú: el mismo renderer, `fixed` al costado del ítem padre con el motor único de posición. */
const Submenu = ({
  items,
  anchorRef,
  menuRef,
  labelledBy,
  focusRequest,
  onBack,
  onActivate,
  onClose,
  classNames
}: SubmenuProps) => {
  const { style } = usePlacement({
    open: true,
    anchor: anchorRef,
    floatingRef: menuRef,
    ...SUBMENU_PLACEMENT,
    hideUntilPlaced: false
  });
  return (
    <MenuList
      ref={menuRef}
      items={items}
      className="kapi-ctxmenu kapi-ctxmenu--sub"
      classNames={classNames}
      style={style}
      aria-labelledby={labelledBy}
      focusRequest={focusRequest}
      onBack={onBack}
      onActivate={onActivate}
      onClose={onClose}
    />
  );
};
