// matchMedia controlable para tests DOM. jsdom no lo implementa; este mock evalúa
// cada query con un predicado que el test cambia con `setMediaMatches`, y avisa con
// `change` a las MediaQueryList que dejaron de (o empezaron a) matchear.
type Predicate = (query: string) => boolean;

type MockList = MediaQueryList & { _sync: () => void };

let predicate: Predicate = () => false;
const lists = new Set<MockList>();

const createList = (query: string): MockList => {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  let matches = predicate(query);
  const list = {
    media: query,
    get matches() {
      return matches;
    },
    onchange: null as ((e: MediaQueryListEvent) => void) | null,
    addEventListener: (_type: string, fn: (e: MediaQueryListEvent) => void) => listeners.add(fn),
    removeEventListener: (_type: string, fn: (e: MediaQueryListEvent) => void) => listeners.delete(fn),
    addListener: (fn: (e: MediaQueryListEvent) => void) => listeners.add(fn),
    removeListener: (fn: (e: MediaQueryListEvent) => void) => listeners.delete(fn),
    dispatchEvent: () => true,
    _sync: () => {
      const next = predicate(query);
      if (next === matches) return;
      matches = next;
      const event = { matches, media: query } as MediaQueryListEvent;
      listeners.forEach((fn) => fn(event));
      list.onchange?.(event);
    }
  };
  return list as unknown as MockList;
};

/** Instala `window.matchMedia` (idempotente). */
export const installMatchMedia = (): void => {
  window.matchMedia = (query: string) => {
    const list = createList(query);
    lists.add(list);
    return list;
  };
};

/**
 * Cambia qué queries matchean y dispara `change` en las listas afectadas.
 * Acepta un predicado o un mapa `{ query: boolean }` (las ausentes = false).
 * Envolver en `act()` si hay componentes montados.
 */
export const setMediaMatches = (next: Predicate | Record<string, boolean>): void => {
  predicate = typeof next === "function" ? next : (q) => next[q] ?? false;
  lists.forEach((list) => list._sync());
};

/** Vuelve al estado inicial (nada matchea) y olvida las listas creadas. */
export const resetMatchMedia = (): void => {
  predicate = () => false;
  lists.clear();
};
