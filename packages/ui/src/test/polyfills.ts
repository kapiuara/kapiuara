// Polyfills mínimos de APIs que jsdom no implementa y que los componentes usan.
// Se cargan ANTES de React (vitest.setup.ts los importa primero): react-dom decide al
// cargar si existe `AnimationEvent` para escuchar `animationend` sin prefijo.
import { installMatchMedia } from "./matchMedia";

const g = globalThis as unknown as Record<string, unknown>;

/* matchMedia controlable (ver ./matchMedia): por defecto ninguna query matchea. */
installMatchMedia();

/* ResizeObserver: no hay layout en jsdom; observar no hace nada. */
if (typeof g.ResizeObserver === "undefined") {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  g.ResizeObserver = ResizeObserverStub;
}

/* IntersectionObserver: igual que ResizeObserver, nunca notifica. */
if (typeof g.IntersectionObserver === "undefined") {
  class IntersectionObserverStub {
    readonly root = null;
    readonly rootMargin = "";
    readonly thresholds: number[] = [];
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  g.IntersectionObserver = IntersectionObserverStub;
}

/* scrollIntoView: no-op (sin layout no hay scroll). */
if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}

/* AnimationEvent: para `fireEvent.animationEnd(el, { animationName })`. */
if (typeof g.AnimationEvent === "undefined") {
  class AnimationEventPolyfill extends Event {
    readonly animationName: string;
    readonly elapsedTime: number;
    readonly pseudoElement: string;
    constructor(type: string, init: AnimationEventInit = {}) {
      super(type, init);
      this.animationName = init.animationName ?? "";
      this.elapsedTime = init.elapsedTime ?? 0;
      this.pseudoElement = init.pseudoElement ?? "";
    }
  }
  g.AnimationEvent = AnimationEventPolyfill;
}

/*
 * <dialog>: showModal/show/close con la semántica que usan los overlays. jsdom no
 * tiene top-layer ni focus trap: showModal solo marca `open` y enfoca el primer
 * focuseable (o `[autofocus]`), como el navegador. Escape dentro de un modal
 * abierto dispara `cancel` (cancelable); si nadie lo previene, cierra. Se escucha en
 * `window` (el último tramo de la propagación) porque en el navegador el `cancel` es la
 * acción por defecto de la tecla: un `preventDefault` en el `document` (la pila de
 * `useDismiss`) tiene que llegar antes.
 */
const dialogProto = (g.HTMLDialogElement as typeof HTMLDialogElement | undefined)?.prototype;
if (dialogProto && typeof dialogProto.showModal !== "function") {
  const FOCUSABLE =
    "[autofocus], button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
  const modals = new WeakSet<HTMLDialogElement>();

  dialogProto.show = function show(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  dialogProto.showModal = function showModal(this: HTMLDialogElement) {
    // El navegador TIRA si el elemento no está en el documento, y el doble tiene que hacer lo
    // mismo: sin esto, un `showModal()` sobre un nodo desconectado pasa en verde en vitest y
    // revienta recién en el navegador de un consumidor, con un error que no dice de dónde salió.
    if (!this.isConnected) {
      throw new DOMException(
        "Failed to execute 'showModal' on 'HTMLDialogElement': The element is not in a Document.",
        "InvalidStateError"
      );
    }
    this.setAttribute("open", "");
    modals.add(this);
    const target =
      this.querySelector<HTMLElement>("[autofocus]") ?? this.querySelector<HTMLElement>(FOCUSABLE);
    target?.focus();
  };
  dialogProto.close = function close(this: HTMLDialogElement, returnValue?: string) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    modals.delete(this);
    if (returnValue !== undefined) this.returnValue = returnValue;
    this.dispatchEvent(new Event("close"));
  };

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    const target = e.target instanceof Element ? e.target : null;
    const dialog = target?.closest("dialog");
    if (!dialog || !dialog.open || !modals.has(dialog)) return;
    const cancel = new Event("cancel", { cancelable: true });
    if (dialog.dispatchEvent(cancel)) dialog.close();
  });
}
