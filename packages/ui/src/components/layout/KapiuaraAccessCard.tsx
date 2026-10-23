import type { KeyboardEvent, ReactNode } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import {
  accessCardAffordance,
  accessCardClasses,
  isActivationKey,
  linkAttrs,
  type KapiuaraAccessCardTone
} from "./accessCardLogic";
import "./KapiuaraAccessCard.css";
import type { KapiuaraRootProps } from "../rootProps";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiuaraLinkLabels } from "../locale/linkLabels";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

/** `className`/`style`/`id` van al enlace o al botón de la card. */
type CommonProps = KapiuaraRootProps & {
  /** Ícono (lucide-react) dentro del recuadro de color. */
  icon: ReactNode;
  /** Rol semántico que define el color del recuadro del ícono. */
  tone?: KapiuaraAccessCardTone;
  /** Título de la card (nombre del sistema o sección). */
  title: ReactNode;
  /** Texto secundario bajo el título. */
  description?: ReactNode;
  /** Abre otro sistema / otra pestaña: cambia el chevron por el ícono de enlace externo. */
  external?: boolean;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: KapiuaraLabelsOverride<KapiuaraLinkLabels> | undefined;
};

export type KapiuaraAccessCardProps = CommonProps &
  (
    | {
        /** Destino como enlace real (`<a>`). */
        href: string;
        /** Abrir en pestaña nueva. */
        newTab?: boolean;
        onClick?: never;
      }
    | {
        href?: never;
        newTab?: never;
        /** Destino con lógica previa: se dibuja como `role="button"`. */
        onClick: () => void;
      }
  );

/**
 * Card de acceso directo: ícono + título + bajada y, a la derecha, un indicador de destino
 * (chevron = navega dentro de la app, flecha ↗ = abre otro sistema). Con `href` es un enlace
 * real; con `onClick`, un botón accesible por teclado (Enter / Espacio).
 */
export const KapiuaraAccessCard = ({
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
  labels
}: KapiuaraAccessCardProps) => {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  const classes = accessCardClasses({ tone, className });
  const body = (
    <>
      <span className="kapiuara-accesscard__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="kapiuara-accesscard__txt">
        <span className="kapiuara-accesscard__title">{title}</span>
        {description !== undefined && <span className="kapiuara-accesscard__desc">{description}</span>}
      </span>
      {accessCardAffordance(external) === "external" ? (
        <ExternalLink
          className="kapiuara-accesscard__go kapiuara-accesscard__go--ext"
          size={16}
          aria-hidden="true"
        />
      ) : (
        <ChevronRight className="kapiuara-accesscard__go" size={16} aria-hidden="true" />
      )}
    </>
  );

  if (href !== undefined) {
    return (
      <a className={classes} style={style} id={id} href={href} {...linkAttrs({ external, newTab })}>
        {body}
        {newTab && <span className="kapiuara-accesscard__sr"> {link.newTab}</span>}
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
      className={classes}
      style={style}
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
