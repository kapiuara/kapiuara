import { defineSlots } from "../slotsLogic";

/**
 * Partes de `fab` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `KapiFab` dibuja varios bloques (`kapi-fab-wrap`, `kapi-fab-panel`, `kapi-fab-act`, `kapi-fab-main`):
 * son partes de UN componente. La clase de cada parte NO lleva el prefijo del componente, y está bien:
 * el valor es la clase que ya tenía. La raíz es el contenedor flotante (`kapi-fab-wrap`).
 */
export const FAB_SLOTS = defineSlots("fab", {
  root: "kapi-fab-wrap",
  panel: "kapi-fab-panel",
  panelHead: "kapi-fab-panel__head",
  panelTitle: "kapi-fab-panel__title",
  panelClose: "kapi-fab-panel__close",
  panelBody: "kapi-fab-panel__body",
  actions: "kapi-fab-actions",
  action: "kapi-fab-act",
  actionLabel: "kapi-fab-act__label",
  actionButton: "kapi-fab-act__btn",
  main: "kapi-fab-main",
  mainIcon: "kapi-fab-main__ico"
} as const);
