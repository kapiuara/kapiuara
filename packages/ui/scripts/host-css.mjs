// Escribe la entrada opt-in del reset del host: dist/host.css, copia de src/styles/host.css.
// Va aparte del pipeline de CSS por componente a propósito: `collectSrcCss` sólo recoge el CSS que
// importa un módulo de src, y esta hoja no la importa nadie — es el consumidor el que decide.
// Corre después de `vite build`, como scripts/layer-css.mjs.
import { copyFileSync, statSync } from "node:fs";
import { URL } from "node:url";

const destino = new URL("../dist/host.css", import.meta.url);
copyFileSync(new URL("../src/styles/host.css", import.meta.url), destino);

// El `exports` del paquete apunta acá. Si la copia no quedó, el build tiene que caerse ahora y no
// el consumidor con un 404 al importar `@kapiuara/ui/host.css`.
if (statSync(destino).size === 0) {
  throw new Error("dist/host.css quedó vacío: el export ./host.css serviría un archivo sin reglas");
}
