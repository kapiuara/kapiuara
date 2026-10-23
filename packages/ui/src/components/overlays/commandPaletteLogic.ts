/** Pure logic for KapiuaraCommandPalette: matching, filtering, flattening and active-index handling. */

/** Lowercase + strip diacritics so "bandeja" matches "Bandejás" and "inicio" matches "Início". */
export const normalizeText = (text: string): string =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Minimal shape the logic needs from a command (the component's `KapiuaraCommand` satisfies it). */
export type CommandLike = {
  id: string;
  /** Plain-text label used for matching (the component derives it from `label`). */
  text: string;
  keywords?: readonly string[];
  disabled?: boolean;
};

export type GroupLike<C extends CommandLike> = {
  id: string;
  commands: readonly C[];
};

/** Text of a ReactNode-ish label: strings and numbers only; anything else yields "". */
export const nodeText = (node: unknown): string => {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (node && typeof node === "object" && "props" in node) {
    return nodeText((node as { props?: { children?: unknown } }).props?.children);
  }
  return "";
};

/** True when every whitespace-separated term of the query appears in the label or any keyword. */
export const matchesCommand = (command: CommandLike, query: string): boolean => {
  const q = normalizeText(query.trim());
  if (!q) return true;
  const haystack = [command.text, ...(command.keywords ?? [])].map(normalizeText).join("\n");
  return q.split(/\s+/).every((term) => haystack.includes(term));
};

/** Keep only matching commands; drop groups left without matches (so their label is hidden). */
export const filterGroups = <C extends CommandLike, G extends GroupLike<C>>(
  groups: readonly G[],
  query: string
): Array<G & { commands: C[] }> => {
  const result: Array<G & { commands: C[] }> = [];
  for (const group of groups) {
    const commands = group.commands.filter((c) => matchesCommand(c, query));
    if (commands.length > 0) result.push({ ...group, commands });
  }
  return result;
};

/** Flat navigation list across groups, in display order, skipping disabled commands. */
export const flattenNavigable = <C extends CommandLike>(groups: readonly GroupLike<C>[]): C[] =>
  groups.flatMap((g) => g.commands.filter((c) => !c.disabled));

/** Next/previous index with wrap. From "none" (-1): down -> first, up -> last. */
export const moveActiveIndex = (current: number, count: number, direction: 1 | -1): number => {
  if (count <= 0) return -1;
  if (current < 0 || current >= count) return direction === 1 ? 0 : count - 1;
  return (current + direction + count) % count;
};

/** Keep the active index valid when the list changes: -1 when empty, otherwise clamped into range. */
export const clampActiveIndex = (index: number, count: number): number => {
  if (count <= 0) return -1;
  if (index < 0) return 0;
  return Math.min(index, count - 1);
};
