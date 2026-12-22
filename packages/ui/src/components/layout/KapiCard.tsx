import type { HTMLAttributes, ReactNode, Ref } from "react";
import {
  cardActionLinkAttrs,
  cardClasses,
  hasCardHeader,
  type KapiCardTone,
  type KapiCardToneMark
} from "./cardLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CARD_SLOTS } from "./cardSlots";
import "./KapiCard.css";

/** Partes de `KapiCard` que acepta `classNames` (`root`, `header`, `title`, `actions`, `body`, `footer`). */
export type KapiCardClassNames = KapiClassNames<"card">;

type DivProps = Omit<HTMLAttributes<HTMLDivElement>, "title">;

export type { KapiCardTone } from "./cardLogic";

/** Nivel de encabezado del título de una card. */
export type KapiCardTitleElement = "h2" | "h3" | "h4" | "h5" | "h6";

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
  /**
   * Nivel de encabezado del título (`"h2"` … `"h6"`), para que entre en el esquema de la página. Sin
   * esto es un `<span>`: el mismo aspecto, sin nivel. El tamaño no cambia con el nivel.
   */
  titleAs?: KapiCardTitleElement | undefined;
  /** Acciones a la derecha (botones, badge, link…). */
  actions?: ReactNode;
  /** Clases por parte (acá cuentan `header`, `title` y `actions`). Se suman a las propias. */
  classNames?: KapiCardClassNames | undefined;
};

/** Cabecera de card: título a la izquierda, acciones a la derecha. */
export function KapiCardHeader({
  title,
  titleAs,
  actions,
  className,
  classNames,
  children,
  ...rest
}: KapiCardHeaderProps) {
  const Titulo = titleAs ?? "span";
  return (
    <div {...rest} {...slot(CARD_SLOTS, "header", classNames, className)}>
      {title != null && <Titulo {...slot(CARD_SLOTS, "title", classNames)}>{title}</Titulo>}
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
  /** Nivel de encabezado del título (`"h2"` … `"h6"`); sin esto es un `<span>`. */
  titleAs?: KapiCardTitleElement | undefined;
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
   * Marcada como la elegida de un grupo (la que está abierta en una cola de revisión): borde y fondo
   * del primario. Sólo el aspecto: el estado lo dice la app con `aria-current` o `aria-pressed`.
   * Con `render={<button type="button" />}` la tarjeta entera se toca.
   */
  selected?: boolean | undefined;
  /**
   * Borde de línea fina alrededor de la card (el color de los separadores), para una card que se
   * apoya sobre otra superficie o que no lleva sombra. `--kapi-card-border` (un valor de `border`)
   * lo cambia desde la app. El relleno se cambia con `--kapi-card-padding`. Default `false`.
   */
  bordered?: boolean | undefined;
  /**
   * La card va DENTRO de otra: queda sin sombra y con un borde de línea fina, así se lee como una
   * subdivisión y no como una capa que flota sobre la de afuera. Dos sombras encimadas se ven como
   * un borde sucio, que es lo que pasa al anidar sin esto. No hace falta sumarle `bordered`: el
   * borde ya viene, y se cambia con `--kapi-card-border` igual que el de aquella. Default `false`.
   */
  nested?: boolean | undefined;
  /**
   * Ocupa el alto que le deja su padre (una `KapiStack fill`, un `KapiTabPanel fill`) y lo pasa a
   * su contenido: el cuerpo queda como columna con alto acotado, así un hijo con `fill` (una
   * `KapiTable`) scrollea adentro de la card en vez de estirar la página. El padre tiene que tener
   * alto. Default `false`.
   */
  fill?: boolean | undefined;
  /**
   * Marca la card con un tono, para una card que dice algo de su estado (una deuda, un trámite
   * rechazado). Cómo se dibuja lo elige `toneMark` (por defecto, un punto de estado). Es sólo el
   * aspecto: el estado también tiene que estar en el contenido (un `KapiBadge`, el texto).
   */
  tone?: KapiCardTone | undefined;
  /**
   * Cómo se marca el `tone` (sin `tone` no hace nada). `"dot"`: la card queda neutra y un punto del
   * color del tono va delante del título (sin título, en la esquina del final). `"outline"`: borde
   * de 1px del color del tono. `"stripe"`: borde suave del tono y filo de acento al inicio (el
   * aspecto anterior a 2.17.0). La marca es decorativa (no la leen los lectores de pantalla): el
   * estado lo dice el contenido, p. ej. un `KapiBadge`.
   * @default "dot"
   */
  toneMark?: KapiCardToneMark | undefined;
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
  titleAs,
  actions,
  footer,
  flush = false,
  responsive = false,
  interactive = false,
  selected = false,
  bordered = false,
  nested = false,
  fill = false,
  tone,
  toneMark,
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
        <KapiCardHeader
          title={title}
          actions={actions}
          classNames={classNames}
          {...(titleAs === undefined ? {} : { titleAs })}
        />
      )}
      {shortcut ? <KapiCardBody classNames={classNames}>{children}</KapiCardBody> : children}
      {footer != null && <KapiCardFooter classNames={classNames}>{footer}</KapiCardFooter>}
    </>
  );
  const propias: SlotProps = {
    ...rest,
    ...slot(
      CARD_SLOTS,
      "root",
      classNames,
      cardClasses({
        flush,
        responsive,
        interactive,
        selected,
        bordered,
        nested,
        fill,
        tone,
        toneMark,
        className
      })
    )
  };
  return renderSlot(render, propias, { ref, children: content }, (props) => <div {...props} />);
}

export type KapiCardActionProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Texto de la acción: es su nombre accesible (el nombre de lo que abre, no toda la card). */
  children: ReactNode;
  /** Destino como enlace real (`<a href>`). Sin `href` ni `render` es un `<button>` (usa `onClick`). */
  href?: string | undefined;
  /** Abre en una pestaña nueva, con `rel="noopener noreferrer"` y aviso para lectores de pantalla. */
  newTab?: boolean | undefined;
  /**
   * El elemento que dibuja la acción: el `<Link>` de tu router (`render={<Link to="/x" />}`). Se le
   * suman las clases y los handlers (primero los suyos); con `render` el `href` se ignora.
   */
  render?: KapiRender | undefined;
  /** Textos fijos (aviso de pestaña nueva; clave compartida `link`). */
  labels?: KapiLabelsOverride<KapiLinkLabels> | undefined;
  /** Ref al elemento accionable (`<a>`, `<button>` o el de `render`). */
  ref?: Ref<HTMLElement> | undefined;
};

/**
 * La acción principal de una `KapiCard`, con el área de clic estirada: su `::after` cubre la card
 * entera, así toda la tarjeta navega o responde, mientras los OTROS controles de adentro (botones,
 * enlaces, campos) quedan por encima y siguen siendo clickeables. Es la forma accesible de una card
 * clickeable con controles: un enlace no puede contener botones. El nombre accesible es sólo su
 * texto. La card con una acción toma sola el cursor, la elevación al hover y el anillo de foco.
 *   <KapiCard title={<KapiCardAction href="/expedientes/412">Expediente 412</KapiCardAction>} actions={…} />
 */
export function KapiCardAction({
  children,
  href,
  newTab = false,
  render,
  labels,
  className,
  ref,
  ...rest
}: KapiCardActionProps) {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  const isLink = href !== undefined || render !== undefined;
  const content = (
    <>
      {children}
      {newTab && (
        <>
          {" "}
          <span className="kapi-sr-only">{link.newTab}</span>
        </>
      )}
    </>
  );
  const propias: SlotProps = {
    ...rest,
    className: joinClasses("kapi-cardaction", className),
    ...(isLink && render === undefined ? { href } : {})
  };
  const fijas: SlotProps = { ...cardActionLinkAttrs(isLink && newTab), ref, children: content };
  return renderSlot(render, propias, fijas, (props) =>
    isLink ? <a {...props} /> : <button type="button" {...props} />
  );
}
