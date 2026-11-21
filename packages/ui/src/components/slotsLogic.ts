const kebab = (part: string): string => part.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Valor de `data-slot` de una parte: `card-header`; la raíz es sólo el nombre del componente. */
export const slotName = (component: string, part: string): string =>
  part === "root" ? component : `${component}-${kebab(part)}`;

/** Une clases sin repetir ninguna y sin las vacías, en el orden en que llegan. Pura. */
export const mergeClasses = (...chunks: Array<string | false | null | undefined>): string | undefined => {
  const seen = new Set<string>();
  for (const chunk of chunks) {
    if (!chunk) continue;
    for (const token of chunk.split(/\s+/)) if (token) seen.add(token);
  }
  return seen.size > 0 ? [...seen].join(" ") : undefined;
};

/** Las partes de un componente: nombre de la parte → su clase interna (o `null` si no tenía). */
export type SlotParts = Readonly<Record<string, string | null>>;

/** La tabla de partes de un componente, tal como la devuelve `defineSlots`. */
export type SlotTable<C extends string = string, P extends SlotParts = SlotParts> = {
  readonly component: C;
  readonly parts: P;
};

/**
 * Declara las partes de un componente. Cada componente tiene su tabla en un archivo propio
 * (`<componente>Slots.ts`) y la importa SÓLO él: así el CSS por componente sigue el grafo de imports
 * (una tabla central haría que todos arrastraran las clases de todos). `slotCatalog.ts` las junta en
 * `KAPI_SLOTS`, que es lo que se exporta y lo que fija `slotCoverage.test.ts`.
 */
export const defineSlots = <const C extends string, const P extends SlotParts>(
  component: C,
  parts: P
): SlotTable<C, P> => ({ component, parts });

export type KapiSlotAttrs = { className: string | undefined; "data-slot": string };

/**
 * Atributos de una parte para esparcir en el elemento: `<div {...slot(CARD_SLOTS, "body", classNames)} />`.
 *
 * `className` sale en este orden: la clase interna de la parte (la de la tabla), las que el
 * componente suma (`extra`: modificadores, la `className` del consumidor sobre la raíz…) y, al
 * final, la del consumidor para esa parte. Sin repetir (la raíz ya trae su clase base). Sin nada que
 * poner devuelve `undefined`, así no queda un `class=""` vacío en el DOM.
 *
 * Es la ÚNICA forma de dibujar una parte declarada: `slotCoverage.test.ts` rechaza escribir la clase
 * a mano en un `.tsx`, porque entonces la parte quedaría sin `data-slot` ni `classNames`.
 */
export const slot = <C extends string, P extends SlotParts>(
  table: SlotTable<C, P>,
  part: keyof P & string,
  classNames?: { readonly [K in keyof P]?: string | undefined } | undefined,
  ...extra: Array<string | false | null | undefined>
): KapiSlotAttrs => {
  if (!(part in table.parts)) throw new Error(`slot(): "${table.component}" no declara la parte "${part}"`);
  const mine = (classNames as Record<string, string | undefined> | undefined)?.[part];
  return {
    className: mergeClasses(table.parts[part], ...extra, mine),
    "data-slot": slotName(table.component, part)
  };
};
