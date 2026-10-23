import type { HTMLAttributes, LiHTMLAttributes, MouseEvent as ReactMouseEvent, ReactNode, Ref } from "react";
import { File, FileCode, FileImage, FileText, type LucideIcon } from "lucide-react";
import { formatFileSize, type KapiuaraFileKind } from "../../hooks/downloadLogic";
import { formatDate, isoDateTime } from "../../hooks/dateFormat";
import { useKapiuaraLocale } from "../locale/KapiuaraLocaleProvider";
import { joinClasses } from "../rootProps";
import { fileItemKind, fileMetaParts } from "./fileItemLogic";
import "./KapiuaraFileItem.css";

const KIND_ICON: Record<KapiuaraFileKind, LucideIcon> = {
  pdf: FileText,
  image: FileImage,
  text: FileCode,
  other: File
};

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<li>`. */
export type KapiuaraFileItemProps = Omit<LiHTMLAttributes<HTMLLIElement>, "children" | "type" | "value"> & {
  /** Nombre del archivo (se recorta con "…" y queda completo en el `title`). */
  name: string;
  /** MIME del archivo; elige el ícono. Sin él (o genérico) se deduce de la extensión de `name`. */
  mimeType?: string | undefined;
  /** Tamaño en bytes; se muestra legible ("1,5 KB") en la línea de metadatos. */
  size?: number | undefined;
  /** Fecha del archivo (subida, modificación); se muestra absoluta ("12 mar 2026") en un `<time>`. */
  date?: Date | string | undefined;
  /** Otros datos de la línea de metadatos, antes del tamaño y la fecha ("Constancia", "Ana Pérez"). */
  details?: ReadonlyArray<ReactNode> | undefined;
  /** Pisa el ícono del tipo de archivo (p. ej. un escudo para un archivo bloqueado). Siempre decorativo. */
  icon?: ReactNode;
  /** Estado a la derecha del nombre (un `KapiuaraBadge`: "Verificado", "En revisión"…). */
  status?: ReactNode;
  /** Acciones al final de la fila (botones de ver, descargar, quitar…). */
  actions?: ReactNode;
  /** Con `onOpen` el nombre es un botón (abrir la vista previa); sin él, texto. */
  onOpen?: ((event: ReactMouseEvent<HTMLButtonElement>) => void) | undefined;
  /** Ref al `<li>`. */
  ref?: Ref<HTMLLIElement>;
};

/**
 * Una fila de adjunto: ícono según el tipo, nombre, metadatos (detalles · tamaño · fecha), estado y
 * acciones. Es un `<li>`: va dentro de `KapiuaraFileList`. Contenido por props, sin lógica de negocio.
 */
export const KapiuaraFileItem = ({
  name,
  mimeType,
  size,
  date,
  details,
  icon,
  status,
  actions,
  onOpen,
  ref,
  className,
  ...rest
}: KapiuaraFileItemProps) => {
  const locale = useKapiuaraLocale() ?? "es";
  const kind = fileItemKind(mimeType, name);
  const KindIcon = KIND_ICON[kind];
  const dateTime = date === undefined ? null : isoDateTime(date);
  const dateNode =
    dateTime === null || date === undefined ? null : (
      <time key="date" dateTime={dateTime}>
        {formatDate(date, locale)}
      </time>
    );
  const meta = fileMetaParts(details, size === undefined ? "" : formatFileSize(size, locale), dateNode);

  return (
    <li {...rest} ref={ref} className={joinClasses("kapiuara-file", className)}>
      <span className={`kapiuara-file__icon kapiuara-file__icon--${kind}`} aria-hidden="true">
        {icon ?? <KindIcon size={18} strokeWidth={1.9} />}
      </span>
      <span className="kapiuara-file__body">
        {onOpen ? (
          <button
            type="button"
            className="kapiuara-file__name kapiuara-file__name--btn"
            title={name}
            onClick={onOpen}
          >
            {name}
          </button>
        ) : (
          <span className="kapiuara-file__name" title={name}>
            {name}
          </span>
        )}
        {meta.length > 0 && (
          <span className="kapiuara-file__meta">
            {meta.map((part, i) => (
              <span key={i} className="kapiuara-file__part">
                {i > 0 && (
                  <span className="kapiuara-file__sep" aria-hidden="true">
                    {" · "}
                  </span>
                )}
                {part}
              </span>
            ))}
          </span>
        )}
      </span>
      {status != null && status !== false && <span className="kapiuara-file__status">{status}</span>}
      {actions != null && actions !== false && <span className="kapiuara-file__actions">{actions}</span>}
    </li>
  );
};

/** Atributos nativos (`className`, `style`, `id`, `aria-label`…) van al `<ul>`. */
export type KapiuaraFileListProps = HTMLAttributes<HTMLUListElement> & {
  /** Filas de la lista (`KapiuaraFileItem`). */
  children?: ReactNode;
  /** Ref al `<ul>`. */
  ref?: Ref<HTMLUListElement>;
};

/** Lista de adjuntos (`<ul>` sin viñetas, filas separadas por una línea). */
export const KapiuaraFileList = ({ className, ref, ...rest }: KapiuaraFileListProps) => (
  <ul {...rest} ref={ref} className={joinClasses("kapiuara-filelist", className)} />
);
