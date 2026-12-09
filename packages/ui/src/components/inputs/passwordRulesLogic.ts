// Requisitos de contraseña: evaluación pura y reglas listas para `KapiPasswordRequirements`.
// Sin React (ni siquiera tipos): este módulo sale por `@kapiuara/ui/logic`, así un backend o un
// script valida con las MISMAS reglas que muestra la pantalla.

/** Textos de `KapiPasswordRequirements` (clave `passwordRequirements`). `{n}` se reemplaza por el número. */
export type KapiPasswordRequirementsLabels = {
  /** Estado de una regla cumplida, para lectores de pantalla (va después del texto de la regla). */
  met: string;
  /** Estado de una regla sin cumplir, para lectores de pantalla. */
  unmet: string;
  /** Aviso cortés, una sola vez, cuando la contraseña cumple todas las reglas. */
  allMet: string;
  /** Regla de largo mínimo; `{n}` es el mínimo. */
  minLength: string;
  /** Regla de al menos una mayúscula. */
  uppercase: string;
  /** Regla de al menos una minúscula. */
  lowercase: string;
  /** Regla de al menos un número. */
  digit: string;
  /** Regla de al menos un símbolo. */
  symbol: string;
};

export const DEFAULT_PASSWORD_REQUIREMENTS_LABELS: KapiPasswordRequirementsLabels = {
  met: "(cumplido)",
  unmet: "(pendiente)",
  allMet: "La contraseña cumple todos los requisitos",
  minLength: "Al menos {n} caracteres",
  uppercase: "Una mayúscula",
  lowercase: "Una minúscula",
  digit: "Un número",
  symbol: "Un símbolo"
};

/** Lo mínimo que se evalúa de una regla: su id y su prueba. */
export type KapiPasswordRuleCheck<Id extends string = string> = {
  /** Id estable de la regla (clave de React y del resultado). */
  id: Id;
  /** `true` si la contraseña cumple la regla. */
  test: (value: string) => boolean;
};

/** Una regla lista: su texto sale de los labels, así lo traducen el locale y la prop `labels`. */
export type KapiPasswordPresetRule<Id extends string> = KapiPasswordRuleCheck<Id> & {
  /** Texto de la regla, resuelto con los labels del componente. */
  label: (labels: KapiPasswordRequirementsLabels) => string;
};

/** Estado de una regla para un valor dado. */
export type KapiPasswordRuleState<Id extends string = string> = { id: Id; met: boolean };

/** Evalúa cada regla contra `value`, en el orden recibido. Para habilitar un envío: `.every((r) => r.met)`. */
export const evaluatePasswordRules = <Id extends string>(
  rules: readonly KapiPasswordRuleCheck<Id>[],
  value: string
): KapiPasswordRuleState<Id>[] => rules.map((rule) => ({ id: rule.id, met: rule.test(value) }));

/** Al menos `min` caracteres (cuenta caracteres, no unidades UTF-16: un emoji vale uno). */
export const passwordMinLengthRule = (min: number): KapiPasswordPresetRule<"minLength"> => ({
  id: "minLength",
  test: (value) => [...value].length >= min,
  label: (labels) => labels.minLength.replace("{n}", String(min))
});

/** Al menos una mayúscula (cualquier alfabeto: `Ñ`, `Á`). */
export const passwordUppercaseRule = (): KapiPasswordPresetRule<"uppercase"> => ({
  id: "uppercase",
  test: (value) => /\p{Lu}/u.test(value),
  label: (labels) => labels.uppercase
});

/** Al menos una minúscula (cualquier alfabeto: `ñ`, `á`). */
export const passwordLowercaseRule = (): KapiPasswordPresetRule<"lowercase"> => ({
  id: "lowercase",
  test: (value) => /\p{Ll}/u.test(value),
  label: (labels) => labels.lowercase
});

/** Al menos un número. */
export const passwordDigitRule = (): KapiPasswordPresetRule<"digit"> => ({
  id: "digit",
  test: (value) => /\p{Nd}/u.test(value),
  label: (labels) => labels.digit
});

/** Al menos un símbolo: cualquier carácter que no sea letra, número ni espacio. */
export const passwordSymbolRule = (): KapiPasswordPresetRule<"symbol"> => ({
  id: "symbol",
  test: (value) => /[^\p{L}\p{N}\s]/u.test(value),
  label: (labels) => labels.symbol
});
