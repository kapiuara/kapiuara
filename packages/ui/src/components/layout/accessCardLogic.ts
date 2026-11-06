export type KapiAccessCardTone = "primary" | "success" | "warning" | "danger" | "info";

export type KapiAccessCardAffordance = "external" | "chevron";

/** Which trailing icon to show: a cross-system/new-tab link gets the arrow, in-app navigation the chevron. */
export const accessCardAffordance = (external: boolean | undefined): KapiAccessCardAffordance =>
  external ? "external" : "chevron";

/** Props for the anchor of an `href` card. `newTab` opens `_blank`; external links always get `rel`. */
export const linkAttrs = (opts: {
  external?: boolean | undefined;
  newTab?: boolean | undefined;
}): { target?: "_blank" | undefined; rel?: string | undefined } => {
  const attrs: { target?: "_blank" | undefined; rel?: string | undefined } = {};
  if (opts.newTab) attrs.target = "_blank";
  if (opts.newTab || opts.external) attrs.rel = "noopener noreferrer";
  return attrs;
};

export const accessCardClasses = (
  opts: { tone?: KapiAccessCardTone | undefined; className?: string | undefined } = {}
): string =>
  ["kapi-accesscard", `kapi-accesscard--${opts.tone ?? "primary"}`, opts.className].filter(Boolean).join(" ");

/** Keys that activate a `role="button"` element. */
export const isActivationKey = (key: string): boolean => key === "Enter" || key === " ";
