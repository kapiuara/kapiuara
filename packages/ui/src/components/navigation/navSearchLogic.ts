import { foldSearchText } from "../groupSearchLogic";

/** Lo que el buscador lee de un nodo del árbol de navegación. */
export type NavSearchNode<N> = {
  id: string;
  label: string;
  keywords?: ReadonlyArray<string> | undefined;
  children?: ReadonlyArray<N> | undefined;
};

/** Resultados que comparten lugar en el árbol; `label` es ese lugar («Datos · Tablas»), vacío en la raíz. */
export type NavSearchGroup<N> = { id: string; label: string; items: N[] };

/**
 * Las hojas del árbol que contienen TODAS las palabras buscadas, sin distinguir acentos ni mayúsculas, en
 * su etiqueta, sus `keywords` o el nombre de su área o grupo («tabla filtros» encuentra «Filtros» dentro de
 * «Tablas»). Van agrupadas por lugar: primero las que coinciden por sí mismas y, a igualdad, las del área
 * `railId`. Una consulta vacía no devuelve nada.
 */
export const searchNav = <N extends NavSearchNode<N>>(
  tree: ReadonlyArray<N>,
  query: string,
  railId?: string | null
): NavSearchGroup<N>[] => {
  const words = foldSearchText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const found: (NavSearchGroup<N> & { rank: number })[] = [];
  const walk = (nodes: ReadonlyArray<N>, path: ReadonlyArray<N>) => {
    const own: N[] = [];
    const byPlace: N[] = [];
    const place = foldSearchText(path.map((node) => node.label).join(" "));
    for (const node of nodes) {
      if (node.children?.length) continue;
      const text = foldSearchText([node.label, ...(node.keywords ?? [])].join(" "));
      if (words.every((word) => text.includes(word))) own.push(node);
      else if (words.every((word) => text.includes(word) || place.includes(word))) byPlace.push(node);
    }
    if (own.length + byPlace.length > 0)
      found.push({
        id: path[path.length - 1]?.id ?? "",
        label: path.map((node) => node.label).join(" · "),
        items: [...own, ...byPlace],
        rank: (own.length > 0 ? 0 : 2) + (path[0]?.id === railId ? 0 : 1)
      });
    for (const node of nodes) if (node.children?.length) walk(node.children, [...path, node]);
  };
  walk(tree, []);
  return found.sort((a, b) => a.rank - b.rank).map(({ id, label, items }) => ({ id, label, items }));
};
