import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, fireEvent } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTabs } from "./KapiTabs";
import { parseRules } from "../../../scripts/cssOrder.mjs";

/*
 * Sin layout en jsdom: la geometría del tablist se simula (getters en el prototipo + rects por
 * pestaña). Prueba la LÓGICA de integración (cuándo y cuánto se pide scrollear, atributos de fade);
 * no prueba que la pestaña quede realmente visible ni que el indicador siga bien posicionado.
 */
const isTablist = (el: Element) => el.getAttribute("role") === "tablist";

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return isTablist(this) ? 200 : 0;
    }
  });
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return isTablist(this) ? 600 : 0;
    }
  });
});
afterEach(() => {
  for (const k of ["clientWidth", "scrollWidth"]) {
    Object.defineProperty(HTMLElement.prototype, k, { configurable: true, get: () => 0 });
  }
});

const tabs = ["a", "b", "c", "d"].map((id) => ({ id, label: id.toUpperCase() }));

/** Cada pestaña mide 150px de ancho y se ubica según su índice menos el scroll actual. */
const layoutTabs = (list: HTMLElement) => {
  list.getBoundingClientRect = () => ({ left: 0, right: 200, top: 0, bottom: 40 }) as DOMRect;
  list.querySelectorAll<HTMLElement>('[role="tab"]').forEach((tab, i) => {
    tab.getBoundingClientRect = () =>
      ({
        left: i * 150 - list.scrollLeft,
        right: i * 150 + 150 - list.scrollLeft,
        top: 0,
        bottom: 40
      }) as DOMRect;
  });
};

function Harness() {
  const [value, setValue] = useState("a");
  const [renders, setRenders] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setRenders(renders + 1)}>
        rerender
      </button>
      {/* Array nuevo en cada render, como lo pasaría un consumidor con `tabs` inline. */}
      <KapiTabs items={tabs.map((t) => ({ ...t }))} value={value} onChange={setValue} />
    </>
  );
}

describe("KapiTabs con scroll (geometría simulada)", () => {
  it("al desbordar marca `data-edge-end` y lleva la clase de fade", () => {
    const { getByRole } = renderKapi(<Harness />);
    const list = getByRole("tablist");
    expect(list).toHaveClass("kapi-fade-x");
    expect(list).toHaveAttribute("data-edge-end");
    expect(list).not.toHaveAttribute("data-edge-start");
  });

  it("al activar una pestaña fuera de vista pide scrollear a ella (anima) y no antes", async () => {
    const { getByRole, user } = renderKapi(<Harness />);
    const list = getByRole("tablist");
    layoutTabs(list);
    const spy = vi.fn();
    list.scrollTo = spy as unknown as HTMLElement["scrollTo"];
    expect(spy).not.toHaveBeenCalled();
    // Pestaña C: left 300, right 450; zona visible 200 y un margen de 36px por lado para que el
    // chevrón del borde no la tape. No entra entera con los dos márgenes (150 + 72 > 200), así que
    // gana el del inicio: scrollLeft 300 - 36 = 264.
    await user.click(getByRole("tab", { name: "C" }));
    expect(spy).toHaveBeenCalledWith({ left: 264, behavior: "smooth" });
  });

  it("una pestaña ya visible no dispara scroll", async () => {
    const { getByRole, user } = renderKapi(<Harness />);
    const list = getByRole("tablist");
    layoutTabs(list);
    const spy = vi.fn();
    list.scrollTo = spy as unknown as HTMLElement["scrollTo"];
    await user.click(getByRole("tab", { name: "A" }));
    expect(spy).not.toHaveBeenCalled();
  });

  it("el scroll del usuario no se revierte en un re-render sin cambio de `value`", async () => {
    const { getByRole, user } = renderKapi(<Harness />);
    const list = getByRole("tablist");
    layoutTabs(list);
    const spy = vi.fn();
    list.scrollTo = spy as unknown as HTMLElement["scrollTo"];
    await act(async () => {
      list.scrollLeft = 400;
      fireEvent.scroll(list);
    });
    await user.click(getByRole("button", { name: "rerender" }));
    expect(spy).not.toHaveBeenCalled();
  });
});

/*
 * Pista visible de que hay más pestañas: sólo la máscara de fade dejaba la última pestaña cortada
 * a la mitad («Vis…»), que se lee como un texto truncado y no como una tira que scrollea. El borde
 * que tiene más lleva un degradé con un chevrón, pegado al borde (sticky) mientras se scrollea; y
 * una pestaña nunca trunca su texto: la tira scrollea.
 */
describe("KapiTabs · overflow affordance (CSS)", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const nav = parseRules(readFileSync(join(here, "navigation.css"), "utf8"));
  const base = parseRules(readFileSync(join(here, "../../styles/kapi.css"), "utf8"));

  it.each([
    ["start", "::before", "inset-inline-start", "‹"],
    ["end", "::after", "inset-inline-end", "›"]
  ])("the %s edge with more tabs shows a sticky chevron over a fade", (edge, pseudo, inset, glyph) => {
    // Las declaraciones del pseudo, juntando la regla compartida y la del borde.
    const props = new Map<string, string>();
    for (const r of nav.filter((r) => r.selector.includes(`.kapi-tabs[data-edge-${edge}]${pseudo}`))) {
      r.props.forEach((v, k) => props.set(k, v.value));
    }
    expect(props.get("position")).toBe("sticky");
    // Hasta el borde de la tira: sticky cuenta desde dentro de su relleno (`--kapi-space-2`).
    expect(props.get(inset)).toBe("calc(-1 * var(--kapi-space-2))");
    expect(props.get("content")).toContain(glyph);
    // Decorativo: el texto alternativo vacío lo saca del nombre accesible.
    expect(props.get("content")).toMatch(/\/\s*""$/);
    expect(props.get("pointer-events")).toBe("none");
  });

  it("the tab strip drops the mask, which would hide the chevron with the text", () => {
    const rule = nav.find((r) => r.selector.includes(".kapi-tabs.kapi-fade-x[data-edge-end]"));
    expect(rule?.props.get("mask-image")?.value).toBe("none");
  });

  it("a tab never truncates its label: it keeps one line and never shrinks", () => {
    const tab = base.find((r) => /\.kapi-tab$/.test(r.selector));
    expect(tab?.props.get("white-space")?.value).toBe("nowrap");
    expect(tab?.props.get("flex-shrink")?.value).toBe("0");
    const truncating = [...base, ...nav].filter(
      (r) => /\.kapi-tab\b(?!s|le)/.test(r.selector) && r.props.has("text-overflow")
    );
    expect(truncating).toEqual([]);
  });
});
