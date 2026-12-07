// The shared size scale: one set of names for every component with `size`, `gap`/`pad` or `width`.
// Pure, without React (not even its types: `/logic` must not reach React): what the components call
// to turn a prop into a class or a CSS value.

/**
 * The five steps every component with `size` shares. `md` is the default; `sm`/`md`/`lg` keep the
 * look they always had, `xs` and `xl` are the ends of the same scale.
 */
export type KapiSize = "xs" | "sm" | "md" | "lg" | "xl";

/**
 * Size of a control (button, input, select, stepper, tag input, input group): a step of the scale
 * or a number, the control height in px as the escape hatch (padding and type stay those of `md`).
 */
export type KapiControlSize = KapiSize | number;

/**
 * The named steps of the space scale: the sizes `xs` … `xl` and the section steps `2xl` (48px) and
 * `3xl` (88px), for the padding of a hero or a page band. All of them tighten on a phone.
 */
export type KapiSpaceName = KapiSize | "2xl" | "3xl";

const SPACE_NAMES: ReadonlySet<string> = new Set<KapiSpaceName>(["xs", "sm", "md", "lg", "xl", "2xl", "3xl"]);

/**
 * A space (`gap`, `pad`): a name of the scale (`--kapi-space-xs` … `--kapi-space-3xl`), a number (px)
 * or any CSS length with its unit (`"1rem"`, `"var(--kapi-space-4)"`).
 */
export type KapiSpace = KapiSpaceName | number | (string & {});

const NAMES: ReadonlySet<string> = new Set<KapiSize>(["xs", "sm", "md", "lg", "xl"]);

/** Whether `value` is a step of the scale. */
export const isKapiSize = (value: unknown): value is KapiSize =>
  typeof value === "string" && NAMES.has(value);

/** The step a control draws with: its own name, or `md` for a custom height. */
export const controlSizeName = (size: KapiControlSize | undefined, fallback: KapiSize = "md"): KapiSize =>
  isKapiSize(size) ? size : fallback;

/** The inline custom property of a custom control height. */
export type KapiControlSizeStyle = { "--kapi-ctl-h": string };

/**
 * The inline style of a custom control height: a number sets `--kapi-ctl-h` on the control itself,
 * which is the variable the `md` step reads. A name (or nothing) gives `undefined`. A non-finite or
 * non-positive number is ignored.
 */
export const controlSizeStyle = (size: KapiControlSize | undefined): KapiControlSizeStyle | undefined =>
  typeof size === "number" && Number.isFinite(size) && size > 0 ? { "--kapi-ctl-h": `${size}px` } : undefined;

/**
 * Merges the custom-height style into the consumer's `style` (the consumer wins). Returns the same
 * `style` object when there is nothing to add, so a name never creates a new object.
 */
export const withControlSize = <S extends object>(
  size: KapiControlSize | undefined,
  style: S | undefined
): S | undefined => {
  const own = controlSizeStyle(size);
  return own === undefined ? style : ({ ...own, ...style } as S);
};

/** Number → `Npx`; a name → its token; any other string passes as is; `undefined` stays `undefined`. */
export const resolveSpace = (space: KapiSpace | undefined): string | undefined => {
  if (space === undefined) return undefined;
  if (typeof space === "number") return `${space}px`;
  return SPACE_NAMES.has(space) ? `var(--kapi-space-${space})` : space;
};

/**
 * Named widths of the shared scale (`--kapi-width-*` in `@kapiuara/tokens`): the sizes `sm` … `xl`
 * and the widths named by use, `narrow` (a short form or a notice, 420px), `form` (a one-column
 * form, 620px) and `reading` (the measure of a long text, 720px).
 */
export type KapiWidthName = "sm" | "md" | "lg" | "xl" | "narrow" | "form" | "reading";

/**
 * A width: a name of the scale, `"full"` (all the room there is), a number (px) or any CSS length
 * (`"70ch"`, `"var(--mi-ancho)"`) as the escape hatch.
 */
export type KapiWidth = KapiWidthName | "full" | number | (string & {});

const WIDTH_NAMES: ReadonlySet<string> = new Set<KapiWidthName>([
  "sm",
  "md",
  "lg",
  "xl",
  "narrow",
  "form",
  "reading"
]);

/** Whether `value` names a step of the width scale. */
export const isKapiWidthName = (value: unknown): value is KapiWidthName =>
  typeof value === "string" && WIDTH_NAMES.has(value);

/**
 * The px of each named width, for what needs a number (the drag of a resizable offcanvas). The same
 * values as the tokens; `scaleLogic.test.ts` reads `tokens.css` and fails if they drift apart.
 */
export const KAPI_WIDTH_PX: Readonly<Record<KapiWidthName, number>> = {
  sm: 640,
  md: 880,
  lg: 1180,
  xl: 1440,
  narrow: 420,
  form: 620,
  reading: 720
};

/**
 * The CSS value of a width: a name becomes its token, `"full"` becomes `100%`, a number becomes px
 * and any other string passes as is. `undefined` stays `undefined`.
 */
export const resolveWidth = (width: KapiWidth | undefined): string | undefined => {
  if (width === undefined) return undefined;
  if (typeof width === "number") return `${width}px`;
  if (width === "full") return "100%";
  return isKapiWidthName(width) ? `var(--kapi-width-${width})` : width;
};

/**
 * Named heights by use (`--kapi-height-*` in `@kapiuara/tokens`): `row` (the floor of a status row,
 * 64px), `card` (a wait or an empty state inside a card, 160px), `panel` (a viewer inside a card, `min(52vh, 460px)`) and `viewer` (the main viewer of a page,
 * `min(70vh, 640px)`).
 */
export type KapiHeightName = "row" | "card" | "panel" | "viewer";

/** A height: a name by use, or a number (px) or CSS length as the deprecated escape hatch. */
export type KapiHeight = KapiHeightName | number | (string & {});

const HEIGHT_NAMES: ReadonlySet<string> = new Set<KapiHeightName>(["row", "card", "panel", "viewer"]);

/** The CSS value of a height: a name becomes its token, a number px, any other string passes through. */
export const resolveHeight = (height: KapiHeight | undefined): string | undefined => {
  if (height === undefined) return undefined;
  if (typeof height === "number") return `${height}px`;
  return HEIGHT_NAMES.has(height) ? `var(--kapi-height-${height})` : height;
};
