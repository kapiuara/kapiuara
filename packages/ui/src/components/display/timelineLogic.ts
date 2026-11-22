import { isFamilyTone, type KapiFamilyTone } from "../tone";

/** Tonos propios de la línea de tiempo. `muted` no es un `KapiTone`: es gris apagado, sólo de acá. */
export type KapiTimelineTone = "primary" | "success" | "info" | "warning" | "danger" | "muted";

/** El tono de un ítem: uno propio de la línea de tiempo o una familia de la app (`toneFamilies`). */
export type KapiTimelineToneName = KapiTimelineTone | KapiFamilyTone;

const TIMELINE_TONES: ReadonlySet<string> = new Set<KapiTimelineTone>([
  "primary",
  "success",
  "info",
  "warning",
  "danger",
  "muted"
]);

/**
 * `true` si el valor es un tono propio de la línea de tiempo. Hace falta además de `isFamilyTone`
 * porque `muted` es de acá y NO está en los nombres reservados: sin este filtro, `tone="muted"` se
 * leería como una familia sin registrar, caería al default y avisaría por consola.
 */
export const isTimelineTone = (value: unknown): value is KapiTimelineTone =>
  typeof value === "string" && TIMELINE_TONES.has(value);

/**
 * Clase del punto según el tono (default `primary`). `family` lo dibuja con los slots locales
 * (`--kapi-tone`) que el componente pone inline, que es cómo entra una familia propia de la app.
 */
export const timelineDotClass = (tone?: KapiTimelineTone | undefined, family = false): string =>
  `kapi-tl-dot kapi-timeline__dot--${family ? "family" : (tone ?? "primary")}`;

/**
 * Si el tono de un ítem lo resuelve la línea de tiempo (uno propio, o nada) o hay que preguntarle
 * al resolver de familias. Separado del `.tsx` para poder testear la decisión sin montar nada.
 */
export const needsToneResolver = (tone: KapiTimelineToneName | undefined): boolean =>
  tone !== undefined && !isTimelineTone(tone) && isFamilyTone(tone);

/** El último ítem no dibuja el conector hacia abajo. */
export const showConnector = (index: number, total: number): boolean => index < total - 1;
