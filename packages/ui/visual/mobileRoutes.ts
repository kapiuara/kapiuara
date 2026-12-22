import type { CatalogRoute } from "./catalogRoutes";

/** iPhone 14/15 en CSS px, el ancho más común del parque. 375 (SE) es más angosto y aprieta más. */
export const MOBILE_VIEWPORT = { width: 390, height: 844 } as const;

/**
 * Las rutas que el gate de celular mira: las composiciones realistas —las pantallas de ejemplo,
 * donde lo responsive de verdad importa— más la cáscara, que es la única ruta donde entran el rail
 * y el panel, y el marco de aplicación (`KapiAppFrame` fijo, con el ancho del panel).
 *
 * Por qué es una lista a mano y no `readCatalogRoutes()`: el subconjunto es una decisión de COSTO
 * (cada ruta son minutos de Actions), no una derivación. Una ruta de catálogo que muestra un
 * componente suelto no agrega señal de layout que estas no tengan. `mobileRoutes.test.ts` avisa si
 * alguna deja de existir en el catálogo, así que la lista no puede quedar apuntando al vacío.
 *
 * Vive aparte de `mobile.spec.ts` para que un test de vitest la pueda leer sin importar Playwright.
 */
export const MOBILE_ROUTES: readonly CatalogRoute[] = [
  { group: "estructura", section: "shell" },
  // El marco con `layout="fixed"` y `panelWidth`: el contenido no puede reservar el ancho de un
  // panel que en celular no está acoplado (pasó en un portal real: 240px corridos contra un hueco).
  { group: "estructura", section: "marco-app" },
  // La escala 0–10 sin rótulos es una fila de once cajas: desbordaba dentro de una tarjeta angosta.
  { group: "inputs", section: "encuesta" },
  { group: "inputs", section: "encuesta-grillas" },
  { group: "inputs", section: "filas-repetibles" },
  { group: "pantallas", section: "portal" },
  { group: "pantallas", section: "personas" },
  { group: "pantallas", section: "persona" },
  { group: "pantallas", section: "tramites-inicio" },
  { group: "pantallas", section: "tramites" },
  { group: "pantallas", section: "tramite" },
  { group: "pantallas", section: "responsable" },
  { group: "pantallas", section: "planilla" },
  { group: "pantallas", section: "inscripcion" },
  { group: "pantallas", section: "chat" },
  { group: "pantallas", section: "compendio-inicio" },
  { group: "pantallas", section: "compendio" },
  { group: "pantallas", section: "politica" }
];
