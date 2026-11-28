import type { HTMLAttributes, LiHTMLAttributes, MouseEvent as ReactMouseEvent, ReactNode, Ref } from "react";
import { File, FileCode, FileImage, FileText, type LucideIcon } from "lucide-react";
import { formatFileSize, type KapiFileKind } from "../../hooks/downloadLogic";
import { formatDate, isoDateTime } from "../../hooks/dateFormat";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import { fileItemKind, fileMetaParts } from "./fileItemLogic";
import "./KapiFileItem.css";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { FILE_ITEM_SLOTS } from "./fileItemSlots";

/** Partes de `KapiFileItem` que acepta `classNames` (`root`, `icon`, `body`, `name`, `meta`, `status`, `actions`). */
export type KapiFileItemClassNames = KapiClassNames<"fileItem">;

const KIND_ICON: Record<KapiFileKind, LucideIcon> = {
  pdf: FileText,
  image: FileImage,
  text: FileCode,
  other: File
};

/** Atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<li>`. */
export type KapiFileItemProps = Omit<LiHTMLAttributes<HTMLLIElement>, "children" | "type" | "value"> & {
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
  /** Estado a la derecha del nombre (un `KapiBadge`: "Verificado", "En revisión"…). */
  status?: ReactNode;
  /** Acciones al final de la fila (botones de ver, descargar, quitar…). */
  actions?: ReactNode;
  /** Con `onOpen` el nombre es un botón (abrir la vista previa); sin él, texto. */
  onOpen?: ((event: ReactMouseEvent<HTMLButtonElement>) => void) | undefined;
  /** Ref al `<li>`. */
  ref?: Ref<HTMLLIElement> | undefined;
  /** Clases por parte (`root`, `icon`, `body`, `name`, `meta`, `status`, `actions`). Se suman a las propias. */
  classNames?: KapiFileItemClassNames | undefined;
};

/**
 * Una fila de adjunto: ícono según el tipo, nombre, metadatos (detalles · tamaño · fecha), estado y
 * acciones. Es un `<li>`: va dentro de `KapiFileList`. Contenido por props, sin lógica de negocio.
 */
export const KapiFileItem = ({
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
  classNames,
  ...rest
}: KapiFileItemProps) => {
  const locale = useKapiFormatLocale();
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
    <li {...rest} ref={ref} {...slot(FILE_ITEM_SLOTS, "root", classNames, className)}>
      <span {...slot(FILE_ITEM_SLOTS, "icon", classNames, `kapi-file__icon--${kind}`)} aria-hidden="true">
        {icon ?? <KindIcon size={18} strokeWidth={1.9} />}
      </span>
      <span {...slot(FILE_ITEM_SLOTS, "body", classNames)}>
        {onOpen ? (
          <button
            type="button"
            {...slot(FILE_ITEM_SLOTS, "name", classNames, "kapi-file__name--btn")}
            title={name}
            onClick={onOpen}
          >
            {name}
          </button>
        ) : (
          <span {...slot(FILE_ITEM_SLOTS, "name", classNames)} title={name}>
            {name}
          </span>
        )}
        {meta.length > 0 && (
          <span {...slot(FILE_ITEM_SLOTS, "meta", classNames)}>
            {meta.map((part, i) => (
              <span key={i} className="kapi-file__part">
                {i > 0 && (
                  <span className="kapi-file__sep" aria-hidden="true">
                    {" · "}
                  </span>
                )}
                {part}
              </span>
            ))}
          </span>
        )}
      </span>
      {status != null && status !== false && (
        <span {...slot(FILE_ITEM_SLOTS, "status", classNames)}>{status}</span>
      )}
      {actions != null && actions !== false && (
        <span {...slot(FILE_ITEM_SLOTS, "actions", classNames)}>{actions}</span>
      )}
    </li>
  );
};

/** Atributos nativos (`className`, `style`, `id`, `aria-label`…) van al `<ul>`. */
export type KapiFileListProps = HTMLAttributes<HTMLUListElement> & {
  /** Filas de la lista (`KapiFileItem`). */
  children?: ReactNode;
  /** Ref al `<ul>`. */
  ref?: Ref<HTMLUListElement> | undefined;
};

/** Lista de adjuntos (`<ul>` sin viñetas, filas separadas por una línea). */
export const KapiFileList = ({ className, ref, ...rest }: KapiFileListProps) => (
  <ul {...rest} ref={ref} className={joinClasses("kapi-filelist", className)} />
);
