/** Planificador de frames inyectable (tests): `requestAnimationFrame` en el navegador. */
export type FrameScheduler = {
  request: (cb: () => void) => number;
  cancel: (id: number) => void;
};

/** Función throttleada a un frame: `cancel` descarta lo pendiente, `flush` lo corre ya. */
export type RafThrottled<A extends unknown[]> = ((...args: A) => void) & {
  cancel: () => void;
  flush: () => void;
};

/** ~1 frame a 60 Hz: respaldo cuando no hay `requestAnimationFrame` (SSR, tests). */
const FALLBACK_FRAME_MS = 16;

const defaultScheduler = (): FrameScheduler =>
  typeof requestAnimationFrame === "function"
    ? { request: (cb) => requestAnimationFrame(cb), cancel: (id) => cancelAnimationFrame(id) }
    : {
        request: (cb) => setTimeout(cb, FALLBACK_FRAME_MS) as unknown as number,
        cancel: (id) => clearTimeout(id)
      };

/**
 * Coalesce las llamadas a `fn` en UNA por frame, con los últimos argumentos. Pensado para trabajo
 * disparado por scroll/resize/pointermove (lecturas de layout + escrituras de estilo o estado):
 * muchos eventos por frame → un solo recálculo justo antes de pintar.
 */
export const rafThrottle = <A extends unknown[]>(
  fn: (...args: A) => void,
  scheduler: FrameScheduler = defaultScheduler()
): RafThrottled<A> => {
  let frame: number | null = null;
  let lastArgs: A | null = null;

  const run = () => {
    frame = null;
    const args = lastArgs;
    lastArgs = null;
    if (args) fn(...args);
  };

  const throttled = ((...args: A) => {
    lastArgs = args;
    if (frame === null) frame = scheduler.request(run);
  }) as RafThrottled<A>;

  throttled.cancel = () => {
    if (frame !== null) scheduler.cancel(frame);
    frame = null;
    lastArgs = null;
  };

  throttled.flush = () => {
    if (frame === null) return;
    scheduler.cancel(frame);
    run();
  };

  return throttled;
};

/** Lo mínimo de `window` que usa `onViewportChange` (inyectable en tests). */
export type ViewportEventTarget = {
  addEventListener: (type: string, fn: () => void, options: AddEventListenerOptions) => void;
  removeEventListener: (type: string, fn: () => void, options: EventListenerOptions) => void;
  /** El área visible: lo único que cambia al abrir el teclado del celular. */
  visualViewport?: Omit<ViewportEventTarget, "visualViewport"> | null | undefined;
};

export type ViewportChangeOptions = {
  /** Default: `window`. */
  target?: ViewportEventTarget | undefined;
  scheduler?: FrameScheduler | undefined;
  /**
   * Qué eventos disparan `fn`: `"all"` (scroll en captura + resize) o `"resize"` (sólo resize, para lo
   * que no depende del scroll de la página). @default "all"
   */
  events?: "all" | "resize" | undefined;
};

type ViewportSubscriber = { fn: () => void; resizeOnly: boolean };

/** Un juego de listeners y un frame por (target, scheduler), compartido por todos sus suscriptores. */
type ViewportHub = {
  scheduler: FrameScheduler | undefined;
  /** En orden de suscripción (el orden en que corren). */
  subscribers: Set<ViewportSubscriber>;
  /** Suscriptores que escuchan scroll: el listener de scroll existe sólo mientras haya alguno. */
  scrollers: number;
  /** Hubo un resize desde el último frame. */
  resized: boolean;
  run: RafThrottled<[]>;
  onScroll: () => void;
  onResize: () => void;
};

const SCROLL_OPTIONS = { capture: true, passive: true } as const;
const RESIZE_OPTIONS = { passive: true } as const;

const viewportHubs = new WeakMap<ViewportEventTarget, ViewportHub[]>();

const createViewportHub = (scheduler: FrameScheduler | undefined): ViewportHub => {
  const flush = () => {
    const resized = hub.resized;
    hub.resized = false;
    let failed = false;
    let failure: unknown;
    // Copia: un suscriptor puede desuscribir a otro (o a sí mismo) mientras se recorre.
    for (const subscriber of [...hub.subscribers]) {
      if (!hub.subscribers.has(subscriber)) continue;
      if (subscriber.resizeOnly && !resized) continue;
      try {
        subscriber.fn();
      } catch (error) {
        // Uno que falla no deja sin reubicar a los demás; el primer error se propaga al final.
        if (!failed) {
          failed = true;
          failure = error;
        }
      }
    }
    if (failed) throw failure;
  };
  const hub: ViewportHub = {
    scheduler,
    subscribers: new Set(),
    scrollers: 0,
    resized: false,
    run: rafThrottle(flush, scheduler),
    onScroll: () => hub.run(),
    onResize: () => {
      hub.resized = true;
      hub.run();
    }
  };
  return hub;
};

/**
 * Corre `fn` a lo sumo una vez por frame ante cualquier scroll (fase de captura: también los
 * scrollers anidados) o resize, también los del área visible (el teclado del celular). Los listeners son pasivos (nunca llaman a preventDefault).
 * Devuelve el cleanup: da de baja a `fn` y, si era el último suscriptor, saca los listeners y cancela
 * el frame pendiente. Pensado para reubicar overlays posicionados con coordenadas de viewport.
 *
 * Todos los suscriptores de un mismo `target` comparten UN juego de listeners y UN frame (200 pestañas
 * en pantalla no son 200 listeners de `window`): corren juntos, en orden de suscripción.
 */
export const onViewportChange = (fn: () => void, options: ViewportChangeOptions = {}): (() => void) => {
  const target = options.target ?? (typeof window === "undefined" ? null : window);
  if (!target) return () => {};
  let hubs = viewportHubs.get(target);
  if (!hubs) {
    hubs = [];
    viewportHubs.set(target, hubs);
  }
  let hub = hubs.find((h) => h.scheduler === options.scheduler);
  if (!hub) {
    hub = createViewportHub(options.scheduler);
    hubs.push(hub);
  }
  const shared = hub;
  const list = hubs;
  const visual = target.visualViewport;
  const subscriber: ViewportSubscriber = { fn, resizeOnly: options.events === "resize" };
  if (!subscriber.resizeOnly) {
    if (shared.scrollers === 0) {
      target.addEventListener("scroll", shared.onScroll, SCROLL_OPTIONS);
      visual?.addEventListener("scroll", shared.onScroll, RESIZE_OPTIONS);
    }
    shared.scrollers += 1;
  }
  if (shared.subscribers.size === 0) {
    target.addEventListener("resize", shared.onResize, RESIZE_OPTIONS);
    visual?.addEventListener("resize", shared.onResize, RESIZE_OPTIONS);
  }
  shared.subscribers.add(subscriber);

  return () => {
    if (!shared.subscribers.delete(subscriber)) return;
    if (!subscriber.resizeOnly) {
      shared.scrollers -= 1;
      if (shared.scrollers === 0) {
        target.removeEventListener("scroll", shared.onScroll, { capture: true });
        visual?.removeEventListener("scroll", shared.onScroll, {});
      }
    }
    if (shared.subscribers.size > 0) return;
    target.removeEventListener("resize", shared.onResize, {});
    visual?.removeEventListener("resize", shared.onResize, {});
    shared.run.cancel();
    shared.resized = false;
    const index = list.indexOf(shared);
    if (index !== -1) list.splice(index, 1);
  };
};
