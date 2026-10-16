/** Clases de CapyCard: base `.capy-card` + padding del `.capy-panelcard` salvo `flush`. */
export const cardClasses = ({
  flush = false,
  className = ""
}: { flush?: boolean; className?: string } = {}): string =>
  ["capy-card", "capy-panelcard", flush && "capy-panelcard--flush", className].filter(Boolean).join(" ");

const present = (node: unknown): boolean => node != null && node !== false && node !== "";

/** Un header se dibuja sólo si hay título o acciones. */
export const hasCardHeader = (title: unknown, actions: unknown): boolean =>
  present(title) || present(actions);
