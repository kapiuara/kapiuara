// Interno: leer y escribir un texto del cuestionario en un idioma sin perder los demás.
import type { KapiFormText } from "../model";
import { readOwn } from "../own";

/** En qué idioma se edita. `base` es el de un texto simple, cuando el armador ofrece varios. */
export type TextLocale = {
  locale: string;
  base?: string | undefined;
};

/** La clave de un mapa que se lee y se escribe: el locale exacto, su idioma, o el locale si no hay ninguno. */
const keyIn = (text: Record<string, string>, locale: string): string => {
  const language = locale.split(/[-_]/)[0] ?? locale;
  return readOwn(text, locale) === undefined && readOwn(text, language) !== undefined ? language : locale;
};

/** Lo que muestra el campo: sólo lo escrito en ese idioma, sin el respaldo de otro. */
export const readText = (text: KapiFormText | undefined | null, { locale, base }: TextLocale): string => {
  if (text === undefined || text === null) return "";
  if (typeof text === "string") return base === undefined || base === locale ? text : "";
  return readOwn(text, keyIn(text, locale)) ?? "";
};

/** Si no dice nada en ningún idioma. */
export const isBlankText = (text: KapiFormText | undefined | null): boolean =>
  text === undefined ||
  text === null ||
  (typeof text === "string" ? text === "" : Object.values(text).every((value) => value === ""));

/** El texto con otro valor en ese idioma. Vaciarlo quita el idioma; sin ninguno, queda `""`. */
export const writeText = (
  text: KapiFormText | undefined | null,
  value: string,
  { locale, base }: TextLocale
): KapiFormText => {
  if (text === undefined || text === null || typeof text === "string") {
    if (base === undefined || base === locale) return value;
    if (value === "") return text ?? "";
    return text === undefined || text === null || text === ""
      ? { [locale]: value }
      : { [base]: text, [locale]: value };
  }
  const key = keyIn(text, locale);
  if (value !== "") return { ...text, [key]: value };
  const rest = Object.fromEntries(Object.entries(text).filter(([name]) => name !== key));
  return Object.keys(rest).length === 0 ? "" : rest;
};
