/* Acciones que no entran en una fila, detrás de un botón ⋯ (interno; lo usan `KapiFilterBar` y
   `KapiPageHeader`). Recibe los nodos ya elegidos: qué queda a la vista lo decide el dueño. */
import { Children, Fragment, cloneElement, isValidElement, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import type { KapiSlotAttrs } from "../slotsLogic";
import { KapiPopover } from "./KapiPopover";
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
  if (items.length === 0) return null;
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
        {/* Usar una acción cierra el menú (el clic llega acá después del suyo). */}
        <div
          {...slots.menu}
          className={["kapi-overflow-menu", slots.menu.className].filter(Boolean).join(" ")}
          onClick={() => setOpen(false)}
        >
          {items}
        </div>
      </KapiPopover>
    </>
  );
};
