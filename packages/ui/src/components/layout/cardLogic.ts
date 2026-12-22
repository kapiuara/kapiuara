import type { KapiTone } from "../tone";

/** Tonos del borde de una card: el neutro es `bordered`, sin tono. */
export type KapiCardTone = Extract<KapiTone, "primary" | "success" | "info" | "warning" | "danger">;

/** Cómo se marca el tono de una card: punto de estado, borde del tono o filo al inicio. */
export type KapiCardToneMark = "dot" | "outline" | "stripe";

/** Clases de KapiCard: base `.kapi-card` + padding del `.kapi-panelcard` salvo `flush`. */
export const cardClasses = ({
  flush = false,
  responsive = false,
  interactive = false,
  selected = false,
  bordered = false,
  nested = false,
  fill = false,
  tone,
  toneMark = "dot",
  className = ""
}: {
  flush?: boolean | undefined;
  responsive?: boolean | undefined;
  interactive?: boolean | undefined;
  selected?: boolean | undefined;
  bordered?: boolean | undefined;
  nested?: boolean | undefined;
  fill?: boolean | undefined;
  tone?: KapiCardTone | undefined;
  toneMark?: KapiCardToneMark | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-card",
    "kapi-panelcard",
    flush && "kapi-panelcard--flush",
    responsive && "kapi-card--cq",
    interactive && "kapi-card--interactive",
    selected && "kapi-card--selected",
    bordered && "kapi-card--bordered",
    nested && "kapi-card--nested",
    fill && "kapi-card--fill",
    tone !== undefined && `kapi-card--tone-${tone}`,
    tone !== undefined && `kapi-card--mark-${toneMark}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

const present = (node: unknown): boolean => node != null && node !== false && node !== "";

/** Un header se dibuja sólo si hay título o acciones. */
export const hasCardHeader = (title: unknown, actions: unknown): boolean =>
  present(title) || present(actions);

/** `target`/`rel` de la acción estirada de una card: sólo con pestaña nueva. */
export const cardActionLinkAttrs = (
  newTab: boolean
): { target?: "_blank" | undefined; rel?: string | undefined } =>
  newTab ? { target: "_blank", rel: "noopener noreferrer" } : {};
