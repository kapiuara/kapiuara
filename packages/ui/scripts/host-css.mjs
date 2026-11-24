// Escribe la entrada opt-in del reset del host: dist/host.css, copia de src/styles/host.css.
// Va aparte del pipeline de CSS por componente a propósito: `collectSrcCss` sólo recoge el CSS que
// importa un módulo de src, y esta hoja no la importa nadie — es el consumidor el que decide.
// Corre después de `vite build`, como scripts/layer-css.mjs.
import { copyFileSync } from "node:fs";
import { URL } from "node:url";

copyFileSync(new URL("../src/styles/host.css", import.meta.url), new URL("../dist/host.css", import.meta.url));
