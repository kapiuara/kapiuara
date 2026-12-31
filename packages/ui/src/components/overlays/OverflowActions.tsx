/* Acciones que no entran en una fila, detrás de un botón ⋯ (interno; lo usan `KapiFilterBar` y
   `KapiPageHeader`). Recibe los nodos ya elegidos: qué queda a la vista lo decide el dueño. */
import { Children, Fragment, cloneElement, isValidElement, useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactElement, ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import type { KapiSlotAttrs } from "../slotsLogic";
import type { KapiMenuItem } from "./KapiContextMenu";
import { KapiMenuButton, type KapiMenuButtonProps } from "./KapiMenuButton";
import { KapiPopover } from "./KapiPopover";
import { MenuList } from "./menuList";
import "./OverflowActions.css";

/**
 * Las acciones como lista plana: un fragmento (`<>…</>`) cuenta por sus hijos, no como una. Las
 * claves llevan la del fragmento delante: `Children.toArray` numera cada nivel desde cero, y sin el
 * prefijo dos acciones de niveles distintos chocaban y React reusaba el nodo equivocado.
 */
export const flattenActions = (node: ReactNode, prefix = ""): ReactNode[] =>
  Children.toArray(node).flatMap((child) => {
    if (!isValidElement(child)) return [child];
    const key = `${prefix}${String(child.key)}`;
    return child.type === Fragment
      ? flattenActions((child as ReactElement<{ children?: ReactNode }>).props.children, `${key}/`)
      : [prefix === "" ? child : cloneElement(child, { key })];
  });

/** ¿Es un `KapiMenuButton`? Dentro del ⋯ sería un menú adentro de un menú. */
const isMenuButton = (node: ReactNode): node is ReactElement<KapiMenuButtonProps> =>
  isValidElement(node) && node.type === KapiMenuButton;

/** Texto del grupo de un menú aplanado: su `label` de texto o, si no, su nombre accesible. */
const menuGroupLabel = (props: KapiMenuButtonProps): string | undefined =>
  typeof props.label === "string" ? props.label : props["aria-label"];

/**
 * Los ítems de un `KapiMenuButton` puesto como acción, para dibujarlos dentro del ⋯: con su rótulo de
 * encabezado y apagados si el botón lo estaba.
 */
export const overflowMenuItems = (props: KapiMenuButtonProps): KapiMenuItem[] => {
  const label = menuGroupLabel(props);
  const items = props.disabled
    ? props.items.map((it) => (("sep" in it && it.sep) || "header" in it ? it : { ...it, disabled: true }))
    : [...props.items];
  return label === undefined ? items : [{ header: label }, ...items];
};

/** Lo que hace de una acción un campo: se usa ahí mismo, así que tocarlo no cierra el ⋯. */
const FIELD =
  'input, select, textarea, [role="combobox"], [role="switch"], [role="checkbox"], [role="radio"], ' +
  '[role="slider"], [aria-haspopup="listbox"], [aria-haspopup="menu"]';

/**
 * ¿El clic usó una acción? Tiene que caer en un botón o un enlace de adentro del menú (React también
 * hace llegar los de una lista portaleada, como la de un select) y no en uno que sea parte de un campo.
 */
const usedAction = (menu: Element, target: EventTarget | null): boolean => {
  if (!(target instanceof Element) || !menu.contains(target)) return false;
  if (!target.closest("button, a, [role='button'], [role='link']")) return false;
  const item = Array.from(menu.children).find((child) => child.contains(target));
  return !!item && !item.matches(FIELD) && !item.querySelector(FIELD);
};

type Props = {
  /** Las acciones del menú; sin ninguna no se dibuja nada. */
  items: ReactNode[];
  /** Nombre accesible del botón y del menú. */
  label: string;
  /** Partes del dueño: el botón y la caja del menú. */
  slots: { button: KapiSlotAttrs; menu: KapiSlotAttrs };
};

export const OverflowActions = ({ items, label, slots }: Props) => {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const hasMenuButton = items.some(isMenuButton);
  useEffect(() => {
    if (!hasMenuButton || process.env.NODE_ENV === "production") return;
    console.warn(
      "KapiFilterBar/KapiPageHeader: se pasó un KapiMenuButton como acción. En el menú ⋯ sus ítems se " +
        "muestran sueltos para no dibujar un menú dentro de otro, pero las acciones van como botones " +
        "individuales: la barra ya junta en el ⋯ las que no entran."
    );
  }, [hasMenuButton]);
  if (items.length === 0) return null;
  // Usar una acción cierra el menú (el clic llega acá después del suyo). Un clic dentro de un menú
  // aplanado no: lo decide su `onActivate` (un ítem apagado o un encabezado no cierran nada).
  const closeOnAction = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[role="menu"]')) return;
    if (usedAction(event.currentTarget, target)) setOpen(false);
  };
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        {...slots.button}
        className={["kapi-btn kapi-btn--outline kapi-btn--sm kapi-overflow", slots.button.className]
          .filter(Boolean)
          .join(" ")}
      >
        <Ellipsis size={16} aria-hidden="true" />
      </button>
      <KapiPopover
        open={open}
        anchorRef={buttonRef}
        onClose={() => setOpen(false)}
        side="bottom"
        align="end"
        aria-label={label}
      >
        <div
          {...slots.menu}
          className={["kapi-overflow-menu", slots.menu.className].filter(Boolean).join(" ")}
          onClick={closeOnAction}
        >
          {items.map((item, i) =>
            isMenuButton(item) ? (
              // Un `KapiMenuButton` adentro del ⋯ abría un menú dentro de otro (y el popover se cerraba
              // con el clic que lo abría): sus ítems se dibujan acá, como un grupo con su rótulo.
              <MenuList
                key={item.key ?? `menu${i}`}
                className="kapi-overflow-menu__group"
                aria-label={menuGroupLabel(item.props)}
                items={overflowMenuItems(item.props)}
                focusRequest={0}
                onClose={() => setOpen(false)}
                onActivate={(entry, event) => {
                  if (!entry.keepOpen) setOpen(false);
                  entry.onClick?.(event);
                }}
              />
            ) : (
              item
            )
          )}
        </div>
      </KapiPopover>
    </>
  );
};
