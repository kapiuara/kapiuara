import {
  useCallback,
  useRef,
  useState,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref
} from "react";
import { Maximize2, Minimize2, Minus, Plus, Scan } from "lucide-react";
import { KapiIconButton } from "../inputs/KapiIconButton";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import { useControllableState } from "../../hooks/useControllableState";
import { useElementSize } from "../../hooks/useElementSize";
import { nextWheelZoom } from "../../hooks/wheelZoomLogic";
import { docOf } from "../../hooks/ownerDocument";
import {
  clampViewport,
  doubleTapScale,
  fitScale,
  fitViewport,
  pinchCenter,
  pinchDistance,
  type KapiViewportState
} from "./viewportLogic";
import "./KapiViewport.css";

export type { KapiViewportState };

/** Textos de `KapiViewport`. */
export type KapiViewportLabels = {
  /** Botón de acercar. */
  zoomIn: string;
  /** Botón de alejar. */
  zoomOut: string;
  /** Botón de ajustar a la pantalla. */
  fit: string;
  /** Botón de pantalla completa. */
  fullscreen: string;
  /** Botón de salir de pantalla completa. */
  exitFullscreen: string;
};

export const DEFAULT_VIEWPORT_LABELS: KapiViewportLabels = {
  zoomIn: "Acercar",
  zoomOut: "Alejar",
  fit: "Ajustar a la pantalla",
  fullscreen: "Pantalla completa",
  exitFullscreen: "Salir de pantalla completa"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al marco. */
export type KapiViewportProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onScroll"> & {
  /** Ref al `<div>` del marco. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Lo que se mira: una imagen, un SVG, un plano. */
  children: ReactNode;
  /** Ancho natural del contenido, en píxeles. De acá sale el ajuste y el acotado del arrastre. */
  contentWidth: number;
  /** Alto natural del contenido. */
  contentHeight: number;
  /** Escala mínima. @default 0.25 */
  minScale?: number | undefined;
  /** Escala máxima. @default 8 */
  maxScale?: number | undefined;
  /** Cuánto cambia la escala por paso de rueda o por botón. Los dos usan el mismo. @default 0.25 */
  scaleStep?: number | undefined;
  /** Estado controlado (escala y desplazamiento). */
  state?: KapiViewportState | undefined;
  /** Estado inicial. Sin él, el contenido arranca ajustado al marco. */
  defaultState?: KapiViewportState | undefined;
  /** Avisa cada cambio de escala o de posición. */
  onStateChange?: ((state: KapiViewportState) => void) | undefined;
  /** Oculta la barra de botones (acercar, alejar, ajustar, pantalla completa). */
  hideControls?: boolean | undefined;
  /** Saca el botón de pantalla completa sin sacar los demás. */
  hideFullscreen?: boolean | undefined;
  /** Textos fijos de los botones. */
  labels?: KapiLabelsOverride<KapiViewportLabels> | undefined;
};

/**
 * Marco con zoom y arrastre: rueda, doble clic, pellizco, arrastre, ajustar y pantalla completa.
 *
 * Toda la matemática vive en `viewportLogic.ts`, pura y testeada; acá sólo se escuchan eventos. Dos
 * decisiones que no se ven en el código:
 *
 * - **La rueda usa el mismo motor de pasos que los botones** (`nextWheelZoom`), no un factor
 *   continuo propio: si no, un gesto de trackpad y tres clics en `+` dejarían escalas distintas y
 *   el `Ajustar` volvería a un lugar que no coincide con ninguna.
 * - **Acercar deja quieto el punto bajo el cursor.** Sin eso el contenido crece desde el centro y
 *   lo que la persona estaba mirando se le va de la pantalla.
 *
 * El contenido más chico que el marco **no se arrastra**: queda centrado, para que una imagen chica
 * no se pueda sacar de la vista.
 */
export const KapiViewport = ({
  children,
  contentWidth,
  contentHeight,
  minScale = 0.25,
  maxScale = 8,
  scaleStep = 0.25,
  state,
  defaultState,
  onStateChange,
  hideControls,
  hideFullscreen,
  labels,
  className,
  ref,
  ...rest
}: KapiViewportProps) => {
  const tx = useLabels("viewport", DEFAULT_VIEWPORT_LABELS, labels);
  const { ref: frameRef, width, height } = useElementSize<HTMLDivElement>();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const content = { width: contentWidth, height: contentHeight };
  const frame = { width, height };
  const limits = { min: minScale, max: maxScale };
  const ajuste = fitScale(content, frame);

  const [actual, setState] = useControllableState<KapiViewportState>(
    state,
    defaultState ?? { scale: 1, x: 0, y: 0 },
    onStateChange
  );
  // Hasta que el marco esté medido no se sabe el ajuste; mientras tanto se muestra el inicial.
  const medido = width > 0 && height > 0;
  const vista = medido ? clampViewport(actual, content, frame, limits) : actual;

  const aplicar = useCallback(
    (next: KapiViewportState) => setState(clampViewport(next, content, frame, limits)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setState, contentWidth, contentHeight, width, height, minScale, maxScale]
  );

  /** Punto del evento relativo al CENTRO del marco, que es el origen del desplazamiento. */
  const puntoLocal = (clientX: number, clientY: number) => {
    const caja = hostRef.current?.getBoundingClientRect();
    if (!caja) return { x: 0, y: 0 };
    return { x: clientX - (caja.left + caja.width / 2), y: clientY - (caja.top + caja.height / 2) };
  };

  const escalarA = (nextScale: number, punto: { x: number; y: number }) => {
    const k = Math.min(maxScale, Math.max(minScale, nextScale));
    if (k === vista.scale) return;
    const r = k / vista.scale;
    aplicar({
      scale: k,
      x: punto.x - (punto.x - vista.x) * r,
      y: punto.y - (punto.y - vista.y) * r
    });
  };

  const porPaso = (deltaY: number, punto: { x: number; y: number }) =>
    escalarA(nextWheelZoom(vista.scale, deltaY, { min: minScale, max: maxScale, step: scaleStep }), punto);

  // Arrastre y pellizco con punteros: un solo camino para mouse, lápiz y dedos.
  const activos = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; scale: number } | null>(null);
  const arrastre = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    activos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activos.current.size === 2) {
      const puntos = [...activos.current.values()];
      pinch.current = { dist: pinchDistance(puntos), scale: vista.scale };
      arrastre.current = null;
      return;
    }
    if (activos.current.size === 1) {
      e.currentTarget.setPointerCapture(e.pointerId);
      arrastre.current = { x: e.clientX, y: e.clientY, ox: vista.x, oy: vista.y };
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!activos.current.has(e.pointerId)) return;
    activos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinch.current && activos.current.size >= 2) {
      const puntos = [...activos.current.values()];
      const dist = pinchDistance(puntos);
      if (pinch.current.dist > 0 && dist > 0) {
        const centro = pinchCenter(puntos);
        escalarA(pinch.current.scale * (dist / pinch.current.dist), puntoLocal(centro.x, centro.y));
      }
      return;
    }
    const d = arrastre.current;
    if (!d) return;
    aplicar({ scale: vista.scale, x: d.ox + (e.clientX - d.x), y: d.oy + (e.clientY - d.y) });
  };

  const soltar = (e: ReactPointerEvent<HTMLDivElement>) => {
    activos.current.delete(e.pointerId);
    if (activos.current.size < 2) pinch.current = null;
    if (activos.current.size === 0) arrastre.current = null;
  };

  const alternarPantalla = () => {
    const el = hostRef.current;
    const doc = docOf(el);
    if (!el || !doc) return;
    if (doc.fullscreenElement) void doc.exitFullscreen?.().then(() => setFullscreen(false));
    else void el.requestFullscreen?.().then(() => setFullscreen(true));
  };

  // El contenido más chico que el marco no se arrastra: el cursor lo dice antes de intentarlo.
  const arrastrable = medido && (contentWidth * vista.scale > width || contentHeight * vista.scale > height);

  return (
    <div
      {...rest}
      ref={(node) => {
        hostRef.current = node;
        frameRef(node);
        // El ref del consumidor va DESPUÉS de los propios y a mano: este `ref` explícito pisa al
        // que viene en `...rest`, así que sin esto la prop se perdería en silencio.
        if (typeof ref === "function") ref(node);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
      }}
      className={joinClasses("kapi-viewport", arrastrable && "is-pannable", className)}
    >
      <div
        className="kapi-viewport__stage"
        style={{
          transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.scale})`,
          width: contentWidth,
          height: contentHeight
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onDoubleClick={(e) =>
          escalarA(doubleTapScale(vista.scale, ajuste, limits), puntoLocal(e.clientX, e.clientY))
        }
        onWheel={(e) => porPaso(e.deltaY, puntoLocal(e.clientX, e.clientY))}
      >
        {children}
      </div>

      {!hideControls && (
        <div className="kapi-viewport__controls">
          <KapiIconButton
            aria-label={tx.zoomOut}
            icon={<Minus size={16} strokeWidth={2.2} />}
            onClick={() => porPaso(1, { x: 0, y: 0 })}
            disabled={vista.scale <= minScale}
          />
          <KapiIconButton
            aria-label={tx.zoomIn}
            icon={<Plus size={16} strokeWidth={2.2} />}
            onClick={() => porPaso(-1, { x: 0, y: 0 })}
            disabled={vista.scale >= maxScale}
          />
          <KapiIconButton
            aria-label={tx.fit}
            icon={<Scan size={16} strokeWidth={2} />}
            onClick={() => aplicar(fitViewport(content, frame, limits))}
          />
          {!hideFullscreen && (
            <KapiIconButton
              aria-label={fullscreen ? tx.exitFullscreen : tx.fullscreen}
              icon={
                fullscreen ? <Minimize2 size={16} strokeWidth={2} /> : <Maximize2 size={16} strokeWidth={2} />
              }
              onClick={alternarPantalla}
            />
          )}
        </div>
      )}
    </div>
  );
};
