import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Reabrir el panel plegado en celular: un flotante abajo al inicio, encima de la barra inferior y
 * del área segura, en toda app. Todo eso es CSS y jsdom no aplica estilos, así que se mira en la
 * fuente, desde disco (vitest vacía los imports de CSS). El contrato DOM —un solo botón, el del
 * slot, en cada contenedor— lo fija `KapiContextSlot.reopen.test.tsx`.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const leer = (ruta: string) => readFileSync(join(SRC, ruta), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Contenido del bloque `@media (max-width: 768px)` (todos, concatenados), por conteo de llaves. */
const bloqueCelular = (css: string): string => {
  const partes: string[] = [];
  const marca = "@media (max-width: 768px)";
  let desde = css.indexOf(marca);
  while (desde !== -1) {
    const abre = css.indexOf("{", desde);
    let nivel = 0;
    let i = abre;
    for (; i < css.length; i++) {
      if (css[i] === "{") nivel++;
      else if (css[i] === "}" && --nivel === 0) break;
    }
    partes.push(css.slice(abre + 1, i));
    desde = css.indexOf(marca, i);
  }
  return partes.join("\n");
};

/** Cuerpo de la regla (más interna) cuyo selector, sin espacios de sobra, es exactamente `selector`. */
const cuerpo = (css: string, selector: string): string | undefined => {
  for (const [, sel, body] of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    const lista = (sel ?? "")
      .split(",")
      .map((s) => s.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    if (lista.includes(selector)) return (body ?? "").replace(/\s+/g, " ");
  }
  return undefined;
};

/** Valor de una declaración dentro de un cuerpo de regla. */
const valor = (body: string | undefined, prop: string): string | undefined =>
  body?.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+);`))?.[1]?.trim();

const FAB = ".kapi-paneltoggle.kapi-ctxslot__reopen";

/*
 * La regla vive en `navigation.css`, la hoja co-locada que importa `KapiContextSlot` (un estilo de
 * componente no va a la base, que tiene techo en bytes), dentro de su bloque de celular. Ahí mismo
 * la regla de escritorio quedó acotada a `min-width: 769px`: con su especificidad, si valiera en
 * celular volvería a subir el botón arriba a la izquierda.
 */
describe("flotante de reabrir en celular (navigation.css)", () => {
  const celular = bloqueCelular(leer("components/navigation/navigation.css"));
  const fab = cuerpo(celular, FAB);

  it("es fijo, abajo y al inicio; nunca arriba", () => {
    expect(fab, `falta la regla ${FAB} en el bloque de celular`).toBeDefined();
    expect(valor(fab, "position")).toBe("fixed");
    expect(valor(fab, "top")).toBe("auto");
    expect(valor(fab, "inset-inline-start")).toContain("--kapi-ctxslot-fab-offset");
  });

  it("se apoya encima de la barra inferior y del área segura", () => {
    const bottom = valor(fab, "bottom") ?? "";
    expect(bottom).toContain("--kapi-ctxslot-fab-offset");
    expect(bottom).toContain("--kapi-bottomnav-space");
    expect(bottom).toContain("env(safe-area-inset-bottom");
  });

  it("con el rail de KapiShell como barra inferior, se apoya encima de ella", () => {
    expect(valor(cuerpo(celular, "&:has(> .kapi-rail)"), "--kapi-ctxslot-fab-floor")).toContain(
      "--kapi-rail-bar-h"
    );
  });

  it('con side="right" va abajo al final', () => {
    const derecha = cuerpo(celular, `.kapi-ctxslot--right > ${FAB}`);
    expect(valor(derecha, "inset-inline-start")).toBe("auto");
    expect(valor(derecha, "inset-inline-end")).toContain("--kapi-ctxslot-fab-offset");
  });

  it("expone sus variables (S15), cada una con default en un token", () => {
    const esperado: Record<string, [string, string]> = {
      width: ["--kapi-ctxslot-fab-size", "--kapi-tap"],
      height: ["--kapi-ctxslot-fab-size", "--kapi-tap"],
      "border-radius": ["--kapi-ctxslot-fab-radius", "--kapi-radius-"],
      background: ["--kapi-ctxslot-fab-bg", "--kapi-"],
      color: ["--kapi-ctxslot-fab-fg", "--kapi-"],
      "box-shadow": ["--kapi-ctxslot-fab-shadow", "--kapi-shadow-"]
    };
    for (const [prop, [variable, token]] of Object.entries(esperado)) {
      const v = valor(fab, prop) ?? "";
      expect(v, prop).toMatch(new RegExp(`^var\\(${variable}, var\\(${token}`));
    }
  });

  it("la raíz publica --kapi-reopen-space mientras el flotante se ve, y el contenido lo suma al final", () => {
    const publica = cuerpo(celular, "&:has(.kapi-ctxslot.is-collapsed > .kapi-ctxslot__reopen)");
    const espacio = valor(publica, "--kapi-reopen-space") ?? "";
    expect(espacio).toContain("--kapi-ctxslot-fab-size");
    expect(espacio).toContain("--kapi-ctxslot-fab-offset");
  });

  it("al bajar leyendo se corre abajo y se apaga, salvo con el foco puesto", () => {
    const oculto = cuerpo(celular, `.kapi-ctxslot.is-collapsed ${FAB}.is-scroll-hidden:not(:focus-visible)`);
    expect(valor(oculto, "opacity")).toBe("0");
    expect(valor(oculto, "pointer-events")).toBe("none");
    expect(valor(oculto, "transform")).toMatch(/^translateY\(/);
    expect(valor(cuerpo(celular, `.kapi-ctxslot.is-collapsed ${FAB}`), "transition")).toContain("transform");
  });

  it("el escondido no existe en escritorio: sólo vive en el bloque de celular", () => {
    const fuera = leer("components/navigation/navigation.css").replace(celular, "");
    expect(fuera).not.toContain("is-scroll-hidden");
  });

  it("ninguna otra regla lo ubica en celular: sólo la del flotante y su lado derecho", () => {
    const posicionan = [...celular.matchAll(/([^{};]+)\{([^{}]*)\}/g)]
      .filter(
        ([, sel, body]) =>
          /kapi-ctxslot__reopen/.test(sel ?? "") && /(top|bottom|inset[\w-]*)\s*:/.test(body ?? "")
      )
      .map(([, sel]) => (sel ?? "").trim().replace(/\s+/g, " "));
    expect(posicionan).toEqual([FAB, `.kapi-ctxslot--right > ${FAB}`]);
  });
});

describe("KapiShell deja lugar al final para el flotante (shell.css)", () => {
  const celular = bloqueCelular(leer("styles/shell.css"));

  it("`.kapi-content` suma --kapi-reopen-space a su padding-bottom en celular", () => {
    expect(valor(cuerpo(celular, ".kapi-content"), "padding-bottom")).toContain(
      "var(--kapi-reopen-space, 0px)"
    );
  });

  it("a 480px, donde manda otra regla, también", () => {
    const css = leer("styles/shell.css");
    const i = css.indexOf("@media (max-width: 480px)");
    expect(i).toBeGreaterThan(-1);
    expect(valor(cuerpo(css.slice(i), ".kapi-content"), "padding-bottom")).toContain(
      "var(--kapi-reopen-space, 0px)"
    );
  });

  it("la cáscara ya no reserva una fila arriba ni dibuja un botón propio", () => {
    expect(leer("styles/shell.css")).not.toContain("__reopen");
  });
});

describe("KapiAppFrame deja lugar al final para la barra inferior y el flotante", () => {
  it("`.kapi-frame__content` suma --kapi-bottomnav-space y --kapi-reopen-space", () => {
    const pb = valor(
      cuerpo(leer("components/layout/KapiAppFrame.css"), ".kapi .kapi-frame__content"),
      "padding-bottom"
    );
    expect(pb).toContain("var(--kapi-bottomnav-space, 0px)");
    expect(pb).toContain("var(--kapi-reopen-space, 0px)");
  });
});

describe("las cabeceras no lo alojan", () => {
  it("KapiPageHeader.css no tiene parte de reabrir", () => {
    expect(leer("components/layout/KapiPageHeader.css")).not.toContain("__reopen");
  });
});
