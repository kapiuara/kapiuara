import { controlSizeName, type KapiControlSize } from "../scaleLogic";

/**
 * Clases de la caja del chip de filtro, la que comparten `KapiSelect`, los pickers de fecha y
 * `KapiSearchChip`. Salen de un solo lugar para que el mismo `size` dé el mismo alto en los cuatro. `md`
 * no suma modificador: es la base. Un `size` en px usa la base con `--kapi-ctl-h` pisada en línea.
 */
export const filterChipClasses = (size?: KapiControlSize | undefined): string => {
  const step = controlSizeName(size);
  return step === "md" ? "kapi-filterchip" : `kapi-filterchip kapi-filterchip--${step}`;
};
