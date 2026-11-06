import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cardClasses, hasCardHeader } from "./cardLogic";
import "./KapiCard.css";

type DivProps = Omit<HTMLAttributes<HTMLDivElement>, "title">;

type KapiCardSectionProps = DivProps & {
  /** Ref al `<div>` de la sección. */
  ref?: Ref<HTMLDivElement> | undefined;
};

export type KapiCardHeaderProps = DivProps & {
  /** Ref al `<div>` de la cabecera. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Título a la izquierda de la cabecera. */
  title?: ReactNode;
  /** Acciones a la derecha (botones, badge, link…). */
  actions?: ReactNode;
};

/** Cabecera de card: título a la izquierda, acciones a la derecha. */
export function KapiCardHeader({ title, actions, className, children, ...rest }: KapiCardHeaderProps) {
  return (
    <div className={["kapi-panelcard__head", className].filter(Boolean).join(" ")} {...rest}>
      {title != null && <span>{title}</span>}
      {children}
      {actions != null && <span className="kapi-panelcard__actions">{actions}</span>}
    </div>
  );
}

/** Cuerpo de card (ocupa el alto restante). */
export function KapiCardBody({ className, ...rest }: KapiCardSectionProps) {
  return <div className={["kapi-card__body", className].filter(Boolean).join(" ")} {...rest} />;
}

/** Pie de card, con separador superior y acciones alineadas a la derecha. */
export function KapiCardFooter({ className, ...rest }: KapiCardSectionProps) {
  return <div className={["kapi-card__foot", className].filter(Boolean).join(" ")} {...rest} />;
}

export type KapiCardProps = DivProps & {
  /** Ref al `<div>` raíz de la tarjeta. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Atajo: si se pasa, renderiza un `KapiCardHeader`. */
  title?: ReactNode;
  /** Atajo: acciones a la derecha de la cabecera (botones, badge, link…). */
  actions?: ReactNode;
  /** Atajo: si se pasa, renderiza un `KapiCardFooter`. */
  footer?: ReactNode;
  /** Sin padding propio: para contenido a sangre (tablas, listas) con header/footer con su padding. */
  flush?: boolean | undefined;
  /**
   * La card es contenedor (`container: kapi-card`): bajo 360px de ancho el header apila título y
   * acciones y el pie reparte sus botones. Opt-in porque el contenedor no toma ancho de su contenido
   * (en un flex que la dimensiona por contenido hay que darle ancho). Default `false`.
   */
  responsive?: boolean | undefined;
  /**
   * La card responde al puntero: cursor, hover-lift y anillo de foco. Es sólo presentación —
   * el destino lo pone el consumidor (`onClick` con `role`/`tabIndex`, o un enlace adentro).
   * Default `false`: una card de panel estática no se mueve. Sin movimiento, el lift se apaga.
   */
  interactive?: boolean | undefined;
};

/**
 * Card. Dos formas de uso: props (`title`/`actions`/`footer` + children)
 * o composición con `KapiCardHeader`, `KapiCardBody` y `KapiCardFooter`.
 */
export function KapiCard({
  title,
  actions,
  footer,
  flush = false,
  responsive = false,
  interactive = false,
  className,
  children,
  ...rest
}: KapiCardProps) {
  const shortcut = hasCardHeader(title, actions) || footer != null;
  return (
    <div className={cardClasses({ flush, responsive, interactive, className })} {...rest}>
      {hasCardHeader(title, actions) && <KapiCardHeader title={title} actions={actions} />}
      {shortcut ? <KapiCardBody>{children}</KapiCardBody> : children}
      {footer != null && <KapiCardFooter>{footer}</KapiCardFooter>}
    </div>
  );
}
