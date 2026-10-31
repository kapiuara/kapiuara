import { buildHash } from "../../../useHashRoute";
import { POLITICAS, POLITICA_VISOR_ID, getPolitica, type Política } from "./mock";

/** Secciones del grupo "Pantallas" que forman el Compendio. */
export const DIGESTO_SECTIONS = {
  inicio: "compendio-inicio",
  buscador: "compendio",
  // El VALOR es el id de la sección del catálogo, y ese viaja en la URL: va sin tilde, igual
  // que `tramites` e `inscripcion`. La clave puede llevarla porque no sale de este archivo.
  política: "politica"
} as const;

/** La política que abre el visor: la de la ruta, o la de ejemplo si la ruta no trae id (o trae uno que no existe). */
export const politicaDeRuta = (param: string): Política =>
  getPolitica(param) ?? getPolitica(POLITICA_VISOR_ID) ?? (POLITICAS[0] as Política);

/** Hash de la ruta de una política, para que el título del resultado sea un enlace de verdad. */
export const hrefPolitica = (id: string): string => `#/pantallas/${DIGESTO_SECTIONS.política}/${id}`;

/** Hash del buscador con una búsqueda ya armada (`param` sale de `paramBusqueda`). */
export const hrefBuscador = (param: string): string =>
  buildHash("pantallas", DIGESTO_SECTIONS.buscador, param);
