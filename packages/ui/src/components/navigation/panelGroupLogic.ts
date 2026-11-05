// Lógica pura de KapiPanelGroup (sin React): se testea acá, no en el markup.

/** Tope visual del contador: por encima se muestra "999+". */
export const PANEL_GROUP_COUNT_MAX = 999;

/**
 * Estado abierto efectivo: el controlado (si existe) gana sobre el interno.
 * @deprecated Interno, se quita en 1.0: usa `open ?? internalOpen` en su lugar (KapiPanelGroup ya resuelve solo su
 * estado controlado).
 */
export const resolveOpen = (controlled: boolean | undefined, internal: boolean): boolean =>
  controlled ?? internal;

/** Clases del contenedor raíz. */
export const panelGroupClasses = ({
  open,
  disabled,
  className
}: {
  open: boolean;
  disabled?: boolean | undefined;
  className?: string | undefined;
}): string =>
  ["kapi-panelgroup", open && "kapi-panelgroup--open", disabled && "kapi-panelgroup--disabled", className]
    .filter(Boolean)
    .join(" ");

/**
 * Texto del contador. Devuelve `null` si no hay contador (`undefined`/`null`/`NaN`),
 * así el `0` sí se muestra. Los negativos y decimales se normalizan a un entero >= 0.
 */
export const formatCount = (
  count: number | null | undefined,
  max: number = PANEL_GROUP_COUNT_MAX
): string | null => {
  if (count == null || Number.isNaN(count)) return null;
  const n = Math.max(0, Math.trunc(count));
  return n > max ? `${max}+` : String(n);
};
