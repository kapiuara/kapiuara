import { KapiNavBadge } from "../navigation/KapiNavBadge";
import { NAV_BADGE_PANEL_MAX, type KapiNavBadgeValue } from "../navigation/navBadgeLogic";
import type { KapiTone } from "../tone";
import {
  useContext,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import { searchChipName } from "../inputs/searchChipLogic";
import { DEFAULT_SEARCH_CHIP_LABELS } from "../inputs/KapiSearchChip";
import { useLabels } from "../locale/KapiLocaleProvider";
import { CtxSlidingList } from "../navigation/CtxSlidingList";
import { MiniNavItem } from "../navigation/MiniNavItem";
import { PanelLabelWrapContext, useKapiPanelMini } from "../navigation/panelMini";
import { joinClasses } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { PANEL_ITEM_SLOTS } from "./panelItemSlots";
import { PANEL_LIST_SLOTS } from "./panelListSlots";
import { renderSlot, type KapiRender } from "../renderSlot";
import "./KapiPanelParts.css";
// `kapi-ctxsearch--input` vive acá; la caja `kapi-ctxsearch` está en la base, que va siempre.
import "../navigation/navigation.css";

type DivProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Etiqueta de sección dentro del panel (mayúsculas chicas), alineada con el texto de los ítems.
 * Atributos nativos al `<div>`.
 */
export const KapiPanelLabel = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={joinClasses("kapi-ct kapi-ctxlabel", className)} />
);

/** Separador del panel. Atributos nativos al `<div>`. */
export const KapiPanelDivider = ({ className, ...rest }: Omit<DivProps, "children">) => (
  <div {...rest} className={joinClasses("kapi-ctxdivider", className)} />
);

/** Texto de ayuda al pie del panel. Atributos nativos al `<div>`. */
export const KapiPanelHint = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={joinClasses("kapi-hint", className)} />
);

/** Atributos nativos (`name`, `disabled`, `data-*`…) van al `<input>`. */
export type KapiPanelSearchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement> | undefined;
};

/**
 * Buscador del panel contextual, con la misma caja que el de `KapiContextSections`.
 *
 * POR QUÉ EXISTE. El panel tenía TODAS sus piezas como componente —`KapiPanelList`,
 * `KapiPanelItem`, `KapiPanelDivider`, `KapiPanelLabel`, `KapiPanelHint`— menos el buscador: ése
 * sólo salía de `KapiContextSections`, que toma los ítems como DATOS. Quien componía el panel a
 * mano no tenía forma de llegar a él, así que escribía `className="kapi-ctxsearch
 * kapi-ctxsearch--input"` a dedo. Pasó en una app real, y el síntoma de que faltaba una pieza es
 * que el consumidor termina sabiendo el nombre de una clase interna.
 *
 * El nombre accesible se deriva del `placeholder` con la misma regla que `KapiSearchChip`
 * (`searchChipName`), sin su elipsis: el marcado a mano escribía la frase dos veces y las dos se
 * desincronizan en cuanto alguien edita una.
 *
 * Pasa el EVENTO en `onChange`, como el resto de los envoltorios de un control nativo
 * (`KapiInput`, `KapiSearchChip`). `KapiContextSections` sigue recibiendo el texto en su prop
 * `search.onChange`, que es API publicada y no cambia.
 */
export const KapiPanelSearch = ({
  className,
  placeholder,
  "aria-label": ariaLabel,
  ...rest
}: KapiPanelSearchProps) => {
  const tx = useLabels("searchChip", DEFAULT_SEARCH_CHIP_LABELS, undefined);
  return (
    <input
      {...rest}
      type="search"
      className={joinClasses("kapi-ctxsearch kapi-ctxsearch--input", className)}
      placeholder={placeholder}
      aria-label={searchChipName({ ariaLabel, placeholder, fallback: tx.search })}
    />
  );
};

/** Partes de `KapiPanelList` que acepta `classNames` (`root`, `indicator`). */
export type KapiPanelListClassNames = KapiClassNames<"panelList">;

/** `className`/`style`/`id` van al contenedor `.kapi-ctxlist`. */
export type KapiPanelListProps = Omit<DivProps, "children"> & {
  /** Ítems de la lista (`KapiPanelItem`). */
  children: ReactNode;
  /**
   * Clases por parte (`root`, `indicator`): `classNames={{ indicator: "mi-pildora" }}`. Se suman a
   * las propias, sin reemplazarlas. Cada parte además lleva `data-slot="panelList-<parte>"`.
   */
  classNames?: KapiPanelListClassNames | undefined;
};

/**
 * Lista vertical de ítems del panel. Atributos nativos al contenedor `.kapi-ctxlist`.
 *
 * Los grupos con título van en UNA sola lista: `KapiPanelLabel` entre los ítems. El indicador
 * deslizante es de la lista, así que con una lista por grupo no puede viajar de un grupo a otro (se
 * oculta en uno y aparece de golpe en el otro). Todo título menos el primero lleva espacio arriba.
 */
export const KapiPanelList = ({ children, className, classNames, ...rest }: KapiPanelListProps) => (
  <CtxSlidingList
    {...rest}
    slots={{
      list: slot(PANEL_LIST_SLOTS, "root", classNames, className),
      indicator: slot(PANEL_LIST_SLOTS, "indicator", classNames)
    }}
  >
    {children}
  </CtxSlidingList>
);

/** Partes de `KapiPanelItem` que acepta `classNames` (`root`, `lead`, `icon`, `label`). */
export type KapiPanelItemClassNames = KapiClassNames<"panelItem">;

export type KapiPanelItemProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Ref al `<button>` del ítem (o al elemento de `render`). */
  ref?: Ref<HTMLButtonElement> | undefined;
  /**
   * Dibuja OTRO elemento con el aspecto del ítem: el `<Link>` de tu router, para navegar sin recargar la
   * página. Las clases se unen, los estilos se funden y los handlers corren los dos (primero el tuyo).
   * `aria-current` sale de `active`; `disabled` pasa a `aria-disabled` y frena el clic.
   *
   *   <KapiPanelItem render={<Link to="/listado" />}>Listado</KapiPanelItem>
   */
  render?: KapiRender | undefined;
  /** Marca el ítem actual (resaltado y `aria-current="page"`). */
  active?: boolean | undefined;
  /** Contenido a la derecha (badge, contador…). */
  trailing?: ReactNode;
  /** Aviso de atención al final: contador (0 no dibuja nada; tope "999+") o `"dot"` sin número. */
  badge?: KapiNavBadgeValue | undefined;
  /** Color del aviso, como `KapiBadge` (`danger` para vencidos…). @default "primary" */
  badgeTone?: KapiTone | undefined;
  /** Texto accesible del aviso (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  badgeLabel?: string | undefined;
  /** Ícono decorativo antes del texto (va en un contenedor `aria-hidden`). */
  icon?: ReactNode;
  /** Texto del ítem. */
  children: ReactNode;
  /**
   * Con ícono, un texto largo pasa a dos líneas en vez de recortarse con puntos suspensivos. Sin `wrap`,
   * el texto recortado lleva el nombre completo como `title` (si es un texto y el ítem no trae otro).
   * @default el `wrapLabels` del panel que lo contiene (`KapiContextSlot`), o `false`
   */
  wrap?: boolean | undefined;
  /**
   * Clases por parte (`root`, `lead`, `icon`, `label`): `classNames={{ label: "mi-texto" }}`. Se
   * suman a las propias, sin reemplazarlas. Cada parte además lleva `data-slot="panelItem-<parte>"`.
   * Con el panel plegado en modo mini el ítem lo dibuja `KapiMiniNavItem`, que tiene sus propias
   * partes; `className` sí llega a los dos.
   */
  classNames?: KapiPanelItemClassNames | undefined;
};

/** Ítem de navegación del panel contextual. `aria-current` sale de `active`; `icon` va antes del texto. */
export const KapiPanelItem = ({
  active = false,
  trailing,
  badge,
  badgeTone,
  badgeLabel,
  icon,
  className,
  classNames,
  type = "button",
  children,
  render,
  disabled,
  wrap: wrapProp,
  ref,
  ...rest
}: KapiPanelItemProps) => {
  const panelWrap = useContext(PanelLabelWrapContext);
  const wrap = wrapProp ?? panelWrap;
  // Panel plegado en modo mini: sólo el ícono, el aviso en la esquina y un tooltip (sin `trailing`).
  const { mini } = useKapiPanelMini();
  if (mini)
    return (
      <MiniNavItem
        {...rest}
        ref={ref}
        type={type}
        className={className}
        disabled={disabled}
        render={render}
        label={children}
        icon={icon}
        active={active}
        badge={badge}
        badgeTone={badgeTone}
        badgeLabel={badgeLabel}
      />
    );
  const rootSlot = slot(PANEL_ITEM_SLOTS, "root", classNames, active && "kapi-ctxitem--on", className);
  const content = (
    <>
      {icon == null || icon === false ? (
        children
      ) : (
        <span {...slot(PANEL_ITEM_SLOTS, "lead", classNames)}>
          <span {...slot(PANEL_ITEM_SLOTS, "icon", classNames)} aria-hidden="true">
            {icon}
          </span>
          <span
            {...slot(PANEL_ITEM_SLOTS, "label", classNames, wrap && "kapi-ctxitem__label--wrap")}
            title={!wrap && rest.title === undefined && typeof children === "string" ? children : undefined}
          >
            {children}
          </span>
        </span>
      )}
      <KapiNavBadge value={badge} tone={badgeTone} label={badgeLabel} max={NAV_BADGE_PANEL_MAX} />
      {trailing}
    </>
  );
  // `render`: otro elemento (un `<Link>`) donde `disabled` no es un atributo válido: el estado apagado viaja
  // por ARIA y el clic se frena, como en `KapiButton`.
  if (render !== undefined)
    return renderSlot(
      render,
      { ...rest, ...rootSlot },
      {
        "aria-current": active ? "page" : undefined,
        "aria-disabled": disabled || undefined,
        ...(disabled ? { onClick: (event: unknown) => (event as Event).preventDefault() } : {}),
        ref,
        children: content
      },
      (props) => <a {...props} />
    );
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      disabled={disabled}
      {...rootSlot}
      aria-current={active ? "page" : undefined}
    >
      {content}
    </button>
  );
};
