// Renombre de la marca y del prefijo de código (lógica pura).
//
// El repo escribe DOS tokens, cada uno en tres formas:
//
//   - la marca (`kapiuara`): scope de npm, dominio, organización y repo;
//   - el prefijo del código (`kapi`): componentes y tipos, tokens y clases CSS,
//     claves de localStorage, `@layer`, nombres de archivo.
//
// Así cada renombre es un reemplazo mecánico que conserva la forma de cada aparición.

/** La marca, en minúsculas: scope de npm, dominio, organización y repo. */
export const BRAND = "kapiuara";

/** El prefijo del código, en minúsculas: componentes, tipos, CSS, storage y nombres de archivo. */
export const PREFIX = "kapi";

/** Nombres ajenos que contienen un token (productos de terceros citados en la documentación): no se tocan. */
export const THIRD_PARTY = ["Capy.ai", "HappyCapy"];

/** Un nombre nuevo válido: minúsculas, empieza con letra, sin separadores (sirve de scope, prefijo y clase CSS). */
export const isValidBrand = (name) => /^[a-z][a-z0-9]*$/.test(name);

/** Las tres formas de un nombre: `kapi` / `Kapi` / `KAPI`. */
export const brandForms = (name) => ({
  lower: name,
  pascal: name.charAt(0).toUpperCase() + name.slice(1),
  upper: name.toUpperCase()
});

// El nombre es válido (`isValidBrand`): no trae caracteres especiales de regex.
const brandPattern = (name) => new RegExp(name, "gi");

/**
 * El prefijo es substring de la marca (`kapi` está dentro de `kapiuara`), así que renombrar el
 * prefijo sin enmascarar la marca primero le comería el principio y dejaría `@nuevouara/ui`.
 * Esto devuelve lo que hay que proteger al renombrar `from`: la marca completa, en sus tres
 * formas, cuando `from` es su prefijo. Renombrar la marca no necesita protección, porque
 * `kapiuara` no aparece dentro de `kapi`.
 */
export const protectedBy = (from) => {
  const longer = [BRAND, PREFIX].filter((t) => t !== from && t.startsWith(from));
  return longer.flatMap((t) => Object.values(brandForms(t)));
};

// Reemplaza los textos a preservar por marcadores que el renombre no toca; `restore` los devuelve.
// El marcador envuelve el índice en U+E000 (área de uso privado), invisible en una terminal: así
// ningún número del texto original (`--kapi-space-2`, `1.5px`) se confunde con un marcador.
const protect = (text, names) => {
  // De más largo a más corto: si uno corto enmascara primero, le deja la cola sin proteger a uno largo.
  const ordered = [...new Set(names)].sort((a, b) => b.length - a.length);
  const masked = ordered.reduce((acc, name, i) => acc.split(name).join(`${i}`), text);
  return { masked, restore: (out) => out.replace(/(\d+)/g, (_, i) => ordered[Number(i)]) };
};

/** Apariciones de un token con otra capitalización (mezcla de mayúsculas y minúsculas): rompen el renombre mecánico. */
export const offCasings = (text, from = PREFIX) => {
  const { lower, pascal, upper } = brandForms(from);
  const { masked } = protect(text, [...THIRD_PARTY, ...protectedBy(from)]);
  return (masked.match(brandPattern(from)) ?? []).filter((m) => m !== lower && m !== pascal && m !== upper);
};

/**
 * Renombra un token en un texto conservando la forma de cada aparición. Lanza si encuentra otra
 * capitalización (no hay forma de saber cuál corresponde). Devuelve el texto y la cantidad de reemplazos.
 */
export const renameBrand = (text, from, to) => {
  const off = offCasings(text, from);
  if (off.length > 0) throw new Error(`Capitalización no soportada: ${[...new Set(off)].join(", ")}`);
  const source = brandForms(from);
  const target = brandForms(to);
  const { masked, restore } = protect(text, [...THIRD_PARTY, ...protectedBy(from)]);
  let count = 0;
  const out = masked.replace(brandPattern(from), (m) => {
    count += 1;
    return m === source.upper ? target.upper : m === source.pascal ? target.pascal : target.lower;
  });
  return { text: restore(out), count };
};

/** Ruta con cada segmento renombrado (`KapiTable.tsx` → `AcmeTable.tsx`). */
export const renamePath = (path, from, to) => renameBrand(path, from, to).text;
