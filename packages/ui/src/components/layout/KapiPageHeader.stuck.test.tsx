import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { parseRules } from "../../../scripts/cssOrder.mjs";
import { KapiPageHeader } from "./KapiPageHeader";

/*
 * La banda del header aparece cuando está PEGADO, no en reposo.
 *
 * En reposo el header no tiene borde ni sombra (las dos salen recién al colapsar), así que un fondo
 * `--kapi-card` incondicional lo dejaba como una banda blanca suelta sobre una página de
 * `--kapi-bg`: una superficie distinta del resto de la pantalla sin ningún borde que la explique.
 * Medido en un front real sobre la plantilla de ficha, así que afectaba a todas sus pantallas.
 *
 * El fondo opaco hace falta pegado y sólo pegado, que es cuando pasa contenido por debajo. De ahí
 * `--stuck`, que es una clase APARTE de `--collapsed` por el caso que prueba el tercer test.
 */

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "KapiPageHeader.css"), "utf8");
const rules = parseRules(css) as { selector: string; props: Map<string, { value: string }> }[];
const rule = (needle: string) => rules.find((r) => r.selector.includes(needle));
/**
 * La base se busca por selector EXACTO y además por la propiedad: `.kapi .kapi-pageheader` tiene dos
 * reglas (la de la caja y la del margen que devuelve el alto del colapso), y `includes` agarraría
 * también a cada variante, que lo lleva como prefijo.
 */
const baseBackground = rules.find(
  (r) => r.selector === ".kapi .kapi-pageheader" && r.props.has("background")
);

/** IntersectionObserver controlable: el centinela "sale de vista" cuando el test lo pide. */
const stubIntersection = () => {
  const callbacks: IntersectionObserverCallback[] = [];
  class FakeIntersectionObserver {
    constructor(cb: IntersectionObserverCallback) {
      callbacks.push(cb);
    }
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  const setSentinelVisible = (isIntersecting: boolean) =>
    act(() => {
      for (const cb of callbacks) {
        cb([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
      }
    });
  return { setSentinelVisible, observers: () => callbacks.length };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("KapiPageHeader · banda sólo cuando está pegado", () => {
  it("en reposo no pinta banda: toma el fondo de la superficie que lo contiene", () => {
    stubIntersection();
    renderKapi(<KapiPageHeader title="Inscripciones" />);
    expect(screen.getByRole("banner")).not.toHaveClass("kapi-pageheader--stuck");
    expect(baseBackground?.props.get("background")?.value.trim()).toBe("transparent");
  });

  it("pegado al tope sí, y ahí pinta la banda opaca con su borde y su sombra", () => {
    const { setSentinelVisible } = stubIntersection();
    renderKapi(<KapiPageHeader title="Inscripciones" />);
    setSentinelVisible(false);
    expect(screen.getByRole("banner")).toHaveClass("kapi-pageheader--stuck");

    const stuck = rule("kapi-pageheader--stuck");
    expect(stuck?.props.get("background")?.value.trim()).toBe("var(--kapi-card)");
    expect(stuck?.props.get("border-bottom-color")?.value.trim()).toBe("var(--kapi-border)");
    expect(stuck?.props.get("box-shadow")?.value.trim()).toBe("var(--kapi-shadow-header)");
  });

  it("se pega sin colapsar y la banda igual aparece (es el caso que obliga a separar las dos clases)", () => {
    // `sticky` con `collapseOnScroll={false}` NUNCA recibe `--collapsed`. Atándole la banda al
    // colapso, este header se quedaba transparente justo mientras está pegado. Y para que haya señal
    // de «pegado» el centinela se tiene que dibujar también en esta combinación.
    const { setSentinelVisible, observers } = stubIntersection();
    const { container } = renderKapi(
      <KapiPageHeader title="Inscripciones" sticky collapseOnScroll={false} />
    );
    // The attribute is what gives back the gap of the stack (`layout-primitives.css`).
    expect(container.querySelector(".kapi-pageheader__sentinel[data-kapi-marker]")).not.toBeNull();
    expect(observers()).toBeGreaterThan(0);

    setSentinelVisible(false);
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("kapi-pageheader--stuck");
    expect(header).not.toHaveClass("kapi-pageheader--collapsed");
  });

  it("sin `sticky` nunca se marca como pegado, porque nunca lo está", () => {
    const { setSentinelVisible } = stubIntersection();
    renderKapi(<KapiPageHeader title="Inscripciones" sticky={false} />);
    setSentinelVisible(false);
    expect(screen.getByRole("banner")).not.toHaveClass("kapi-pageheader--stuck");
  });

  it("`plain` le gana a la banda por doble clase, no por orden de hoja", () => {
    const plain = rule("kapi-pageheader--plain");
    expect(plain?.props.get("background")?.value.trim()).toBe("transparent");
    // (0,2,0) contra (0,1,0): gana aunque la regla de la banda venga después.
    expect(plain?.selector).toContain(".kapi-pageheader.kapi-pageheader--plain");
  });
});
