/*
 * El gate: las baselines no pueden quedar más viejas que el CSS que fotografían.
 *
 * El porqué y qué entra están en `visualFingerprint.mjs`. Acá van dos cosas distintas: los tests
 * de la decisión pura (que la huella sea estable y sensible a lo que tiene que serlo) y el gate en
 * sí, que compara la huella de ahora contra la sellada.
 */
import { afterEach, describe, expect, it } from "vitest";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { env } from "node:process";
import {
  currentFingerprint,
  FINGERPRINT_FILE,
  fingerprintOf,
  isVisualInput,
  readFingerprint,
  tokensCssPath,
  writeFingerprint
} from "./visualFingerprint.mjs";

const UI_DIR = join(import.meta.dirname, "..");
const TOKENS = tokensCssPath(UI_DIR);
const SELLO = join(UI_DIR, FINGERPRINT_FILE);

describe("isVisualInput", () => {
  it("entra el CSS de src y todo el demo", () => {
    expect(isVisualInput("src/components/display/display.css")).toBe(true);
    expect(isVisualInput("demo/views/ToneFamiliesDemo.tsx")).toBe(true);
    expect(isVisualInput("demo/demo.css")).toBe(true);
  });

  it("NO entra `src/**/*.tsx`, y es la decisión documentada", () => {
    // Tocan bastante más seguido que el CSS y sí tienen otra cobertura; los porcentajes medidos
    // están en la cabecera de `visualFingerprint.mjs`, que es su única copia. Si alguna vez entran,
    // que sea con el número medido de nuevo, no por parecer más completo.
    expect(isVisualInput("src/components/display/KapiBadge.tsx")).toBe(false);
  });

  it("NO entran los tests, que no se fotografían", () => {
    // Las dos rutas van DENTRO de `demo/`, que es lo que ejerce el filtro de tests. La versión
    // anterior probaba `visual/catalog.spec.ts`, que daba false por estar fuera de `src/` y
    // `demo/` y no por el filtro: una regresión en el filtro habría pasado sin que nadie se entere.
    expect(isVisualInput("demo/views/screens/tramites/tramites.test.tsx")).toBe(false);
    expect(isVisualInput("demo/views/algo.spec.ts")).toBe(false);
    // Y afuera de los dos directorios tampoco entra, por el otro motivo.
    expect(isVisualInput("visual/catalog.spec.ts")).toBe(false);
  });

  it("del demo entra también el `.ts`, no sólo `.css` y `.tsx`", () => {
    // 26 archivos del demo son `.ts` y varios deciden qué se dibuja. Filtrar por extensión y
    // documentar "todo el demo" era dejar el agujero adentro del gate que lo tapa.
    expect(isVisualInput("demo/toneFamilies.ts")).toBe(true);
    expect(isVisualInput("demo/views/resolveTokenColors.ts")).toBe(true);
  });

  it("NO entran las declaraciones de tipos, que no dibujan nada", () => {
    expect(isVisualInput("demo/propsDoc.d.ts")).toBe(false);
  });

  it("decide igual con separadores de Windows", () => {
    expect(isVisualInput("src\\components\\display\\display.css")).toBe(true);
    expect(isVisualInput("demo\\views\\Algo.test.tsx")).toBe(false);
  });
});

describe("fingerprintOf", () => {
  const a = { path: "src/a.css", text: ".a{}" };
  const b = { path: "src/b.css", text: ".b{}" };

  it("no depende del orden en que se lean los archivos", () => {
    expect(fingerprintOf([a, b])).toBe(fingerprintOf([b, a]));
  });

  it("cambia si cambia el contenido", () => {
    expect(fingerprintOf([a])).not.toBe(fingerprintOf([{ ...a, text: ".a{color:red}" }]));
  });

  it("cambia si el mismo contenido se mueve de archivo", () => {
    // Mover una regla de una hoja a otra puede cambiar el orden de la cascada, que es justo lo que
    // ya rompió dos componentes en este repo. La huella tiene que notarlo.
    expect(fingerprintOf([a])).not.toBe(fingerprintOf([{ ...a, path: "src/z.css" }]));
  });

  it("la MISMA huella con separadores de Windows y de Linux", () => {
    /* El filo que tenía: ordenaba por la ruta CRUDA y normalizaba recién al escribir. `/` es 0x2F
       y `\` es 0x5C, y los dígitos caen en el medio, así que un directorio `a` junto a un archivo
       `a2.css` salía en un orden en Linux y en otro en Windows. Medido con el bug puesto: dos
       huellas para el mismo árbol. Normalizar los finales de línea y no el separador era arreglar
       la mitad. */
    const linux = [
      { path: "a/b.css", text: "x" },
      { path: "a2.css", text: "y" }
    ];
    const windows = [
      { path: "a\\b.css", text: "x" },
      { path: "a2.css", text: "y" }
    ];
    expect(fingerprintOf(linux)).toBe(fingerprintOf(windows));
  });

  it("un CR solo cuenta igual que un salto de línea", () => {
    expect(fingerprintOf([{ path: "src/a.css", text: ".a{\r}" }])).toBe(
      fingerprintOf([{ path: "src/a.css", text: ".a{\n}" }])
    );
  });

  it("CRLF y LF dan la MISMA huella", () => {
    // Si no, la misma rama daría dos huellas según el sistema operativo y el gate fallaría por el
    // checkout y no por el código.
    expect(fingerprintOf([{ path: "src/a.css", text: ".a{\r\n}" }])).toBe(
      fingerprintOf([{ path: "src/a.css", text: ".a{\n}" }])
    );
  });

  it("un archivo vacío de más igual cambia la huella", () => {
    expect(fingerprintOf([a])).not.toBe(fingerprintOf([a, { path: "src/c.css", text: "" }]));
  });
});

describe("readFingerprint", () => {
  const sello = (contenido) => {
    const dir = mkdtempSync(join(tmpdir(), "kapi-fp-"));
    mkdirSync(join(dir, "visual"));
    if (contenido !== null) writeFileSync(join(dir, FINGERPRINT_FILE), contenido);
    return dir;
  };

  it("sin sello devuelve null, que para el gate es lo mismo que uno viejo", () => {
    expect(readFingerprint(sello(null))).toBeNull();
  });

  it("un sello ilegible devuelve null en vez de explotar", () => {
    expect(readFingerprint(sello("{ esto no es json"))).toBeNull();
  });

  it("un sello sin `sha256` devuelve null, no un objeto a medias", () => {
    expect(readFingerprint(sello('{ "files": 189 }'))).toBeNull();
  });
});

describe("writeFingerprint", () => {
  it("lo que escribe se vuelve a leer igual, y el destino se puede elegir", () => {
    // `visual/run.sh` usa el tercer argumento para sellar en un temporal ANTES de levantar el
    // contenedor; si ese camino se rompe, el sello se escribiría en el repo con la corrida sin
    // terminar. Acá se ejerce derecho, no de rebote a través del gate.
    const dir = mkdtempSync(join(tmpdir(), "kapi-fp-w-"));
    const destino = join(dir, "sello.json");
    const escrito = writeFingerprint(UI_DIR, TOKENS, destino);
    const leido = JSON.parse(readFileSync(destino, "utf8"));
    expect(leido.sha256).toBe(escrito.sha256);
    expect(leido.files).toBe(escrito.files);
    expect(escrito.sha256).toBe(currentFingerprint(UI_DIR, TOKENS).sha256);
  });

  it("la ruta de los tokens se anota fija, no según dónde esté el repo", () => {
    // Si se anotara la ruta recibida, la huella cambiaría al mover el repo de lugar en el disco.
    // El archivo va en un `mkdtemp` propio, como el resto: un nombre fijo en el tmp compartido se
    // pisa entre corridas paralelas y, en una máquina multiusuario, puede ser un symlink de otro.
    const copia = join(mkdtempSync(join(tmpdir(), "kapi-fp-t-")), "tokens.css");
    writeFileSync(copia, readFileSync(TOKENS, "utf8"));
    expect(currentFingerprint(UI_DIR, copia).sha256).toBe(currentFingerprint(UI_DIR, TOKENS).sha256);
  });
});

describe("sin git el gate reclama, no adivina", () => {
  it("fuera de un repositorio falla con un mensaje que lo explica y con lo que dijo git", () => {
    // Es la rama de la que dependen CLAUDE.md y `run.sh` para fallar fuerte en vez de sellar
    // leyendo el disco, que era el defecto anterior. Sin test, nadie se entera si se rompe.
    const fuera = mkdtempSync(join(tmpdir(), "kapi-sin-git-"));
    expect(() => currentFingerprint(fuera, TOKENS)).toThrowError(/necesita `git` y un repositorio/);
    // Y el motivo de git va EN el mensaje: un texto fijo mentiría cuando git está y se niega.
    let mensaje = "";
    try {
      currentFingerprint(fuera, TOKENS);
    } catch (error) {
      mensaje = String(error.message);
    }
    expect(mensaje).toMatch(/git dijo:|git no dejó mensaje/);
  });
});

describe("las baselines no quedaron viejas", () => {
  it("la huella sellada es la del CSS y el demo de ahora", () => {
    const sellada = readFingerprint(UI_DIR);
    const ahora = currentFingerprint(UI_DIR, TOKENS);
    const comoArreglarlo = [
      "",
      "Las baselines visuales se sacaron con OTRO CSS o con otro demo.",
      "",
      "  pnpm --filter @kapiuara/ui test:visual",
      "",
      "Si pasa, sella solo y esto queda verde: las fotos que hay siguen siendo válidas.",
      "Si falla, mirá el diff y, cuando el cambio sea el que querías:",
      "",
      "  pnpm --filter @kapiuara/ui test:visual:update",
      "",
      "Las dos formas necesitan Docker; es la misma imagen fijada que usa el CI.",
      ""
    ].join("\n");
    expect(sellada, `no hay sello en visual/.fingerprint.\n${comoArreglarlo}`).not.toBeNull();
    expect(sellada.sha256, comoArreglarlo).toBe(ahora.sha256);
  });
});

/*
 * La compuerta de `visual/run.sh`: el sello se escribe SÓLO si Playwright terminó bien.
 *
 * VIVE EN ESTE ARCHIVO A PROPÓSITO, y no en uno propio. Para no ser vacuo, el test escribe un
 * CENTINELA en el sello REAL del repo, y el gate de más arriba LEE ese mismo archivo. Vitest corre
 * los archivos en paralelo y los tests de un archivo en serie: separados, la escritura del
 * centinela podía caer dentro de la lectura del gate y poner rojo un test que no tiene nada que
 * ver, de forma intermitente y sólo bajo carga. Juntos, eso no puede pasar por construcción.
 */


/** Un `docker` de mentira que sale con el código pedido, al frente del PATH. */
const dockerFalso = (codigo) => {
  const dir = mkdtempSync(join(tmpdir(), "kapi-docker-"));
  const falso = join(dir, "docker");
  writeFileSync(falso, `#!/bin/sh\nexit ${codigo}\n`);
  chmodSync(falso, 0o755);
  return dir;
};

const correr = (codigoDeDocker) => {
  const dir = dockerFalso(codigoDeDocker);
  try {
    execFileSync("sh", ["visual/run.sh"], {
      cwd: UI_DIR,
      env: { ...env, PATH: `${dir}:${env.PATH ?? ""}` },
      stdio: ["ignore", "ignore", "ignore"]
    });
    return 0;
  } catch (error) {
    return error.status ?? -1;
  }
};

let original;
afterEach(() => {
  // Red de seguridad: si el test fallara dejando el sello tocado, se repone.
  if (original !== undefined) writeFileSync(SELLO, original);
});

describe("visual/run.sh: la compuerta del sello", () => {
  it("con Playwright en rojo NO escribe el sello, y propaga el código de salida", () => {
    original = readFileSync(SELLO, "utf8");
    // El centinela es lo que hace que esto no sea vacuo: no se parece a ninguna huella real, así
    // que sobrevive SOLO si el script no escribió.
    const centinela = '{ "sha256": "CENTINELA-NO-ESCRIBIR", "files": 0 }\n';
    writeFileSync(SELLO, centinela);
    const salida = correr(17);
    // El código del contenedor llega afuera: sin eso, una corrida fallida parecería exitosa.
    expect(salida).toBe(17);
    expect(readFileSync(SELLO, "utf8")).toBe(centinela);
  });
});
