// Textos de los componentes (prop `labels`): defaults en castellano que se pisan por clave.

/** Overrides de textos por clave (prop `labels`): cada clave puede faltar o venir en `undefined`. */
export type KapiuaraLabelsOverride<L> = { [K in keyof L]?: L[K] | undefined };

/** Defaults + overrides por clave. Una clave en `undefined` no borra el default. No muta. */
export const withLabels = <L extends object>(defaults: L, overrides?: KapiuaraLabelsOverride<L>): L => {
  const out = { ...defaults };
  if (overrides)
    for (const key of Object.keys(overrides) as Array<keyof L>) {
      const value = overrides[key];
      if (value !== undefined) out[key] = value as L[keyof L];
    }
  return out;
};
