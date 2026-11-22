// Verificación post-build: Node puede cargar el paquete tal como lo recibe una app (SSR con el paquete
// externalizado, tests de la app, scripts). Un import que Node no sabe cargar (un `.css`) lo rompe.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { exit, stderr, stdout } from "node:process";
import { pathToFileURL } from "node:url";
import { alcanceDe, porQueNoEsPura } from "./distGraph.mjs";

const entry = join(import.meta.dirname, "../dist/index.js");
try {
  const mod = await import(pathToFileURL(entry).href);
  stdout.write(`Node carga dist/index.js (${Object.keys(mod).length} exports).\n`);
} catch (error) {
  stderr.write(`Node no puede cargar dist/index.js: ${error?.code ?? ""} ${error?.message ?? error}\n`);
  exit(1);
}

// `@kapiuara/ui/logic` promete que no necesita React: se verifica sobre lo EMITIDO, porque entre el
// fuente y `dist` está el bundler y el consumidor importa `dist`. Si esto falla, la promesa rompe
// en el consumidor —un script de Node, un backend— con un error que no dice nada de todo esto.
const logic = join(import.meta.dirname, "../dist/logic.js");
try {
  const mod = await import(pathToFileURL(logic).href);
  const alcance = alcanceDe(
    logic,
    (ruta) => {
      try {
        return readFileSync(ruta, "utf8");
      } catch {
        return null;
      }
    },
    (desde, id) => resolve(dirname(desde), id)
  );
  const motivo = porQueNoEsPura(alcance);
  if (motivo !== null) {
    stderr.write(`dist/logic.js NO es puro: ${motivo}\n`);
    exit(1);
  }
  stdout.write(
    `Node carga dist/logic.js (${Object.keys(mod).length} exports, ${alcance.modulos.size} módulos, sin React).\n`
  );
} catch (error) {
  stderr.write(`Node no puede cargar dist/logic.js: ${error?.code ?? ""} ${error?.message ?? error}\n`);
  exit(1);
}
