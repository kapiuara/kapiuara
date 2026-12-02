// Escribe las entradas CSS OPT-IN del paquete: copias de `src/styles/<hoja>.css` en `dist/`.
//
// Van aparte del pipeline de CSS por componente a propósito: `collectSrcCss` sólo recoge el CSS que
// importa un módulo de `src`, y a estas hojas no las importa nadie — es el consumidor el que decide
// si las quiere. Corre después de `vite build`, como scripts/layer-css.mjs.
//
// La lista está acá y no en `package.json` porque el `exports` ya la nombra: el test de contrato
// exige que las dos coincidan, así una hoja nueva sin su export (o al revés) se ve en rojo.
import { copyFileSync, statSync } from "node:fs";
import { URL } from "node:url";

export const HOJAS = ["host", "prose", "mantine-compat", "fonts", "fonts-ucu"];

for (const hoja of HOJAS) {
  const destino = new URL(`../dist/${hoja}.css`, import.meta.url);
  copyFileSync(new URL(`../src/styles/${hoja}.css`, import.meta.url), destino);

  // El `exports` del paquete apunta acá. Si la copia no quedó, el build tiene que caerse ahora y
  // no el consumidor con un 404 al importar `@kapiuara/ui/<hoja>.css`.
  if (statSync(destino).size === 0) {
    throw new Error(`dist/${hoja}.css quedó vacío: el export ./${hoja}.css serviría un archivo sin reglas`);
  }
}
