import type { HTMLAttributes, ReactNode, Ref } from "react";
import { formatDate, formatRelativeTime, isoDateTime } from "../../hooks/dateFormat";
import { useKapiuaraLocale } from "../locale/KapiuaraLocaleProvider";
import { joinClasses } from "../rootProps";
import { KapiuaraAvatar } from "./KapiuaraAvatar";
import "./KapiuaraComment.css";

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<article>`. */
export type KapiuaraCommentProps = Omit<HTMLAttributes<HTMLElement>, "children" | "title"> & {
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
  /** Respuestas (otros `KapiuaraComment`): se muestran con sangría; la sangría no crece más allá de un nivel. */
  children?: ReactNode;
  /** Ref al `<article>`. */
  ref?: Ref<HTMLElement>;
};

const ABSOLUTE: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };

/** Un comentario de un hilo: avatar, autor, fecha relativa, cuerpo, acciones y respuestas anidadas. */
export const KapiuaraComment = ({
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
}: KapiuaraCommentProps) => {
  const locale = useKapiuaraLocale() ?? "es";
  const dateTime = date === undefined ? null : isoDateTime(date);
  const hasReplies = children != null && children !== false;
  return (
    <article {...rest} ref={ref} className={joinClasses("kapiuara-comment", className)}>
      <div className="kapiuara-comment__row">
        <span className="kapiuara-comment__avatar">
          {avatar ?? <KapiuaraAvatar name={author} size="sm" {...(avatarSrc ? { src: avatarSrc } : {})} />}
        </span>
        <div className="kapiuara-comment__main">
          <div className="kapiuara-comment__head">
            <span className="kapiuara-comment__author">{author}</span>
            {dateTime !== null && date !== undefined && (
              <time
                className="kapiuara-comment__date"
                dateTime={dateTime}
                title={formatDate(date, locale, ABSOLUTE)}
              >
                {formatRelativeTime(date, now ?? new Date(), locale)}
              </time>
            )}
            {meta != null && meta !== false && <span className="kapiuara-comment__meta">{meta}</span>}
          </div>
          <div className="kapiuara-comment__body">{body}</div>
          {actions != null && actions !== false && <div className="kapiuara-comment__actions">{actions}</div>}
        </div>
      </div>
      {hasReplies && <div className="kapiuara-comment__replies">{children}</div>}
    </article>
  );
};
