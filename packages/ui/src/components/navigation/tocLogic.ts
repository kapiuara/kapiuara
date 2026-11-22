/** Un título del contenido, con su nivel de encabezado. */
export type KapiTocItem = {
  /** El `id` del elemento en la página. Es a lo que apunta el enlace. */
  id: string;
  /** Lo que se lee en el índice. */
  label: string;
  /** Nivel del encabezado: 2 para `<h2>`, 3 para `<h3>`… @default 2 */
  level?: number | undefined;
};

/** Dónde está un título, medido desde el tope del documento. */
export type KapiTocPosition = {
  /** El `id` del título. */
  id: string;
  /** Su distancia al tope del documento, en píxeles. */
  top: number;
};

/** Los títulos que entran en el índice: los de nivel `maxLevel` o menos. */
export const visibleTocItems = (items: readonly KapiTocItem[], maxLevel: number): KapiTocItem[] =>
  items.filter((it) => (it.level ?? 2) <= maxLevel);

/**
 * Cuál título está activo para un scroll dado.
 *
 * La regla es "el último que ya pasó el tope", con `offset` descontado para que un header pegajoso
 * no tape el título que acaba de activarse. Tres bordes que hay que decidir y conviene tener acá y
 * no repartidos en un efecto:
 *
 *  - **Arriba de todo**: ninguno pasó todavía, pero el índice sin nada marcado se ve roto, así que
 *    gana el primero.
 *  - **Abajo de todo**: los últimos títulos de una página pueden no llegar nunca al tope si el
 *    documento se termina antes, y entonces el índice se queda clavado en el penúltimo mientras la
 *    persona mira el último. Con `atBottom`, gana el último.
 *  - **Sin títulos**: `null`, y el componente no dibuja nada.
 */
export const activeTocId = (
  positions: readonly KapiTocPosition[],
  scrollTop: number,
  offset = 0,
  atBottom = false
): string | null => {
  if (positions.length === 0) return null;
  if (atBottom) return positions[positions.length - 1]?.id ?? null;
  const limite = scrollTop + offset;
  let activo = positions[0]?.id ?? null;
  for (const p of positions) {
    // `<=` y no `<`: al hacer clic en un enlace el scroll cae EXACTO sobre el título, y con `<`
    // ese caso marcaría el anterior, que es justo el que la persona acaba de dejar.
    if (p.top <= limite) activo = p.id;
    else break;
  }
  return activo;
};

/** `true` si ya no queda nada para scrollear (con un margen, que el scroll suele caer decimal). */
export const isAtBottom = (scrollTop: number, viewport: number, total: number, margen = 2): boolean =>
  scrollTop + viewport >= total - margen;
