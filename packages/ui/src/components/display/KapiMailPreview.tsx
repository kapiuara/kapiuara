import { Monitor, Moon, Smartphone, Sun } from "lucide-react";
import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { activeElementOf, winOf } from "../../hooks/ownerDocument";
import { useControllableState } from "../../hooks/useControllableState";
import { KapiEmpty } from "../feedback/KapiEmpty";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import { KapiSegmented } from "../inputs/KapiSegmented";
import { KapiSwitch } from "../inputs/KapiSwitch";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useRemovedFocus } from "../layout/notificationFocus";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { buildMailDocument, type MailDocument } from "./mailPreviewLogic";
import { MAIL_PREVIEW_SLOTS } from "./mailPreviewSlots";
import "./KapiMailPreview.css";

/** Ancho en el que se ve el correo. */
export type KapiMailPreviewDevice = "desktop" | "phone";
/** Tema en el que se ve el correo. */
export type KapiMailPreviewScheme = "light" | "dark";
/** Qué parte del correo se ve: el HTML o su alternativa en texto plano. */
export type KapiMailPreviewFormat = "html" | "text";

/** Textos de `KapiMailPreview` (clave `mailPreview`). */
export type KapiMailPreviewLabels = {
  /** Nombre del iframe; le sigue el asunto. */
  frame: string;
  /** Antes del asunto y del remitente, sólo para lectores de pantalla. */
  subject: string;
  sender: string;
  noSubject: string;
  /** Nombre del selector de ancho y sus opciones. */
  device: string;
  desktop: string;
  phone: string;
  /** Nombre del selector de tema y sus opciones. */
  scheme: string;
  light: string;
  dark: string;
  /** Nombre del selector de formato y sus opciones. */
  format: string;
  html: string;
  text: string;
  /** Interruptor de las imágenes remotas y su explicación. */
  images: string;
  imagesHelp: string;
  /** Aviso en oscuro cuando los colores se invierten. */
  darkSimulated: string;
  /** Aviso en oscuro cuando el correo trae sus propias reglas. */
  darkOwn: string;
  loading: string;
  empty: string;
};

export const DEFAULT_MAIL_PREVIEW_LABELS: KapiMailPreviewLabels = {
  frame: "Contenido del correo",
  subject: "Asunto:",
  sender: "De:",
  noSubject: "(Sin asunto)",
  device: "Ancho",
  desktop: "Escritorio",
  phone: "Celular",
  scheme: "Tema del correo",
  light: "Claro",
  dark: "Oscuro",
  format: "Formato",
  html: "Diseño",
  text: "Texto",
  images: "Cargar imágenes remotas",
  imagesHelp: "Al cargarlas, quien las aloja puede saber que se abrió este correo.",
  darkSimulated: "Modo oscuro simulado: cada programa de correo lo aplica a su manera.",
  darkOwn: "Modo oscuro del propio correo: algunos programas no lo respetan.",
  loading: "Cargando el correo…",
  empty: "El correo no tiene contenido"
};

/** Partes de `KapiMailPreview` que acepta `classNames` (ver `mailPreviewSlots.ts`). */
export type KapiMailPreviewClassNames = KapiClassNames<"mailPreview">;

/** Los atributos nativos (`className`, `id`, `data-*`…) van al contenedor. */
export type KapiMailPreviewProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** El HTML del correo, un documento entero o un fragmento. Se trata como hostil: va aislado y sin enlaces. */
  html?: string | undefined;
  /** La alternativa en texto plano. Con las dos aparece el selector de formato. */
  text?: string | undefined;
  /** Asunto. Vacío muestra «(Sin asunto)». */
  subject?: string | undefined;
  /** Remitente, como se ve en la bandeja (`Tienda <avisos@tienda.example>`). */
  sender?: string | undefined;
  /** Ancho a la vista (controlado). */
  device?: KapiMailPreviewDevice | undefined;
  /** Ancho inicial sin controlar. @default "desktop" */
  defaultDevice?: KapiMailPreviewDevice | undefined;
  /** Cambio de ancho. */
  onDeviceChange?: ((device: KapiMailPreviewDevice) => void) | undefined;
  /** Tema del correo (controlado). No sigue al de la app. */
  scheme?: KapiMailPreviewScheme | undefined;
  /** Tema inicial sin controlar. @default "light" */
  defaultScheme?: KapiMailPreviewScheme | undefined;
  /** Cambio de tema. */
  onSchemeChange?: ((scheme: KapiMailPreviewScheme) => void) | undefined;
  /** Formato a la vista (controlado). Cuenta sólo si llegan `html` y `text`. */
  format?: KapiMailPreviewFormat | undefined;
  /** Formato inicial sin controlar. @default "html" */
  defaultFormat?: KapiMailPreviewFormat | undefined;
  /** Cambio de formato. */
  onFormatChange?: ((format: KapiMailPreviewFormat) => void) | undefined;
  /**
   * Carga las imágenes de la red (controlado). Apagado, sólo se ven las incluidas en el correo (`data:`):
   * una imagen remota puede ser un píxel de seguimiento.
   */
  remoteImages?: boolean | undefined;
  /** Valor inicial sin controlar. @default false */
  defaultRemoteImages?: boolean | undefined;
  /** Cambio del interruptor, que aparece sólo si el correo pide imágenes a la red. */
  onRemoteImagesChange?: ((remoteImages: boolean) => void) | undefined;
  /** El correo se está armando: siluetas en lugar del contenido. */
  loading?: boolean | undefined;
  /** Contenido cuando no hay `html` ni `text`; pisa el `KapiEmpty` con `labels.empty`. */
  emptyMessage?: ReactNode;
  /** Textos propios; se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiMailPreviewLabels> | undefined;
  /** Clases por parte (`header`, `bar`, `stage`, `frame`…). Se suman a las propias. */
  classNames?: KapiMailPreviewClassNames | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
};

const hasContent = (content: string | undefined): content is string =>
  content !== undefined && content.trim() !== "";

/**
 * Vista previa de un correo: asunto, remitente y el HTML aislado en un iframe sin scripts, sin acceso a
 * la app y sin navegación, en ancho de escritorio o de celular, claro u oscuro. El oscuro es una
 * simulación. No arma ni envía nada.
 */
export function KapiMailPreview({
  html,
  text,
  subject,
  sender,
  device: deviceProp,
  defaultDevice = "desktop",
  onDeviceChange,
  scheme: schemeProp,
  defaultScheme = "light",
  onSchemeChange,
  format: formatProp,
  defaultFormat = "html",
  onFormatChange,
  remoteImages: remoteImagesProp,
  defaultRemoteImages = false,
  onRemoteImagesChange,
  loading = false,
  emptyMessage,
  labels,
  className,
  classNames,
  ref,
  onFocus,
  onBlur,
  ...rest
}: KapiMailPreviewProps) {
  const tx = useLabels("mailPreview", DEFAULT_MAIL_PREVIEW_LABELS, labels);
  const [device, setDevice] = useControllableState(deviceProp, defaultDevice, onDeviceChange);
  const [scheme, setScheme] = useControllableState(schemeProp, defaultScheme, onSchemeChange);
  const [format, setFormat] = useControllableState(formatProp, defaultFormat, onFormatChange);
  const [remoteImages, setRemoteImages] = useControllableState(
    remoteImagesProp,
    defaultRemoteImages,
    onRemoteImagesChange
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const keepFocus = useRemovedFocus(rootRef);

  const source = hasContent(html) ? html : null;
  const both = source !== null && hasContent(text);
  const shown = both ? format : source !== null ? "html" : hasContent(text) ? "text" : null;

  // Se arma en el navegador: en el servidor no hay DOMParser.
  const [mail, setMail] = useState<(MailDocument & { id: number }) | null>(null);
  const last = useRef<{ srcDoc: string; id: number }>({ srcDoc: "", id: 0 });
  const refocus = useRef(false);
  useLayoutEffect(() => {
    const view = winOf(rootRef.current);
    if (source === null || !view) {
      setMail(null);
      return;
    }
    const next = buildMailDocument(source, { scheme, remoteImages }, new view.DOMParser());
    if (next.srcDoc !== last.current.srcDoc) {
      last.current = { srcDoc: next.srcDoc, id: last.current.id + 1 };
      const frame = frameRef.current;
      refocus.current = frame !== null && activeElementOf(frame) === frame;
    }
    setMail({ ...next, id: last.current.id });
  }, [source, scheme, remoteImages]);
  // El iframe nuevo reemplaza al que tenía el foco.
  const mailId = mail?.id;
  useLayoutEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    frameRef.current?.focus();
  }, [mailId]);

  const part = (name: keyof typeof MAIL_PREVIEW_SLOTS.parts, ...extra: (string | false | undefined)[]) =>
    slot(MAIL_PREVIEW_SLOTS, name, classNames, ...extra);
  const title = subject?.trim() ? subject : tx.noSubject;
  const asHtml = shown !== "text";

  return (
    <div
      tabIndex={-1}
      {...rest}
      ref={rootRefs}
      aria-busy={loading || undefined}
      {...part("root", className)}
      onFocus={(event) => {
        onFocus?.(event);
        keepFocus.onFocus(event);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        keepFocus.onBlur();
      }}
    >
      {(subject !== undefined || sender !== undefined) && (
        <div {...part("header")}>
          <div {...part("subject")}>
            <span className="kapi-sr-only">{tx.subject} </span>
            <span dir="auto">{title}</span>
          </div>
          {sender !== undefined && (
            <div {...part("sender")}>
              <span className="kapi-sr-only">{tx.sender} </span>
              <span dir="auto">{sender}</span>
            </div>
          )}
        </div>
      )}
      {source !== null && (
        <div {...part("bar")}>
          {both && (
            <KapiSegmented
              aria-label={tx.format}
              size="sm"
              value={format}
              onChange={setFormat}
              items={[
                { id: "html", label: tx.html },
                { id: "text", label: tx.text }
              ]}
            />
          )}
          <KapiSegmented
            aria-label={tx.device}
            size="sm"
            variant="icon"
            disabled={!asHtml}
            value={device}
            onChange={setDevice}
            items={[
              { id: "desktop", label: tx.desktop, icon: <Monitor size={16} /> },
              { id: "phone", label: tx.phone, icon: <Smartphone size={16} /> }
            ]}
          />
          <KapiSegmented
            aria-label={tx.scheme}
            size="sm"
            variant="icon"
            disabled={!asHtml}
            value={scheme}
            onChange={setScheme}
            items={[
              { id: "light", label: tx.light, icon: <Sun size={16} /> },
              { id: "dark", label: tx.dark, icon: <Moon size={16} /> }
            ]}
          />
        </div>
      )}
      {asHtml && mail?.hasRemoteImages && (
        <div {...part("images")}>
          <KapiSwitch
            label={tx.images}
            help={tx.imagesHelp}
            checked={remoteImages}
            onChange={(event) => setRemoteImages(event.target.checked)}
          />
        </div>
      )}
      <div {...part("stage", asHtml && shown !== null && !loading && "kapi-mailpreview__stage--mail")}>
        {loading ? (
          <div role="status" {...part("skeleton")}>
            <span className="kapi-sr-only">{tx.loading}</span>
            <KapiSkeleton width="55%" height={20} />
            <KapiSkeleton width="90%" />
            <KapiSkeleton width="80%" />
            <KapiSkeleton width="35%" height={32} />
          </div>
        ) : shown === null ? (
          emptyMessage === undefined ? (
            <KapiEmpty title={tx.empty} />
          ) : (
            emptyMessage
          )
        ) : shown === "text" ? (
          <div {...part("text")} dir="auto">
            {text}
          </div>
        ) : (
          mail && (
            // Uno nuevo por contenido: cambiar `srcdoc` en el mismo iframe suma un paso al historial.
            <iframe
              key={mail.id}
              ref={frameRef}
              title={subject?.trim() ? `${tx.frame}: ${subject}` : tx.frame}
              sandbox=""
              referrerPolicy="no-referrer"
              srcDoc={mail.srcDoc}
              {...part(
                "frame",
                `kapi-mailpreview__frame--${device}`,
                scheme === "dark" &&
                  (mail.simulatedDark ? "kapi-mailpreview__frame--inverted" : "kapi-mailpreview__frame--dark")
              )}
            />
          )
        )}
      </div>
      {asHtml && mail && !loading && scheme === "dark" && (
        <div {...part("note")}>{mail.simulatedDark ? tx.darkSimulated : tx.darkOwn}</div>
      )}
    </div>
  );
}
