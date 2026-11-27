import { defineSlots } from "../slotsLogic";

/**
 * Partes de `offcanvas` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Reusa las clases del marco del modal (`kapi-modal__title` / `__sub` / `__x`) para la cabecera, igual que
 * `splitModal`: el valor de cada parte es la clase que ya tenía, así que tres componentes pueden declarar
 * la misma clase bajo su propio nombre. El `data-slot` dice qué componente dibujó el elemento
 * (`offcanvas-title`, no `modal-title`); la clase `.kapi-modal__title` sigue alcanzando a los tres.
 *
 * `root` es el `<dialog>` que ubica las tarjetas; `dock` es el contenedor que envuelve siempre al panel
 * principal (su modificador `--companion` es un estado, y lo arma `companionDockClasses`).
 * `panel` es la tarjeta principal. El panel acompañante es una tarjeta más (lleva también la clase de
 * `panel`) y tiene partes propias (`companion*`), así `classNames.head` no toca a las dos cabeceras.
 */
export const OFFCANVAS_SLOTS = defineSlots("offcanvas", {
  root: "kapi-offc",
  dock: "kapi-offc__dock",
  panel: "kapi-offc__panel",
  resize: "kapi-offc__resize",
  head: "kapi-offc__head",
  title: "kapi-modal__title",
  subtitle: "kapi-modal__sub",
  close: "kapi-modal__x",
  body: "kapi-offc__body",
  footer: "kapi-offc__foot",
  companion: "kapi-offc__companion",
  companionHead: "kapi-offc__head",
  companionTitle: "kapi-modal__title",
  companionSubtitle: "kapi-modal__sub",
  companionClose: "kapi-modal__x",
  companionBody: "kapi-offc__body",
  companionFooter: "kapi-offc__foot"
} as const);
