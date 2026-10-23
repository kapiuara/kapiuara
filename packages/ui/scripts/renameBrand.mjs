// Cambio de nombre de la marca (lógica pura). El nombre de trabajo es provisorio: todo el repo lo escribe
// solo en tres formas (`kapiuara`, `Kapiuara`, `KAPIUARA`), así un renombre es un reemplazo mecánico que conserva la forma.

/** Nombre actual de la marca, en minúsculas. El script de renombre lo actualiza junto con el resto. */
export const BRAND = "kapiuara";

/** Nombres ajenos que contienen la marca (productos de terceros citados en la documentación): no se tocan. */
export const THIRD_PARTY = ["Capy.ai", "HappyCapy"];

/** Un nombre nuevo válido: minúsculas, empieza con letra, sin separadores (sirve de scope, prefijo y clase CSS). */
export const isValidBrand = (name) => /^[a-z][a-z0-9]*$/.test(name);

/** Las tres formas de un nombre: `kapiuara` / `Kapiuara` / `KAPIUARA`. */
export const brandForms = (name) => ({
  lower: name,
  pascal: name.charAt(0).toUpperCase() + name.slice(1),
  upper: name.toUpperCase()
});

// El nombre es válido (`isValidBrand`): no trae caracteres especiales de regex.
const brandPattern = (name) => new RegExp(name, "gi");

/** Reemplaza los nombres ajenos por marcadores que el renombre no toca; `restore` los devuelve. */
const protectThirdParty = (text) => {
  const masked = THIRD_PARTY.reduce((acc, name, i) => acc.split(name).join(`\uE000${i}\uE000`), text);
  return { masked, restore: (out) => out.replace(/\uE000(\d+)\uE000/g, (_, i) => THIRD_PARTY[Number(i)]) };
};

/** Apariciones de la marca con otra capitalización (mezcla de mayúsculas y minúsculas): rompen el renombre mecánico. */
export const offCasings = (text, from = BRAND) => {
  const { lower, pascal, upper } = brandForms(from);
  const { masked } = protectThirdParty(text);
  return (masked.match(brandPattern(from)) ?? []).filter((m) => m !== lower && m !== pascal && m !== upper);
};

/**
 * Renombra la marca en un texto conservando la forma de cada aparición. Lanza si encuentra otra
 * capitalización (no hay forma de saber cuál corresponde). Devuelve el texto y la cantidad de reemplazos.
 */
export const renameBrand = (text, from, to) => {
  const off = offCasings(text, from);
  if (off.length > 0) throw new Error(`Capitalización no soportada: ${[...new Set(off)].join(", ")}`);
  const source = brandForms(from);
  const target = brandForms(to);
  const { masked, restore } = protectThirdParty(text);
  let count = 0;
  const out = masked.replace(brandPattern(from), (m) => {
    count += 1;
    return m === source.upper ? target.upper : m === source.pascal ? target.pascal : target.lower;
  });
  return { text: restore(out), count };
};

/** Ruta con cada segmento renombrado (`KapiuaraTable.tsx` → `AcmeTable.tsx`). */
export const renamePath = (path, from, to) => renameBrand(path, from, to).text;
