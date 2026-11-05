/**
 * Vocabulario de color compartido: todo componente con un color semántico lo pide con la prop
 * `tone`, con valores de `KapiTone` (o un subconjunto). `danger` es el nombre canónico del rojo.
 */
export type KapiTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";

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
