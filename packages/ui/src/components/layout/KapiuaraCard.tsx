import type { HTMLAttributes, ReactNode } from "react";
import { cardClasses, hasCardHeader } from "./cardLogic";
import "./KapiuaraCard.css";

type DivProps = Omit<HTMLAttributes<HTMLDivElement>, "title">;

export type KapiuaraCardHeaderProps = DivProps & {
  /** Título a la izquierda de la cabecera. */
  title?: ReactNode;
  /** Acciones a la derecha (botones, badge, link…). */
  actions?: ReactNode;
};

/** Cabecera de card: título a la izquierda, acciones a la derecha. */
export function KapiuaraCardHeader({
  title,
  actions,
  className,
  children,
  ...rest
}: KapiuaraCardHeaderProps) {
  return (
    <div className={["kapiuara-panelcard__head", className].filter(Boolean).join(" ")} {...rest}>
      {title != null && <span>{title}</span>}
      {children}
      {actions != null && <span className="kapiuara-panelcard__actions">{actions}</span>}
    </div>
  );
}

/** Cuerpo de card (ocupa el alto restante). */
export function KapiuaraCardBody({ className, ...rest }: DivProps) {
  return <div className={["kapiuara-card__body", className].filter(Boolean).join(" ")} {...rest} />;
}

/** Pie de card, con separador superior y acciones alineadas a la derecha. */
export function KapiuaraCardFooter({ className, ...rest }: DivProps) {
  return <div className={["kapiuara-card__foot", className].filter(Boolean).join(" ")} {...rest} />;
}

export type KapiuaraCardProps = DivProps & {
  /** Atajo: si se pasa, renderiza un `KapiuaraCardHeader`. */
  title?: ReactNode;
  /** Atajo: acciones a la derecha de la cabecera (botones, badge, link…). */
  actions?: ReactNode;
  /** Atajo: si se pasa, renderiza un `KapiuaraCardFooter`. */
  footer?: ReactNode;
  /** Sin padding propio: para contenido a sangre (tablas, listas) con header/footer con su padding. */
  flush?: boolean;
  /**
   * La card es contenedor (`container: kapiuara-card`): bajo 360px de ancho el header apila título y
   * acciones y el pie reparte sus botones. Opt-in porque el contenedor no toma ancho de su contenido
   * (en un flex que la dimensiona por contenido hay que darle ancho). Default `false`.
   */
  responsive?: boolean;
};

/**
 * Card de Suave. Dos formas de uso: props (`title`/`actions`/`footer` + children)
 * o composición con `KapiuaraCardHeader`, `KapiuaraCardBody` y `KapiuaraCardFooter`.
 */
export function KapiuaraCard({
  title,
  actions,
  footer,
  flush = false,
  responsive = false,
  className,
  children,
  ...rest
}: KapiuaraCardProps) {
  const shortcut = hasCardHeader(title, actions) || footer != null;
  return (
    <div className={cardClasses({ flush, responsive, className })} {...rest}>
      {hasCardHeader(title, actions) && <KapiuaraCardHeader title={title} actions={actions} />}
      {shortcut ? <KapiuaraCardBody>{children}</KapiuaraCardBody> : children}
      {footer != null && <KapiuaraCardFooter>{footer}</KapiuaraCardFooter>}
    </div>
  );
}
