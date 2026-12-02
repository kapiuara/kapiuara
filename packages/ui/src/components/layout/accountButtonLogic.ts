// Lógica pura de KapiAccountButton.

/**
 * Nombre accesible del disparador de cuenta: el texto con `{name}` reemplazado por el nombre. Se
 * reemplaza con una función para que un `$&` o `$1` dentro del nombre no se interprete.
 */
export const accountTriggerLabel = (template: string, name: string): string =>
  template.replaceAll("{name}", () => name);
