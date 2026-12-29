// Verificación del PAQUETE, no del fuente.
//
// Por qué existe. Todo lo demás de este repo verifica `src`: los ~4100 tests, las 256 baselines
// visuales y el gate de accesibilidad corren contra el código, y el demo importa la librería por
// un alias de Vite (`resolve.alias` en `vite.demo.config.ts`), así que NADA renderiza ni resuelve
// el artefacto que el consumidor instala. Esa costura ya sacó sangre: la auditoría de adopción
// encontró dos bloqueantes —el paquete no cargaba en Node y sus tipos no resolvían con
// `node16`/`nodenext`— que 256 capturas y 4100 tests no vieron, porque por construcción no podían.
//
// `check-node-import.mjs` tapó la mitad (Node puede importar `dist/index.js`). Esto tapa la otra:
// que el `exports` sea correcto y que los tipos resuelvan en los cuatro modos de resolución.
//
// Corre sobre el TARBALL, no sobre el directorio: `files` y `.npmignore` deciden qué viaja de
// verdad, y un archivo que existe en `dist` pero no entra al tarball es invisible desde acá si se
// mira la carpeta.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exit, stderr, stdout } from "node:process";

const PKG = join(import.meta.dirname, "..");

/**
 * Entradas que attw no puede juzgar: son hojas de estilo, y attw resuelve DECLARACIONES DE TIPOS.
 * Un `.css` no tiene tipos ni puede tenerlos, así que reporta `NoResolution` para cada una.
 *
 * Se excluyen por entrada y no con `--ignore-rules no-resolution`, que es la tentación obvia: esa
 * regla apagada en bloque también taparía un fallo de resolución en la entrada principal, que es
 * exactamente el bloqueante que este script vino a cazar.
 *
 * La lista SALE DEL `exports`, no de una copia a mano: escrita a mano se desincroniza en cuanto
 * alguien agrega una hoja, y el síntoma aparece recién al cortar el release, con la versión ya
 * subida y el commit ya hecho. Pasó al agregar `./host.css`. El filtro es por extensión, así que
 * sólo puede excluir hojas de estilo: una entrada de código nunca se cuela acá.
 */
const entradasCss = (exports) =>
  Object.keys(exports ?? {})
    .filter((k) => k.endsWith(".css"))
    .map((k) => k.replace(/^\.\//, ""));

/**
 * `cjs-resolves-to-esm` está apagada a propósito: el paquete es ESM puro (`"type": "module"` y un
 * `exports` con `import` y sin `require`), así que un consumidor CommonJS necesita `import()`
 * dinámico y eso es la decisión, no un defecto. Si algún día se agrega una salida CJS, esta línea
 * se borra y la regla vuelve a tener sentido.
 */
const REGLAS_IGNORADAS = ["cjs-resolves-to-esm"];

if (!existsSync(join(PKG, "dist"))) {
  stderr.write("No hay dist/: corré `pnpm build` antes que esto.\n");
  exit(1);
}

/**
 * El LICENSE del paquete tiene que nombrarlo. npm incluye en el tarball sólo el LICENSE del propio
 * paquete, así que uno que no diga qué cubre deja al que lo recibe sin saber el alcance.
 *
 * Esta regla ya existía en `@kapiuara/access` y acá no, y la asimetría costó: al pasar los tres
 * paquetes a MIT, el texto canónico reemplazó al propietario y se llevó la línea que nombraba el
 * paquete. El gate de `access` lo cazó en el CI; el de `ui` dejó pasar exactamente el mismo defecto
 * porque no lo miraba. Un gate que vive en un solo paquete de tres sólo cubre un tercio.
 */
const { name, exports: EXPORTS } = JSON.parse(readFileSync(join(PKG, "package.json"), "utf8"));
const ENTRADAS_CSS = entradasCss(EXPORTS);
if (!readFileSync(join(PKG, "LICENSE"), "utf8").includes(name)) {
  stderr.write(`El LICENSE no nombra a ${name}: nombra otro paquete, o ninguno.\n`);
  exit(1);
}

/**
 * Techos de lo que de verdad viaja por la red, en bytes gzip.
 *
 * Existen porque los números ya eran buenos y nada los vigilaba: `cssRules.test.ts` acota la BASE
 * del CSS en el fuente, pero nadie miraba el `dist` armado ni el barrel. Un techo sobre un número
 * que ya se cumple no arregla nada hoy; impide que empiece a crecer sin que nadie se entere, que
 * es exactamente cómo crece.
 *
 * Medido 2026-11-07: `kapi.css` 32.585 y `index.js` 8.856. Los techos dejan ~6% de aire: suficiente
 * para un componente nuevo sin que el gate moleste, poco para que una familia entera pase sin que
 * alguien lo decida. Subirlos es una decisión y se escribe acá, con la medición nueva, como hace
 * `BASE_MAX_BYTES`.
 *
 * Medido 2026-11-22, y acá el gate hizo su trabajo: `kapi.css` 34.898 y `index.js` 9.695, los dos
 * PASADOS. Lo que creció son las cinco piezas de documentación —`KapiCodeBlock`, `KapiDiff` y
 * `KapiToc` traen hoja propia, y las cinco suman unos veinte nombres al barrel—: +624 bytes de CSS
 * y +414 de barrel sobre la base de la cadena, que medía 34.274 y 9.281 y pasaba. Es una familia
 * entera, que es exactamente el caso que este techo existe para que alguien decida en vez de que
 * entre solo. Se decide que sí: cinco componentes por 1 kB gzip entre los dos archivos.
 *
 * Nadie lo vio antes porque las Actions están sin cuota desde el 21/11 y `check:package` NO está
 * en `pnpm check` —corre sólo en el CI—, así que la rama venía en rojo en este gate desde que
 * entraron las piezas. Mismo modo de falla que motivó el sello de las baselines.
 *
 * Va sobre gzip y no sobre el crudo porque es lo que paga el consumidor: `kapi.css` pesa 224 kB en
 * disco y 32 por el cable.
 *
 * Medido 2026-11-26: `index.js` 10.303, pasado por TRES bytes. Lo que entró es un solo export,
 * `KapiMiniNavItem`, y el techo quedaba a 3 bytes de su medición: no es que el barrel haya crecido
 * de golpe, es que no quedaba aire. Techo a 10.600 (~3% sobre 10.303), que es el mismo criterio de
 * siempre: aire para un componente, no para una familia. `kapi.css` no se mueve: 35.760 contra
 * 37.000, porque la pieza no trae hoja nueva, ya estaba en `navigation.css`.
 *
 * Medido 2026-12-01, y otra vez el gate cazó lo que nadie miraba: `kapi.css` 37.241, PASADO por
 * 241 bytes. Lo que entró es `KapiNav` (0.32.0) y su forma compuesta con `KapiNavItem` y
 * `KapiNavLink` (0.33.0): tres aspectos (underline, pills, tabs), dos orientaciones, tamaños,
 * tonos y el modo pestañas, todo en `navigation.css`. Las dos versiones se taggearon pero no
 * llegaron a npm (las Actions seguían sin runner), y al publicar a mano este gate las frenó a las
 * dos: ninguna de las dos hubiera pasado el CI. Se decide que sí: es una pieza que la migración de
 * los fronts pide (el `Nav` de reactstrap). Techo a 38.400 (~3% sobre 37.241), el criterio de
 * siempre. `index.js` bajó solo a 7.646 (era 10.303): el techo se BAJA a 8.000 (~4,6% de aire),
 * porque un techo con 3 kB de holgura ya no vigila nada.
 *
 * Medido 2026-12-02 en el CI del PR del chrome de familia (0.37.0): `kapi.css` 39.867, PASADO por
 * 1.467 bytes, e `index.js` 7.994, a 6 bytes del suyo. Lo que entró es una familia entera, a
 * propósito: diez componentes de chrome (`KapiAppBar`, `KapiAccountButton`, `KapiAppLauncher`,
 * `KapiProductCard`, `KapiCardAction`, `KapiBottomNav`, `KapiAuthLayout`, `KapiSkipLink`,
 * `KapiAppFooter`, `KapiBrandLoader`) más la variante hero de `KapiPageHeader`, para que cada
 * sistema deje de escribir su chrome a mano (un portal real traía ~1.300 líneas de CSS propio para
 * eso). Se decide que sí. Techos a 41.100 y 8.250 (~3% sobre cada medición), el criterio de siempre.
 *
 * Medido 2026-12-02 en el gate de 0.42.0: `kapi.css` 41.677, PASADO por 577 bytes; `index.js` 8.220.
 * Lo que entró es la escala de tamaños: `xs` y `xl` (y `lg` donde faltaba) en los catorce
 * componentes con `size`, más los tokens nuevos. Es una escala entera, no un componente: se decide
 * que sí, porque es lo que deja a los sistemas pedir un tamaño fijo en vez de pisar alturas a mano.
 * `kapi.css` a 42.900 (~3% sobre 41.677), el criterio de siempre; `index.js` no se mueve.
 *
 * Medido 2026-12-04 en el gate de 0.49.0: `kapi.css` 43.395, PASADO por 495 bytes; `index.js` 8.253,
 * PASADO por 3. Lo que entró son los huecos que encontraron tres consumidores reales: la paleta de
 * código (ocho tokens con override oscuro más el mapeo de las clases de Prism y highlight.js), el
 * error con reintento de `KapiEmpty`, la carga y el error de `KapiAppLauncher`, `variant="link"` y
 * `fullWidth` de `KapiButton` y `KapiAlert tone="neutral"`. PENDIENTE DE DECISIÓN DEL DUEÑO: se suben
 * con el criterio de siempre (~3%) para que el gate del release corra; revertir este commit y
 * recortar (lo más grande es el mapeo de highlighters) es la alternativa.
 * Techos a 44.700 y 8.500.
 *
 * 1.2.0 (2026-12-06): 47.096 y 8.624. Entran las piezas que cuatro apps reales dibujaban con CSS
 * propio o pisando clases internas (pedido del dueño: «que la librería resuelva todo, a lo sumo el
 * color»): KapiSplit/KapiBox/KapiCenter de layout, KapiPerson, KapiPrevNext, KapiSearchTrigger,
 * KapiMiniNav, KapiToolbar flotante, KapiImageFrame, KapiFlow* para React Flow, la impresión del
 * marco y variantes de árbol, tabla, tarjeta y lista. Cada app borra a cambio cientos de líneas de
 * CSS suyo, así que el total que baja al navegador del usuario es menor. Techos con el ~3% de siempre.
 *
 * 2.0.0 (2026-12-06): 48.706 y 8.735. Entran el espaciado por contexto, los anchos y altos con
 * nombre y el responsive dentro de la librería (pedido del dueño: «que la librería de todo y que
 * solo deba configurar el color»), que dejan a las apps sin números de layout. Ojo: la 2.0.0 se
 * publicó con el CSS 206 bytes por encima del techo anterior, porque la cadena del release no
 * cortó en este control (un `| tail -1` tapó el código de salida). El crecimiento es el buscado;
 * el techo se sube después, en este commit, con el ~3% de siempre.
 *
 * 2.7.0 (2026-12-09): el barril mide 9.002 y pasa el techo por 2 bytes: entran `KapiAccentPicker`
 * y sus textos (la persona elige el color del sistema). El techo del barril sube con el ~3% de
 * siempre; el del CSS queda igual porque sigue debajo.
 *
 * 2.10.1 (2026-12-11): `kapi.css` mide 50.327 y pasa el techo por 127 bytes. Entran el autofill de
 * los campos (una hoja nueva, `inputAutofill.css`), el foco propio de `KapiSelect`, el spinner de
 * búsqueda y la barra de progreso de la tabla: arreglos y un indicador, no una familia. El techo del
 * CSS sube a 51.800 (~3% sobre 50.327), el criterio de siempre.
 *
 * 2.22.0 (2026-12-13): `kapi.css` mide 52.012 y pasa el techo por 212 bytes. Entran el desborde de
 * acciones del header y de la barra de filtros en celular, las herramientas de tabla acopladas a la
 * barra, el ajuste de celdas cuando la tabla desborda y la caja de acción del aviso: arreglos de
 * layout, no una familia. El techo del CSS sube a 53.600 (~3% sobre 52.012), el criterio de siempre.
 * Ojo: esta vez el gate falló y el publish siguió igual, porque la salida del gate iba por un `tail`
 * que se comió su código de salida; la 2.22.0 salió con el resto del gate sin correr y se corrió después.
 *
 * 2.29.3: el aire de la tabla en tarjetas dentro de un `KapiCard flush` llevó el CSS a 53.677 con el
 * techo a 42 bytes (53.558 de base). Sube a 55.300, ~3% sobre la medición nueva, el mismo criterio.
 *
 * 2.42.0 (2026-12-19): `kapi.css` mide 55.633 (333 de más) e `index.js` 9.336 (36 de más). Entran
 * `KapiPivot` y `KapiColumnPicker`, que comparten el chip arrastrable, y `rowGap`/`columnGap` en las
 * grillas. Techos a 57.300 y 9.600 (~3% sobre cada medición), el criterio de siempre.
 *
 * 2.49.0 (2026-12-22): `kapi.css` mide 57.459 (159 de más) e `index.js` 9.692 (92 de más). Entran
 * los controles de encuesta (`KapiScale`, `KapiChoiceList`, `KapiErrorSummary`) y las caritas y
 * extremos de `KapiRating`/`KapiSlider`. Techos a 59.200 y 10.000 (~3% sobre cada medición).
 *
 * 2.52.0 (2026-12-22): `kapi.css` mide 59.254 (54 de más) e `index.js` 10.070 (70 de más). Entran
 * `KapiRepeater` con sus dos partes y `useDiscardGuard`, más los rótulos largos de las barras y el
 * mapa de calor, después de los controles de la 2.50 y la 2.51. Techos a 61.000 y 10.400 (~3% sobre
 * cada medición).
 *
 * 2.57.0 (2026-12-23): `kapi.css` mide 61.770 y pasa el techo por 770 bytes. Entra
 * `KapiSettingsMatrix`, una familia nueva: la grilla de canales y su versión apilada. El techo del CSS
 * sube a 63.600 (~3% sobre 61.770), el criterio de siempre.
 *
 * 2.59.0 (2026-12-23): `index.js` mide 10.448 y pasa el techo por 48 bytes. Es el índice de exports:
 * entra `KapiBlockEditor` con sus textos. El techo sube a 10.760 (~3% sobre 10.448).
 *
 * 2.66.0 (2026-12-27): `kapi.css` mide 63.736 y pasa el techo por 136 bytes. Entran las reglas de
 * celular de `KapiPageHeader` y de `KapiTable` en tarjetas. Techo a 65.650 (~3% sobre 63.736).
 *
 * 2.75.0 (2026-12-28): `kapi.css` mide 66.050. Entran `KapiRangeSlider` y las áreas táctiles de 44px que
 * faltaban en el celular. Techo a 68.030 (~3% sobre 66.050).
 *
 * 2.77.0 (2026-12-29): `index.js` mide 10.761 y pasa el techo por 1 byte. Es el índice de exports: entra
 * `KapiFormSkeleton`. El techo sube a 11.080 (~3% sobre 10.761).
 */
const TECHOS_GZIP = { "dist/kapi.css": 68_030, "dist/index.js": 11_080 };

const pasados = Object.entries(TECHOS_GZIP).map(([archivo, techo]) => {
  const bytes = gzipSync(readFileSync(join(PKG, archivo)), { level: 9 }).length;
  return { archivo, bytes, techo, ok: bytes <= techo };
});
for (const { archivo, bytes, techo, ok } of pasados) {
  stdout.write(`${archivo}: ${bytes} bytes gzip (techo ${techo})${ok ? "" : "  <-- PASADO"}\n`);
}
if (pasados.some((p) => !p.ok)) {
  stderr.write(
    "\nAlgo pasó su techo de bytes. Si el crecimiento es a propósito, subí el techo en " +
      "`scripts/check-package.mjs` con la medición nueva y el motivo.\n"
  );
  exit(1);
}

// Archivos vacíos versionados: basura de un redirect mal escrito que nadie ve en un diff —un
// `a.out` de 0 bytes se coló así, y `files: ["dist"]` lo deja fuera del tarball, así que ningún
// otro gate lo iba a notar. Se mira el árbol del paquete, no el tarball, justamente por eso.
let versionados;
try {
  versionados = execFileSync("git", ["ls-files", "-z", "--", "."], { cwd: PKG, encoding: "utf8" });
} catch (error) {
  // Falla cerrado y nombrando la causa, como el guard de publicación del release: si no se puede
  // consultar a git, el chequeo no se puede hacer, y decir "pasó" sería inventar un resultado.
  // Sin esto el script reventaba con un stack crudo y tumbaba la verificación ENTERA del paquete
  // por un motivo ajeno a ella.
  stderr.write(`No se pudo consultar a git para buscar archivos vacíos: ${error?.message ?? error}\n`);
  exit(1);
}

const vacios = versionados
  .split("\0")
  .filter(Boolean)
  .filter((f) => {
    try {
      return statSync(join(PKG, f)).size === 0;
    } catch {
      return false;
    }
  });
if (vacios.length) {
  stderr.write(`Archivos vacíos versionados: ${vacios.join(", ")}\n`);
  exit(1);
}

const tmp = mkdtempSync(join(tmpdir(), "kapi-pkg-"));
let fallo = false;
const corre = (cmd, args) =>
  execFileSync(cmd, args, { cwd: PKG, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

try {
  corre("pnpm", ["pack", "--pack-destination", tmp]);
  const tarball = readdirSync(tmp).find((f) => f.endsWith(".tgz"));
  if (!tarball) throw new Error("`pnpm pack` no dejó ningún .tgz");
  const ruta = join(tmp, tarball);

  stdout.write(corre("pnpm", ["exec", "publint", ruta, "--strict"]));
  stdout.write(
    corre("pnpm", [
      "exec",
      "attw",
      ruta,
      "--ignore-rules",
      ...REGLAS_IGNORADAS,
      "--exclude-entrypoints",
      ...ENTRADAS_CSS
    ])
  );
  stdout.write(`Paquete verificado sobre el tarball (${tarball}).\n`);
} catch (error) {
  // Las dos herramientas escriben su diagnóstico en stdout y salen distinto de cero; sin esto el
  // fallo llegaría como un exit code pelado y habría que correrlas a mano para saber qué pasó.
  stderr.write(error?.stdout ?? "");
  stderr.write(error?.stderr ?? "");
  stderr.write(`\nEl paquete no pasó la verificación: ${error?.message ?? error}\n`);
  fallo = true;
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// El `exit` va DESPUÉS del `finally`, no adentro del `catch`: `process.exit()` termina el proceso
// de inmediato, sin desenrollar la pila, así que un `finally` que lo siga NO corre. Con el `exit`
// adentro, el temporal quedaba sin borrar exactamente cuando el script falla, que es cuando más
// se lo corre. Verificado a mano, no leído.
if (fallo) exit(1);
