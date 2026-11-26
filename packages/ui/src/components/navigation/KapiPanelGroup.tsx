import { useId, type ReactNode } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { ChevronRight, ExternalLink } from "lucide-react";
import { formatCount, panelGroupClasses } from "./panelGroupLogic";
import { activeIdIn } from "./activeItemLogic";
import { CtxSlidingList } from "./CtxSlidingList";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import { KapiNavBadge } from "./KapiNavBadge";
import { MiniNavItem } from "./MiniNavItem";
import { renderNavLink } from "./navLink";
import type { KapiRender } from "../renderSlot";
import { useKapiPanelMini } from "./panelMini";
import { NAV_BADGE_PANEL_MAX, type KapiNavBadgeValue } from "./navBadgeLogic";
import type { KapiTone } from "../tone";
import "./navigation.css";
import type { KapiRootProps } from "../rootProps";
import type { KapiLabelsOverride } from "../labelsLogic";

/** Subítem de `KapiPanelGroup`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiPanelGroupItem<Id extends string = string> = {
  id: Id;
  label: ReactNode;
  /** Contador al final del subítem (total neutro; el 0 se muestra). */
  count?: number | undefined;
  /** Aviso de atención al final: contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso, como `KapiBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** Ícono (lucide-react) a la izquierda de la etiqueta. */
  icon?: ReactNode;
  /** No se puede elegir (botón deshabilitado o enlace `aria-disabled`). */
  disabled?: boolean | undefined;
  /**
   * Si se pasa, se dibuja un enlace real `<a>` en vez de un botón. Es un enlace NATIVO: navega con carga
   * completa de página. Para navegar dentro de una SPA sin recargar, usa `render`.
   */
  href?: string | undefined;
  /**
   * El elemento que dibuja el subítem: el `<Link>` de tu router. Navega sin recargar la página. Las clases
   * se unen, los estilos se funden y los handlers corren los dos (primero el tuyo); la librería no le pone
   * `href` y `href` se ignora. `onSelect(id)` NO se llama: un enlace navega solo (igual que con `href`), así que no hay doble navegación si tu `onSelect` ya navega para los ítems que son botones.
   *
   *   { id: "abiertos", label: "Abiertos", render: <Link to="/abiertos" /> }
   */
  render?: KapiRender | undefined;
  /** Destino en otro sistema: agrega el ícono ↗ (sólo con `href` o `render`). */
  external?: boolean | undefined;
  /** Abrir el enlace en una pestaña nueva (sólo con `href` o `render`). */
  newTab?: boolean | undefined;
};

/**
 * `className`/`style`/`id` van al contenedor del grupo; `aria-label` nombra la región de los subítems.
 * `Id` se infiere de `items`.
 */
export type KapiPanelGroupProps<Id extends string = string> = KapiRootProps<HTMLDivElement> & {
  /** Etiqueta de la cabecera del grupo. */
  label: ReactNode;
  /** Contador de la cabecera (p. ej. 92; total neutro, el 0 se muestra). */
  count?: number | undefined;
  /** Aviso de atención en la cabecera (convive con `count`): contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso, como `KapiBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** Ícono opcional de la cabecera. */
  icon?: ReactNode;
  /** Subítems que se muestran al abrir el grupo. */
  items: readonly KapiPanelGroupItem<Id>[];
  /** Id del subítem activo (`aria-current="page"`); lo decide la app, normalmente desde el router. */
  activeId?: NoInfer<Id> | undefined;
  /** Se llama con el `id` del subítem clickeado (no aplica a los enlaces: ni con `href` ni con `render`). */
  onSelect?: ((id: Id) => void) | undefined;
  /** Controlado. */
  open?: boolean | undefined;
  /** Inicial cuando no es controlado. Por defecto `false`. */
  defaultOpen?: boolean | undefined;
  /** Se llama con el estado nuevo al abrir o cerrar el grupo. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Nombre accesible de la región de subítems; sin él la nombra la cabecera. */
  "aria-label"?: string | undefined;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: KapiLabelsOverride<KapiLinkLabels> | undefined;
};

const Count = ({ value }: { value?: number | undefined }) => {
  const text = formatCount(value);
  return text === null ? null : <span className="kapi-panelgroup__count">{text}</span>;
};

type SubItemProps<Id extends string> = {
  item: KapiPanelGroupItem<Id>;
  active: boolean;
  onSelect: ((id: Id) => void) | undefined;
  newTabLabel: string;
};

const SubItem = <Id extends string>({ item, active, onSelect, newTabLabel }: SubItemProps<Id>) => {
  const cls = `kapi-ctxitem${active ? " kapi-ctxitem--on" : ""}`;
  const main = (
    <span className="kapi-ctxitem__main">
      {item.icon}
      {item.label}
    </span>
  );

  if (item.href !== undefined || item.render !== undefined) {
    return renderNavLink({
      render: item.render,
      href: item.href,
      newTab: item.newTab,
      disabled: item.disabled,
      active,
      className: `${cls} kapi-ctxitem--link`,
      children: (
        <>
          {main}
          <KapiNavBadge
            value={item.badge}
            tone={item.badgeTone}
            label={item.badgeLabel}
            max={NAV_BADGE_PANEL_MAX}
          />
          <Count value={item.count} />
          {item.external && <ExternalLink className="kapi-ctxitem__ext" size={14} aria-hidden="true" />}
          {item.newTab && <span className="kapi-ctxitem__sr">{newTabLabel}</span>}
        </>
      )
    });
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
      <KapiNavBadge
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
export function KapiPanelGroup<Id extends string = string>({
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
  ref,
  "aria-label": ariaLabel,
  labels
}: KapiPanelGroupProps<Id>) {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  const uid = useId();
  const bodyId = `${uid}-body`;
  const headId = `${uid}-head`;
  const [isOpen, setGroupOpen] = useControllableState(open, defaultOpen, onOpenChange);
  const toggle = () => setGroupOpen(!isOpen);

  // Panel plegado en modo mini: la cabecera es un ícono con tooltip; tocarla despliega el panel y abre el grupo.
  const { mini, expand } = useKapiPanelMini();
  if (mini)
    return (
      <div ref={ref} className={panelGroupClasses({ open: false, className })} style={style} id={id}>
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
    <div ref={ref} className={panelGroupClasses({ open: isOpen, className })} style={style} id={id}>
      <button
        type="button"
        id={headId}
        className="kapi-panelgroup__head"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        onClick={toggle}
      >
        <span className="kapi-panelgroup__label">
          {icon}
          {label}
        </span>
        <KapiNavBadge value={badge} tone={badgeTone} label={badgeLabel} max={NAV_BADGE_PANEL_MAX} />
        <Count value={count} />
        <ChevronRight
          className="kapi-panelgroup__chevron kapi-flip-rtl"
          size={16}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>
      <div
        id={bodyId}
        role="region"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : headId}
        className="kapi-panelgroup__body"
        inert={!isOpen}
      >
        <div className="kapi-panelgroup__clip">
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
