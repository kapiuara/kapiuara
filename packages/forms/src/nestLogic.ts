// Secciones repetidas dentro de otras: a cuál pertenece cada una. Lo leen el evaluador, la
// validación y el armador, así los tres entienden lo mismo.
import type { KapiFormSection } from "./model";

/** Dónde queda una sección: la que la contiene, y las que podrían contenerla (de afuera hacia adentro). */
export type SectionNest = { parent: number | null; open: number[] };

/**
 * El lugar de cada sección. Una sección va dentro de otra (`repeatFor.within`) sólo si le sigue sin
 * nada en el medio que no sea de esa misma: si no, sus reglas mirarían respuestas de una sección que
 * todavía no se vio. La que no cumple queda en su lugar, como cualquier sección repetida.
 */
export const nestSections = (sections: readonly (KapiFormSection | undefined)[]): SectionNest[] => {
  let open: number[] = [];
  return sections.map((section, index) => {
    const before = open;
    const repeat = section?.repeatFor;
    if (repeat === undefined || repeat === null) {
      open = [];
      return { parent: null, open: before };
    }
    const within = repeat.within ?? undefined;
    const at =
      typeof within?.key === "string" && within.key !== ""
        ? before.findIndex((i) => sections[i]?.id === within.section)
        : -1;
    open = [...before.slice(0, at + 1), index];
    return { parent: before[at] ?? null, open: before };
  });
};

/** La última sección del grupo que empieza en `index`: ella misma, o la última que lleva adentro. */
export const lastOfNest = (nest: readonly SectionNest[], index: number): number => {
  let last = index;
  while ((nest[last + 1]?.parent ?? -1) >= index) last++;
  return last;
};
