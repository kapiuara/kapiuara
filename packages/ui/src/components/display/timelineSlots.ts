import { defineSlots } from "../slotsLogic";

/**
 * Partes de `timeline` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su
 * CSS lo siga.
 *
 * **La clase del punto es `kapi-tl-dot`, no `kapi-timeline__dot`.** La segunda no existe suelta en
 * ningún CSS del paquete: sólo están sus modificadores de tono (`kapi-timeline__dot--danger`…), así
 * que la regla 4 del gate la rechazaría. La clase que de verdad dibuja el punto es la primitiva
 * `.kapi-tl-dot` de `kapi.css`, y es la que se declara (`kapi-timeline__dot` queda en `NOT_A_SLOT`
 * con el motivo, como `kapi-tabletools__chip`). `timelineDotClass` sigue armando las dos.
 *
 * El punto NO se dibuja cuando el ítem trae `marker`: ahí el nodo del consumidor reemplaza al punto
 * entero, que es justamente lo que `marker` quiere decir.
 *
 * `text: null` y `date: null`: las dos líneas del cuerpo llevan `.kapi-strong` y `.kapi-muted`,
 * primitivas de tipografía COMPARTIDAS por toda la librería; declararlas como la clase de estas
 * partes haría creer que son contrato de `timeline`. Las partes igual sirven: las dos líneas quedan
 * direccionables por `data-slot` y por `classNames`, que sin esto sólo se alcanzaban como `body`.
 */
export const TIMELINE_SLOTS = defineSlots("timeline", {
  root: "kapi-timeline",
  item: "kapi-timeline__item",
  rail: "kapi-timeline__rail",
  dot: "kapi-tl-dot",
  body: "kapi-timeline__body",
  text: null,
  date: null
} as const);
