import { useId, type HTMLAttributes, type MouseEventHandler, type ReactNode, type Ref } from "react";
import { KapiIconTile } from "../display/KapiIconTile";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import type { KapiIconTileTone } from "../display/iconTileLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiRender } from "../renderSlot";
import { FallbackImage } from "../FallbackImage";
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
   * URL del logo completo, dibujado en el área de medios con proporción fija. Es decorativo
   * (`alt=""`): el nombre ya está en texto. Si no carga, va lo que iría sin `logo`.
   * Cómo entra en el área lo decide `mediaFit`.
   */
  logo?: string | undefined;
  /**
   * Cómo entra el `logo` en el área de medios: `"contain"` entero y con margen, sin recortarse;
   * `"cover"` llena el área de borde a borde (una foto, una captura), recortando lo que sobra.
   * @default "contain"
   */
  mediaFit?: "contain" | "cover" | undefined;
  /**
   * URL de la imagen del símbolo (el isotipo de la app) dibujada DENTRO del recuadro de color
   * cuando no hay `logo`, en lugar de `icon`. Decorativa (`alt=""`). Gana sobre `icon`;
   * si no carga, va `icon` o la inicial.
   */
  symbol?: string | undefined;
  /** Ícono (lucide-react) en un recuadro de color cuando no hay `logo` ni `symbol`. Sin nada va la inicial. */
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
  /**
   * Sólo el área de medios: para un `logo` que ya trae el nombre escrito. El nombre no se repite a la
   * vista (queda para lectores de pantalla y sigue siendo el nombre de la acción), `meta` y
   * `description` no se dibujan, y las `actions` flotan en la esquina de abajo del medio en vez de
   * ocupar una franja propia.
   */
  logoOnly?: boolean | undefined;
  /**
   * Oculta el nombre a la vista y deja el resto (`meta`, `description`): para un `logo` que ya trae el
   * nombre escrito cuando la card igual muestra otros datos. El nombre sigue siendo el de la acción y
   * la acción sigue cubriendo toda la card. No ocultes la parte `name` con `classNames`: es la acción
   * misma, y oculta deja de recibir el clic.
   */
  hideName?: boolean | undefined;
  /** Textos fijos (`unavailable`; el aviso de pestaña nueva sale de la clave compartida `link`). */
  labels?: KapiLabelsOverride<KapiProductCardLabels & KapiLinkLabels> | undefined;
  /**
   * Clases por parte (`root`, `media`, `logo`, `symbol`, `badges`, `body`, `name`, `meta`, `status`,
   * `description`, `actions`).
   */
  classNames?: KapiProductCardClassNames | undefined;
  /** Ref al `<div>` raíz (la card). */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Tile de un producto o una app sobre `KapiCard`: área de medios (logo, ícono o inicial), nombre,
 * línea de meta, bajada, insignias en la esquina y acciones en el pie. La acción principal
 * (`href`, `render` u `onClick`) estira su clic a toda la card con `KapiCardAction`, así los
 * controles del pie siguen siendo botones de verdad y el nombre accesible es sólo el del producto.
 * Atributos nativos (`aria-*`, `data-*`, `id`, `style`) van a la raíz. Las props propias de
 * `KapiCard` que no son de la tile (`title`, `footer`, `interactive`, `responsive`) no pasan aunque
 * lleguen desde JS sin tipos: la tile no tiene cabecera ni pie de card.
 *
 * Variables CSS (en una raíz `.kapi`, en `brandTheme.tokens` o con `style`; default en un token):
 * `--kapi-productcard-media-bg` (`--kapi-surface`), `--kapi-productcard-media-border`
 * (`--kapi-line`), `--kapi-productcard-media-ratio` (`16 / 9`) y
 * `--kapi-productcard-media-padding` (`--kapi-space-8`; con `mediaFit="cover"` no hay margen).
 */
export function KapiProductCard({
  name,
  description,
  meta,
  logo,
  mediaFit = "contain",
  symbol,
  icon,
  tone = "primary",
  badges,
  actions,
  href,
  newTab,
  render,
  onClick,
  unavailable = false,
  logoOnly = false,
  hideName = false,
  labels,
  className,
  classNames,
  ref,
  ...props
}: KapiProductCardProps) {
  // Props de `KapiCard` que la tile no usa: sin tipos (JS) llegarían en el passthrough y `title`
  // dibujaría una cabecera de card con su encabezado.
  const {
    title: _title,
    footer: _footer,
    interactive: _interactive,
    responsive: _responsive,
    ...rest
  } = props as typeof props & {
    title?: unknown;
    footer?: unknown;
    interactive?: unknown;
    responsive?: unknown;
  };
  const cover = mediaFit === "cover";
  const tx = useLabels("productCard", DEFAULT_PRODUCT_CARD_LABELS, labels);
  const baseId = useId();
  const statusId = unavailable ? `${baseId}-status` : undefined;
  const descId = description != null && !logoOnly ? `${baseId}-desc` : undefined;
  const hasAction = href !== undefined || render !== undefined || onClick !== undefined;
  const root = slot(
    PRODUCT_CARD_SLOTS,
    "root",
    classNames,
    productCardClasses({ unavailable, logoOnly, className })
  );

  const glyph = icon ?? productInitial(name);
  const tile = (
    <KapiIconTile
      tone={tone}
      size="lg"
      icon={
        symbol !== undefined ? (
          <FallbackImage {...slot(PRODUCT_CARD_SLOTS, "symbol", classNames)} src={symbol} fallback={glyph} />
        ) : (
          glyph
        )
      }
    />
  );

  return (
    <KapiCard
      {...rest}
      ref={ref}
      flush
      className={root.className}
      render={(props) => <div {...props} data-slot={root["data-slot"]} />}
    >
      <div
        {...slot(PRODUCT_CARD_SLOTS, "media", classNames, cover && "kapi-productcard__media--cover")}
        aria-hidden="true"
      >
        {logo !== undefined ? (
          <FallbackImage
            {...slot(PRODUCT_CARD_SLOTS, "logo", classNames, cover && "kapi-productcard__logo--cover")}
            src={logo}
            fallback={tile}
          />
        ) : (
          tile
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
            {/* Con `logoOnly` o `hideName` el nombre sólo se oculta a la vista: el enlace sigue en el flujo y su
                `::after` sigue estirando el clic a toda la card. */}
            {logoOnly || hideName ? <span className="kapi-sr-only">{name}</span> : name}
          </KapiCardAction>
        ) : (
          <span {...slot(PRODUCT_CARD_SLOTS, "name", classNames, (logoOnly || hideName) && "kapi-sr-only")}>
            {name}
          </span>
        )}
        {meta != null && !logoOnly && <span {...slot(PRODUCT_CARD_SLOTS, "meta", classNames)}>{meta}</span>}
        {unavailable && (
          <span {...slot(PRODUCT_CARD_SLOTS, "status", classNames, logoOnly && "kapi-sr-only")} id={statusId}>
            {tx.unavailable}
          </span>
        )}
        {description != null && !logoOnly && (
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

/** Atributos nativos van a la tarjeta. */
export type KapiProductCardSkeletonProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref a la tarjeta. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Una `KapiProductCard` mientras carga: la misma anatomía (la banda del logo arriba, el cuerpo
 * abajo) con el logo, el nombre y la línea de estado en silueta, así la grilla no salta cuando
 * llegan las apps. Es decorativa (`aria-hidden`): la carga la anuncia el contenedor (`aria-busy`).
 */
export function KapiProductCardSkeleton({ className, ref, ...rest }: KapiProductCardSkeletonProps) {
  return (
    <KapiCard {...rest} ref={ref} flush aria-hidden="true" className={productCardClasses({ className })}>
      <div {...slot(PRODUCT_CARD_SLOTS, "media", undefined)}>
        <KapiSkeleton height={64} width="70%" />
      </div>
      <div {...slot(PRODUCT_CARD_SLOTS, "body", undefined)}>
        <KapiSkeleton height={14} width={140} />
        <KapiSkeleton height={12} width={96} />
      </div>
    </KapiCard>
  );
}
