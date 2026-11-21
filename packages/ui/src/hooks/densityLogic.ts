/**
 * Densidad de la interfaz: qué tan apretados o holgados son los controles. Es el mismo conjunto de
 * componentes en tres escalas de alto: `compact` para pantallas administrativas con mucha
 * información, `default` (la de siempre) y `comfortable` para portales públicos y uso táctil.
 */
export type KapiDensity = "compact" | "default" | "comfortable";

const DENSITIES: ReadonlySet<string> = new Set<KapiDensity>(["compact", "default", "comfortable"]);

/** `true` si `value` es una densidad que conoce la librería. */
export const isDensity = (value: string): value is KapiDensity => DENSITIES.has(value);

/**
 * Valor del atributo `data-density` de la raíz `.kapi`. La densidad de base no escribe nada (la
 * salida por defecto no cambia, y los tokens de `tokens.css` no tienen bloque para ella); las otras
 * dos escriben su nombre, que es el que lee el CSS. Un valor desconocido se trata como la base:
 * un atributo que el CSS no conoce no haría nada y parecería un error de la librería.
 */
export const densityAttribute = (density: KapiDensity | undefined): "compact" | "comfortable" | undefined =>
  density === "compact" || density === "comfortable" ? density : undefined;
