/*
 * Recorrido del grafo de imports de `dist`, para verificar sobre lo EMITIDO y no sobre el fuente.
 *
 * Por qué hace falta además del test de `src/logic.ts`: ese test mira el grafo del fuente, y entre
 * el fuente y `dist` está el bundler. Un cambio de `preserveModules`, un chunk compartido o un
 * `external` mal puesto pueden meter React en la cadena de `dist/logic.js` sin tocar una línea de
 * `src`. El consumidor importa `dist`, así que la promesa se verifica ahí.
 */
/*
 * Todas las formas que traen un módulo, no sólo `from`. Un `import "./x"` DE EFECTO no tiene
 * `from`, así que con el patrón anterior era invisible: un módulo con `import "react"` pasaba el
 * gate en verde y la promesa de `/logic` rompía en el consumidor. Lo encontró el review nativo.
 * Cubre `from "x"`, `import "x"` e `import("x")` dinámico.
 */
const DESDE = /(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g;
const ES_REACT = /^react(-dom)?($|\/)/;

/**
 * Qué alcanza un módulo de `dist`, siguiendo sólo los imports relativos.
 *
 * `leer(ruta)` devuelve el contenido o `null` si no existe, y `resolver(desde, id)` da la ruta
 * absoluta de un import relativo. Se inyectan para que la función se pueda probar con un mapa.
 */
export const alcanceDe = (entrada, leer, resolver) => {
  const visto = new Set();
  const externos = new Set();
  const pendientes = [entrada];
  while (pendientes.length > 0) {
    const ruta = pendientes.pop();
    if (visto.has(ruta)) continue;
    const texto = leer(ruta);
    if (texto === null) continue;
    visto.add(ruta);
    for (const [, id] of texto.matchAll(DESDE)) {
      if (id.startsWith(".")) pendientes.push(resolver(ruta, id));
      else externos.add(id);
    }
  }
  return { modulos: visto, externos };
};

/** El motivo por el que una entrada que promete no necesitar React no cumple, o `null` si cumple. */
export const porQueNoEsPura = ({ externos }) => {
  const react = [...externos].filter((id) => ES_REACT.test(id)).sort();
  if (react.length > 0) return `importa ${react.join(", ")}`;
  if (externos.size > 0) return `importa paquetes externos: ${[...externos].sort().join(", ")}`;
  return null;
};
