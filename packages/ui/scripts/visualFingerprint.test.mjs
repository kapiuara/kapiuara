/*
 * El gate: las baselines no pueden quedar más viejas que el CSS que fotografían.
 *
 * El porqué y qué entra están en `visualFingerprint.mjs`. Acá van dos cosas distintas: los tests
 * de la decisión pura (que la huella sea estable y sensible a lo que tiene que serlo) y el gate en
 * sí, que compara la huella de ahora contra la sellada.
 */
import { describe, expect, it } from "vitest";
import { join } from "node:path";
import {
  currentFingerprint,
  fingerprintOf,
  isVisualInput,
  readFingerprint
} from "./visualFingerprint.mjs";

const UI_DIR = join(import.meta.dirname, "..");
const TOKENS = join(UI_DIR, "..", "tokens", "tokens.css");

describe("isVisualInput", () => {
  it("entra el CSS de src y todo el demo", () => {
    expect(isVisualInput("src/components/display/display.css")).toBe(true);
    expect(isVisualInput("demo/views/ToneFamiliesDemo.tsx")).toBe(true);
    expect(isVisualInput("demo/demo.css")).toBe(true);
  });

  it("NO entra `src/**/*.tsx`, y es la decisión documentada", () => {
    // Toca en el 42% de los commits —el doble que el CSS— y esos cambios sí tienen otra cobertura.
    // Si alguna vez entra, que sea con el número medido de nuevo, no por parecer más completo.
    expect(isVisualInput("src/components/display/KapiBadge.tsx")).toBe(false);
  });

  it("NO entran los tests, que no se fotografían", () => {
    expect(isVisualInput("demo/views/screens/tramites/tramites.test.tsx")).toBe(false);
    expect(isVisualInput("visual/catalog.spec.ts")).toBe(false);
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
