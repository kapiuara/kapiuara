import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import {
  accessCardAffordance,
  accessCardClasses,
  isActivationKey,
  linkAttrs,
  type KapiAccessCardTone
} from "./accessCardLogic";
import "./KapiAccessCard.css";
import type { KapiRootProps } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { ACCESS_CARD_SLOTS } from "./accessCardSlots";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useToneLook } from "../../hooks/useToneFamilies";

/** Partes de `KapiAccessCard` que acepta `classNames` (`root`, `icon`, `text`, `title`, `description`, `affordance`). */
export type KapiAccessCardClassNames = KapiClassNames<"accessCard">;

/**
 * `className`/`style`/`id` y el resto de los atributos nativos (`aria-label`, `aria-describedby`,
 * `data-*`, handlers) van al enlace o al botón de la card. El rol, el `tabIndex` y la activación por
 * teclado de la forma botón no se pisan; el `onKeyDown` propio corre primero y, si hace
 * `preventDefault`, la card no se activa.
 */
type CommonProps = KapiRootProps &
  Omit<HTMLAttributes<HTMLElement>, "title" | "onClick" | "children" | "className" | "style" | "id"> & {
    /** Ícono (lucide-react) dentro del recuadro de color. */
    icon: ReactNode;
    /**
     * Rol semántico que define el color del recuadro del ícono, o una familia propia de la app
     * (`toneFamilies`): es lo que deja que la card de cada sistema lleve SU color de marca.
     * @default "primary"
     */
    tone?: KapiAccessCardTone | undefined;
    /** Título de la card (nombre del sistema o sección). */
    title: ReactNode;
    /** Texto secundario bajo el título. */
    description?: ReactNode;
    /** Abre otro sistema / otra pestaña: cambia el chevron por el ícono de enlace externo. */
    external?: boolean | undefined;
    /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
    labels?: KapiLabelsOverride<KapiLinkLabels> | undefined;
    /**
     * Clases por parte (`root`, `icon`, `text`, `title`, `description`, `affordance`):
     * `classNames={{ icon: "mi-recuadro" }}`. Se suman a las propias, sin reemplazarlas. Cada parte
     * además lleva `data-slot="accessCard-<parte>"`.
     */
    classNames?: KapiAccessCardClassNames | undefined;
  };

export type KapiAccessCardProps = CommonProps &
  (
    | {
        /** Destino como enlace real (`<a>`). */
        href: string;
        /** Abrir en pestaña nueva. */
        newTab?: boolean | undefined;
        onClick?: never | undefined;
      }
    | {
        href?: never | undefined;
        newTab?: never | undefined;
        /** Destino con lógica previa: se dibuja como `role="button"`. */
        onClick: () => void;
      }
  );

/**
 * Card de acceso directo: ícono + título + bajada y, a la derecha, un indicador de destino
 * (chevron = navega dentro de la app, flecha ↗ = abre otro sistema). Con `href` es un enlace
 * real; con `onClick`, un botón accesible por teclado (Enter / Espacio).
 */
export const KapiAccessCard = ({
  icon,
  tone,
  title,
  description,
  external = false,
  href,
  newTab,
  onClick,
  className,
  classNames,
  style,
  id,
  ref,
  labels,
  onKeyDown: ownKeyDown,
  ...rest
}: KapiAccessCardProps) => {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  // Un callback ref sirve para los dos elementos posibles (`<a>` o `<div role="button">`).
  const rootRef = useMergedRefs<HTMLElement>(ref);
  // Una familia sin registrar vuelve `undefined` y la card cae en su primario, no sin color.
  const look = useToneLook("KapiAccessCard", tone);
  const rootSlot = slot(
    ACCESS_CARD_SLOTS,
    "root",
    classNames,
    accessCardClasses({ tone: look.tone, className })
  );
  /* La clase `--family` sola no pinta nada: los colores llegan por los slots locales. Van en los
     DOS elementos posibles (`<a>` y `<div role="button">`), que es por donde se escapó la primera
     versión: la clase estaba y la card quedaba sin color. */
  const rootStyle = look.style ? { ...look.style, ...style } : style;
  const body = (
    <>
      <span {...slot(ACCESS_CARD_SLOTS, "icon", classNames)} aria-hidden="true">
        {icon}
      </span>
      <span {...slot(ACCESS_CARD_SLOTS, "text", classNames)}>
        <span {...slot(ACCESS_CARD_SLOTS, "title", classNames)}>{title}</span>
        {description !== undefined && (
          <span {...slot(ACCESS_CARD_SLOTS, "description", classNames)}>{description}</span>
        )}
      </span>
      {accessCardAffordance(external) === "external" ? (
        <ExternalLink
          {...slot(ACCESS_CARD_SLOTS, "affordance", classNames, "kapi-accesscard__go--ext")}
          size={16}
          aria-hidden="true"
        />
      ) : (
        <ChevronRight
          {...slot(ACCESS_CARD_SLOTS, "affordance", classNames, "kapi-flip-rtl")}
          size={16}
          aria-hidden="true"
        />
      )}
    </>
  );

  if (href !== undefined) {
    return (
      <a
        {...rest}
        onKeyDown={ownKeyDown}
        ref={rootRef}
        {...rootSlot}
        style={rootStyle}
        id={id}
        href={href}
        {...linkAttrs({ external, newTab })}
      >
        {body}
        {newTab && <span className="kapi-accesscard__sr"> {link.newTab}</span>}
      </a>
    );
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    ownKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (isActivationKey(e.key)) {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      {...rest}
      ref={rootRef}
      {...rootSlot}
      style={rootStyle}
      id={id}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      {body}
    </div>
  );
};
