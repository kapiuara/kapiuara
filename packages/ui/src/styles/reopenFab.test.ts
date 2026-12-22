import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/*
 * Reabrir el panel plegado en celular: una FILA en el flujo, arriba del contenido, con el título del
 * panel y la sección actual. Reemplaza al flotante de abajo al inicio, que tapaba el comienzo de
 * las etiquetas de las tarjetas (y que a su vez había reemplazado a un flotante arriba que tapaba
 * el título). El problema era flotar: una fila en el flujo no tapa nada, y no se esconde al
 * scrollear porque no hace falta. Todo eso es CSS y jsdom no aplica estilos, así que se mira en la
 * fuente. El contrato DOM —un control, fuera del drawer, con el título en su nombre— lo fija
 * `KapiContextSlot.reopen.test.tsx`.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const leer = (ruta: string) => readFileSync(join(SRC, ruta), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const CELULAR = "@media (max-width: 768px)";

type Regla = { selector: string; context: string; props: Map<string, { value: string }> };
const reglas = (ruta: string) => parseRules(leer(ruta)) as Regla[];
/** Las hojas en que se repartió `navigation.css`: la fila vive en `ctxSlot.css`, y lo que se prohíbe, en ninguna. */
const HOJAS_NAV = [
  "KapiAccordion",
  "KapiBreadcrumb",
  "KapiCollapsiblePanel",
  "KapiContextPanel",
  "KapiPanelGroup",
  "KapiTabs",
  "KapiTree",
  "MiniNavItem",
  "contentShrink",
  "ctxList",
  "ctxSlot",
  "navMini",
  "paneltoggle"
].map((hoja) => `components/navigation/${hoja}.css`);
const nav = HOJAS_NAV.flatMap(reglas);
/** Las reglas cuyo sujeto es la fila misma (no sus partes de adentro), salvo la de imprimir. */
const fila = nav.filter((r) => /\.kapi-ctxslot__bar\)?$/.test(r.selector) && !r.context.includes("print"));
const valor = (prop: string) => fila.find((r) => r.props.has(prop))?.props.get(prop)?.value;

describe("fila de reabrir en celular (ctxSlot.css)", () => {
  it("existe, y sólo en el bloque de celular (fuera de él, sólo se apaga al imprimir)", () => {
    expect(fila.length, "falta la regla de .kapi-ctxslot__bar").toBeGreaterThan(0);
    for (const r of fila) expect(r.context).toContain(CELULAR);
  });

  it("va en el flujo: ni fija ni absoluta ni pegada, sin top/bottom/inset", () => {
    expect(valor("position") ?? "static").toMatch(/^(static|relative)$/);
    for (const prop of ["top", "bottom", "inset", "inset-inline-start", "inset-inline-end", "transform"]) {
      expect(valor(prop), prop).toBeUndefined();
    }
  });

  it("arriba del contenido (`order: -1` en la columna de KapiShell / KapiAppFrame), de borde a borde", () => {
    expect(valor("order")).toBe("-1");
    expect(valor("width")).toBe("100%");
    expect(valor("flex")).toBe("none");
  });

  it("es tocable: alto mínimo del área táctil", () => {
    expect(valor("min-height")).toContain("--kapi-tap");
  });

  it("no se esconde al scrollear: ya no hay `is-scroll-hidden` ni flotante en celular", () => {
    const css = HOJAS_NAV.map(leer).join("\n");
    expect(css).not.toContain("is-scroll-hidden");
    const flotan = nav.filter(
      (r) =>
        r.context.includes(CELULAR) &&
        r.selector.includes("kapi-ctxslot__reopen") &&
        r.props.get("position")?.value === "fixed"
    );
    expect(flotan).toEqual([]);
  });
});

describe("el contenido ya no reserva lugar para un flotante", () => {
  it("nadie escribe ni lee --kapi-reopen-space", () => {
    for (const ruta of ["styles/shell.css", "components/layout/KapiAppFrame.css", ...HOJAS_NAV]) {
      expect(leer(ruta), ruta).not.toContain("--kapi-reopen-space");
    }
  });

  it("ni las variables del flotante", () => {
    for (const ruta of [...HOJAS_NAV, "components/layout/KapiAppFrame.css"]) {
      expect(leer(ruta), ruta).not.toContain("--kapi-ctxslot-fab");
    }
  });
});

describe("las cabeceras no lo alojan", () => {
  it("KapiPageHeader.css no tiene parte de reabrir", () => {
    expect(leer("components/layout/KapiPageHeader.css")).not.toContain("__reopen");
    expect(leer("components/layout/KapiPageHeader.css")).not.toContain("ctxslot__bar");
  });
});
