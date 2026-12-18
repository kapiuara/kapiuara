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
 *   - EL ARNÉS (`visual/*.ts` sin los tests de vitest, y `playwright.config.ts`): decide QUÉ ruta
 *     se abre, CÓMO se la deja determinista y con qué viewport y umbral se compara. Cambiarlo
 *     cambia las fotos sin tocar una línea de CSS. Medido: toca en el 2% de los commits, y en 0 de
 *     40 tocó SIN tocar también CSS o demo, así que entra gratis.
 *   - EL LOCKFILE: una versión distinta de vite o react en el build del demo cambia lo que se
 *     dibuja, y es lo último que a alguien se le ocurre re-fotografiar. También 2%.
 *   - TODO el fuente del demo (`.css`, `.ts`, `.tsx`): es literalmente lo que se fotografía. Al
 *     principio eran sólo `.css` y `.tsx`, y eso dejaba 26 archivos `.ts` afuera (ÚNICO lugar
 *     donde se escribe ese conteo) —`toneFamilies.ts`,
 *     `resolveTokenColors.ts`, las listas de rutas— que deciden qué se dibuja.
 * Medido el 2026-11-22 sobre los 40 commits sin merges anteriores a 43c09de0fa6e (repetible con
 * `git log --no-merges -40`): dispara en el 22% (9 de 40), y en esa misma
 * ventana sólo 7 regeneraron baselines. La diferencia son los que se escaparon. El 22% se volvió a
 * medir DESPUÉS de ensanchar el alcance al `.ts` del demo, y da igual: los commits que tocan un
 * `.ts` del demo ya tocaban CSS o algún `.tsx`.
 *
 * TRES ASIMETRÍAS entre lo que se sella y lo que se fotografía. Las tres se conocen, las tres
 * fallan en ROJO —nunca en verde, que sería el fallo grave— y en las tres se corre `test:visual`
 * de nuevo:
 *   1. La huella cubre lo que git TIENE; el contenedor fotografía el árbol entero, archivos sin
 *      versionar incluidos. Un `.css` nuevo sin agregar cambia las fotos sin entrar al sello, y al
 *      commitearlo el gate reclama una vez aunque las fotos estén bien.
 *   2. El contenido de cada archivo se lee del árbol de trabajo, no del commit. Sellar con
 *      ediciones sin commitear deja un sello que un clon limpio no reproduce.
 *   3. Un archivo versionado pero BORRADO del árbol sale del sello sin aviso, por el filtro
 *      `isFile` de más abajo.
 * Se prefiere así: el modo de falla que este gate existe para evitar es el silencioso.
 *
 * LÍMITE HONESTO: los `.tsx` de `src/` quedan AFUERA. Un cambio de markup mueve píxeles y esto no
 * lo va a avisar. Se dejan afuera porque tocan en el 42% de los commits —el doble— y porque esos
 * cambios sí tienen cobertura: los tests DOM miran la estructura y las pantallas del demo se
 * recorren clic a clic. El CSS no tiene nada de eso. Un gate que molesta en uno de cada dos
 * commits se termina salteando, y un gate salteado es peor que ninguno.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { argv, env, stderr, stdout } from "node:process";

/** Nombre del archivo sellado, dentro de `visual/`. */
export const FINGERPRINT_FILE = join("visual", ".fingerprint");

/**
 * Cómo se ANOTA el CSS de tokens en la huella: fijo, sin importar dónde esté el repo en el disco.
 * Si se anotara la ruta real, mover el repo de carpeta cambiaría la huella sin cambiar el código.
 */
export const TOKENS_LABEL = "../tokens/tokens.css";

/** Cómo se anota el lockfile: fijo, por el mismo motivo que `TOKENS_LABEL`. */
export const LOCKFILE_LABEL = "../../pnpm-lock.yaml";

/**
 * El entorno sin las variables que git exporta DENTRO de un hook. Exportada para que el test use
 * ESTA y no una copia: si mañana se suma otra variable, el test la hereda en vez de quedar viejo.
 *
 * `GIT_DIR` suele valer `.git` —relativo—, y entonces se resuelve contra el paquete `ui` en vez de
 * la raíz del repo. Ojo con `GIT_INDEX_FILE`: en un pre-commit de un commit PARCIAL apunta al
 * índice temporal con lo que se está commiteando, así que borrarla hace que `ls-files` lea el
 * índice principal. Se acepta: la diferencia es qué archivos entran al sello en esa corrida, y el
 * gate reclama después si no coinciden, que es su modo de falla previsto.
 */
export const sinVariablesDeHook = (entorno) => {
  const limpio = { ...entorno };
  delete limpio.GIT_DIR;
  delete limpio.GIT_WORK_TREE;
  delete limpio.GIT_INDEX_FILE;
  return limpio;
};

/** Dónde está el lockfile, relativo al paquete. */
export const lockfilePath = (uiDir) => join(uiDir, "..", "..", "pnpm-lock.yaml");

/** Dónde ESTÁ el CSS de tokens, relativo al paquete. Una sola fuente para el CLI y los tests. */
export const tokensCssPath = (uiDir) => join(uiDir, "..", "tokens", "tokens.css");

/**
 * Separador a `/`, siempre: una ruta es la misma cosa en los dos sistemas operativos.
 *
 * Convierte LAS DOS barras, no la del sistema que corre. Usar `sep` parecía lo correcto y no lo
 * era: en Linux `sep` es `/`, así que una ruta con barras invertidas pasaba intacta y el gate
 * decidía distinto según dónde corriera, que es justo lo que esto viene a impedir.
 */
const posix = (path) => path.split(/[\\/]/).join("/");

/**
 * Los archivos que git TIENE, no los que hay en el disco.
 *
 * Leer el disco hacía que la huella dependiera del checkout: un `.css` suelto sin commitear entraba
 * en el sello local y después, en un clon limpio, la huella daba distinta y el gate se ponía rojo
 * para todos sin que el código hubiera cambiado. Y al revés: un archivo dejado afuera del commit
 * podía hacer pasar un sello viejo en una sola máquina. Se pide la lista a git, que es la misma en
 * todas partes. Incluye lo stageado, que es lo correcto: es lo que va a quedar commiteado.
 */
const trackedFiles = (uiDir) => {
  let salida;
  try {
    // Medido: con `GIT_DIR=.git` heredada, el gate tiraba «necesita git y un repositorio» con git
    // instalado y el repo ahí mismo. El porqué de cada variable, en `sinVariablesDeHook`.
    const sinHook = sinVariablesDeHook(env);
    salida = execFileSync("git", ["ls-files", "-z", "--", "src", "demo", "visual", "playwright.config.ts"], {
      cwd: uiDir,
      encoding: "utf8",
      env: sinHook,
      stdio: ["ignore", "pipe", "pipe"]
    });
  } catch (error) {
    /* Sin git no se puede saber qué está versionado, y este gate NO adivina leyendo el disco: eso
       era justo el defecto anterior. Pasa en un tarball del fuente, en una imagen de CI sin git, y
       dentro del contenedor de Playwright, que copia el repo con `--exclude=./.git`.
       El stderr de git VA EN EL MENSAJE: un texto fijo que diga "falta git" miente cuando git está
       y se niega a correr, que es un caso real y frecuente —`detected dubious ownership`, cuando
       el checkout es de otro uid y git pide `safe.directory`—. Ahí el que lee necesita el motivo
       de git, no el nuestro. */
    const deGit = String(error?.stderr ?? "").trim();
    throw new Error(
      "El gate de baselines necesita `git` y un repositorio: la huella se calcula sobre los " +
        "archivos versionados, no sobre lo que haya en el disco." +
        (deGit ? `\n\ngit dijo:\n${deGit}` : "\n\n(git no dejó mensaje: puede no estar instalado.)"),
      { cause: error }
    );
  }
  return (
    salida
      .split("\0")
      .filter(Boolean)
      // `isFile` hace DOS cosas: descarta el submódulo o worktree anidado, que git emite como una
      // entrada de directorio, y descarta un archivo versionado pero BORRADO del árbol. Lo segundo
      // es la asimetría 3 de la cabecera.
      .filter((rel) => statSync(join(uiDir, rel), { throwIfNoEntry: false })?.isFile() === true)
  );
};

/**
 * Archivos SIN versionar que el contenedor va a fotografiar igual, porque copia el árbol entero,
 * pero que no entran al sello, porque el sello se arma con `git ls-files`.
 *
 * Es la asimetría 1 de la cabecera, y en la práctica cuesta una corrida entera: se fotografía con
 * el archivo nuevo puesto, el sello sale sin él, y el gate recién reclama al commitearlo, cuando
 * ya pasaron los minutos de Playwright. Avisar antes convierte eso en un `git add`.
 *
 * Best-effort a propósito: si git falla acá, se devuelve la lista vacía y la corrida sigue. El
 * camino que SÍ necesita git es el de los versionados, que ya falla con su propio mensaje.
 */
export const listarSinVersionar = (uiDir, env = {}) => {
  let salida;
  try {
    salida = execFileSync(
      "git",
      ["ls-files", "-z", "--others", "--exclude-standard", "--", "src", "demo", "visual", "playwright.config.ts"],
      { cwd: uiDir, encoding: "utf8", env: sinVariablesDeHook(env), stdio: ["ignore", "pipe", "pipe"] }
    );
  } catch {
    return [];
  }
  return salida
    .split("\0")
    .filter(Boolean)
    // Mismo filtro que los versionados: `--others` emite un repositorio anidado (un `git worktree`
    // dentro del repo, que es donde los pone Claude Code) como UNA entrada de directorio con barra
    // final, sin descender. Sin esto, el aviso nombraría un directorio como si fuera una hoja.
    .filter((rel) => statSync(join(uiDir, rel), { throwIfNoEntry: false })?.isFile() === true)
    .filter(isVisualInput)
    .sort();
};

/** Puro: el aviso que corresponde a esa lista, o `null` si no hay nada que avisar. */
export const avisoDeSinVersionar = (rutas) => {
  if (rutas.length === 0) return null;
  const lista = rutas.map((r) => `  - ${r}`).join("\n");
  return (
    `AVISO: ${rutas.length} archivo(s) sin versionar que SÍ cambian las capturas:\n${lista}\n` +
    "El contenedor los va a fotografiar, pero no entran al sello, que se arma con `git ls-files`.\n" +
    "Si los commiteás después, el gate va a reclamar y vas a tener que correr esto de nuevo.\n" +
    "Agregalos con `git add` antes de seguir y te ahorrás la corrida.\n"
  );
};

/** `true` si ese archivo puede cambiar lo que muestra una captura. Puro: decide por la ruta. */
export const isVisualInput = (relPath) => {
  const p = posix(relPath);
  if (p.includes(".test.") || p.endsWith(".d.ts")) return false;
  /* El arnés: `visual/*.ts`, los `.spec.ts` INCLUIDOS —son los que definen qué se fotografía— y la
     config de Playwright, que fija viewport y umbral. Los `.test.ts` de ahí son tests de vitest
     sobre las listas de rutas y no cambian ninguna foto, por eso se filtran arriba. */
  if (p === "playwright.config.ts") return true;
  if (p.startsWith("visual/") && p.endsWith(".ts")) return true;
  if (p.includes(".spec.")) return false;
  if (p.startsWith("src/") && p.endsWith(".css")) return true;
  // Del demo entra TODO el fuente, no sólo `.css` y `.tsx`: varios de sus `.ts` deciden qué se
  // dibuja (`toneFamilies.ts`, `resolveTokenColors.ts`, las listas de rutas); el conteo medido
  // está en la cabecera. Decir "todo el demo" y filtrar por extensión era dejar el agujero adentro
  // del gate que lo tapa.
  if (p.startsWith("demo/") && /\.(css|tsx?)$/.test(p)) return true;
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
  // Se normaliza el separador ANTES de ordenar, no al escribir. Ordenar por la ruta cruda y
  // normalizar después dejaba el orden a merced del sistema operativo: `/` es 0x2F y `\` es 0x5C,
  // y los dígitos y las mayúsculas caen en el medio, así que un directorio `a` junto a un archivo
  // `a2.css` sale en un orden en Linux y en otro en Windows, y la huella difiere. Medido: con el
  // bug puesto, el mismo árbol daba dos huellas. Normalizar los finales de línea y no el separador
  // era arreglar la mitad del problema.
  const normalizadas = entries.map((e) => ({ ...e, path: posix(e.path) }));
  for (const { path, text } of normalizadas.sort((a, b) =>
    a.path < b.path ? -1 : a.path > b.path ? 1 : 0
  )) {
    hash.update(path);
    hash.update("\0");
    // `\r\n?`, no sólo `\r\n`: un CR solo es raro pero rompe la misma promesa de determinismo.
    hash.update(text.replace(/\r\n?/g, "\n"));
    hash.update("\0");
  }
  return hash.digest("hex");
};

/**
 * Los archivos que entran en la huella, con su ruta relativa a `uiDir`. La de `tokensCss` se anota
 * SIEMPRE como `../tokens/tokens.css`, sin importar qué ruta se pase: es otro paquete y la huella
 * no puede depender de dónde esté el repo en el disco.
 */
export const readVisualInputs = (uiDir, tokensCss) => {
  const entries = [];
  for (const rel of trackedFiles(uiDir)) {
    if (isVisualInput(rel)) entries.push({ path: rel, text: readFileSync(join(uiDir, rel), "utf8") });
  }
  /* Los tokens viven en otro paquete y `kapi.css` los inlinea en el build: un color que cambia ahí
     cambia TODA captura. Se lee del disco y NO de `git ls-files`, a diferencia del resto, porque
     está fuera del árbol que esa lista cubre; es fuente versionada, no un artefacto de build. Si el
     archivo se moviera, el `readFileSync` tiraría un ENOENT crudo en medio de `pnpm check`, así que
     el error dice qué pasó. */
  let tokens;
  try {
    tokens = readFileSync(tokensCss, "utf8");
  } catch (error) {
    throw new Error(
      `El gate de baselines no encontró el CSS de tokens en ${tokensCss}. Es fuente versionada de ` +
        "@kapiuara/tokens y entra en la huella porque un color de ahí cambia todas las capturas.",
      { cause: error }
    );
  }
  entries.push({ path: TOKENS_LABEL, text: tokens });
  // El lockfile vive en la raíz del monorepo, fuera del árbol que `git ls-files` cubre acá.
  entries.push({ path: LOCKFILE_LABEL, text: readFileSync(lockfilePath(uiDir), "utf8") });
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

/**
 * Sella la huella de ahora en `destino` (por defecto, el archivo del repo).
 *
 * `visual/run.sh` la calcula ANTES de levantar el contenedor y la escribe en un temporal, porque
 * Playwright fotografía una COPIA del repo tomada al arrancar y la corrida dura minutos: sellar
 * después, desde el árbol del host, certificaría como fotografiado un CSS que se editó mientras
 * corría. El sello se mueve a su lugar sólo si Playwright terminó bien.
 */
export const writeFingerprint = (uiDir, tokensCss, destino = join(uiDir, FINGERPRINT_FILE)) => {
  const current = currentFingerprint(uiDir, tokensCss);
  // Sin fecha a propósito: un sello con hora cambia en cada corrida y ensucia el diff sin decir
  // nada. Lo único que importa es si el código que se fotografió es el mismo.
  writeFileSync(destino, `${JSON.stringify(current, null, 2)}\n`);
  return current;
};

/* Entrada de `visual/run.sh`. Como el resto de los scripts del repo: `import.meta.dirname` en vez
   de `new URL`, y los globals de Node IMPORTADOS de `node:process`, nunca tomados del global. */
if (argv[2] === "--write") {
  const uiDir = join(import.meta.dirname, "..");
  const destino = argv[3] ?? join(uiDir, FINGERPRINT_FILE);
  const { sha256, files } = writeFingerprint(uiDir, tokensCssPath(uiDir), destino);
  /* El destino REAL, no `FINGERPRINT_FILE`: con el tercer argumento el mensaje nombraba un archivo
     que no se había escrito. Ojo: `run.sh` manda este stdout a /dev/null, así que esto es para
     quien corra el script A MANO, no parte de lo que se ve en una corrida normal. */
  stdout.write(`${destino} sellado: ${sha256.slice(0, 12)}... (${files} archivos)\n`);
  /* A stderr, no a stdout: `run.sh` manda el stdout de este script a /dev/null, así que un aviso
     por stdout no lo vería nadie justo en la corrida donde sirve. */
  const aviso = avisoDeSinVersionar(listarSinVersionar(uiDir, env));
  if (aviso) stderr.write(`\n${aviso}\n`);
}
