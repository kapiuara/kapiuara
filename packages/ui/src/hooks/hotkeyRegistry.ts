import { hotkeyTokens } from "./hotkeyLogic";

/** Un atajo registrado, tal como lo lista la ayuda. */
export type KapiHotkeyInfo = {
  /** Combinación, con el mismo formato que `useHotkey` (`"mod+k"`, `"ctrl+shift+p"`, `"/"`). */
  combo: string;
  /** Qué hace. Es lo que convierte un registro en una ayuda legible. */
  description: string;
  /** Agrupador para la lista ("Navegación", "Edición"). Sin él, el atajo va al grupo general. */
  group?: string | undefined;
};

type Listener = () => void;

const listeners = new Set<Listener>();
let entries: readonly KapiHotkeyInfo[] = [];

/**
 * Registro de los atajos activos.
 *
 * Es un **singleton de módulo y no un contexto**, a propósito y por consistencia: `useHotkey` ya
 * escucha en `window`, o sea que el conjunto de atajos activos ya es global. Un provider daría la
 * ilusión de que se puede acotar por subárbol cuando el `keydown` no se acota.
 *
 * Se mantiene como `readonly` y se reemplaza entero en cada cambio: `useSyncExternalStore` compara
 * la referencia, así que devolver un array nuevo en cada lectura haría un bucle de renders.
 */
export const hotkeyRegistry = {
  /** Avisa cuando la lista cambia. Devuelve la baja. */
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** La lista de ahora. La MISMA referencia mientras nada cambie. */
  getSnapshot(): readonly KapiHotkeyInfo[] {
    return entries;
  },
  /**
   * Da de alta un atajo y devuelve su baja. Dos registros de la misma combinación conviven: la
   * ayuda muestra los dos, que es más honesto que esconder uno y mentir sobre qué hace la tecla.
   */
  register(info: KapiHotkeyInfo): () => void {
    entries = [...entries, info];
    listeners.forEach((l) => l());
    let activo = true;
    return () => {
      if (!activo) return;
      activo = false;
      const i = entries.indexOf(info);
      if (i >= 0) entries = [...entries.slice(0, i), ...entries.slice(i + 1)];
      listeners.forEach((l) => l());
    };
  }
};

/** Vacía el registro. Sólo para tests: un store de módulo sobrevive entre casos. */
export const resetHotkeyRegistry = (): void => {
  entries = [];
  listeners.forEach((l) => l());
};

/**
 * Agrupa los atajos para dibujarlos, respetando el orden de alta dentro de cada grupo y el orden de
 * aparición de los grupos. Pura: la ayuda sólo la dibuja.
 */
export const groupHotkeys = (
  list: readonly KapiHotkeyInfo[],
  fallback: string
): readonly { group: string; items: readonly KapiHotkeyInfo[] }[] => {
  const orden: string[] = [];
  const porGrupo = new Map<string, KapiHotkeyInfo[]>();
  for (const info of list) {
    const key = info.group ?? fallback;
    if (!porGrupo.has(key)) {
      porGrupo.set(key, []);
      orden.push(key);
    }
    porGrupo.get(key)!.push(info);
  }
  return orden.map((group) => ({ group, items: porGrupo.get(group)! }));
};

/** Mayúsculas y símbolos de cada tecla de un combo, para dibujarlas sueltas. */
export const hotkeyKeys = (combo: string, mac: boolean): readonly string[] =>
  // `hotkeyTokens` es el mismo partido que usa el parser de atajos, a propósito: partir acá por
  // separado hacía que la ayuda y lo que realmente se ata no coincidieran, y la tecla `+` literal
  // (`"mod++"`, que el parser sí soporta) se dibujaba como un simple "Ctrl".
  hotkeyTokens(combo)
    .map((raw) => raw.toLowerCase())
    .filter(Boolean)
    .map((k) => {
      if (k === "mod") return mac ? "⌘" : "Ctrl";
      if (k === "meta" || k === "cmd") return mac ? "⌘" : "Win";
      if (k === "ctrl") return "Ctrl";
      if (k === "alt") return mac ? "⌥" : "Alt";
      if (k === "shift") return mac ? "⇧" : "Shift";
      if (k === "escape" || k === "esc") return "Esc";
      if (k === "arrowup") return "↑";
      if (k === "arrowdown") return "↓";
      if (k === "arrowleft") return "←";
      if (k === "arrowright") return "→";
      if (k === "enter") return "Enter";
      if (k === "space") return "Espacio";
      return k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1);
    });
