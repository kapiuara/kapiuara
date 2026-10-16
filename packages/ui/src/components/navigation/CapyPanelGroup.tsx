import { useId, useState, type ReactNode } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { formatCount, panelGroupClasses, resolveOpen } from "./panelGroupLogic";
import { CtxSlidingList } from "./CtxSlidingList";
import "./navigation.css";

export type CapyPanelGroupItem = {
  id: string;
  label: ReactNode;
  /** Contador al final del subítem. */
  count?: number;
  /** Ícono (lucide-react) a la izquierda de la etiqueta. */
  icon?: ReactNode;
  active?: boolean;
  disabled?: boolean;
  onSelect?: (id: string) => void;
  /** Si se pasa, se dibuja un enlace real `<a>` en vez de un botón. */
  href?: string;
  /** Destino en otro sistema: agrega el ícono ↗ (sólo con `href`). */
  external?: boolean;
  /** Abrir el enlace en una pestaña nueva (sólo con `href`). */
  newTab?: boolean;
};

export type CapyPanelGroupProps = {
  /** Etiqueta de la cabecera del grupo. */
  label: ReactNode;
  /** Contador de la cabecera (p. ej. 92). */
  count?: number;
  /** Ícono opcional de la cabecera. */
  icon?: ReactNode;
  items: CapyPanelGroupItem[];
  /** Controlado. */
  open?: boolean;
  /** Inicial cuando no es controlado. Por defecto `false`. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  "aria-label"?: string;
};

const Count = ({ value }: { value?: number }) => {
  const text = formatCount(value);
  return text === null ? null : <span className="capy-panelgroup__count">{text}</span>;
};

const SubItem = ({ item }: { item: CapyPanelGroupItem }) => {
  const cls = `capy-ctxitem${item.active ? " capy-ctxitem--on" : ""}`;
  const main = (
    <span className="capy-ctxitem__main">
      {item.icon}
      {item.label}
    </span>
  );

  if (item.href !== undefined) {
    return (
      <a
        className={`${cls} capy-ctxitem--link`}
        href={item.disabled ? undefined : item.href}
        rel="noopener noreferrer"
        target={item.newTab ? "_blank" : undefined}
        aria-current={item.active ? "page" : undefined}
        aria-disabled={item.disabled || undefined}
      >
        {main}
        <Count value={item.count} />
        {item.external && <ExternalLink className="capy-ctxitem__ext" size={14} aria-hidden="true" />}
        {item.newTab && <span className="capy-ctxitem__sr">(se abre en una pestaña nueva)</span>}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={cls}
      aria-current={item.active ? "page" : undefined}
      disabled={item.disabled}
      onClick={() => item.onSelect?.(item.id)}
    >
      {main}
      <Count value={item.count} />
    </button>
  );
};

/**
 * Grupo plegable para el panel contextual: cabecera (ícono + etiqueta + contador + chevron)
 * que muestra u oculta subítems. Abierto interno o controlado.
 */
export function CapyPanelGroup({
  label,
  count,
  icon,
  items,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  "aria-label": ariaLabel
}: CapyPanelGroupProps) {
  const uid = useId();
  const bodyId = `${uid}-body`;
  const headId = `${uid}-head`;
  const [internal, setInternal] = useState(defaultOpen);
  const isOpen = resolveOpen(open, internal);

  const toggle = () => {
    const next = !isOpen;
    if (open === undefined) setInternal(next);
    onOpenChange?.(next);
  };

  return (
    <div className={panelGroupClasses({ open: isOpen, className })}>
      <button
        type="button"
        id={headId}
        className="capy-panelgroup__head"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        onClick={toggle}
      >
        <span className="capy-panelgroup__label">
          {icon}
          {label}
        </span>
        <Count value={count} />
        <ChevronRight className="capy-panelgroup__chevron" size={16} strokeWidth={2} aria-hidden="true" />
      </button>
      <div
        id={bodyId}
        role="region"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : headId}
        className="capy-panelgroup__body"
        inert={!isOpen}
      >
        <div className="capy-panelgroup__clip">
          <CtxSlidingList active={items.find((i) => i.active === true)?.id ?? null}>
            {items.map((item) => (
              <SubItem key={item.id} item={item} />
            ))}
          </CtxSlidingList>
        </div>
      </div>
    </div>
  );
}

export default CapyPanelGroup;
