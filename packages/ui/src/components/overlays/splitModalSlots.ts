import { defineSlots } from "../slotsLogic";

/**
 * Partes de `splitModal` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Es un modal con un panel lateral y reusa las clases del marco del modal (`kapi-modal__*`): el valor de
 * cada parte es la clase que ya tenía, así que dos componentes pueden declarar la misma clase bajo su
 * propio nombre. El `data-slot` dice qué componente dibujó el elemento (`splitModal-header`, no
 * `modal-header`); la clase `.kapi-modal__head` sigue alcanzando a los dos.
 *
 * `overlay` es el `<dialog>`; `split` es la fila que reparte las tarjetas (`--left`/`--right`/`--single`
 * son estados); `root` es la tarjeta principal (recibe `className`/`style`/`id`, como en `KapiModal`).
 * `split: null`: la clase base `.kapi-splitmodal` no la estiliza NINGÚN CSS (sólo sus modificadores y
 * `__aside`). Se sigue emitiendo, por `splitModalClasses` o por el modo `--single`, por si una app la apunta.
 * El panel lateral (`aside`) tiene partes propias (`aside*`), así `classNames.header` no toca a las dos cabeceras.
 */
export const SPLIT_MODAL_SLOTS = defineSlots("splitModal", {
  overlay: "kapi-modal-overlay",
  split: null,
  root: "kapi-modal",
  header: "kapi-modal__head",
  title: "kapi-modal__title",
  subtitle: "kapi-modal__sub",
  close: "kapi-modal__x",
  body: "kapi-modal__body",
  footer: "kapi-modal__foot",
  aside: "kapi-splitmodal__aside",
  asideHeader: "kapi-modal__head",
  asideTitle: "kapi-modal__title",
  asideClose: "kapi-modal__x",
  asideBody: "kapi-modal__body",
  asideFooter: "kapi-modal__foot"
} as const);
