import { defineSlots } from "../slotsLogic";

/**
 * Partes de `confirm` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Sin `root`, igual que `shortcutsHelp`: `KapiConfirm` no dibuja un contenedor propio, es el contenido de
 * un `KapiModal` (`size="sm"`, sin header) y su `className`/`style`/`id` van a la tarjeta de ese modal.
 * Las cinco partes son las del cuerpo; `input` es la caja del campo de texto (prop `input`). `icon` lleva además `--<tono>` como modificador, que no es una parte.
 *
 * `KapiDialogHost` dibuja las mismas partes en su diálogo de aviso (`kapiAlertDialog`), así que usa esta tabla.
 */
export const CONFIRM_SLOTS = defineSlots("confirm", {
  icon: "kapi-confirm__icon",
  title: "kapi-confirm__title",
  message: "kapi-confirm__msg",
  input: "kapi-confirm__input",
  error: "kapi-confirm__error"
} as const);
