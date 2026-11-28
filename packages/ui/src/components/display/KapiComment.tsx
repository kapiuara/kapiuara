import type { HTMLAttributes, ReactNode, Ref } from "react";
import { formatDate, formatRelativeTime, isoDateTime } from "../../hooks/dateFormat";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";
import { KapiAvatar } from "./KapiAvatar";
import "./KapiComment.css";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { COMMENT_SLOTS } from "./commentSlots";

/** Partes de `KapiComment` que acepta `classNames` (`root`, `row`, `avatar`, `main`, `head`, `author`, `date`, `meta`, `body`, `actions`, `replies`). */
export type KapiCommentClassNames = KapiClassNames<"comment">;

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<article>`. */
export type KapiCommentProps = Omit<HTMLAttributes<HTMLElement>, "children" | "title"> & {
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
  /** Respuestas (otros `KapiComment`): se muestran con sangría; la sangría no crece más allá de un nivel. */
  children?: ReactNode;
  /** Ref al `<article>`. */
  ref?: Ref<HTMLElement> | undefined;
  /** Clases por parte (`root`, `row`, `avatar`, `main`, `head`, `author`, `date`, `meta`, `body`, `actions`, `replies`). Se suman a las propias. */
  classNames?: KapiCommentClassNames | undefined;
};

const ABSOLUTE: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };

/** Un comentario de un hilo: avatar, autor, fecha relativa, cuerpo, acciones y respuestas anidadas. */
export const KapiComment = ({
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
  classNames,
  ...rest
}: KapiCommentProps) => {
  const locale = useKapiFormatLocale();
  const dateTime = date === undefined ? null : isoDateTime(date);
  const hasReplies = children != null && children !== false;
  return (
    <article {...rest} ref={ref} {...slot(COMMENT_SLOTS, "root", classNames, className)}>
      <div {...slot(COMMENT_SLOTS, "row", classNames)}>
        <span {...slot(COMMENT_SLOTS, "avatar", classNames)}>
          {avatar ?? <KapiAvatar name={author} size="sm" {...(avatarSrc ? { src: avatarSrc } : {})} />}
        </span>
        <div {...slot(COMMENT_SLOTS, "main", classNames)}>
          <div {...slot(COMMENT_SLOTS, "head", classNames)}>
            <span {...slot(COMMENT_SLOTS, "author", classNames)}>{author}</span>
            {dateTime !== null && date !== undefined && (
              <time
                {...slot(COMMENT_SLOTS, "date", classNames)}
                dateTime={dateTime}
                title={formatDate(date, locale, ABSOLUTE)}
              >
                {formatRelativeTime(date, now ?? new Date(), locale)}
              </time>
            )}
            {meta != null && meta !== false && (
              <span {...slot(COMMENT_SLOTS, "meta", classNames)}>{meta}</span>
            )}
          </div>
          <div {...slot(COMMENT_SLOTS, "body", classNames)}>{body}</div>
          {actions != null && actions !== false && (
            <div {...slot(COMMENT_SLOTS, "actions", classNames)}>{actions}</div>
          )}
        </div>
      </div>
      {hasReplies && <div {...slot(COMMENT_SLOTS, "replies", classNames)}>{children}</div>}
    </article>
  );
};
