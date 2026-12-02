import { useId, type HTMLAttributes, type MouseEventHandler, type ReactNode, type Ref } from "react";
import { KapiIconTile } from "../display/KapiIconTile";
import type { KapiIconTileTone } from "../display/iconTileLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiRender } from "../renderSlot";
import { slot } from "../slotsLogic";
import type { KapiFamilyTone } from "../tone";
import { KapiCard, KapiCardAction } from "./KapiCard";
import { productCardClasses, productCardDescribedBy, productInitial } from "./productCardLogic";
import { PRODUCT_CARD_SLOTS } from "./productCardSlots";
import "./KapiProductCard.css";

/** Textos fijos de `KapiProductCard` (clave `productCard` del registro). */
export type KapiProductCardLabels = {
  /** Marca del estado `unavailable`, visible y en la descripción accesible de la acción. */
  unavailable: string;
};

export const DEFAULT_PRODUCT_CARD_LABELS: KapiProductCardLabels = { unavailable: "No disponible" };

/** Partes de `KapiProductCard` que acepta `classNames`. */
export type KapiProductCardClassNames = {
  [P in keyof (typeof PRODUCT_CARD_SLOTS)["parts"] & string]?: string | undefined;
};

export type KapiProductCardProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "onClick" | "children"> & {
  /** Nombre del producto o la app. Es el nombre accesible de la acción principal, y nada más. */
  name: string;
  /** Bajada bajo el nombre (hasta dos líneas). Describe la acción, no forma parte de su nombre. */
  description?: ReactNode;
  /** Línea chica bajo el nombre: versión, dueño, última actualización… */
  meta?: ReactNode;
  /**
   * URL del logo completo, dibujado en el área de medios con proporción fija y sin recortarse
   * (`object-fit: contain`). Es decorativo (`alt=""`): el nombre ya está en texto.
   */
  logo?: string | undefined;
  /** Ícono (lucide-react) en un recuadro de color cuando no hay `logo`. Sin los dos va la inicial. */
  icon?: ReactNode;
  /**
   * Color del recuadro del ícono o de la inicial: un rol o una familia de la app (`toneFamilies`).
   * @default "primary"
   */
  tone?: KapiIconTileTone | KapiFamilyTone | undefined;
  /** Insignias informativas en la esquina del área de medios (`KapiBadge`). No reciben el clic. */
  badges?: ReactNode;
  /** Controles secundarios del pie (favorita, documentación…): quedan por encima del área de clic. */
  actions?: ReactNode;
  /** Destino de la acción principal como enlace real; el clic se estira a toda la card. */
  href?: string | undefined;
  /** La acción abre en una pestaña nueva (con aviso para lectores de pantalla). */
  newTab?: boolean | undefined;
  /** El elemento de la acción principal: el `<Link>` de tu router (`render={<Link to="/x" />}`). */
  render?: KapiRender | undefined;
  /** Acción principal con lógica previa (elegir cuenta, confirmar): sin `href` ni `render`, es un botón. */
  onClick?: MouseEventHandler<HTMLElement> | undefined;
  /**
   * El producto no responde ahora: la card se atenúa y lo dice en texto (también a la acción, en su
   * descripción). La acción sigue operable: qué hacer (avisar, confirmar) lo decide la app. Para
   * bloquearla, no pases destino.
   */
  unavailable?: boolean | undefined;
  /** Textos fijos (`unavailable`; el aviso de pestaña nueva sale de la clave compartida `link`). */
  labels?: KapiLabelsOverride<KapiProductCardLabels & KapiLinkLabels> | undefined;
  /** Clases por parte (`root`, `media`, `logo`, `badges`, `body`, `name`, `meta`, `status`, `description`, `actions`). */
  classNames?: KapiProductCardClassNames | undefined;
  /** Ref al `<div>` raíz (la card). */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Tile de un producto o una app sobre `KapiCard`: área de medios (logo, ícono o inicial), nombre,
 * línea de meta, bajada, insignias en la esquina y acciones en el pie. La acción principal
 * (`href`, `render` u `onClick`) estira su clic a toda la card con `KapiCardAction`, así los
 * controles del pie siguen siendo botones de verdad y el nombre accesible es sólo el del producto.
 * Atributos nativos (`aria-*`, `data-*`, `id`, `style`) van a la raíz.
 */
export function KapiProductCard({
  name,
  description,
  meta,
  logo,
  icon,
  tone = "primary",
  badges,
  actions,
  href,
  newTab,
  render,
  onClick,
  unavailable = false,
  labels,
  className,
  classNames,
  ref,
  ...rest
}: KapiProductCardProps) {
  const tx = useLabels("productCard", DEFAULT_PRODUCT_CARD_LABELS, labels);
  const baseId = useId();
  const statusId = unavailable ? `${baseId}-status` : undefined;
  const descId = description != null ? `${baseId}-desc` : undefined;
  const hasAction = href !== undefined || render !== undefined || onClick !== undefined;
  const root = slot(PRODUCT_CARD_SLOTS, "root", classNames, productCardClasses({ unavailable, className }));

  return (
    <KapiCard
      {...rest}
      ref={ref}
      flush
      className={root.className}
      render={(props) => <div {...props} data-slot={root["data-slot"]} />}
    >
      <div {...slot(PRODUCT_CARD_SLOTS, "media", classNames)} aria-hidden="true">
        {logo !== undefined ? (
          <img {...slot(PRODUCT_CARD_SLOTS, "logo", classNames)} src={logo} alt="" />
        ) : (
          <KapiIconTile tone={tone} size="lg" icon={icon ?? productInitial(name)} />
        )}
      </div>
      <div {...slot(PRODUCT_CARD_SLOTS, "body", classNames)}>
        {hasAction ? (
          <KapiCardAction
            {...slot(PRODUCT_CARD_SLOTS, "name", classNames)}
            href={href}
            newTab={newTab}
            render={render}
            labels={labels}
            aria-describedby={productCardDescribedBy([statusId, descId])}
            {...(onClick ? { onClick } : {})}
          >
            {name}
          </KapiCardAction>
        ) : (
          <span {...slot(PRODUCT_CARD_SLOTS, "name", classNames)}>{name}</span>
        )}
        {meta != null && <span {...slot(PRODUCT_CARD_SLOTS, "meta", classNames)}>{meta}</span>}
        {unavailable && (
          <span {...slot(PRODUCT_CARD_SLOTS, "status", classNames)} id={statusId}>
            {tx.unavailable}
          </span>
        )}
        {description != null && (
          <p {...slot(PRODUCT_CARD_SLOTS, "description", classNames)} id={descId}>
            {description}
          </p>
        )}
      </div>
      {badges != null && <div {...slot(PRODUCT_CARD_SLOTS, "badges", classNames)}>{badges}</div>}
      {actions != null && <div {...slot(PRODUCT_CARD_SLOTS, "actions", classNames)}>{actions}</div>}
    </KapiCard>
  );
}
