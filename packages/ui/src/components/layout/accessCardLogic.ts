export type KapiuaraAccessCardTone = "primary" | "success" | "warning" | "danger" | "info";

export type KapiuaraAccessCardAffordance = "external" | "chevron";

/** Which trailing icon to show: a cross-system/new-tab link gets the arrow, in-app navigation the chevron. */
export const accessCardAffordance = (external: boolean | undefined): KapiuaraAccessCardAffordance =>
  external ? "external" : "chevron";

/** Props for the anchor of an `href` card. `newTab` opens `_blank`; external links always get `rel`. */
export const linkAttrs = (opts: {
  external?: boolean | undefined;
  newTab?: boolean | undefined;
}): { target?: "_blank"; rel?: string } => {
  const attrs: { target?: "_blank"; rel?: string } = {};
  if (opts.newTab) attrs.target = "_blank";
  if (opts.newTab || opts.external) attrs.rel = "noopener noreferrer";
  return attrs;
};

export const accessCardClasses = (
  opts: { tone?: KapiuaraAccessCardTone | undefined; className?: string | undefined } = {}
): string =>
  ["kapiuara-accesscard", `kapiuara-accesscard--${opts.tone ?? "primary"}`, opts.className]
    .filter(Boolean)
    .join(" ");

/** Keys that activate a `role="button"` element. */
export const isActivationKey = (key: string): boolean => key === "Enter" || key === " ";
