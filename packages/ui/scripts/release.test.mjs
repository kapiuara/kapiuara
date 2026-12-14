/**
 * Tests de `scripts/release.sh`, el release a mano.
 *
 * Por qué existe: este script PUBLICA a npm, y una versión publicada es inmutable. Sus guards son
 * lo único que separa «se publicó el commit que dice el tag» de «se publicó lo que había en la
 * máquina de alguien». El repo ya testea `visual/seal.sh` por el mismo motivo, y ahí la lección fue
 * que una rama sin cubrir —el `cp` que falla— dejaba el sello sin escribir e informaba verde.
 *
 * Qué se cubre: las ramas de decisión de los guards, que fallan ANTES del gate (typecheck, tests
 * de lo que cambió, `pnpm build`), así que cada caso corre en milisegundos y no necesita red ni pnpm. Lo que viene
 * después del guard 2 no se ejercita acá: tarda minutos y ya lo cubre el uso real.
 *
 * Cada caso arma un repo git de verdad en un temporal del SISTEMA, nunca dentro del repo: un test
 * que escribe en el árbol de trabajo termina ensuciando el gate que viene a proteger.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const AQUI = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(AQUI, "release.sh");

const temporales = [];
afterEach(() => {
  while (temporales.length) rmSync(temporales.pop(), { recursive: true, force: true });
});

/** Un repo git mínimo con un paquete, fuera del repo real. */
function repoDePrueba({ pkg = "demo", version = "9.9.9", tag = null, sucio = false } = {}) {
  const raiz = mkdtempSync(join(tmpdir(), "kapi-release-"));
  temporales.push(raiz);
  const git = (...args) => execFileSync("git", args, { cwd: raiz, stdio: "pipe" });

  mkdirSync(join(raiz, "packages", pkg), { recursive: true });
  mkdirSync(join(raiz, "packages", "ui", "scripts"), { recursive: true });
  writeFileSync(
    join(raiz, "packages", pkg, "package.json"),
    JSON.stringify({ name: `@kapiuara/${pkg}`, version })
  );
  copyFileSync(SCRIPT, join(raiz, "packages", "ui", "scripts", "release.sh"));

  git("init", "-q", "-b", "main");
  git("config", "user.email", "test@example.invalid");
  git("config", "user.name", "test");
  git("add", "-A");
  git("commit", "-q", "-m", "base");
  if (tag) git("tag", "-a", tag, "-m", tag);
  if (sucio) writeFileSync(join(raiz, "sucio.txt"), "x");
  return raiz;
}

/** Corre el script con un timeout corto: los guards resuelven mucho antes del gate. */
function correr(raiz, args) {
  const r = spawnSync("sh", [join(raiz, "packages", "ui", "scripts", "release.sh"), ...args], {
    cwd: raiz,
    encoding: "utf8",
    timeout: 20_000
  });
  return { code: r.status, salida: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

describe("release.sh: los guards", () => {
  it("un paquete que no existe no llega a ningún lado", () => {
    const { code, salida } = correr(repoDePrueba(), ["noexiste"]);
    expect(code).toBe(1);
    expect(salida).toMatch(/no existe packages\/noexiste\/package\.json/);
  });

  it("sin argumento explica el uso y no hace nada", () => {
    const { code, salida } = correr(repoDePrueba(), []);
    expect(code).toBe(2);
    expect(salida).toMatch(/uso: pnpm release/);
  });

  it("sin el tag, un release de verdad FRENA", () => {
    const { code, salida } = correr(repoDePrueba(), ["demo"]);
    expect(code).toBe(1);
    expect(salida).toMatch(/no existe el tag demo-v9\.9\.9/);
  });

  it("sin el tag, el dry-run SIGUE: es para correr el gate antes de taggear", () => {
    // La rama que motivó el cambio: taggear antes de saber si el gate pasa quema un número de
    // versión por iteración, porque cada arreglo mueve HEAD e invalida el tag.
    const { salida } = correr(repoDePrueba(), ["demo", "--dry-run"]);
    expect(salida).toMatch(/\(dry-run\) todavía no existe el tag demo-v9\.9\.9/);
    expect(salida).not.toMatch(/ERROR: no existe el tag/);
  });

  it("si el tag apunta a otro commit, un release de verdad FRENA", () => {
    const raiz = repoDePrueba({ tag: "demo-v9.9.9" });
    execFileSync("git", ["commit", "-q", "--allow-empty", "-m", "otro"], {
      cwd: raiz
    });
    const { code, salida } = correr(raiz, ["demo"]);
    expect(code).toBe(1);
    expect(salida).toMatch(/no es el commit del tag/);
  });

  it("con el árbol sucio, un release de verdad FRENA", () => {
    const { code, salida } = correr(repoDePrueba({ tag: "demo-v9.9.9", sucio: true }), ["demo"]);
    expect(code).toBe(1);
    expect(salida).toMatch(/hay cambios sin commitear/);
  });

  it("con el árbol limpio lo dice, en vez de callarse", () => {
    // Un guard que sólo habla cuando falla deja al operador sin saber si llegó a correr.
    const { salida } = correr(repoDePrueba({ tag: "demo-v9.9.9" }), ["demo", "--dry-run"]);
    expect(salida).toMatch(/OK {2}árbol limpio/);
  });

  it("el dry-run sobre un árbol sucio avisa que eso NO es lo que se publicaría", () => {
    const { salida } = correr(repoDePrueba({ tag: "demo-v9.9.9", sucio: true }), ["demo", "--dry-run"]);
    expect(salida).toMatch(/NO es lo que se/);
  });
});

describe("release.sh: el 409 de staging no es un fallo", () => {
  it("deja pasar un staging en curso pero frena con cualquier otro error", () => {
    // npm publica en DOS fases. Si la primera entró y falta el commit del registro, un intento
    // posterior contesta 409 «previously staged version», que significa que la versión ya está en
    // camino. Tratarlo como fallo hace perder un número por nada: pasó en la 0.20.0 y otra vez con
    // `access@1.0.2`, y las dos veces se resolvió solo. Lo que decide es la relectura del registro.
    const src = readFileSync(SCRIPT, "utf8");
    const caso = src.indexOf('*"previously staged version"*)');
    expect(caso, "desapareció el manejo del staging").toBeGreaterThan(-1);

    // Y lo que NO es staging tiene que seguir frenando: sin esto, la rama de arriba se convierte en
    // un «cualquier error del publish se ignora».
    const resto = src.slice(caso);
    const generico = resto.indexOf("*) fallo");
    expect(generico, "el caso genérico tiene que llamar a `fallo`").toBeGreaterThan(-1);
  });
});

describe("release.sh: el dry-run no puede publicar", () => {
  it("sale antes de la línea del publish", () => {
    // Estructural a propósito: ejercitarlo de verdad pediría pasar el gate entero (minutos) y
    // terminaría publicando si la aserción estuviera mal. Lo que se fija es que el `exit 0` del
    // dry-run esté ANTES del único `pnpm publish` del script.
    const src = readFileSync(SCRIPT, "utf8");

    // Sólo líneas de CÓDIGO: el script explica en un comentario por qué no usa
    // `pnpm --filter … publish`, y contar esa mención hacía fallar el test por la prosa.
    let offset = 0;
    const publicaciones = [];
    for (const linea of src.split("\n")) {
      if (!linea.trimStart().startsWith("#") && linea.includes("pnpm publish")) {
        publicaciones.push(offset + linea.indexOf("pnpm publish"));
      }
      offset += linea.length + 1;
    }
    expect(publicaciones, "si aparece más de un publish real, este test ya no alcanza").toHaveLength(1);

    const dry = src.indexOf('if [ "$DRY" = "--dry-run" ]; then');
    expect(dry, "desapareció el bloque del dry-run").toBeGreaterThan(-1);
    const salida = src.indexOf("exit 0", dry);
    expect(salida).toBeGreaterThan(dry);
    expect(salida, "el dry-run tiene que salir ANTES del publish").toBeLessThan(publicaciones[0]);
  });
});

describe("release.sh: el gate no corre la suite completa", () => {
  const codigo = () =>
    readFileSync(SCRIPT, "utf8")
      .split("\n")
      .filter((l) => !l.trimStart().startsWith("#"));

  it("ninguna línea de código corre `pnpm check` ni `pnpm test` del monorepo", () => {
    // Decisión del dueño: la suite entera es del CI. Un release que la corre tarda minutos y, con
    // otra corrida en paralelo, falla por timeouts que no son regresiones.
    const suite = codigo().filter((l) => /\bpnpm (-r )?(check|test)\b/.test(l));
    expect(suite).toEqual([]);
  });

  it("los tests salen del diff contra el tag anterior del paquete, sin package.json ni configs", () => {
    const src = codigo().join("\n");
    expect(src).toContain('git describe --tags --abbrev=0 --match "$PKG-v*" --exclude "$TAG" HEAD');
    expect(src).toContain("vitest related --run");
    // `package.json` y las configs de vite/vitest son `forceRerunTriggers`: pasarlos a `related`
    // corre la suite entera. Sólo entran extensiones de fuente, y las configs se filtran.
    expect(src).toContain(String.raw`grep -E '\.(ts|tsx|mjs|js|css)$'`);
    expect(src).toMatch(/grep -vE .*vitest.*config/);
  });

  it("RELEASE.md describe los mismos comandos que el script", () => {
    // El md es el plan B si el script vuelve a fallar: si los dos divergen, uno de los dos miente.
    const md = readFileSync(join(AQUI, "..", "RELEASE.md"), "utf8");
    for (const comando of [
      "pnpm --filter @kapiuara/tokens build",
      "typecheck",
      "format:check",
      "vitest related --run",
      "vitest run scripts",
      "pnpm build",
      "check:package",
      "pnpm publish --no-git-checks --access public",
      "previously staged version"
    ]) {
      expect(md, comando).toContain(comando);
      expect(readFileSync(SCRIPT, "utf8"), comando).toContain(comando);
    }
  });
});
