import type { KeyboardEvent, ReactNode } from "react";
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
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useToneLook } from "../../hooks/useToneFamilies";

/** `className`/`style`/`id` van al enlace o al botón de la card. */
type CommonProps = KapiRootProps & {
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
  style,
  id,
  ref,
  labels
}: KapiAccessCardProps) => {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  // Un callback ref sirve para los dos elementos posibles (`<a>` o `<div role="button">`).
  const rootRef = useMergedRefs<HTMLElement>(ref);
  // Una familia sin registrar vuelve `undefined` y la card cae en su primario, no sin color.
  const look = useToneLook("KapiAccessCard", tone);
  const classes = accessCardClasses({ tone: look.tone, className });
  /* La clase `--family` sola no pinta nada: los colores llegan por los slots locales. Van en los
     DOS elementos posibles (`<a>` y `<div role="button">`), que es por donde se escapó la primera
     versión: la clase estaba y la card quedaba sin color. */
  const rootStyle = look.style ? { ...look.style, ...style } : style;
  const body = (
    <>
      <span className="kapi-accesscard__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="kapi-accesscard__txt">
        <span className="kapi-accesscard__title">{title}</span>
        {description !== undefined && <span className="kapi-accesscard__desc">{description}</span>}
      </span>
      {accessCardAffordance(external) === "external" ? (
        <ExternalLink className="kapi-accesscard__go kapi-accesscard__go--ext" size={16} aria-hidden="true" />
      ) : (
        <ChevronRight className="kapi-accesscard__go kapi-flip-rtl" size={16} aria-hidden="true" />
      )}
    </>
  );

  if (href !== undefined) {
    return (
      <a
        ref={rootRef}
        className={classes}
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
    if (isActivationKey(e.key)) {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      ref={rootRef}
      className={classes}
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
