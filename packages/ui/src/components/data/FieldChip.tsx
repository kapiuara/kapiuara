import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { GripVertical, X } from "lucide-react";
import { KapiPopover } from "../overlays/KapiPopover";
import { joinClasses } from "../rootProps";
import type { KapiSlotAttrs } from "../slotsLogic";
import "./fieldChip.css";

type FieldChipProps = {
  /** Partes ya resueltas por el dueño (`slot()`). */
  slots: { chip: KapiSlotAttrs; panel: KapiSlotAttrs };
  fieldKey: string;
  label: string;
  /** Lo que sigue al nombre: el filtro puesto. */
  summary?: string | undefined;
  /** Resalta el chip: el filtro está filtrando. */
  active: boolean;
  dragged: boolean;
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  removeLabel: string;
  onRemove: () => void;
  /** Lo que se abre al tocar el chip; `close` lo cierra. */
  children: (close: () => void) => ReactNode;
};

/**
 * Un campo elegido: se arrastra, se quita, y al tocarlo abre sus opciones. Todo lo que se hace
 * arrastrando está también en lo que abre, que es el camino del teclado y del teléfono.
 */
export function FieldChip({
  slots,
  fieldKey,
  label,
  summary,
  active,
  dragged,
  onPointerDown,
  removeLabel,
  onRemove,
  children
}: FieldChipProps) {
  const anchorRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // Sólo al abrir: tomarlo en cada render se lo quitaría al menú o al calendario abierto adentro.
  useEffect(() => {
    if (open)
      panelRef.current
        ?.querySelector<HTMLElement>("input, button:not(:disabled)")
        ?.focus({ preventScroll: true });
  }, [open]);
  const text = summary ? `${label}: ${summary}` : label;
  return (
    <span
      data-slot={slots.chip["data-slot"]}
      className={joinClasses(
        "kapi-fieldchip",
        active && "is-on",
        dragged && "is-dragged",
        slots.chip.className
      )}
      data-field-key={fieldKey}
      onPointerDown={onPointerDown}
    >
      <span className="kapi-fieldchip__grip" data-field-grip="" aria-hidden="true">
        <GripVertical size={14} />
      </span>
      <button
        ref={anchorRef}
        type="button"
        className="kapi-fieldchip__label"
        aria-haspopup="dialog"
        aria-expanded={open}
        title={text}
        onClick={() => setOpen((was) => !was)}
      >
        <span className="kapi-fieldchip__text">
          {label}
          {summary ? <span className="kapi-fieldchip__summary">: {summary}</span> : null}
        </span>
      </button>
      <button type="button" className="kapi-fieldchip__remove" aria-label={removeLabel} onClick={onRemove}>
        <X size={14} aria-hidden="true" />
      </button>
      <KapiPopover open={open} anchorRef={anchorRef} onClose={() => setOpen(false)} aria-label={label}>
        {/* Los eventos de React suben por el árbol, no por el DOM: sin esto, marcar texto acá arrastraría el chip. */}
        <div
          data-slot={slots.panel["data-slot"]}
          className={joinClasses("kapi-fieldpop", slots.panel.className)}
          ref={panelRef}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <p className="kapi-fieldpop__title">{label}</p>
          {children(() => setOpen(false))}
        </div>
      </KapiPopover>
    </span>
  );
}

/** Los chips de una zona con la marca de dónde va a caer lo que se arrastra. `at` cuenta sin el arrastrado. */
export const withDropMark = (
  chips: readonly { key: string; node: ReactNode }[],
  at: number | null,
  dragged: string | undefined
): ReactNode[] => {
  const nodes: ReactNode[] = [];
  const mark = <span key="kapi-drop" className="kapi-fielddrop" aria-hidden="true" />;
  let seen = 0;
  for (const chip of chips) {
    if (chip.key !== dragged) {
      if (seen === at) nodes.push(mark);
      seen += 1;
    }
    nodes.push(chip.node);
  }
  if (at !== null && at >= seen) nodes.push(mark);
  return nodes;
};
