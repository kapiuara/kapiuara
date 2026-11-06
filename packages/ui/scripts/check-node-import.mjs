// Verificación post-build: Node puede cargar el paquete tal como lo recibe una app (SSR con el paquete
// externalizado, tests de la app, scripts). Un import que Node no sabe cargar (un `.css`) lo rompe.
import { join } from "node:path";
import { exit, stderr, stdout } from "node:process";
import { pathToFileURL } from "node:url";

const entry = join(import.meta.dirname, "../dist/index.js");
try {
  const mod = await import(pathToFileURL(entry).href);
  stdout.write(`Node carga dist/index.js (${Object.keys(mod).length} exports).\n`);
} catch (error) {
  stderr.write(`Node no puede cargar dist/index.js: ${error?.code ?? ""} ${error?.message ?? error}\n`);
  exit(1);
}
