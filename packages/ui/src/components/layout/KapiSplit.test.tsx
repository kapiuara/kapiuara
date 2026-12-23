import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiSplit, KapiSplitFallback } from "./KapiSplit";

const CSS = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiSplit.css"), "utf8");

const columns = (root: HTMLElement) => {
  const grid = root.firstElementChild as HTMLElement;
  return [...grid.children].map((c) => c.className);
};

describe("KapiSplit (DOM)", () => {
  it("dibuja el lado al inicio y el contenido después, por defecto", () => {
    const { container } = renderKapi(
      <KapiSplit side={<nav aria-label="Secciones">lado</nav>} data-testid="split">
        <p>contenido</p>
      </KapiSplit>
    );
    const root = screen.getByTestId("split");
    expect(root.classList.contains("kapi-splitx-cq")).toBe(true);
    expect(root.classList.contains("kapi-splitx--below-md")).toBe(true);
    expect(columns(root)).toEqual(["kapi-splitx-side", "kapi-splitx-main"]);
    expect(container.querySelector(".kapi-splitx-side")?.textContent).toBe("lado");
    expect(container.querySelector(".kapi-splitx-main")?.textContent).toBe("contenido");
  });

  it('con sidePosition="end" el contenido va primero y el lado al final', () => {
    renderKapi(
      <KapiSplit side="detalle" sidePosition="end" data-testid="split">
        lista
      </KapiSplit>
    );
    const root = screen.getByTestId("split");
    expect(root.classList.contains("kapi-splitx--end")).toBe(true);
    expect(columns(root)).toEqual(["kapi-splitx-main", "kapi-splitx-side"]);
  });

  it("sin lado el contenido ocupa todo el ancho (no dibuja la columna)", () => {
    renderKapi(
      <KapiSplit side={null} data-testid="split">
        lista
      </KapiSplit>
    );
    const root = screen.getByTestId("split");
    expect(root.classList.contains("kapi-splitx--solo")).toBe(true);
    expect(columns(root)).toEqual(["kapi-splitx-main"]);
  });

  it("sideWidth, mainWidth y gap pasan por custom properties; número = px", () => {
    renderKapi(
      <KapiSplit side="a" sideWidth={240} mainWidth="minmax(0, 2fr)" gap="md" data-testid="split">
        b
      </KapiSplit>
    );
    const root = screen.getByTestId("split");
    expect(root.style.getPropertyValue("--kapi-split-side")).toBe("240px");
    expect(root.style.getPropertyValue("--kapi-split-main")).toBe("minmax(0, 2fr)");
    expect(root.style.getPropertyValue("--kapi-split-gap")).toBe("var(--kapi-space-md)");
  });

  it("collapseBelow elige el umbral y false nunca apila", () => {
    const { rerender } = renderKapi(
      <KapiSplit side="a" collapseBelow="lg" data-testid="split">
        b
      </KapiSplit>
    );
    expect(screen.getByTestId("split").classList.contains("kapi-splitx--below-lg")).toBe(true);
    rerender(
      <KapiSplit side="a" collapseBelow={false} data-testid="split">
        b
      </KapiSplit>
    );
    expect([...screen.getByTestId("split").classList].some((c) => c.includes("--below-"))).toBe(false);
  });

  it("className, style y ref van a la raíz; el style del consumidor gana", () => {
    let node: HTMLDivElement | null = null;
    renderKapi(
      <KapiSplit
        side="a"
        className="mia"
        style={{ "--kapi-split-gap": "4px" } as React.CSSProperties}
        gap="xl"
        ref={(el) => {
          node = el;
        }}
        data-testid="split"
      >
        b
      </KapiSplit>
    );
    const root = screen.getByTestId("split");
    expect(node).toBe(root);
    expect(root.classList.contains("mia")).toBe(true);
    expect(root.style.getPropertyValue("--kapi-split-gap")).toBe("4px");
  });

  it("sin violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiSplit side={<nav aria-label="Secciones">lado</nav>}>
        <p>contenido</p>
      </KapiSplit>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiSplit (CSS)", () => {
  it("la raíz es contenedor y la grilla alinea arriba", () => {
    expect(CSS).toMatch(/\.kapi-splitx-cq\s*\{[^}]*container:\s*kapi-split\s*\/\s*inline-size/);
    expect(CSS).toMatch(/\.kapi-splitx\s*\{[^}]*align-items:\s*start/);
  });

  it.each([
    ["sm", 575],
    ["md", 767],
    ["lg", 991],
    ["xl", 1199]
  ])("collapseBelow=%s apila bajo %ipx del contenedor", (name, px) => {
    const rule = new RegExp(
      `@container kapi-split \\(max-width: ${px}px\\)\\s*\\{\\s*\\.kapi-splitx--below-${name} > \\.kapi-splitx\\s*\\{\\s*grid-template-columns: minmax\\(0, 1fr\\)`
    );
    expect(CSS).toMatch(rule);
  });
});

describe("KapiSplit anchos con nombre", () => {
  it("sideWidth narrow/wide y mainWidth reading se resuelven a sus pistas", () => {
    renderKapi(
      <>
        <KapiSplit side="a" sideWidth="narrow" mainWidth="reading" data-testid="a">
          b
        </KapiSplit>
        <KapiSplit side="a" sideWidth="wide" data-testid="b">
          b
        </KapiSplit>
        <KapiSplit side="a" sideWidth="normal" data-testid="c">
          b
        </KapiSplit>
      </>
    );
    const a = screen.getByTestId("a").style;
    expect(a.getPropertyValue("--kapi-split-side")).toBe("12.5rem");
    expect(a.getPropertyValue("--kapi-split-main")).toBe("minmax(0, var(--kapi-width-reading))");
    expect(screen.getByTestId("b").style.getPropertyValue("--kapi-split-side")).toBe("minmax(300px, 380px)");
    expect(screen.getByTestId("c").style.getPropertyValue("--kapi-split-side")).toBe("minmax(240px, 280px)");
  });
});

describe("KapiSplit collapse hide", () => {
  it("marca la raíz y pone sideFallback arriba del contenido", () => {
    renderKapi(
      <KapiSplit
        side="Filtros"
        collapse="hide"
        sideFallback={<button type="button">Filtros</button>}
        data-testid="s"
      >
        Resultados
      </KapiSplit>
    );
    const raiz = screen.getByTestId("s");
    expect(raiz).toHaveClass("kapi-splitx--hide", "kapi-splitx--below-md");
    const fallback = raiz.querySelector(".kapi-splitx-main > .kapi-splitx-fallback");
    expect(fallback?.textContent).toBe("Filtros");
  });

  it("sin collapse hide, sideFallback no se dibuja", () => {
    renderKapi(
      <KapiSplit side="a" sideFallback="b" data-testid="s">
        c
      </KapiSplit>
    );
    expect(screen.getByTestId("s").querySelector(".kapi-splitx-fallback")).toBeNull();
  });

  it("bajo el umbral, el lado se va y el reemplazo aparece", () => {
    expect(CSS).toMatch(
      /@container kapi-split \(max-width: 767px\) \{\s*\.kapi-splitx--hide\.kapi-splitx--below-md > \.kapi-splitx > \.kapi-splitx-side \{\s*display: none;/
    );
  });
});

describe("KapiSplit stickySide", () => {
  it("marca la raíz sólo cuando se pide", () => {
    renderKapi(
      <>
        <KapiSplit side="Índice" stickySide data-testid="fijo" />
        <KapiSplit side="Índice" data-testid="suelto" />
      </>
    );
    expect(screen.getByTestId("fijo")).toHaveClass("kapi-splitx--sticky");
    expect(screen.getByTestId("suelto")).not.toHaveClass("kapi-splitx--sticky");
  });

  // jsdom no aplica CSS: se fija la regla. Se pega la CELDA (no lo de adentro, que no tiene recorrido).
  it("pega la columna con un alto tope y scrollea lo de adentro", () => {
    const side = /\.kapi-splitx--sticky > \.kapi-splitx > \.kapi-splitx-side \{([^}]*)\}/.exec(CSS);
    expect(side?.[1]).toMatch(/position: sticky;/);
    // The measured height of the scroller, and the window as the fallback (SSR, a page that scrolls).
    expect(side?.[1]).toMatch(/max-height: var\(\s*--kapi-split-side-max,\s*calc\(\s*100dvh/);
    const inner = /\.kapi-splitx--sticky > \.kapi-splitx > \.kapi-splitx-side > \* \{([^}]*)\}/.exec(CSS);
    expect(inner?.[1]).toMatch(/overflow-y: auto;/);
  });

  it.each([
    ["sm", 575],
    ["md", 767],
    ["lg", 991],
    ["xl", 1199]
  ])("apilada bajo %s deja de estar pegada", (name, px) => {
    expect(CSS).toMatch(
      new RegExp(
        `@container kapi-split \\(max-width: ${px}px\\) \\{\\s*\\.kapi-splitx--sticky\\.kapi-splitx--below-${name} > \\.kapi-splitx > \\.kapi-splitx-side \\{\\s*position: static;\\s*max-height: none;`
      )
    );
  });
});

describe("KapiSplit stickySide inside a scroll container", () => {
  const MAX = "--kapi-split-side-max";
  let resized: (() => void)[] = [];
  const box = (el: Element, top: number, height: number) => {
    el.getBoundingClientRect = () => ({ top, bottom: top + height, height }) as DOMRect;
  };
  const size = (el: Element, sizes: { clientHeight?: number; scrollHeight?: number }) => {
    for (const [key, value] of Object.entries(sizes))
      Object.defineProperty(el, key, { configurable: true, value });
  };
  /** jsdom has no layout: every `[data-h]` element reports that visible height. */
  const stubHeights = () => {
    vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
      return Number(this.getAttribute("data-h") ?? 0);
    });
    // It scrolls unless `data-full` says that everything fits.
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
      return Number(this.getAttribute("data-full") ?? 100_000);
    });
    resized = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        cb: () => void;
        constructor(cb: () => void) {
          this.cb = cb;
        }
        observe() {
          resized.push(this.cb);
        }
        unobserve() {}
        disconnect() {
          resized = resized.filter((cb) => cb !== this.cb);
        }
      }
    );
  };
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  const sideOf = () => screen.getByTestId("s").querySelector<HTMLElement>(".kapi-splitx-side")!;
  const inMain = (split: React.ReactElement, overflowY: "auto" | "hidden" = "auto") => (
    <main data-testid="main" data-h="700" style={{ overflowY, paddingTop: 16, paddingBottom: 24 }}>
      <div style={{ overflowY: "hidden" }}>{split}</div>
    </main>
  );

  it("its maximum height is the visible height of that container, without its padding", () => {
    stubHeights();
    renderKapi(inMain(<KapiSplit side="Índice" stickySide data-testid="s" />));
    expect(sideOf().style.getPropertyValue(MAX)).toBe("660px");
  });

  it("follows the container when it changes size, and stops when it is no longer sticky", () => {
    stubHeights();
    const { rerender } = renderKapi(inMain(<KapiSplit side="Índice" stickySide data-testid="s" />));
    screen.getByTestId("main").setAttribute("data-h", "500");
    act(() => resized.forEach((cb) => cb()));
    expect(sideOf().style.getPropertyValue(MAX)).toBe("460px");
    rerender(inMain(<KapiSplit side="Índice" data-testid="s" />));
    expect(sideOf().style.getPropertyValue(MAX)).toBe("");
    expect(resized).toHaveLength(0);
  });

  it("never exceeds the window, for a container taller than it", () => {
    stubHeights();
    renderKapi(
      <main data-h="5000" style={{ overflowY: "auto" }}>
        <KapiSplit side="Índice" stickySide data-testid="s" />
      </main>
    );
    expect(sideOf().style.getPropertyValue(MAX)).toBe(`${window.innerHeight}px`);
  });

  it("a container that does not scroll gives no height: it may be as short as the side itself", () => {
    stubHeights();
    renderKapi(inMain(<KapiSplit side="Índice" stickySide data-testid="s" />));
    const main = screen.getByTestId("main");
    main.setAttribute("data-full", "700");
    act(() => resized.forEach((cb) => cb()));
    expect(sideOf().style.getPropertyValue(MAX)).toBe("");
    // The list of the side finished loading, and now it does.
    main.removeAttribute("data-full");
    act(() => resized.forEach((cb) => cb()));
    expect(sideOf().style.getPropertyValue(MAX)).toBe("660px");
  });

  it("measures the container without its own limit, and keeps where the side was scrolled", () => {
    stubHeights();
    renderKapi(
      inMain(<KapiSplit side={<div data-testid="surface">Índice</div>} stickySide data-testid="s" />)
    );
    const surface = screen.getByTestId("surface");
    surface.scrollTop = 40;
    const limits: string[] = [];
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(() => {
      limits.push(sideOf().style.getPropertyValue(MAX));
      // The browser clamps it once the limit is off.
      surface.scrollTop = 0;
      return 100_000;
    });
    act(() => resized.forEach((cb) => cb()));
    expect(new Set(limits)).toEqual(new Set([""]));
    expect(sideOf().style.getPropertyValue(MAX)).toBe("660px");
    expect(surface.scrollTop).toBe(40);
  });

  it("with the window as the scroller the height is still the one of the CSS", () => {
    stubHeights();
    renderKapi(inMain(<KapiSplit side="Índice" stickySide data-testid="s" />, "hidden"));
    expect(sideOf().style.getPropertyValue(MAX)).toBe("");
  });

  it("without stickySide nothing is measured", () => {
    stubHeights();
    renderKapi(inMain(<KapiSplit side="Índice" data-testid="s" />));
    expect(sideOf().style.getPropertyValue(MAX)).toBe("");
    expect(resized).toHaveLength(0);
  });

  const Items = ({ current, attr }: { current: number; attr: "aria-current" | "aria-selected" }) => (
    <ul data-testid="list" style={{ overflowY: "auto" }}>
      {[0, 1, 2, 3].map((n) => (
        <li key={n} data-testid={`i${n}`} {...{ [attr]: n === current }}>
          {n}
        </li>
      ))}
    </ul>
  );

  it.each(["aria-current", "aria-selected"] as const)(
    "brings the item that becomes the current one (%s) into view, scrolling only the side",
    async (attr) => {
      stubHeights();
      const view = (current: number) =>
        inMain(<KapiSplit side={<Items current={current} attr={attr} />} stickySide data-testid="s" />);
      const { rerender } = renderKapi(view(0));
      const list = screen.getByTestId("list");
      const main = screen.getByTestId("main");
      size(list, { clientHeight: 100, scrollHeight: 400 });
      size(main, { scrollHeight: 4000 });
      main.scrollTop = 300;
      box(list, 50, 100);
      // Drawn at its place minus what the list is scrolled.
      [0, 1, 2, 3].forEach((n) => {
        screen.getByTestId(`i${n}`).getBoundingClientRect = () => {
          const top = 50 + n * 100 - list.scrollTop;
          return { top, bottom: top + 40, height: 40 } as DOMRect;
        };
      });
      const page = vi.spyOn(Element.prototype, "scrollIntoView");

      rerender(view(3));
      await vi.waitFor(() => expect(list.scrollTop).toBe(240));
      rerender(view(1));
      await vi.waitFor(() => expect(list.scrollTop).toBe(100));
      expect(main.scrollTop).toBe(300);
      expect(page).not.toHaveBeenCalled();
    }
  );

  it("does not move the side when something else changes, or when the current item is in view", async () => {
    stubHeights();
    const view = (current: number, extra = "") =>
      inMain(
        <KapiSplit
          side={
            <>
              <Items current={current} attr="aria-current" />
              {extra}
            </>
          }
          stickySide
          data-testid="s"
        />
      );
    const { rerender } = renderKapi(view(0));
    const list = screen.getByTestId("list");
    size(list, { clientHeight: 100, scrollHeight: 400 });
    box(list, 50, 100);
    box(screen.getByTestId("i0"), 0, 40);
    box(screen.getByTestId("i1"), 60, 40);
    box(screen.getByTestId("i2"), 200, 40);
    list.scrollTop = 80;
    rerender(view(0, "otro"));
    rerender(view(1, "otro"));
    // The one that does move it comes after: by then the two before were already handled.
    await act(async () => {});
    expect(list.scrollTop).toBe(80);
    rerender(view(2, "otro"));
    await vi.waitFor(() => expect(list.scrollTop).toBe(170));
  });
});

describe("KapiSplitFallback", () => {
  it("queda donde la app lo pone dentro del contenido, no arriba de todo", () => {
    renderKapi(
      <KapiSplit side="Índice" collapse="hide" data-testid="s">
        <h1>Título</h1>
        <KapiSplitFallback>
          <button type="button">Índice</button>
        </KapiSplitFallback>
        <p>Texto</p>
      </KapiSplit>
    );
    const main = screen.getByTestId("s").querySelector(".kapi-splitx-main") as HTMLElement;
    expect(Array.from(main.children).map((c) => c.tagName)).toEqual(["H1", "DIV", "P"]);
    expect(main.children[1]).toHaveClass("kapi-splitx-fallback");
    expect(main.children[1]).not.toHaveClass("kapi-splitx-fallback--top");
  });

  it("aparece sólo con el lado plegado y sin agregar caja", () => {
    expect(CSS).toMatch(/\.kapi-splitx-fallback \{\s*display: none;/);
    expect(CSS).toMatch(
      /@container kapi-split \(max-width: 767px\) \{[^@]*\.kapi-splitx--hide\.kapi-splitx--below-md > \.kapi-splitx > \.kapi-splitx-main \.kapi-splitx-fallback \{\s*display: contents;/
    );
  });
});
