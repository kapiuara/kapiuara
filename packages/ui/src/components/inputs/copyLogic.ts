/**
 * Copiar al portapapeles diciendo la verdad sobre si funcionó.
 *
 * El portapapeles NO siempre está: pide contexto seguro (en http sin TLS `navigator.clipboard` ni
 * existe) y puede rechazar por permiso. Un helper que no distingue el éxito del fracaso obliga a
 * quien lo usa a confirmar a ciegas, y eso es peor que no confirmar: la persona se va creyendo que
 * tiene el valor.
 *
 * El `window` sale del elemento y no del global, como manda la convención del repo para que esto
 * ande dentro de un iframe o de un shadow root.
 */
import { winOf } from "../../hooks/ownerDocument";

export const copyText = async (value: string, from?: Element | null): Promise<boolean> => {
  try {
    const clipboard = (from ? winOf(from) : globalThis.window)?.navigator?.clipboard;
    if (!clipboard?.writeText) return false;
    await clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
};
