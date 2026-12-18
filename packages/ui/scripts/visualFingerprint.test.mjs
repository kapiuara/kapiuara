/*
 * El gate: las baselines no pueden quedar más viejas que el CSS que fotografían.
 *
 * El porqué y qué entra están en `visualFingerprint.mjs`. Acá van dos cosas distintas: los tests
 * de la decisión pura (que la huella sea estable y sensible a lo que tiene que serlo) y el gate en
 * sí, que compara la huella de ahora contra la sellada.
 */
import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { env, platform } from "node:process";
import {
  currentFingerprint,
  FINGERPRINT_FILE,
  fingerprintOf,
  isVisualInput,
  readFingerprint,
  sinVariablesDeHook,
  tokensCssPath,
  writeFingerprint,
  avisoDeSinVersionar,
  listarSinVersionar
} from "./visualFingerprint.mjs";

const UI_DIR = join(import.meta.dirname, "..");
const TOKENS = tokensCssPath(UI_DIR);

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
  });

  it("entra el arnés visual: decide qué se fotografía y cómo", () => {
    // Cambiar `openRoute` o el viewport cambia TODAS las fotos sin tocar una línea de CSS.
    expect(isVisualInput("visual/openRoute.ts")).toBe(true);
    expect(isVisualInput("visual/mobileRoutes.ts")).toBe(true);
    expect(isVisualInput("playwright.config.ts")).toBe(true);
    // Los `.spec.ts` SÍ, porque son los que definen las capturas...
    expect(isVisualInput("visual/catalog.spec.ts")).toBe(true);
    // ...pero los tests de vitest sobre las listas de rutas no cambian ninguna foto.
    expect(isVisualInput("visual/mobileRoutes.test.ts")).toBe(false);
  });

  it("un `.spec.` de `src` o `demo` sigue afuera: ahí no se fotografía nada", () => {
    expect(isVisualInput("demo/views/algo.spec.ts")).toBe(false);
  });

  it("del demo entra también el `.ts`, no sólo `.css` y `.tsx`", () => {
    // Varios `.ts` del demo deciden qué se dibuja. Filtrar por extensión y documentar "todo el
    // demo" era dejar el agujero adentro del gate que lo tapa. (El conteo medido está una sola
    // vez, en la cabecera de `visualFingerprint.mjs`.)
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

describe("el entorno de un hook de git no rompe la huella", () => {
  it("un `GIT_DIR` relativo heredado no cambia el resultado", () => {
    /* Dentro de un hook, git exporta `GIT_DIR`, muchas veces como `.git` relativo, y eso se
       resuelve contra el paquete `ui` en vez de la raíz del repo. Medido antes del arreglo: el
       gate lanzaba «necesita git y un repositorio» con git y el repo ahí mismo — otro mensaje que
       miente. El módulo limpia esas variables antes de invocar a git. */
    /* Se compara contra la huella calculada con el entorno LIMPIO, y NO contra el sello del
       disco: atarlo al sello hacía que este test fallara cada vez que las baselines están
       legítimamente viejas —el estado normal después de tocar CSS— culpando al entorno de git.
       Un diagnóstico equivocado es peor que no tener el test. */
    const limpia = currentFingerprint(UI_DIR, TOKENS).sha256;
    const antes = env.GIT_DIR;
    env.GIT_DIR = ".git";
    try {
      expect(currentFingerprint(UI_DIR, TOKENS).sha256).toBe(limpia);
    } finally {
      if (antes === undefined) delete env.GIT_DIR;
      else env.GIT_DIR = antes;
    }
  });
});

describe("sin git el gate reclama, no adivina", () => {
  it("fuera de un repositorio falla con un mensaje que lo explica y con lo que dijo git", () => {
    // Es la rama de la que dependen CLAUDE.md y `run.sh` para fallar fuerte en vez de sellar
    // leyendo el disco, que era el defecto anterior. Sin test, nadie se entera si se rompe.
    const fuera = mkdtempSync(join(tmpdir(), "kapi-sin-git-"));
    /* La premisa del test se verifica en vez de asumirse: si el temporal cayera DENTRO de un repo
       (un TMPDIR adentro de uno) o si `GIT_DIR`/`GIT_WORK_TREE` estuvieran puestos, `git ls-files`
       saldría bien con una lista vacía, no lanzaría nada, y este test fallaría por el entorno sin
       decir por qué. Así falla nombrando su propia premisa. */
    const dentroDeUnRepo = (() => {
      try {
        /* Con el MISMO helper que usa el módulo, no con una copia: heredar el entorno dejaba la
           comprobación de premisa con el defecto que la premisa nombra, y copiar la lista la
           dejaría vieja si mañana se suma otra variable. */
        const sinHook = sinVariablesDeHook(env);
        execFileSync("git", ["rev-parse", "--is-inside-work-tree"], {
          cwd: fuera,
          env: sinHook,
          stdio: ["ignore", "ignore", "ignore"]
        });
        return true;
      } catch {
        return false;
      }
    })();
    expect(dentroDeUnRepo, `${fuera} quedó dentro de un repositorio git: este test necesita que no`).toBe(
      false
    );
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
      "Las baselines visuales se sacaron con OTRO CSS, otro demo u otro lockfile.",
      "",
      /* El lockfile va nombrado porque es la entrada que cambia por motivos que NO son de
         renderizado, y entonces el aviso manda a buscar donde no está. Medido acá: `pnpm` se
         autogestiona cuando el binario global no es el de `packageManager`, y al hacerlo agrega
         `@pnpm/exe` al lock —incluso con `--frozen-lockfile`, que no debería escribir—. El gate se
         pone rojo sin que nadie haya tocado una línea de CSS, y el mensaje viejo mandaba a revisar
         el CSS y el demo. Entra en la huella a propósito, porque una dependencia distinta puede
         cambiar lo que se dibuja; lo que faltaba era decirlo. */
      "Antes de sacar fotos nuevas, mirá `git status`: si lo único que cambió es el lockfile,",
      "revertilo y esto queda verde solo, sin gastar una corrida con Docker.",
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
 * La compuerta del sello: `visual/seal.sh`, cargada y llamada igual que lo hace `visual/run.sh`.
 *
 * La primera versión de esto corría `run.sh` ENTERO con un `docker` falso. Dos defectos, los dos
 * serios: el prólogo del script borra `playwright-report/` y `test-results/` antes de llegar a
 * docker, así que cada `pnpm check` de rutina borraba el último reporte visual de quien lo corriera
 * —un test que vuelve destructivo un comando de rutina es peor que el agujero que tapa—; y para no
 * ser vacuo escribía un centinela en el sello REAL, que otro proceso de vitest en el mismo
 * checkout (watch + check) podía leer, una carrera que el orden dentro del archivo no cierra.
 *
 * Con la compuerta en su propio archivo se prueba la lógica REAL —la misma que usa `run.sh`, no una
 * copia— en un directorio temporal, sin docker, sin borrar nada y sin tocar el repo. Y se prueban
 * las TRES ramas: antes sólo estaba la de la corrida fallida, así que un `cp` que nunca copiara
 * habría pasado igual.
 */
const seal = join(UI_DIR, "visual", "seal.sh");

/** Llama a `kapi_sellar_si_paso` como lo hace `run.sh`. Devuelve el código y si copió. */
const sellar = (codigo, { destinoImposible = false } = {}) => {
  const dir = mkdtempSync(join(tmpdir(), "kapi-seal-"));
  const origen = join(dir, "calculado");
  writeFileSync(origen, "HUELLA-NUEVA");
  const destino = join(dir, "destino");
  writeFileSync(destino, "HUELLA-VIEJA");
  /* Para hacer fallar el `cp` se usa un DIRECTORIO PADRE QUE NO EXISTE, y no un destino de sólo
     lectura: root ignora los bits de permiso, y los contenedores de CI suelen correr como uid 0.
     Con 0400 el `cp` habría tenido éxito ahí y el test habría fallado por el entorno, que es el
     defecto que este archivo se pasa evitando. Un padre inexistente falla para todo el mundo. */
  const usado = destinoImposible ? join(dir, "no-existe", "destino") : destino;
  let salida = 0;
  try {
    execFileSync(
      "sh",
      ["-c", `. "$1"; kapi_sellar_si_paso "$2" "$3" "$4"`, "sh", seal, String(codigo), origen, usado],
      {
        stdio: ["ignore", "ignore", "pipe"]
      }
    );
  } catch (error) {
    salida = error.status ?? -1;
  }
  return { salida, destino: readFileSync(destino, "utf8") };
};

/* `sh` no está en un Windows pelado, y con `autocrlf` el propio `seal.sh` llegaría con CRLF, que
   `sh` no parsea. `run.sh` tampoco corre ahí (necesita docker y un shell POSIX), así que estos tres
   se saltean en vez de poner el gate en rojo por el sistema operativo — que es exactamente lo que
   el resto de este archivo se ocupa de evitar. */
describe.skipIf(platform === "win32")("visual/seal.sh: la compuerta del sello", () => {
  it("con la corrida en rojo NO sella, y propaga el código", () => {
    // Si esto se rompe, se certifican corridas FALLIDAS en silencio, que es el modo de falla que
    // todo este gate existe para impedir.
    expect(sellar(17)).toEqual({ salida: 17, destino: "HUELLA-VIEJA" });
  });

  it("con la corrida en verde SÍ sella", () => {
    // La otra rama, que antes no se probaba: un `cp` que nunca copiara pasaba el test negativo.
    expect(sellar(0)).toEqual({ salida: 0, destino: "HUELLA-NUEVA" });
  });

  it("si la corrida pasó pero el `cp` falla, NO devuelve verde", () => {
    /* La versión anterior devolvía siempre el código de Playwright, así que un destino de sólo
       lectura o un disco lleno dejaban el sello sin escribir y `test:visual` informaba ÉXITO: un
       fallo silencioso adentro del gate que existe para evitar fallos silenciosos. Reproducido a
       mano antes de arreglarlo: la función devolvía 0 con el `cp` en «Permiso denegado». */
    const resultado = sellar(0, { destinoImposible: true });
    expect(resultado.salida).not.toBe(0);
    expect(resultado.destino).toBe("HUELLA-VIEJA");
  });
});

describe("el aviso de archivos sin versionar", () => {
  /* Existe porque la asimetría 1 cuesta una corrida entera de Playwright: se fotografía con el
     archivo nuevo puesto, el sello sale sin él, y el gate recién reclama al commitearlo. */
  it("sin archivos sueltos no dice nada: un aviso que sale siempre deja de leerse", () => {
    expect(avisoDeSinVersionar([])).toBe(null);
  });

  it("nombra cada archivo y dice qué hacer, no sólo que algo pasa", () => {
    const aviso = avisoDeSinVersionar(["demo/views/Nueva.tsx", "src/components/x/x.css"]);
    expect(aviso).toContain("demo/views/Nueva.tsx");
    expect(aviso).toContain("src/components/x/x.css");
    expect(aviso).toContain("git add");
  });

  it("descarta un repositorio anidado, que git emite como UNA entrada de directorio", () => {
    // `.claude/worktrees/` es donde caen los worktrees al paralelizar agentes, y `--others` los
    // emite con barra final sin descender: sin el filtro de `isFile`, el aviso nombraría una
    // carpeta como si fuera una hoja. Se prueba contra el repo real, que no tiene worktrees
    // sueltos adentro de `src`/`demo`/`visual`: la lista no debe traer ninguna entrada de carpeta.
    const uiDir = join(import.meta.dirname, "..");
    for (const rel of listarSinVersionar(uiDir, {})) {
      expect(statSync(join(uiDir, rel)).isFile(), rel).toBe(true);
    }
  });
});
