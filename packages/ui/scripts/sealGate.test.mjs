/*
 * La compuerta de `visual/run.sh`: el sello se copia SÓLO si Playwright terminó bien.
 *
 * Es la propiedad de seguridad del gate de baselines, y hasta acá estaba declarada como un límite
 * sin test. Un `cp` que quedara incondicional, o la captura `|| docker_status=$?` que se perdiera,
 * certificarían corridas FALLIDAS en silencio — exactamente el modo de falla que el gate existe
 * para impedir. Documentarlo era conformarse: se puede probar, y es barato.
 *
 * Cómo. Se pone un `docker` falso al frente del PATH que sale con un código distinto de cero y se
 * corre el script de verdad, no una copia de su lógica. No se toca nada más: `run.sh` ya borra
 * `playwright-report/` y `test-results/` en cada corrida, así que ese efecto no lo agrega este test.
 *
 * OJO con cómo se comprueba, porque la primera versión de este test ERA VACUA: comparaba el sello
 * contra su propio contenido anterior, y con el árbol sin tocar la huella que `run.sh` calcula es
 * IDÉNTICA a la que ya está, así que copiarla o no da el mismo archivo y la aserción pasaba igual.
 * Medido: con el `cp` puesto incondicional, el test seguía en verde. Por eso ahora se escribe un
 * CENTINELA en el sello antes de correr: si el script escribe, el centinela desaparece, y eso no
 * depende de que el árbol esté sucio.
 */
import { afterEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { env } from "node:process";

const UI_DIR = join(import.meta.dirname, "..");
const SELLO = join(UI_DIR, "visual", ".fingerprint");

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
