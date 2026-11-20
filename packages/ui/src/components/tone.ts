import { RESERVED_TONE_NAMES } from "../hooks/toneFamilyLogic";

/**
 * Vocabulario de color compartido: todo componente con un color semántico lo pide con la prop
 * `tone`, con valores de `KapiTone` (o un subconjunto). `danger` es el nombre canónico del rojo.
 */
export type KapiTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";

/**
 * Familias de tono propias de la app, por nombre. Vacía a propósito: la librería no sabe cómo se
 * llaman. La app registra las suyas (`toneFamilies` en `KapiRoot`/`KapiShell`) y las declara acá
 * con una ampliación de módulo, y desde ahí `tone="ucuBlue"` compila en los componentes que lo
 * aceptan, con autocompletado, y un nombre que no declaró sigue siendo un error de tipos:
 *
 *   const toneFamilies = defineToneFamilies({ ucuBlue: { color: "#1f4e9c" } });
 *   declare module "@kapiuara/ui" {
 *     interface KapiCustomTones extends Record<keyof typeof toneFamilies, true> {}
 *   }
 *
 * Es global a propósito (como el `DefaultTheme` de styled-components): el conjunto de familias es
 * de la app, no de cada llamada, así que un argumento de tipo por componente sólo forzaría a
 * repetirlo en cada uso.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- se amplía desde la app
export interface KapiCustomTones {}

/** Los nombres de las familias que la app declaró en `KapiCustomTones` (ninguno, si no declaró). */
export type KapiFamilyTone = Extract<keyof KapiCustomTones, string>;

/** Un tono de la librería o una familia de la app: lo que aceptan los componentes con familias. */
export type KapiToneName = KapiTone | KapiFamilyTone;

/** Valor viejo de `danger` que todavía se acepta (toasts y `kapiAlertDialog()`): mapea a `danger`. */
export type KapiLegacyDangerTone = "error";

/** Forma de un badge: `subtle` (fondo suave + borde) o `solid` (color pleno). */
export type KapiBadgeAppearance = "subtle" | "solid";

const TONES: ReadonlySet<string> = new Set<KapiTone>([
  "neutral",
  "primary",
  "success",
  "info",
  "warning",
  "danger"
]);

/**
 * `true` si el valor es el nombre de una familia propia: un texto que no es un tono, el alias
 * `error` ni una forma (`solid`…). No dice si está registrada; eso lo ve `useToneLook`.
 */
export const isFamilyTone = (value: unknown): value is KapiFamilyTone =>
  typeof value === "string" && !RESERVED_TONE_NAMES.has(value);

const APPEARANCES: ReadonlySet<string> = new Set<KapiBadgeAppearance>(["subtle", "solid"]);

/** `true` si el valor es un `KapiTone` canónico. */
export const isKapiTone = (value: unknown): value is KapiTone =>
  typeof value === "string" && TONES.has(value);

/** Pasa el alias deprecado `error` a `danger`; el resto queda igual. */
export const normalizeTone = <T extends string>(value: T | KapiLegacyDangerTone): T | "danger" =>
  value === "error" ? "danger" : (value as T);

/**
 * Único lugar donde se resuelven las props renombradas: gana la canónica (`tone`); si falta, la
 * deprecada (`variant`, `color`…); si faltan las dos, el default. `error` se lee como `danger`.
 */
export const resolveTone = <T extends string, F extends string | undefined = T>(
  tone: T | KapiLegacyDangerTone | undefined,
  legacy: T | KapiLegacyDangerTone | undefined,
  fallback: F
): T | F | "danger" => {
  const value = tone ?? legacy;
  return value === undefined ? fallback : normalizeTone(value);
};

/**
 * Color y forma de un badge. Antes `variant` era el color y `tone` la forma; ahora es al revés.
 * Los dos conjuntos de valores no se cruzan, así que se decide por el valor: un color en `variant`
 * o una forma en `tone` es la API vieja (deprecada) y sigue funcionando. La forma nueva gana.
 */
export const resolveBadgeLook = (
  tone: KapiTone | KapiBadgeAppearance | undefined,
  variant: KapiBadgeAppearance | KapiTone | undefined
): { tone: KapiTone; appearance: KapiBadgeAppearance } => ({
  tone: isKapiTone(tone) ? tone : isKapiTone(variant) ? variant : "neutral",
  appearance: isAppearance(variant) ? variant : isAppearance(tone) ? tone : "subtle"
});

const isAppearance = (value: unknown): value is KapiBadgeAppearance =>
  typeof value === "string" && APPEARANCES.has(value);

/** Forma de un botón: `solid` (color pleno), `outline` (borde de color), `tonal` (fondo suave) o `ghost` (sin fondo). */
export type KapiButtonAppearance = "solid" | "outline" | "tonal" | "ghost";

/**
 * Valores viejos de `variant` en `KapiButton`, que mezclaban color y forma. Siguen andando: se leen
 * por valor como su par `tone` + `variant` (ver `resolveButtonLook`).
 */
export type KapiLegacyButtonVariant =
  | "default"
  | "primary"
  | "danger"
  | "success"
  | "warning"
  | "info"
  | "tonal"
  | "ghost"
  | "outline-primary"
  | "outline-success"
  | "outline-warning"
  | "outline-danger"
  | "tonal-primary"
  | "tonal-success"
  | "tonal-warning"
  | "tonal-danger";

type ButtonLook = { tone: KapiTone; appearance: KapiButtonAppearance };

const BUTTON_APPEARANCES: ReadonlySet<string> = new Set<KapiButtonAppearance>([
  "solid",
  "outline",
  "tonal",
  "ghost"
]);

/** Par canónico de cada valor viejo que no es una forma (`tonal` y `ghost` ya lo son). */
const LEGACY_BUTTON_LOOK: Record<string, ButtonLook> = {
  default: { tone: "neutral", appearance: "solid" },
  primary: { tone: "primary", appearance: "solid" },
  danger: { tone: "danger", appearance: "solid" },
  success: { tone: "success", appearance: "solid" },
  warning: { tone: "warning", appearance: "solid" },
  info: { tone: "info", appearance: "solid" },
  "outline-primary": { tone: "primary", appearance: "outline" },
  "outline-success": { tone: "success", appearance: "outline" },
  "outline-warning": { tone: "warning", appearance: "outline" },
  "outline-danger": { tone: "danger", appearance: "outline" },
  "tonal-primary": { tone: "primary", appearance: "tonal" },
  "tonal-success": { tone: "success", appearance: "tonal" },
  "tonal-warning": { tone: "warning", appearance: "tonal" },
  "tonal-danger": { tone: "danger", appearance: "tonal" }
};

/**
 * Color y forma de un botón. Antes `variant` llevaba las dos cosas (`outline-danger`); ahora el color
 * va en `tone` y la forma en `variant`. Se decide por el valor: una forma en `variant` es la API
 * nueva; un valor combinado es la vieja (deprecada) y se lee como su par. Si llegan las dos, gana
 * `tone`. Sin `tone`, el color es `neutral`, salvo `variant="tonal"` sola, que siempre fue primary.
 */
export const resolveButtonLook = (
  tone: KapiTone | undefined,
  variant: KapiButtonAppearance | KapiLegacyButtonVariant | undefined
): ButtonLook => {
  if (variant !== undefined && BUTTON_APPEARANCES.has(variant)) {
    const appearance = variant as KapiButtonAppearance;
    return { tone: tone ?? (appearance === "tonal" ? "primary" : "neutral"), appearance };
  }
  const legacy = variant === undefined ? undefined : LEGACY_BUTTON_LOOK[variant];
  return { tone: tone ?? legacy?.tone ?? "neutral", appearance: legacy?.appearance ?? "solid" };
};

/**
 * Sufijo de la clase `kapi-btn--*` de un color y una forma (`null`: el botón por defecto). Neutral
 * no tiene relleno propio: `solid` y `outline` son el botón por defecto (borde + card).
 */
export const buttonLookModifier = ({ tone, appearance }: ButtonLook): string | null => {
  if (tone === "neutral") {
    return appearance === "tonal" ? "tonal-neutral" : appearance === "ghost" ? "ghost" : null;
  }
  return appearance === "solid" ? tone : `${appearance}-${tone}`;
};

/** Colores que dibuja un ítem de menú o de acciones de tabla. */
export type KapiMenuItemTone = Extract<KapiTone, "danger">;

/** Color de un ítem de menú: gana `tone`; si falta, el viejo `danger: true` es `danger`. */
export const resolveMenuItemTone = (
  tone: KapiMenuItemTone | undefined,
  danger: boolean | undefined
): KapiMenuItemTone | undefined => tone ?? (danger === true ? "danger" : undefined);
