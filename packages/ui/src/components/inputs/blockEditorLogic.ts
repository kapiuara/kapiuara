/** Lógica pura de `KapiBlockEditor`. */

/** Un bloque: su `id`, único en la lista, su `type` y lo que cada tipo tenga. */
export type KapiBlock = { id: string; type: string };

/** Un error de un bloque. */
export type KapiBlockError = {
  /** El `id` del bloque. */
  blockId: string;
  message: string;
};

/** Agrega `block` detrás de `after`; con `null`, al principio; sin él, o si ya no está, al final. */
export const insertBlock = <B extends KapiBlock>(
  blocks: readonly B[],
  block: B,
  after?: string | null | undefined
): B[] => {
  const place = after === null ? 0 : blocks.findIndex(({ id }) => id === after) + 1 || blocks.length;
  return [...blocks.slice(0, place), block, ...blocks.slice(place)];
};

/** Corre un bloque un lugar. En la punta, o si no está, devuelve la misma lista. */
export const moveBlock = <B extends KapiBlock>(
  blocks: readonly B[],
  id: string,
  offset: -1 | 1
): readonly B[] => {
  const from = blocks.findIndex((block) => block.id === id);
  const other = blocks[from + offset];
  const block = blocks[from];
  if (!block || !other) return blocks;
  return blocks.map((item) => (item === block ? other : item === other ? block : item));
};

/** Un bloque quitado: qué era, detrás de cuál estaba y los que quedaron. */
export type RemovedBlock<B extends KapiBlock> = { block: B; after: string | null; rest: ReadonlySet<string> };

/**
 * El último quitado que todavía se puede traer de vuelta: no está en la lista (la app lo aceptó) y la
 * lista es la misma, no otro documento (queda alguno de los que quedaban).
 */
export const lastRemoved = <B extends KapiBlock>(
  removed: readonly RemovedBlock<B>[],
  blocks: readonly B[]
): RemovedBlock<B> | undefined =>
  removed.findLast(
    ({ block, rest }) =>
      !blocks.some(({ id }) => id === block.id) &&
      (rest.size === 0 ? blocks.length === 0 : blocks.some(({ id }) => rest.has(id)))
  );

const sameError = (a: KapiBlockError, b: KapiBlockError): boolean =>
  a.blockId === b.blockId && a.message === b.message;

/** El primer bloque, en el orden de la lista, con un error que antes no estaba. */
export const firstNewError = (
  errors: readonly KapiBlockError[],
  before: readonly KapiBlockError[],
  blocks: readonly KapiBlock[]
): string | undefined => {
  const fresh = errors.filter((error) => !before.some((old) => sameError(old, error)));
  return blocks.find(({ id }) => fresh.some(({ blockId }) => blockId === id))?.id;
};

/** Un `id` corto que no está en la lista. */
export const newBlockId = (blocks: readonly KapiBlock[]): string => {
  for (;;) {
    const id = Math.random().toString(36).slice(2, 10);
    if (id !== "" && !blocks.some((block) => block.id === id)) return id;
  }
};
