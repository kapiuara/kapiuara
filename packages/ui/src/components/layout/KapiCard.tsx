import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cardClasses, hasCardHeader } from "./cardLogic";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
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
  /** Ref al `<div>` raíz de la tarjeta (con `render`, al elemento que se dibuja). */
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
   * el destino lo pone el consumidor (`onClick` con `role`/`tabIndex`, un enlace adentro, o la card
   * entera como enlace con `render`). Default `false`: una card de panel estática no se mueve. Sin
   * movimiento, el lift se apaga. Una card dibujada como enlace (`<a href>`) lo toma sola.
   */
  interactive?: boolean | undefined;
  /**
   * Dibuja OTRO elemento con las clases y el contenido de la card, como en `KapiButton`: un enlace
   * (`<a href>`), el `<Link>` del router, un `<article>` o un `<section>`. Se le suman `className`,
   * `style`, los handlers (primero los del elemento) y el resto del passthrough; los hijos son los de
   * la card. Una card enlace no lleva controles adentro (un enlace no puede contener otro).
   *   <KapiCard title="Expediente 412" render={<Link to="/expedientes/412" />}>…</KapiCard>
   */
  render?: KapiRender | undefined;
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
  render,
  ref,
  ...rest
}: KapiCardProps) {
  const shortcut = hasCardHeader(title, actions) || footer != null;
  const content = (
    <>
      {hasCardHeader(title, actions) && (
        <KapiCardHeader title={title} actions={actions} classNames={classNames} />
      )}
      {shortcut ? <KapiCardBody classNames={classNames}>{children}</KapiCardBody> : children}
      {footer != null && <KapiCardFooter classNames={classNames}>{footer}</KapiCardFooter>}
    </>
  );
  const propias: SlotProps = {
    ...rest,
    ...slot(CARD_SLOTS, "root", classNames, cardClasses({ flush, responsive, interactive, className }))
  };
  return renderSlot(render, propias, { ref, children: content }, (props) => <div {...props} />);
}
