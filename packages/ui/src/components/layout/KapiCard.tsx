import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cardClasses, hasCardHeader } from "./cardLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CARD_SLOTS } from "./cardSlots";
import "./KapiCard.css";

/** Partes de `KapiCard` que acepta `classNames` (`root`, `header`, `title`, `actions`, `body`, `footer`). */
export type KapiCardClassNames = KapiClassNames<"card">;

type DivProps = Omit<HTMLAttributes<HTMLDivElement>, "title">;

type KapiCardSectionProps = DivProps & {
  /** Ref al `<div>` de la sección. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (acá cuenta `body` o `footer`, según la sección). Se suman a las propias. */
  classNames?: KapiCardClassNames | undefined;
};

export type KapiCardHeaderProps = DivProps & {
  /** Ref al `<div>` de la cabecera. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Título a la izquierda de la cabecera. */
  title?: ReactNode;
  /** Acciones a la derecha (botones, badge, link…). */
  actions?: ReactNode;
  /** Clases por parte (acá cuentan `header`, `title` y `actions`). Se suman a las propias. */
  classNames?: KapiCardClassNames | undefined;
};

/** Cabecera de card: título a la izquierda, acciones a la derecha. */
export function KapiCardHeader({
  title,
  actions,
  className,
  classNames,
  children,
  ...rest
}: KapiCardHeaderProps) {
  return (
    <div {...rest} {...slot(CARD_SLOTS, "header", classNames, className)}>
      {title != null && <span {...slot(CARD_SLOTS, "title", classNames)}>{title}</span>}
      {children}
      {actions != null && <span {...slot(CARD_SLOTS, "actions", classNames)}>{actions}</span>}
    </div>
  );
}

/** Cuerpo de card (ocupa el alto restante). */
export function KapiCardBody({ className, classNames, ...rest }: KapiCardSectionProps) {
  return <div {...rest} {...slot(CARD_SLOTS, "body", classNames, className)} />;
}

/** Pie de card, con separador superior y acciones alineadas a la derecha. */
export function KapiCardFooter({ className, classNames, ...rest }: KapiCardSectionProps) {
  return <div {...rest} {...slot(CARD_SLOTS, "footer", classNames, className)} />;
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
  /**
   * Clases por parte (`root`, `header`, `title`, `actions`, `body`, `footer`): `classNames={{ header: "mi-header" }}`.
   * Se suman a las propias, sin reemplazarlas. Cada parte además lleva `data-slot="card-<parte>"`.
   */
  classNames?: KapiCardClassNames | undefined;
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
  classNames,
  children,
  ...rest
}: KapiCardProps) {
  const shortcut = hasCardHeader(title, actions) || footer != null;
  return (
    <div
      {...rest}
      {...slot(CARD_SLOTS, "root", classNames, cardClasses({ flush, responsive, interactive, className }))}
    >
      {hasCardHeader(title, actions) && (
        <KapiCardHeader title={title} actions={actions} classNames={classNames} />
      )}
      {shortcut ? <KapiCardBody classNames={classNames}>{children}</KapiCardBody> : children}
      {footer != null && <KapiCardFooter classNames={classNames}>{footer}</KapiCardFooter>}
    </div>
  );
}
