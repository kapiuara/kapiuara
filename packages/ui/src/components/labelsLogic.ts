// Textos de los componentes (prop `labels`): defaults en castellano que se pisan por clave.

/**
 * Overrides de textos por clave (prop `labels`): cada clave puede faltar o venir en `undefined`.
 *
 * Ninguna clave de labels puede llamarse como un miembro de `Object.prototype` (`valueOf`,
 * `toString`, `constructor`, `hasOwnProperty`, `isPrototypeOf`, `propertyIsEnumerable`,
 * `toLocaleString`): TypeScript ve el miembro heredado en el tipo aparente de todo objeto literal,
 * compara su firma contra `string` y rechaza la prop ENTERA, no sólo esa clave. El consumidor ve un
 * TS2322 que nombra una clave que nunca escribió, y el contrato de arriba deja de valer para ese
 * tipo completo. Pasó con `valueOf` en `KapiFacetedSearchLabels` (hoy `valuePrefix`). Lo barre
 * `labels.types.test.tsx` sobre todo `KapiLabelRegistry`, en `pnpm typecheck`.
 */
export type KapiLabelsOverride<L> = { [K in keyof L]?: L[K] | undefined };

/** Defaults + overrides por clave. Una clave en `undefined` no borra el default. No muta. */
export const withLabels = <L extends object>(defaults: L, overrides?: KapiLabelsOverride<L>): L => {
  const out = { ...defaults };
  if (overrides)
    for (const key of Object.keys(overrides) as Array<keyof L>) {
      const value = overrides[key];
      if (value !== undefined) out[key] = value as L[keyof L];
    }
  return out;
};
