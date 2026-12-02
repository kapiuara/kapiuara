/**
 * Prioridad de cada anfitriona del botón de reabrir el panel (ver `reopenBus.ts`). Mayor gana.
 *
 * La barra de la app le gana a la cabecera de la página porque no se va con el scroll: en
 * `KapiAppFrame` vive fuera del `<main>` que scrollea, así que el botón queda a mano siempre. La
 * cabecera de la página sólo lo conserva si es `sticky`.
 */
export const REOPEN_PRIORITY = {
  pageHeader: 0,
  appBar: 1
} as const;

export type KapiReopenHost = {
  /** Identidad estable de la anfitriona (`useId`). */
  id: string;
  /** Una de `REOPEN_PRIORITY`. */
  priority: number;
};

/**
 * Quién dibuja el botón: la anfitriona de mayor prioridad; con empate, la primera que se registró
 * (la lista llega en orden de registro). `null` sin anfitrionas.
 */
export const pickReopenOwner = (hosts: readonly KapiReopenHost[]): string | null => {
  let owner: KapiReopenHost | null = null;
  for (const host of hosts) {
    if (owner === null || host.priority > owner.priority) owner = host;
  }
  return owner?.id ?? null;
};
