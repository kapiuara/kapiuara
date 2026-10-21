import { useId, useState, type ReactNode } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { formatCount, panelGroupClasses, resolveOpen } from "./panelGroupLogic";
import { CtxSlidingList } from "./CtxSlidingList";
import { useLabels } from "../locale/CapyLocaleProvider";
import { DEFAULT_LINK_LABELS, type CapyLinkLabels } from "../locale/linkLabels";
import "./navigation.css";
import type { CapyRootProps } from "../rootProps";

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

/** `className`/`style`/`id` van al contenedor del grupo; `aria-label` nombra la región de los subítems. */
export type CapyPanelGroupProps = CapyRootProps & {
  /** Etiqueta de la cabecera del grupo. */
  label: ReactNode;
  /** Contador de la cabecera (p. ej. 92). */
  count?: number;
  /** Ícono opcional de la cabecera. */
  icon?: ReactNode;
  /** Subítems que se muestran al abrir el grupo. */
  items: CapyPanelGroupItem[];
  /** Controlado. */
  open?: boolean;
  /** Inicial cuando no es controlado. Por defecto `false`. */
  defaultOpen?: boolean;
  /** Se llama con el estado nuevo al abrir o cerrar el grupo. */
  onOpenChange?: (open: boolean) => void;
  /** Nombre accesible de la región de subítems; sin él la nombra la cabecera. */
  "aria-label"?: string;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: Partial<CapyLinkLabels>;
};

const Count = ({ value }: { value?: number }) => {
  const text = formatCount(value);
  return text === null ? null : <span className="capy-panelgroup__count">{text}</span>;
};

const SubItem = ({ item, newTabLabel }: { item: CapyPanelGroupItem; newTabLabel: string }) => {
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
        {item.newTab && <span className="capy-ctxitem__sr">{newTabLabel}</span>}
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
  style,
  id,
  "aria-label": ariaLabel,
  labels
}: CapyPanelGroupProps) {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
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
    <div className={panelGroupClasses({ open: isOpen, className })} style={style} id={id}>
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
              <SubItem key={item.id} item={item} newTabLabel={link.newTab} />
            ))}
          </CtxSlidingList>
        </div>
      </div>
    </div>
  );
}
