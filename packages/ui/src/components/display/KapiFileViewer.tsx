import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { resolveHeight, type KapiHeight } from "../scaleLogic";
import { Download, ExternalLink, FileText } from "lucide-react";
import { fileKind, fileNameFromUrl, isSafeFileUrl, type KapiFileKind } from "../../hooks/downloadLogic";
import { useObjectUrl } from "../../hooks/useObjectUrl";
import { useLabels } from "../locale/KapiLocaleProvider";
import { buttonClasses } from "../inputs/KapiButton";
import "./KapiFileViewer.css";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { FILE_VIEWER_SLOTS } from "./fileViewerSlots";

/** Partes de `KapiFileViewer` que acepta `classNames` (`root`, `bar`, `name`, `actions`, `body`, `frame`, `image`, `fallback`, `fallbackIcon`, `fallbackName`, `fallbackText`). */
export type KapiFileViewerClassNames = KapiClassNames<"fileViewer">;

export type KapiFileViewerProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "title"> & {
  /**
   * Archivo a mostrar: una URL o un Blob (p. ej. la respuesta de una API). Solo URLs relativas,
   * `http(s):`, `blob:` o `data:` de imagen/PDF. El PDF va en un `<object>` sin sandbox: si una URL
   * del mismo origen devuelve HTML (un archivo subido por usuarios con un Content-Type errado), ese
   * HTML corre en el origen de la app. Para contenido no confiable, pasa un Blob con su `type`.
   */
  src: string | Blob;
  /** Nombre del archivo: se muestra en la barra y es el nombre de la descarga. Sin él, sale del `File` o de la URL. */
  fileName?: string | undefined;
  /** Tipo MIME. Sin él, se infiere del tipo del Blob o de la extensión del nombre/URL. */
  type?: string | undefined;
  /** Nombre accesible del visor (alt de la imagen, título del documento). Sin él, usa el nombre del archivo. */
  title?: string | undefined;
  /**
   * Alto del área del documento: un nombre de uso (`"panel"` dentro de una tarjeta, `"viewer"`, el de
   * siempre) o un largo CSS, en desuso. Las imágenes lo usan como alto máximo.
   * @default "viewer"
   */
  height?: KapiHeight | undefined;
  /**
   * Ofrece descargar el archivo (en la barra y en el aviso cuando no se puede mostrar). Con una URL de
   * otro origen el navegador ignora el nombre de `download` (y puede abrirla en vez de descargarla).
   */
  downloadable?: boolean | undefined;
  /** Muestra la barra superior con el nombre y las acciones. */
  toolbar?: boolean | undefined;
  /** Textos fijos (clave `fileViewer`). */
  labels?: KapiLabelsOverride<KapiFileViewerLabels> | undefined;
  /** Ref al contenedor raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `bar`, `name`, `actions`, `body`, `frame`, `image`, `fallback`, `fallbackIcon`, `fallbackName`, `fallbackText`). Se suman a las propias. */
  classNames?: KapiFileViewerClassNames | undefined;
};

export type KapiFileViewerLabels = {
  /** Botón de descarga. */
  download: string;
  /** Enlace que abre la URL en otra pestaña. */
  openNewTab: string;
  /** Aviso cuando el navegador no puede mostrar el archivo. */
  unsupported: string;
  /** Nombre del visor cuando no hay `title` ni nombre de archivo. */
  file: string;
};

export const DEFAULT_FILE_VIEWER_LABELS: KapiFileViewerLabels = {
  download: "Descargar",
  openNewTab: "Abrir en otra pestaña",
  unsupported: "No se puede mostrar este archivo aquí.",
  file: "Archivo"
};

/** Nombre del archivo: prop, `File.name` o último segmento de la URL. */
const resolveName = (src: string | Blob, fileName: string | undefined): string | null => {
  if (fileName) return fileName;
  if (typeof src === "string") return fileNameFromUrl(src);
  return typeof File !== "undefined" && src instanceof File && src.name ? src.name : null;
};

/** Tipo de visualización: MIME explícito > tipo del Blob > extensión del nombre o de la URL. */
const resolveKind = (src: string | Blob, type: string | undefined, name: string | null): KapiFileKind => {
  const mime = type || (typeof src === "string" ? "" : src.type);
  if (mime) {
    const kind = fileKind(mime);
    // Un MIME genérico (application/octet-stream) no decide: se prueba con la extensión.
    if (kind !== "other" || !name) return kind;
    return /^application\/octet-stream/i.test(mime) ? fileKind(name) : kind;
  }
  return fileKind(name ?? (typeof src === "string" ? src : ""));
};

/**
 * Visor de archivos: PDF (`<object>`, con aviso y descarga si el navegador no tiene visor, p. ej. en
 * móviles), imágenes, texto plano y, para el resto, una tarjeta con el nombre y la descarga.
 * Acepta una URL o un Blob (se crea y revoca su URL temporal).
 */
export function KapiFileViewer({
  src,
  fileName,
  type,
  title,
  height,
  downloadable = true,
  toolbar = true,
  labels,
  className,
  classNames,
  style,
  ref,
  ...rest
}: KapiFileViewerProps) {
  const tx = useLabels("fileViewer", DEFAULT_FILE_VIEWER_LABELS, labels);
  const blobUrl = useObjectUrl(typeof src === "string" ? null : src);
  // Una URL con un esquema no permitido (`javascript:`…) no llega a ningún href ni src.
  const unsafe = typeof src === "string" && !isSafeFileUrl(src);
  const url = typeof src === "string" ? (unsafe ? null : src) : blobUrl;
  const name = resolveName(src, fileName);
  const kind = resolveKind(src, type, name);
  const label = title ?? name ?? tx.file;
  const rootStyle = (height ? { ...style, "--kapi-file-viewer-h": resolveHeight(height) } : style) as
    CSSProperties | undefined;

  const downloadLink = (extra?: string): ReactNode =>
    downloadable && url ? (
      <a className={buttonClasses({ size: "sm", className: extra })} href={url} download={name ?? ""}>
        <Download size={15} aria-hidden />
        {tx.download}
      </a>
    ) : null;

  const unsupported = (
    <div {...slot(FILE_VIEWER_SLOTS, "fallback", classNames)}>
      <FileText
        size={32}
        strokeWidth={1.6}
        {...slot(FILE_VIEWER_SLOTS, "fallbackIcon", classNames)}
        aria-hidden
      />
      {name && <p {...slot(FILE_VIEWER_SLOTS, "fallbackName", classNames)}>{name}</p>}
      <p {...slot(FILE_VIEWER_SLOTS, "fallbackText", classNames)}>{tx.unsupported}</p>
      {downloadLink()}
    </div>
  );

  let body: ReactNode = unsafe ? unsupported : null;
  if (url) {
    if (kind === "pdf") {
      body = (
        <object
          {...slot(FILE_VIEWER_SLOTS, "frame", classNames)}
          type="application/pdf"
          data={url}
          aria-label={label}
        >
          {unsupported}
        </object>
      );
    } else if (kind === "image") {
      body = <img {...slot(FILE_VIEWER_SLOTS, "image", classNames)} src={url} alt={label} />;
    } else if (kind === "text") {
      body = <iframe {...slot(FILE_VIEWER_SLOTS, "frame", classNames)} src={url} title={label} sandbox="" />;
    } else {
      body = unsupported;
    }
  }

  return (
    <div
      {...rest}
      ref={ref}
      {...slot(FILE_VIEWER_SLOTS, "root", classNames, `kapi-file-viewer--${kind}`, className)}
      style={rootStyle}
    >
      {toolbar && (
        <div {...slot(FILE_VIEWER_SLOTS, "bar", classNames)}>
          <span {...slot(FILE_VIEWER_SLOTS, "name", classNames)}>{name ?? label}</span>
          <span {...slot(FILE_VIEWER_SLOTS, "actions", classNames)}>
            {typeof src === "string" && url && (
              <a
                className={buttonClasses({ size: "sm", variant: "ghost" })}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={15} aria-hidden />
                {tx.openNewTab}
              </a>
            )}
            {kind !== "other" && downloadLink()}
          </span>
        </div>
      )}
      <div {...slot(FILE_VIEWER_SLOTS, "body", classNames)}>{body}</div>
    </div>
  );
}
