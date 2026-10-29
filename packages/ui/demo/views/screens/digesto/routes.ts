import { buildHash } from "../../../useHashRoute";
import { NORMAS, NORMA_VISOR_ID, getNorma, type Norma } from "./mock";

/** Secciones del grupo "Pantallas" que forman el Digesto. */
export const DIGESTO_SECTIONS = {
  inicio: "digesto-inicio",
  buscador: "digesto",
  norma: "norma"
} as const;

/** La norma que abre el visor: la de la ruta, o la de ejemplo si la ruta no trae id (o trae uno que no existe). */
export const normaDeRuta = (param: string): Norma =>
  getNorma(param) ?? getNorma(NORMA_VISOR_ID) ?? (NORMAS[0] as Norma);

/** Hash de la ruta de una norma, para que el título del resultado sea un enlace de verdad. */
export const hrefNorma = (id: string): string => `#/pantallas/${DIGESTO_SECTIONS.norma}/${id}`;

/** Hash del buscador con una búsqueda ya armada (`param` sale de `paramBusqueda`). */
export const hrefBuscador = (param: string): string =>
  buildHash("pantallas", DIGESTO_SECTIONS.buscador, param);
