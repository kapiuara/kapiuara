// Lógica pura de KapiVariableText: reconocer `{{nombre}}` en un texto, completarlo y buscar en la lista.
import { filterGroups } from "../groupSearchLogic";

/** Una variable que se puede insertar en un texto como `{{name}}`. */
export type KapiVariable = {
  /** Lo que va entre llaves. Se compara tal cual, con mayúsculas. */
  name: string;
  /** Rótulo a la vista, en la lista y en la ayuda bajo el campo. */
  label: string;
  /** Título del grupo en la lista. Las que no tienen van primero, sin título. */
  group?: string | undefined;
  /** Valor de ejemplo: se ve en la lista y lo usa `fillVariables`. */
  example?: string | undefined;
  /** El texto tiene que llevarla (ver `missingVariables`). */
  required?: boolean | undefined;
};

/** Un tramo del texto. Unidos en orden dan el texto original, carácter por carácter. */
export type VariableSegment = {
  kind: "text" | "known" | "unknown";
  text: string;
  start: number;
  /** El nombre entre las llaves, sin espacios en los bordes (`""` en un tramo de texto). */
  name: string;
};

/** Lo que se está escribiendo después de `{{`: el tramo a reemplazar y lo que se busca. */
export type VariableTrigger = { start: number; end: number; query: string };

const TOKEN = /\{\{([^{}\n]*)\}\}/g;
/** El resto de una variable que ya estaba cerrada: sólo lo que puede ser su nombre, nunca prosa. */
const TOKEN_TAIL = /^[\p{L}\p{N}_.-]*\s*\}\}/u;

const nameSet = (variables: readonly KapiVariable[]) => new Set(variables.map((v) => v.name));

/** Parte el texto en tramos de texto, variables conocidas y desconocidas. */
export const splitVariables = (text: string, variables: readonly KapiVariable[]): VariableSegment[] => {
  const known = nameSet(variables);
  const segments: VariableSegment[] = [];
  let at = 0;
  const addText = (end: number) => {
    if (end > at) segments.push({ kind: "text", text: text.slice(at, end), start: at, name: "" });
  };
  for (const match of text.matchAll(TOKEN)) {
    addText(match.index);
    const name = match[1]!.trim();
    segments.push({ kind: known.has(name) ? "known" : "unknown", text: match[0], start: match.index, name });
    at = match.index + match[0].length;
  }
  addText(text.length);
  return segments;
};

const namesIn = (text: string): Set<string> =>
  new Set(Array.from(text.matchAll(TOKEN), (match) => match[1]!.trim()));

/** Los nombres entre llaves que no están en la lista, sin repetir y en el orden del texto. */
export const unknownVariables = (text: string, variables: readonly KapiVariable[]): string[] => {
  const known = nameSet(variables);
  return [...namesIn(text)].filter((name) => !known.has(name));
};

/** Las variables de la lista que el texto usa, sin repetir y en el orden del texto. */
export const usedVariables = <V extends KapiVariable>(text: string, variables: readonly V[]): V[] =>
  [...namesIn(text)].flatMap((name) => variables.find((v) => v.name === name) ?? []);

/** Las obligatorias (`required`) que faltan en el texto. Qué hacer con eso lo decide la app. */
export const missingVariables = <V extends KapiVariable>(text: string, variables: readonly V[]): V[] => {
  const used = namesIn(text);
  return variables.filter((v) => v.required && !used.has(v.name));
};

/**
 * El texto con cada variable reemplazada por su valor: el de `values`, o su `example`. Lo que no tiene
 * valor y lo desconocido quedan como están. Devuelve texto plano: para ponerlo en un HTML hay que escaparlo.
 */
export const fillVariables = (
  text: string,
  variables: readonly KapiVariable[],
  values: Readonly<Record<string, string | undefined>> = {}
): string =>
  text.replace(TOKEN, (token: string, raw: string) => {
    const variable = variables.find((v) => v.name === raw.trim());
    if (!variable) return token;
    const own = Object.hasOwn(values, variable.name) ? values[variable.name] : undefined;
    return own ?? variable.example ?? token;
  });

/** Lo escrito después de un `{{` sin cerrar, con el cursor en `caret`; `null` si no hay ninguno. */
export const variableTrigger = (text: string, caret: number): VariableTrigger | null => {
  if (caret < 2) return null;
  const start = text.lastIndexOf("{{", caret - 2);
  if (start < 0) return null;
  const query = text.slice(start + 2, caret);
  if (/[{}\n]/.test(query)) return null;
  const tail = TOKEN_TAIL.exec(text.slice(caret));
  return { start, end: caret + (tail ? tail[0].length : 0), query };
};

export type VariableGroup = { label: string; items: { variable: KapiVariable; index: number }[] };

/** Las variables que coinciden con la búsqueda, por grupo; `index` es su lugar en lo que se ve. */
export const variableGroups = (variables: readonly KapiVariable[], query: string): VariableGroup[] => {
  const groups = new Map<string, KapiVariable[]>([["", []]]);
  for (const variable of variables) {
    const label = variable.group ?? "";
    const items = groups.get(label);
    if (items) items.push(variable);
    else groups.set(label, [variable]);
  }
  let index = 0;
  return filterGroups(
    Array.from(groups, ([label, items]) => ({ label, items })).filter((g) => g.items.length > 0),
    query,
    (item) => {
      const v = item as KapiVariable;
      return `${v.label} ${v.name} ${v.group ?? ""}`;
    }
  ).map(({ label, items }) => ({
    label,
    items: items.map((variable) => ({ variable, index: index++ }))
  }));
};
