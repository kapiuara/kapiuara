import {
  useCallback,
  useEffect,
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
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { VIEWPORT_SLOTS as SLOTS } from "./viewportSlots";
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
  VIEWPORT_IDENTITY,
  zoomAt,
  type KapiViewportState
} from "./viewportLogic";
import { resolveHeight, type KapiHeight } from "../scaleLogic";
import "./KapiViewport.css";

export type { KapiViewportState };

/** Partes de `KapiViewport` que acepta `classNames`: `root` (el marco), `stage` y `controls`. */
export type KapiViewportClassNames = KapiClassNames<"viewport">;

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
  /**
   * Alto del marco: un nombre de uso (`"panel"` dentro de una tarjeta, `"viewer"` el visor principal
   * de la página); número = px o largo CSS siguen andando, en desuso. Sin esto llena el alto de su contenedor,
   * que tiene que tenerlo; con esto el visor encuadra solo, por ejemplo dentro de una `KapiCard`.
   */
  height?: KapiHeight | undefined;
  /** Oculta la barra de botones (acercar, alejar, ajustar, pantalla completa). */
  hideControls?: boolean | undefined;
  /** Saca el botón de pantalla completa sin sacar los demás. */
  hideFullscreen?: boolean | undefined;
  /** Textos fijos de los botones. */
  labels?: KapiLabelsOverride<KapiViewportLabels> | undefined;
  /** Clases por parte: `classNames={{ controls: "mi-barra" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiViewportClassNames | undefined;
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
  height: altoMarco,
  hideControls,
  hideFullscreen,
  labels,
  classNames,
  className,
  style,
  ref,
  ...rest
}: KapiViewportProps) => {
  const tx = useLabels("viewport", DEFAULT_VIEWPORT_LABELS, labels);
  const { ref: frameRef, width, height } = useElementSize<HTMLDivElement>();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const content = { width: contentWidth, height: contentHeight };
  const frame = { width, height };
  const limits = { min: minScale, max: maxScale };
  const ajuste = fitScale(content, frame);

  const [actual, setState] = useControllableState<KapiViewportState>(
    state,
    defaultState ?? VIEWPORT_IDENTITY,
    onStateChange
  );
  // Hasta que el marco esté medido no se sabe el ajuste; mientras tanto se muestra el inicial.
  const medido = width > 0 && height > 0;
  const vista = medido ? clampViewport(actual, content, frame, limits) : actual;

  /*
   * Sin `defaultState` el contenido arranca AJUSTADO, que es lo que promete la prop y lo que
   * `KapiImageViewer` da por hecho. Antes caía en la identidad (escala 1), o sea tamaño natural:
   * una foto más grande que la pantalla se abría al 100% y recortada, mostrando una esquina, y
   * había que apretar «Ajustar» a mano.
   *
   * Va en un efecto y no en el valor inicial porque el ajuste necesita el marco MEDIDO, y en el
   * primer render todavía no lo está. Corre una sola vez: después, mover el marco no tiene por qué
   * pisar lo que el usuario acomodó. Con `state` o `defaultState` del consumidor no se toca nada.
   *
   * Y espera también a que se conozca el CONTENIDO, no sólo el marco. `KapiImageViewer` pasa una
   * imagen sin ancho ni alto declarados hasta que dispara su `onLoad`: si el marco se medía antes,
   * el único ajuste que había se calculaba contra un contenido de cero y después nada volvía a
   * ajustar, así que la foto grande igual se abría en la escala equivocada.
   */
  const contenidoConocido = contentWidth > 0 && contentHeight > 0;
  const ajustado = useRef(defaultState !== undefined || state !== undefined);
  useEffect(() => {
    if (ajustado.current || !medido || !contenidoConocido) return;
    ajustado.current = true;
    setState(fitViewport(content, frame, limits));
    // `content`, `frame` y `limits` son objetos nuevos en cada render; lo que dispara esto es que
    // la medición llegue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [medido, contenidoConocido, setState, contentWidth, contentHeight, width, height, minScale, maxScale]);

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

  /*
   * La cuenta la hace `zoomAt`, no una copia acá. Esta función la reimplementaba en línea, contra
   * lo que dice el docblock del componente (que toda la matemática vive en `viewportLogic`), así
   * que la versión testeada no la ejercitaba nadie y las dos ya habían divergido: `zoomAt` acota
   * los límites y se defiende de valores no finitos, y la copia de acá no hacía ninguna de las dos.
   */
  const escalarA = (nextScale: number, punto: { x: number; y: number }) => {
    const next = zoomAt(vista, nextScale, punto, content, frame, limits);
    if (next.scale === vista.scale && next.x === vista.x && next.y === vista.y) return;
    setState(next);
  };

  const porPaso = (deltaY: number, punto: { x: number; y: number }) =>
    escalarA(nextWheelZoom(vista.scale, deltaY, { min: minScale, max: maxScale, step: scaleStep }), punto);

  /*
   * La rueda se cuelga a mano y NO con el `onWheel` de React. React registra `wheel` como listener
   * PASIVO, así que `preventDefault` no tiene efecto: el gesto hacía zoom Y scrolleaba la página al
   * mismo tiempo, y un pinch de trackpad (ctrl+rueda) además disparaba el zoom del navegador.
   * `touch-action: none` del CSS no cubre la rueda, sólo el táctil.
   *
   * El handler se lee por ref para que el listener se cuelgue una sola vez y aun así vea el estado
   * del render actual: `porPaso` y `puntoLocal` se recrean en cada render.
   */
  const ruedaRef = useRef<(event: WheelEvent) => void>(() => undefined);
  ruedaRef.current = (event: WheelEvent) => {
    event.preventDefault();
    porPaso(event.deltaY, puntoLocal(event.clientX, event.clientY));
  };
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const onWheel = (event: WheelEvent) => ruedaRef.current(event);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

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

  /*
   * El estado de pantalla completa lo sincroniza el EVENTO, no el `.then` del pedido. Antes sólo se
   * actualizaba cuando el botón pedía o salía, así que salir con Escape o con la UI del navegador
   * —las dos formas normales de salir— dejaba el botón diciendo «Salir de pantalla completa» con el
   * ícono de minimizar, sobre una ventana que ya no estaba en pantalla completa.
   */
  useEffect(() => {
    const doc = docOf(hostRef.current);
    if (!doc) return undefined;
    const sincronizar = () => setFullscreen(doc.fullscreenElement === hostRef.current);
    doc.addEventListener("fullscreenchange", sincronizar);
    sincronizar();
    return () => doc.removeEventListener("fullscreenchange", sincronizar);
  }, []);

  const alternarPantalla = () => {
    const el = hostRef.current;
    const doc = docOf(el);
    if (!el || !doc) return;
    // Con `.catch`: un `requestFullscreen` denegado (permiso, gesto no confiable) devolvía una
    // promesa rechazada sin manejar, que en la consola del consumidor parece un error de la app.
    const pedido = doc.fullscreenElement ? doc.exitFullscreen?.() : el.requestFullscreen?.();
    void pedido?.catch(() => undefined);
  };

  // El contenido más chico que el marco no se arrastra: el cursor lo dice antes de intentarlo.
  const arrastrable = medido && (contentWidth * vista.scale > width || contentHeight * vista.scale > height);

  const rootSlot = slot(SLOTS, "root", classNames, arrastrable && "is-pannable", className);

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
      className={rootSlot.className}
      style={altoMarco === undefined ? style : { blockSize: resolveHeight(altoMarco), ...style }}
      // Un `data-slot` que llega por `rest` gana: un `KapiViewport` embebido (el escenario de
      // `KapiImageViewer`) es una parte del componente que lo contiene y se nombra con ese nombre.
      data-slot={(rest as { "data-slot"?: string })["data-slot"] ?? rootSlot["data-slot"]}
    >
      <div
        ref={stageRef}
        {...slot(SLOTS, "stage", classNames)}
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
      >
        {children}
      </div>

      {!hideControls && (
        <div {...slot(SLOTS, "controls", classNames)}>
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
