/**
 * En qué franja de ancho está la cáscara. Son TRES y no dos, y el motivo es medible: entre el
 * breakpoint móvil y una ventana cómoda, el panel se come un tercio del ancho útil.
 *
 * Con rail (92px) y panel (258px) abiertos, el contenido queda en 930px a 1280, 674 a 1024, 550
 * a 900 y 484 a 834 —un iPad en vertical—. O sea que abajo de 1024 el panel cuesta más de lo que
 * aporta: plegado a su riel de 44px devuelve 214px, un 31% más de ancho para el contenido.
 */
export type KapiShellZone = "mobile" | "narrow" | "wide";

/** La franja, a partir de las dos media queries de la cáscara. */
export const shellZone = (isMobile: boolean, isNarrow: boolean): KapiShellZone =>
  isMobile ? "mobile" : isNarrow ? "narrow" : "wide";

/**
 * Estado abierto/cerrado de un panel lateral al cruzar de franja (lógica pura). Devuelve el nuevo
 * estado, o `null` si no hubo cruce.
 *  - a `mobile`: se cierra, porque ahí el panel es un drawer y abierto taparía todo con su backdrop.
 *  - a `narrow`: se pliega a su riel, porque el contenido no entra con los dos abiertos.
 *  - a `wide`: vuelve al último estado que el usuario tenía donde sí había lugar.
 *
 * Sólo actúa EN EL CRUCE: si alguien abre el panel estando en `narrow`, no se lo volvemos a
 * cerrar. Una ayuda que pelea contra lo que acabás de hacer deja de ser una ayuda.
 */
export const openOnZoneCross = (
  antes: KapiShellZone,
  ahora: KapiShellZone,
  ultimoEnWide: boolean
): boolean | null => {
  if (antes === ahora) return null;
  return ahora === "wide" ? ultimoEnWide : false;
};
