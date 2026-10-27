// Decide si un texto de una línea quedó cortado por el ellipsis. Se compara el ancho del CONTENIDO
// contra el ancho DISPONIBLE, y los dos se miden en elementos distintos a propósito: ver KapiTruncate.

/**
 * Tolerancia en px. `scrollWidth` y `clientWidth` llegan redondeados a entero, así que una diferencia
 * de un sub-píxel (zoom, `transform`, un ancho fraccionario) no es truncado: sin esto el tooltip
 * aparecería sobre textos que se leen completos.
 */
const SLACK = 1;

/**
 * `true` cuando el contenido no entra en el ancho disponible y por lo tanto el ellipsis está cortando.
 * `contentWidth` es el ancho intrínseco del texto (`scrollWidth` del elemento con `overflow: hidden`) y
 * `availableWidth` el del contenedor que le impone el límite (`clientWidth`).
 */
export const isTruncated = (contentWidth: number, availableWidth: number): boolean =>
  contentWidth - availableWidth > SLACK;
