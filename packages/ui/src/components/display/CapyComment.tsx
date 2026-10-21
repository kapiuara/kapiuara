import type { HTMLAttributes, ReactNode, Ref } from "react";
import { formatDate, formatRelativeTime, isoDateTime } from "../../hooks/dateFormat";
import { useCapyLocale } from "../locale/CapyLocaleProvider";
import { joinClasses } from "../rootProps";
import { CapyAvatar } from "./CapyAvatar";
import "./CapyComment.css";

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<article>`. */
export type CapyCommentProps = Omit<HTMLAttributes<HTMLElement>, "children" | "title"> & {
  /** Nombre del autor (también da las iniciales y el color del avatar). */
  author: string;
  /** Foto del autor; sin ella el avatar muestra iniciales. */
  avatarSrc?: string | undefined;
  /** Pisa el avatar (p. ej. un ícono para comentarios del sistema). */
  avatar?: ReactNode;
  /** Fecha del comentario; se muestra relativa ("hace 5 minutos") con la absoluta en el `title`. */
  date?: Date | string | undefined;
  /** Hora de referencia de la fecha relativa (tests y capturas deterministas). Sin valor, el reloj real. */
  now?: Date | undefined;
  /** Texto del comentario. */
  body: ReactNode;
  /** Dato chico junto a la fecha ("editado", "interno"…). */
  meta?: ReactNode;
  /** Acciones bajo el cuerpo (responder, editar, borrar…). */
  actions?: ReactNode;
  /** Respuestas (otros `CapyComment`): se muestran con sangría; la sangría no crece más allá de un nivel. */
  children?: ReactNode;
  /** Ref al `<article>`. */
  ref?: Ref<HTMLElement>;
};

const ABSOLUTE: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };

/** Un comentario de un hilo: avatar, autor, fecha relativa, cuerpo, acciones y respuestas anidadas. */
export const CapyComment = ({
  author,
  avatarSrc,
  avatar,
  date,
  now,
  body,
  meta,
  actions,
  children,
  ref,
  className,
  ...rest
}: CapyCommentProps) => {
  const locale = useCapyLocale() ?? "es";
  const dateTime = date === undefined ? null : isoDateTime(date);
  const hasReplies = children != null && children !== false;
  return (
    <article {...rest} ref={ref} className={joinClasses("capy-comment", className)}>
      <div className="capy-comment__row">
        <span className="capy-comment__avatar">
          {avatar ?? <CapyAvatar name={author} size="sm" {...(avatarSrc ? { src: avatarSrc } : {})} />}
        </span>
        <div className="capy-comment__main">
          <div className="capy-comment__head">
            <span className="capy-comment__author">{author}</span>
            {dateTime !== null && date !== undefined && (
              <time
                className="capy-comment__date"
                dateTime={dateTime}
                title={formatDate(date, locale, ABSOLUTE)}
              >
                {formatRelativeTime(date, now ?? new Date(), locale)}
              </time>
            )}
            {meta != null && meta !== false && <span className="capy-comment__meta">{meta}</span>}
          </div>
          <div className="capy-comment__body">{body}</div>
          {actions != null && actions !== false && <div className="capy-comment__actions">{actions}</div>}
        </div>
      </div>
      {hasReplies && <div className="capy-comment__replies">{children}</div>}
    </article>
  );
};
