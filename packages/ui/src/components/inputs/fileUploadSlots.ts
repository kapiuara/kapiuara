import { defineSlots } from "../slotsLogic";

/**
 * Partes de `fileUpload` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root` es el envoltorio (zona + lista; recibe `className`/`style`) y `zone` es la zona de carga, el
 * `role="button"` que se hace clic, se arrastra o se pega. `icon`, `body`, `title` y `hint` son su contenido.
 * `input` es el `<input type="file" hidden>`: no se ve, pero lleva la clase.
 *
 * La lista (`list`) sólo existe con archivos; cada archivo (`file`) tiene su `fileIcon`, `name`, `size` y el
 * botón de quitar (`remove`, sin clase propia: `.kapi-upload__file button` lo estiliza por descendiente).
 * `progress` es el `KapiProgress` de cada archivo, que sólo sale con `progress(file, i)`: el componente lo
 * nombra como parte suya pasándole `{...slot(SLOTS, "progress", classNames)}`, y `KapiProgress` deja ganar
 * ese `data-slot`. Por eso el elemento dice `fileUpload-progress` y no `progress-root`, y el resto de las
 * partes del progreso (barra, relleno, etiqueta) siguen siendo de `progress`.
 */
export const FILE_UPLOAD_SLOTS = defineSlots("fileUpload", {
  root: "kapi-upload-wrap",
  zone: "kapi-upload",
  icon: "kapi-upload__ico",
  body: "kapi-upload__body",
  title: "kapi-upload__t",
  hint: "kapi-upload__s",
  input: "kapi-upload__input",
  list: "kapi-upload__list",
  file: "kapi-upload__file",
  fileIcon: "kapi-upload__fileico",
  name: "kapi-upload__name",
  size: "kapi-upload__size",
  remove: null,
  progress: "kapi-upload__progress"
} as const);
