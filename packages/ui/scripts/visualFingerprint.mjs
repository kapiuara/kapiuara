/*
 * Huella de lo que las capturas FOTOGRAFÍAN, para que una baseline no pueda quedar vieja en
 * silencio.
 *
 * Por qué existe. `main` estuvo en rojo en la regresión visual y nadie lo vio: el PR que emparejó
 * el borde de error de cinco controles cambió su CSS y no volvió a sacar la foto, así que
 * `light-inputs-validacion-p2.png` mostraba un select con borde gris al lado de su mensaje en
 * rojo. No lo cazó nada, y no por casualidad: `test:visual` NO está en `pnpm check` (necesita
 * Docker y tarda minutos), y el único job que lo corre vive en el CI. Con las Actions sin cuota,
 * entre que el cambio entró y que alguien lo notó pasaron días. Un gate que depende de que alguien
 * se acuerde no es un gate.
 *
 * Qué hace. `visual/run.sh` sella en `visual/.fingerprint` la huella de los archivos que pueden
 * cambiar lo que se ve, y sella en las DOS formas: con `--update` (regeneré las fotos) y sin él
 * (corrí la suite y pasó, o sea que las fotos que hay siguen siendo válidas para este código). El
 * test de al lado compara la huella de ahora contra la sellada y falla nombrando qué correr.
 *
 * Qué entra, y por qué sólo eso:
 *   - el CSS de `src/` y el de `tokens`: es LO ÚNICO que ningún otro test puede ver, porque jsdom
 *     no aplica CSS. Acá vivía el defecto que lo motivó.
 *   - el demo (`.tsx` y `.css`): es literalmente lo que se fotografía.
 * Medido sobre los últimos 40 commits sin merges: esto dispara en el 22% (9 de 40), y en esa misma
 * ventana sólo 7 regeneraron baselines. La diferencia son los que se escaparon.
 *
 * LÍMITE HONESTO: los `.tsx` de `src/` quedan AFUERA. Un cambio de markup mueve píxeles y esto no
 * lo va a avisar. Se dejan afuera porque tocan en el 42% de los commits —el doble— y porque esos
 * cambios sí tienen cobertura: los tests DOM miran la estructura y las pantallas del demo se
 * recorren clic a clic. El CSS no tiene nada de eso. Un gate que molesta en uno de cada dos
 * commits se termina salteando, y un gate salteado es peor que ninguno.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { argv, stdout } from "node:process";

/** Nombre del archivo sellado, dentro de `visual/`. */
export const FINGERPRINT_FILE = join("visual", ".fingerprint");

const walk = (dir) => {
  let out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (name === "node_modules" || name === "__screenshots__") continue;
    out = out.concat(statSync(full).isDirectory() ? walk(full) : [full]);
  }
  return out;
};

/** `true` si ese archivo puede cambiar lo que muestra una captura. Puro: decide por la ruta. */
export const isVisualInput = (relPath) => {
  const p = relPath.split(sep).join("/");
  if (p.includes(".test.") || p.includes(".spec.")) return false;
  if (p.startsWith("src/") && p.endsWith(".css")) return true;
  if (p.startsWith("demo/") && (p.endsWith(".css") || p.endsWith(".tsx"))) return true;
  return false;
};

/**
 * La huella de un conjunto de archivos. Pura: recibe `{ path, text }`, no toca el disco.
 *
 * Ordena por ruta, así el orden en que se lean los directorios no cambia el resultado, y normaliza
 * los finales de línea: con CRLF en Windows y LF en el CI la misma rama daría dos huellas y el
 * gate fallaría por el sistema operativo y no por el código. (Es el mismo filo que ya mordió una
 * vez en este repo, con un `split("/")` que en Windows devolvía la ruta entera.)
 */
export const fingerprintOf = (entries) => {
  const hash = createHash("sha256");
  for (const { path, text } of [...entries].sort((a, b) => (a.path < b.path ? -1 : 1))) {
    hash.update(path.split(sep).join("/"));
    hash.update("\0");
    hash.update(text.replace(/\r\n/g, "\n"));
    hash.update("\0");
  }
  return hash.digest("hex");
};

/** Los archivos que entran en la huella, leídos del disco, con su ruta relativa a `uiDir`. */
export const readVisualInputs = (uiDir, tokensCss) => {
  const entries = [];
  for (const dir of ["src", "demo"]) {
    for (const full of walk(join(uiDir, dir))) {
      const rel = relative(uiDir, full);
      if (isVisualInput(rel)) entries.push({ path: rel, text: readFileSync(full, "utf8") });
    }
  }
  // Los tokens viven en otro paquete y `kapi.css` los inlinea en el build: un color que cambia ahí
  // cambia TODA captura, así que entra con una ruta estable que no depende de dónde esté el repo.
  entries.push({ path: "../tokens/tokens.css", text: readFileSync(tokensCss, "utf8") });
  return entries;
};

/** La huella de ahora, y cuántos archivos la componen. */
export const currentFingerprint = (uiDir, tokensCss) => {
  const entries = readVisualInputs(uiDir, tokensCss);
  return { sha256: fingerprintOf(entries), files: entries.length };
};

/** Lee lo sellado, o `null` si nunca se selló (o quedó ilegible, que para el gate es lo mismo). */
export const readFingerprint = (uiDir) => {
  try {
    const parsed = JSON.parse(readFileSync(join(uiDir, FINGERPRINT_FILE), "utf8"));
    return typeof parsed?.sha256 === "string" ? parsed : null;
  } catch {
    return null;
  }
};

/** Sella la huella de ahora. Lo llama `visual/run.sh` cuando Playwright terminó bien. */
export const writeFingerprint = (uiDir, tokensCss) => {
  const current = currentFingerprint(uiDir, tokensCss);
  // Sin fecha a propósito: un sello con hora cambia en cada corrida y ensucia el diff sin decir
  // nada. Lo único que importa es si el código que se fotografió es el mismo.
  writeFileSync(join(uiDir, FINGERPRINT_FILE), `${JSON.stringify(current, null, 2)}\n`);
  return current;
};

/* Entrada de `visual/run.sh`. Como el resto de los scripts del repo: `import.meta.dirname` en vez
   de `new URL`, y los globals de Node IMPORTADOS de `node:process`, nunca tomados del global. */
if (argv[2] === "--write") {
  const uiDir = join(import.meta.dirname, "..");
  const { sha256, files } = writeFingerprint(uiDir, join(uiDir, "..", "tokens", "tokens.css"));
  stdout.write(`visual/.fingerprint sellado: ${sha256.slice(0, 12)}... (${files} archivos)\n`);
}
