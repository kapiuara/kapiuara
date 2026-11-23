import { useCallback, useId, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { KapiIconButton } from "../inputs/KapiIconButton";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiCloseReason } from "../closeReason";
import { joinClasses } from "../rootProps";
import { useControllableState } from "../../hooks/useControllableState";
import { useDismiss } from "../../hooks/useDismiss";
import { KapiViewport } from "./KapiViewport";
import "./KapiViewport.css";

/** Una imagen de la galería. */
export type KapiImageViewerItem = {
  /** URL de la imagen. */
  src: string;
  /** Texto alternativo. Obligatorio: una imagen sin nombre no existe para un lector de pantalla. */
  alt: string;
  /** Pie que se muestra abajo. */
  caption?: ReactNode;
  /** Ancho natural, si se conoce; si no, se lee del `<img>` al cargar. */
  width?: number | undefined;
  /** Alto natural. */
  height?: number | undefined;
};

/** Textos de `KapiImageViewer`. */
export type KapiImageViewerLabels = {
  /** Botón de cerrar. */
  close: string;
  /** Botón de imagen anterior. */
  previous: string;
  /** Botón de imagen siguiente. */
  next: string;
  /** Contador: `{i}` es la posición y `{n}` el total. */
  counter: string;
};

export const DEFAULT_IMAGE_VIEWER_LABELS: KapiImageViewerLabels = {
  close: "Cerrar el visor",
  previous: "Imagen anterior",
  next: "Imagen siguiente",
  counter: "{i} de {n}"
};

export type KapiImageViewerProps = {
  /** Ref al `<div>` del visor. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Abre el visor. */
  open: boolean;
  /** Se llama al cerrar (Escape, fondo, X). */
  onClose: (reason: KapiCloseReason) => void;
  /** Las imágenes de la galería, en orden. */
  images: readonly KapiImageViewerItem[];
  /** Imagen mostrada (controlado). */
  index?: number | undefined;
  /** Imagen inicial. @default 0 */
  defaultIndex?: number | undefined;
  /** Avisa el cambio de imagen. */
  onIndexChange?: ((index: number) => void) | undefined;
  /** Clase del visor. */
  className?: string | undefined;
  /** Estilo del visor. */
  style?: CSSProperties | undefined;
  /** `id` del visor. */
  id?: string | undefined;
  /** Textos fijos. */
  labels?: KapiLabelsOverride<KapiImageViewerLabels> | undefined;
};

/**
 * Visor de imágenes a pantalla completa, con zoom y arrastre.
 *
 * El motor es `KapiViewport`: acá sólo se agrega la galería (navegar, contador, pie) y el cierre.
 * No hay una segunda implementación del zoom, que es lo que pasaba antes con `KapiPhotoView` y
 * `useWheelZoom` resolviendo pedazos distintos del mismo problema.
 *
 * **Cada imagen vuelve a arrancar ajustada**: conservar la escala al pasar a la siguiente deja a la
 * persona mirando una esquina de una foto que todavía no vio.
 */
export const KapiImageViewer = ({
  ref,
  open,
  onClose,
  images,
  index,
  defaultIndex = 0,
  onIndexChange,
  className,
  style,
  id,
  labels
}: KapiImageViewerProps) => {
  const tx = useLabels("imageViewer", DEFAULT_IMAGE_VIEWER_LABELS, labels);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  const [actual, setIndex] = useControllableState<number>(index, defaultIndex, onIndexChange);
  // Tamaño natural leído del `<img>` cuando el consumidor no lo declaró.
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);

  const total = images.length;
  const pos = total === 0 ? 0 : Math.min(Math.max(actual, 0), total - 1);
  const img = images[pos];

  const ir = useCallback(
    (delta: number) => {
      if (total === 0) return;
      setIndex((pos + delta + total) % total);
    },
    [pos, total, setIndex]
  );

  /*
   * El tamaño natural pertenece a la IMAGEN que se está viendo, no al gesto que la cambió. Antes se
   * limpiaba sólo adentro de `ir`, el handler interno de anterior/siguiente: si el consumidor movía
   * un `index` controlado o cambiaba `images`, la imagen nueva se dibujaba con el alto y el ancho de
   * la anterior —o sea tamaño del contenido y límites del arrastre equivocados— hasta que disparara
   * su `onLoad`, y para siempre si estaba cacheada y el evento no llegaba.
   *
   * Se limpia durante el RENDER y no en un efecto, que es el patrón de React para ajustar estado
   * cuando cambia una prop. Un efecto corre después del paint, y una imagen cacheada puede disparar
   * su `load` antes: el efecto borraría el tamaño recién leído y no vendría un segundo `load`, o
   * sea exactamente el «para siempre si está cacheada» que esto viene a evitar.
   */
  const srcAnterior = useRef(img?.src);
  if (srcAnterior.current !== img?.src) {
    srcAnterior.current = img?.src;
    setNatural(null);
  }

  useDismiss(open, {
    zones: [hostRef],
    // La razón se reenvía tal cual. Antes se informaba siempre `"escape"`, así que un consumidor
    // que ramifica por el motivo recibía uno que no había pasado.
    onDismiss: (reason) => onClose(reason)
  });

  if (!open || !img) return null;

  const ancho = img.width ?? natural?.width ?? 0;
  const alto = img.height ?? natural?.height ?? 0;
  const contador = tx.counter.replace("{i}", String(pos + 1)).replace("{n}", String(total));

  return (
    <div
      ref={(node) => {
        hostRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
      }}
      id={id}
      className={joinClasses("kapi-imgviewer", className)}
      style={style}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="kapi-imgviewer__bar">
        <span id={titleId} className="kapi-imgviewer__title">
          {img.alt}
        </span>
        {total > 1 && <span className="kapi-imgviewer__count">{contador}</span>}
        <KapiIconButton
          aria-label={tx.close}
          icon={<X size={18} strokeWidth={2.2} />}
          onClick={() => onClose("close-button")}
        />
      </div>

      <KapiViewport
        key={img.src}
        className="kapi-imgviewer__stage"
        contentWidth={ancho}
        contentHeight={alto}
        hideFullscreen
      >
        <img
          className="kapi-imgviewer__img"
          src={img.src}
          alt={img.alt}
          draggable={false}
          onLoad={(e) =>
            setNatural({
              width: e.currentTarget.naturalWidth,
              height: e.currentTarget.naturalHeight
            })
          }
        />
      </KapiViewport>

      {total > 1 && (
        <>
          <KapiIconButton
            className="kapi-imgviewer__prev"
            aria-label={tx.previous}
            icon={<ChevronLeft size={20} strokeWidth={2.2} />}
            onClick={() => ir(-1)}
          />
          <KapiIconButton
            className="kapi-imgviewer__next"
            aria-label={tx.next}
            icon={<ChevronRight size={20} strokeWidth={2.2} />}
            onClick={() => ir(1)}
          />
        </>
      )}

      {img.caption != null && <div className="kapi-imgviewer__caption">{img.caption}</div>}
    </div>
  );
};
