import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, fireEvent } from "@testing-library/react";
import { StrictMode, useState } from "react";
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
      <KapiTabs items={tabs.map((t) => ({ ...t }))} value={value} onChange={setValue} overflow="scroll" />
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

  describe("cuando termina de cargar la tipografía", () => {
    const fonts = Object.assign(new EventTarget(), { ready: new Promise<void>(() => {}) });
    beforeEach(() => Object.defineProperty(document, "fonts", { value: fonts, configurable: true }));
    afterEach(() => {
      delete (document as { fonts?: unknown }).fonts;
    });
    const loadFonts = () => act(async () => void fonts.dispatchEvent(new Event("loadingdone")));

    it("vuelve a revelar la activa con los anchos nuevos, igual que si hubiera cargado antes", async () => {
      const { getByRole } = renderKapi(<KapiTabs items={tabs} defaultValue="c" overflow="scroll" />);
      const list = getByRole("tablist");
      layoutTabs(list);
      await loadFonts();
      expect(list.scrollLeft).toBe(264);
    });

    it("también en modo estricto, que monta los efectos dos veces", async () => {
      const { getByRole } = renderKapi(
        <StrictMode>
          <KapiTabs items={tabs} defaultValue="c" overflow="scroll" />
        </StrictMode>
      );
      const list = getByRole("tablist");
      layoutTabs(list);
      await loadFonts();
      expect(list.scrollLeft).toBe(264);
    });

    it("no mueve la tira si la persona ya la desplazó", async () => {
      const { getByRole } = renderKapi(<KapiTabs items={tabs} defaultValue="c" overflow="scroll" />);
      const list = getByRole("tablist");
      layoutTabs(list);
      list.scrollLeft = 100;
      await loadFonts();
      expect(list.scrollLeft).toBe(100);
    });

    it("no la mueve después de elegir otra pestaña", async () => {
      const { getByRole, user } = renderKapi(<Harness />);
      const list = getByRole("tablist");
      layoutTabs(list);
      const spy = vi.fn();
      list.scrollTo = spy as unknown as HTMLElement["scrollTo"];
      await user.click(getByRole("tab", { name: "C" }));
      spy.mockClear();
      await loadFonts();
      expect(spy).not.toHaveBeenCalled();
    });
  });
});

/*
 * Pista OPERABLE de que hay más pestañas (2.26.0). Hasta la 2.25 el borde con más pestañas sólo
 * llevaba un «›» decorativo (`::after` con `pointer-events: none`): a 390px una ficha de cinco
 * pestañas dejaba tres fuera de vista y con el mouse no había cómo llegar a ellas. Ahora cada borde
 * con más pestañas tiene un botón de verdad, con nombre, que scrollea una página hacia ese lado. El
 * teclado no necesita los botones (las flechas recorren las pestañas y la activa siempre se revela),
 * así que no suman paradas de Tab, como las zonas de borde de `KapiScrollArea`.
 */
describe('KapiTabs · scroll buttons on the edge with more tabs (overflow="scroll")', () => {
  it("shows a named «next» button (outside the tablist) and no «previous» at the start", () => {
    const { getByRole, queryByRole } = renderKapi(<Harness />);
    const next = getByRole("button", { name: "Pestañas siguientes" });
    expect(getByRole("tablist")).not.toContainElement(next);
    expect(next).toHaveAttribute("tabindex", "-1");
    expect(queryByRole("button", { name: "Pestañas anteriores" })).toBeNull();
  });

  it("clicking «next» scrolls one page forward; at the middle both edges have a button", async () => {
    const { getByRole, user } = renderKapi(<Harness />);
    const list = getByRole("tablist");
    const spy = vi.fn();
    list.scrollTo = spy as unknown as HTMLElement["scrollTo"];
    await user.click(getByRole("button", { name: "Pestañas siguientes" }));
    // Una página es el 85% de la zona visible (200px): 170.
    expect(spy).toHaveBeenCalledWith({ left: 170, behavior: "smooth" });
    await act(async () => {
      list.scrollLeft = 170;
      fireEvent.scroll(list);
      await new Promise((r) => requestAnimationFrame(r));
    });
    await user.click(getByRole("button", { name: "Pestañas anteriores" }));
    expect(spy).toHaveBeenLastCalledWith({ left: 0, behavior: "smooth" });
  });

  it("the button names follow `labels`", () => {
    const { getByRole } = renderKapi(
      <KapiTabs items={tabs} overflow="scroll" labels={{ next: "More tabs", previous: "Earlier tabs" }} />
    );
    expect(getByRole("button", { name: "More tabs" })).toBeInTheDocument();
  });

  it("`wrap` keeps the bare tablist: no scroll buttons", () => {
    const { container, queryByRole } = renderKapi(<KapiTabs items={tabs} wrap />);
    expect(queryByRole("button", { name: "Pestañas siguientes" })).toBeNull();
    expect(container.querySelector(".kapi-tabsscroll")).toBeNull();
  });

  it('`overflow="menu"` keeps its «Más» button and draws no scroll buttons', () => {
    const { queryByRole } = renderKapi(<KapiTabs items={tabs} overflow="menu" />);
    expect(queryByRole("button", { name: "Pestañas siguientes" })).toBeNull();
    expect(queryByRole("button", { name: "Pestañas anteriores" })).toBeNull();
  });
});

describe("KapiTabs · overflow affordance (CSS)", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const nav = parseRules(readFileSync(join(here, "KapiTabs.css"), "utf8"));
  const base = parseRules(readFileSync(join(here, "../../styles/kapi.css"), "utf8"));

  it.each([
    ["start", "inset-inline-start"],
    ["end", "inset-inline-end"]
  ])("the %s button sits on its edge, over the strip, and takes pointer input", (edge, inset) => {
    const props = new Map<string, string>();
    for (const r of nav.filter(
      (r) =>
        /\.kapi-tabsedge(--|$)/.test(r.selector) &&
        (!r.selector.includes("--") || r.selector.includes(`--${edge}`))
    )) {
      r.props.forEach((v, k) => props.set(k, v.value));
    }
    expect(props.get("position")).toBe("absolute");
    expect(props.get(inset)).toBe("0");
    expect(props.get("pointer-events")).not.toBe("none");
  });

  it("no decorative chevron is left on the strip (the buttons draw it)", () => {
    expect(
      nav.filter((r) => /\.kapi-tabs\[data-edge-(start|end)\]::(before|after)/.test(r.selector))
    ).toEqual([]);
  });

  it("the tab strip drops the mask, which would hide the chevron with the text", () => {
    const rule = nav.find((r) => r.selector.includes(".kapi-tabs.kapi-fade-x[data-edge-end]"));
    expect(rule?.props.get("mask-image")?.value).toBe("none");
  });

  it("a tab never truncates its label: it keeps one line and never shrinks", () => {
    // La identidad de la pestaña vive en KapiTabs.css desde el reparto del CSS (antes, en la base).
    const tab = nav.find((r) => /^\.kapi \.kapi-tab$/.test(r.selector));
    expect(tab?.props.get("white-space")?.value).toBe("nowrap");
    expect(tab?.props.get("flex-shrink")?.value).toBe("0");
    const truncating = [...base, ...nav].filter(
      (r) => /\.kapi-tab\b(?!s|le)/.test(r.selector) && r.props.has("text-overflow")
    );
    expect(truncating).toEqual([]);
  });
});
