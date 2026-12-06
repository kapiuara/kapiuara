import { RESERVED_TONE_NAMES } from "../hooks/toneFamilyLogic";

/**
 * Vocabulario de color compartido: todo componente con un color semántico lo pide con la prop
 * `tone`, con valores de `KapiTone` (o un subconjunto). `danger` es el nombre canónico del rojo.
 */
export type KapiTone = "neutral" | "primary" | "success" | "info" | "warning" | "danger";

/**
 * Familias de tono propias de la app, por nombre. Vacía a propósito: la librería no sabe cómo se
 * llaman. La app registra las suyas (`toneFamilies` en `KapiRoot`/`KapiShell`) y las declara acá
 * con una ampliación de módulo, y desde ahí `tone="navy"` compila en los componentes que lo
 * aceptan, con autocompletado, y un nombre que no declaró sigue siendo un error de tipos:
 *
 *   const toneFamilies = defineToneFamilies({ navy: { color: "#1f4e9c" } });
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

/**
 * Forma de un badge: `subtle` (fondo suave + borde), `solid` (color pleno) o `plain` (sin pastilla:
 * el texto en tinta y sólo el punto o el ícono en el color del tono, para un estado en una línea).
 */
export type KapiBadgeAppearance = "subtle" | "solid" | "plain";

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

/** `true` si el valor es un `KapiTone` canónico. */
export const isKapiTone = (value: unknown): value is KapiTone =>
  typeof value === "string" && TONES.has(value);

/**
 * Forma de un botón: `solid` (color pleno), `outline` (borde de color), `tonal` (fondo suave), `ghost`
 * (sin fondo) o `link` (texto subrayado, sin la caja del control).
 */
export type KapiButtonAppearance = "solid" | "outline" | "tonal" | "ghost" | "link";

type ButtonLook = { tone: KapiTone; appearance: KapiButtonAppearance };

/**
 * Color y forma de un botón: el color va en `tone` y la forma en `variant`. Sin `tone`, el color es
 * `neutral`, salvo `variant="tonal"` y `variant="link"` solas, que son primary (un link es primary).
 */
export const resolveButtonLook = (
  tone: KapiTone | undefined,
  variant: KapiButtonAppearance | undefined
): ButtonLook => {
  const appearance = variant ?? "solid";
  return {
    tone: tone ?? (appearance === "tonal" || appearance === "link" ? "primary" : "neutral"),
    appearance
  };
};

/**
 * Sufijo de la clase `kapi-btn--*` de un color y una forma (`null`: el botón por defecto). Neutral
 * no tiene relleno propio: `solid` y `outline` son el botón por defecto (borde + card).
 */
export const buttonLookModifier = ({ tone, appearance }: ButtonLook): string | null => {
  if (appearance === "link") return `link-${tone}`;
  if (tone === "neutral") {
    return appearance === "tonal" ? "tonal-neutral" : appearance === "ghost" ? "ghost" : null;
  }
  return appearance === "solid" ? tone : `${appearance}-${tone}`;
};

/** Colores que dibuja un ítem de menú o de acciones de tabla. */
export type KapiMenuItemTone = Extract<KapiTone, "danger">;
