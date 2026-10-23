/** Clases de KapiuaraCard: base `.kapiuara-card` + padding del `.kapiuara-panelcard` salvo `flush`. */
export const cardClasses = ({
  flush = false,
  responsive = false,
  className = ""
}: {
  flush?: boolean | undefined;
  responsive?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapiuara-card",
    "kapiuara-panelcard",
    flush && "kapiuara-panelcard--flush",
    responsive && "kapiuara-card--cq",
    className
  ]
    .filter(Boolean)
    .join(" ");

const present = (node: unknown): boolean => node != null && node !== false && node !== "";

/** Un header se dibuja sólo si hay título o acciones. */
export const hasCardHeader = (title: unknown, actions: unknown): boolean =>
  present(title) || present(actions);
