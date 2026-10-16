import type { KeyboardEvent, ReactNode } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import {
  accessCardAffordance,
  accessCardClasses,
  isActivationKey,
  linkAttrs,
  type AccessCardTone
} from "./accessCardLogic";
import "./CapyAccessCard.css";

type CommonProps = {
  /** Ícono (lucide-react) dentro del recuadro de color. */
  icon: ReactNode;
  tone?: AccessCardTone;
  title: ReactNode;
  description?: ReactNode;
  /** Abre otro sistema / otra pestaña: cambia el chevron por el ícono de enlace externo. */
  external?: boolean;
  className?: string;
};

export type CapyAccessCardProps = CommonProps &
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
export const CapyAccessCard = ({
  icon,
  tone,
  title,
  description,
  external = false,
  href,
  newTab,
  onClick,
  className
}: CapyAccessCardProps) => {
  const classes = accessCardClasses({ tone, className });
  const body = (
    <>
      <span className="capy-accesscard__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="capy-accesscard__txt">
        <span className="capy-accesscard__title">{title}</span>
        {description !== undefined && <span className="capy-accesscard__desc">{description}</span>}
      </span>
      {accessCardAffordance(external) === "external" ? (
        <ExternalLink className="capy-accesscard__go capy-accesscard__go--ext" size={16} aria-hidden="true" />
      ) : (
        <ChevronRight className="capy-accesscard__go" size={16} aria-hidden="true" />
      )}
    </>
  );

  if (href !== undefined) {
    return (
      <a className={classes} href={href} {...linkAttrs({ external, newTab })}>
        {body}
        {newTab && <span className="capy-accesscard__sr"> (se abre en una pestaña nueva)</span>}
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
    <div className={classes} role="button" tabIndex={0} onClick={onClick} onKeyDown={onKeyDown}>
      {body}
    </div>
  );
};

export default CapyAccessCard;
