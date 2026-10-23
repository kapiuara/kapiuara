import { useId, useState, type ReactNode } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { formatCount, panelGroupClasses, resolveOpen } from "./panelGroupLogic";
import { activeIdIn } from "./activeItemLogic";
import { CtxSlidingList } from "./CtxSlidingList";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiuaraLinkLabels } from "../locale/linkLabels";
import { KapiuaraNavBadge } from "./KapiuaraNavBadge";
import { MiniNavItem } from "./MiniNavItem";
import { useKapiuaraPanelMini } from "./panelMini";
import { NAV_BADGE_PANEL_MAX, type KapiuaraNavBadgeValue } from "./navBadgeLogic";
import type { KapiuaraBadgeVariant } from "../display/KapiuaraBadge";
import "./navigation.css";
import type { KapiuaraRootProps } from "../rootProps";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

/** Subítem de `KapiuaraPanelGroup`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiuaraPanelGroupItem<Id extends string = string> = {
  id: Id;
  label: ReactNode;
  /** Contador al final del subítem (total neutro; el 0 se muestra). */
  count?: number;
  /** Aviso de atención al final: contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: KapiuaraNavBadgeValue | undefined;
  /** Color del aviso, como `KapiuaraBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiuaraBadgeVariant | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** Ícono (lucide-react) a la izquierda de la etiqueta. */
  icon?: ReactNode;
  /** No se puede elegir (botón deshabilitado o enlace `aria-disabled`). */
  disabled?: boolean;
  /** Si se pasa, se dibuja un enlace real `<a>` en vez de un botón. */
  href?: string;
  /** Destino en otro sistema: agrega el ícono ↗ (sólo con `href`). */
  external?: boolean;
  /** Abrir el enlace en una pestaña nueva (sólo con `href`). */
  newTab?: boolean;
};

/**
 * `className`/`style`/`id` van al contenedor del grupo; `aria-label` nombra la región de los subítems.
 * `Id` se infiere de `items`.
 */
export type KapiuaraPanelGroupProps<Id extends string = string> = KapiuaraRootProps & {
  /** Etiqueta de la cabecera del grupo. */
  label: ReactNode;
  /** Contador de la cabecera (p. ej. 92; total neutro, el 0 se muestra). */
  count?: number;
  /** Aviso de atención en la cabecera (convive con `count`): contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: KapiuaraNavBadgeValue | undefined;
  /** Color del aviso, como `KapiuaraBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiuaraBadgeVariant | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** Ícono opcional de la cabecera. */
  icon?: ReactNode;
  /** Subítems que se muestran al abrir el grupo. */
  items: KapiuaraPanelGroupItem<Id>[];
  /** Id del subítem activo (`aria-current="page"`); lo decide la app, normalmente desde el router. */
  activeId?: Id;
  /** Se llama con el `id` del subítem clickeado (no aplica a los enlaces con `href`). */
  onSelect?: (id: Id) => void;
  /** Controlado. */
  open?: boolean;
  /** Inicial cuando no es controlado. Por defecto `false`. */
  defaultOpen?: boolean;
  /** Se llama con el estado nuevo al abrir o cerrar el grupo. */
  onOpenChange?: (open: boolean) => void;
  /** Nombre accesible de la región de subítems; sin él la nombra la cabecera. */
  "aria-label"?: string;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: KapiuaraLabelsOverride<KapiuaraLinkLabels> | undefined;
};

const Count = ({ value }: { value?: number | undefined }) => {
  const text = formatCount(value);
  return text === null ? null : <span className="kapiuara-panelgroup__count">{text}</span>;
};

type SubItemProps<Id extends string> = {
  item: KapiuaraPanelGroupItem<Id>;
  active: boolean;
  onSelect: ((id: Id) => void) | undefined;
  newTabLabel: string;
};

const SubItem = <Id extends string>({ item, active, onSelect, newTabLabel }: SubItemProps<Id>) => {
  const cls = `kapiuara-ctxitem${active ? " kapiuara-ctxitem--on" : ""}`;
  const main = (
    <span className="kapiuara-ctxitem__main">
      {item.icon}
      {item.label}
    </span>
  );

  if (item.href !== undefined) {
    return (
      <a
        className={`${cls} kapiuara-ctxitem--link`}
        href={item.disabled ? undefined : item.href}
        rel="noopener noreferrer"
        target={item.newTab ? "_blank" : undefined}
        aria-current={active ? "page" : undefined}
        aria-disabled={item.disabled || undefined}
      >
        {main}
        <KapiuaraNavBadge
          value={item.badge}
          tone={item.badgeTone}
          label={item.badgeLabel}
          max={NAV_BADGE_PANEL_MAX}
        />
        <Count value={item.count} />
        {item.external && <ExternalLink className="kapiuara-ctxitem__ext" size={14} aria-hidden="true" />}
        {item.newTab && <span className="kapiuara-ctxitem__sr">{newTabLabel}</span>}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={cls}
      aria-current={active ? "page" : undefined}
      disabled={item.disabled}
      onClick={() => onSelect?.(item.id)}
    >
      {main}
      <KapiuaraNavBadge
        value={item.badge}
        tone={item.badgeTone}
        label={item.badgeLabel}
        max={NAV_BADGE_PANEL_MAX}
      />
      <Count value={item.count} />
    </button>
  );
};

/**
 * Grupo plegable para el panel contextual: cabecera (ícono + etiqueta + contador + chevron)
 * que muestra u oculta subítems. Abierto interno o controlado.
 */
export function KapiuaraPanelGroup<Id extends string = string>({
  label,
  count,
  badge,
  badgeTone,
  badgeLabel,
  icon,
  items,
  activeId,
  onSelect,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  style,
  id,
  "aria-label": ariaLabel,
  labels
}: KapiuaraPanelGroupProps<Id>) {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  const uid = useId();
  const bodyId = `${uid}-body`;
  const headId = `${uid}-head`;
  const [internal, setInternal] = useState(defaultOpen);
  const isOpen = resolveOpen(open, internal);

  const setGroupOpen = (next: boolean) => {
    if (open === undefined) setInternal(next);
    onOpenChange?.(next);
  };
  const toggle = () => setGroupOpen(!isOpen);

  // Panel plegado en modo mini: la cabecera es un ícono con tooltip; tocarla despliega el panel y abre el grupo.
  const { mini, expand } = useKapiuaraPanelMini();
  if (mini)
    return (
      <div className={panelGroupClasses({ open: false, className })} style={style} id={id}>
        <MiniNavItem
          label={label}
          icon={icon}
          active={activeIdIn(items, activeId) !== null}
          badge={badge}
          badgeTone={badgeTone}
          badgeLabel={badgeLabel}
          onClick={() => {
            expand();
            if (!isOpen) setGroupOpen(true);
          }}
        />
      </div>
    );

  return (
    <div className={panelGroupClasses({ open: isOpen, className })} style={style} id={id}>
      <button
        type="button"
        id={headId}
        className="kapiuara-panelgroup__head"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        onClick={toggle}
      >
        <span className="kapiuara-panelgroup__label">
          {icon}
          {label}
        </span>
        <KapiuaraNavBadge value={badge} tone={badgeTone} label={badgeLabel} max={NAV_BADGE_PANEL_MAX} />
        <Count value={count} />
        <ChevronRight className="kapiuara-panelgroup__chevron" size={16} strokeWidth={2} aria-hidden="true" />
      </button>
      <div
        id={bodyId}
        role="region"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : headId}
        className="kapiuara-panelgroup__body"
        inert={!isOpen}
      >
        <div className="kapiuara-panelgroup__clip">
          <CtxSlidingList active={activeIdIn(items, activeId)}>
            {items.map((item) => (
              <SubItem
                key={item.id}
                item={item}
                active={item.id === activeId}
                onSelect={onSelect}
                newTabLabel={link.newTab}
              />
            ))}
          </CtxSlidingList>
        </div>
      </div>
    </div>
  );
}
