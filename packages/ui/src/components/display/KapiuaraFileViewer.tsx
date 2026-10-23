import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { Download, ExternalLink, FileText } from "lucide-react";
import { fileKind, fileNameFromUrl, isSafeFileUrl, type KapiuaraFileKind } from "../../hooks/downloadLogic";
import { useObjectUrl } from "../../hooks/useObjectUrl";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import { buttonClasses } from "../inputs/KapiuaraButton";
import { joinClasses } from "../rootProps";
import "./KapiuaraFileViewer.css";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type KapiuaraFileViewerProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "title"> & {
  /**
   * Archivo a mostrar: una URL o un Blob (p. ej. la respuesta de una API). Solo URLs relativas,
   * `http(s):`, `blob:` o `data:` de imagen/PDF. El PDF va en un `<object>` sin sandbox: si una URL
   * del mismo origen devuelve HTML (un archivo subido por usuarios con un Content-Type errado), ese
   * HTML corre en el origen de la app. Para contenido no confiable, pasa un Blob con su `type`.
   */
  src: string | Blob;
  /** Nombre del archivo: se muestra en la barra y es el nombre de la descarga. Sin él, sale del `File` o de la URL. */
  fileName?: string;
  /** Tipo MIME. Sin él, se infiere del tipo del Blob o de la extensión del nombre/URL. */
  type?: string;
  /** Nombre accesible del visor (alt de la imagen, título del documento). Sin él, usa el nombre del archivo. */
  title?: string;
  /**
   * Alto del área del documento (cualquier largo CSS). Las imágenes lo usan como alto máximo.
   * @default "min(70vh, 640px)"
   */
  height?: string;
  /**
   * Ofrece descargar el archivo (en la barra y en el aviso cuando no se puede mostrar). Con una URL de
   * otro origen el navegador ignora el nombre de `download` (y puede abrirla en vez de descargarla).
   */
  downloadable?: boolean;
  /** Muestra la barra superior con el nombre y las acciones. */
  toolbar?: boolean;
  /** Textos fijos (clave `fileViewer`). */
  labels?: KapiuaraLabelsOverride<KapiuaraFileViewerLabels> | undefined;
  /** Ref al contenedor raíz. */
  ref?: Ref<HTMLDivElement>;
};

export type KapiuaraFileViewerLabels = {
  /** Botón de descarga. */
  download: string;
  /** Enlace que abre la URL en otra pestaña. */
  openNewTab: string;
  /** Aviso cuando el navegador no puede mostrar el archivo. */
  unsupported: string;
  /** Nombre del visor cuando no hay `title` ni nombre de archivo. */
  file: string;
};

export const DEFAULT_FILE_VIEWER_LABELS: KapiuaraFileViewerLabels = {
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
const resolveKind = (src: string | Blob, type: string | undefined, name: string | null): KapiuaraFileKind => {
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
export function KapiuaraFileViewer({
  src,
  fileName,
  type,
  title,
  height,
  downloadable = true,
  toolbar = true,
  labels,
  className,
  style,
  ref,
  ...rest
}: KapiuaraFileViewerProps) {
  const tx = useLabels("fileViewer", DEFAULT_FILE_VIEWER_LABELS, labels);
  const blobUrl = useObjectUrl(typeof src === "string" ? null : src);
  // Una URL con un esquema no permitido (`javascript:`…) no llega a ningún href ni src.
  const unsafe = typeof src === "string" && !isSafeFileUrl(src);
  const url = typeof src === "string" ? (unsafe ? null : src) : blobUrl;
  const name = resolveName(src, fileName);
  const kind = resolveKind(src, type, name);
  const label = title ?? name ?? tx.file;
  const rootStyle = (height ? { ...style, "--kapiuara-file-viewer-h": height } : style) as
    CSSProperties | undefined;

  const downloadLink = (extra?: string): ReactNode =>
    downloadable && url ? (
      <a className={buttonClasses({ size: "sm", className: extra })} href={url} download={name ?? ""}>
        <Download size={15} aria-hidden />
        {tx.download}
      </a>
    ) : null;

  const unsupported = (
    <div className="kapiuara-file-viewer__fallback">
      <FileText size={32} strokeWidth={1.6} className="kapiuara-file-viewer__fallback-icon" aria-hidden />
      {name && <p className="kapiuara-file-viewer__fallback-name">{name}</p>}
      <p className="kapiuara-file-viewer__fallback-text">{tx.unsupported}</p>
      {downloadLink()}
    </div>
  );

  let body: ReactNode = unsafe ? unsupported : null;
  if (url) {
    if (kind === "pdf") {
      body = (
        <object className="kapiuara-file-viewer__frame" type="application/pdf" data={url} aria-label={label}>
          {unsupported}
        </object>
      );
    } else if (kind === "image") {
      body = <img className="kapiuara-file-viewer__img" src={url} alt={label} />;
    } else if (kind === "text") {
      body = <iframe className="kapiuara-file-viewer__frame" src={url} title={label} sandbox="" />;
    } else {
      body = unsupported;
    }
  }

  return (
    <div
      {...rest}
      ref={ref}
      className={joinClasses("kapiuara-file-viewer", `kapiuara-file-viewer--${kind}`, className)}
      style={rootStyle}
    >
      {toolbar && (
        <div className="kapiuara-file-viewer__bar">
          <span className="kapiuara-file-viewer__name">{name ?? label}</span>
          <span className="kapiuara-file-viewer__actions">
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
      <div className="kapiuara-file-viewer__body">{body}</div>
    </div>
  );
}
