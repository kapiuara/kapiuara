// Lo mínimo que jsdom no trae y que usan los controles de `@kapiuara/ui`. Es un recorte del
// `src/test/polyfills.ts` de ese paquete: acá no hay diálogos ni animaciones que esperar.
const g = globalThis as unknown as Record<string, unknown>;

/* matchMedia: ninguna query coincide (escritorio, con movimiento). */
if (typeof window.matchMedia !== "function") {
  window.matchMedia = (query: string) =>
    ({
      media: query,
      matches: false,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true
    }) as unknown as MediaQueryList;
}

/* ResizeObserver: en jsdom no hay layout; observar no hace nada. */
if (typeof g.ResizeObserver === "undefined") {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  g.ResizeObserver = ResizeObserverStub;
}

/* IntersectionObserver: igual, nunca avisa. */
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

/* scrollIntoView: sin layout no hay a dónde ir. */
if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}
