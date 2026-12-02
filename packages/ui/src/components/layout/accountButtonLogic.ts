// Lógica pura de KapiAccountButton.

/** El texto del disparador partido alrededor de `{name}`. */
export type AccountTriggerParts = { before: string; after: string };

/**
 * Parte el texto del disparador (`"Cuenta de {name}"`) en lo que va antes y después del nombre.
 * El botón dibuja esas dos partes sólo para lectores de pantalla y el nombre visible en el medio,
 * así el nombre accesible sale del contenido y siempre contiene el texto que se ve (WCAG 2.5.3).
 * Sin `{name}`, todo el texto va antes del nombre.
 */
export const accountTriggerParts = (template: string): AccountTriggerParts => {
  const at = template.indexOf("{name}");
  if (at === -1) return { before: `${template} `, after: "" };
  return { before: template.slice(0, at), after: template.slice(at + "{name}".length) };
};
