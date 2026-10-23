import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { resetMatchMedia, setMediaMatches } from "../../test/matchMedia";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import { KapiuaraLocaleProvider } from "../locale/KapiuaraLocaleProvider";
import { KapiuaraScrollArea } from "./KapiuaraScrollArea";

/*
 * jsdom no tiene layout: `clientWidth`/`scrollWidth` valen 0 y `scrollLeft` es un dato plano. Se
 * simula la geometría con getters en el prototipo (así vale ya en la primera medición, que es
 * sincrónica en el layout effect). Lo que esto NO prueba: que la máscara se vea bien, que el
 * scroll suave anime, ni el comportamiento real de scrollLeft fraccionario de cada navegador.
 */
type Geo = { clientWidth: number; scrollWidth: number; clientHeight: number; scrollHeight: number };
let geo: Geo;
const defaults: Geo = { clientWidth: 200, scrollWidth: 1000, clientHeight: 100, scrollHeight: 500 };

const onViewport = (el: Element) => el.classList.contains("kapiuara-scroll-area__viewport");
const getGeo = (key: keyof Geo) =>
  function (this: HTMLElement) {
    return onViewport(this) ? geo[key] : 0;
  };

beforeEach(() => {
  geo = { ...defaults };
  for (const key of Object.keys(defaults) as Array<keyof Geo>) {
    Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: getGeo(key) });
  }
});
afterEach(() => {
  for (const key of Object.keys(defaults)) {
    // Restaura el getter de jsdom (devuelve 0).
    Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => 0 });
  }
  resetMatchMedia();
});

const viewportOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".kapiuara-scroll-area__viewport")!;

/** Mueve el scroll como el navegador (propiedad + evento) y espera el frame del recálculo. */
const scrollTo = async (el: HTMLElement, left: number) => {
  el.scrollLeft = left;
  await act(async () => {
    fireEvent.scroll(el);
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
};

describe("KapiuaraScrollArea (DOM, geometría simulada)", () => {
  it("al inicio: marca sólo el borde final y ofrece sólo la zona de siguiente", () => {
    const { container } = renderKapiuara(<KapiuaraScrollArea>contenido</KapiuaraScrollArea>);
    const vp = viewportOf(container);
    expect(vp).not.toHaveAttribute("data-edge-start");
    expect(vp).toHaveAttribute("data-edge-end");
    expect(vp).toHaveClass("kapiuara-fade-x");
    expect(screen.queryByRole("button", { name: "Ver contenido anterior" })).toBeNull();
    expect(screen.getByRole("button", { name: "Ver contenido siguiente" })).toBeInTheDocument();
  });

  it("sin desborde no marca ningún borde ni muestra zonas de paginado", () => {
    geo.scrollWidth = 200;
    const { container } = renderKapiuara(<KapiuaraScrollArea>corto</KapiuaraScrollArea>);
    const vp = viewportOf(container);
    expect(vp).not.toHaveAttribute("data-edge-start");
    expect(vp).not.toHaveAttribute("data-edge-end");
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("al scrollear actualiza los bordes (medio y final)", async () => {
    const { container } = renderKapiuara(<KapiuaraScrollArea>contenido</KapiuaraScrollArea>);
    const vp = viewportOf(container);
    await scrollTo(vp, 300);
    expect(vp).toHaveAttribute("data-edge-start");
    expect(vp).toHaveAttribute("data-edge-end");
    await scrollTo(vp, 799.6);
    expect(vp).toHaveAttribute("data-edge-start");
    expect(vp).not.toHaveAttribute("data-edge-end");
    expect(screen.queryByRole("button", { name: "Ver contenido siguiente" })).toBeNull();
  });

  it("eje y: usa alto y la clase de fade vertical", () => {
    geo.clientHeight = 100;
    geo.scrollHeight = 500;
    const { container } = renderKapiuara(<KapiuaraScrollArea axis="y">contenido</KapiuaraScrollArea>);
    expect(container.querySelector(".kapiuara-scroll-area")).toHaveAttribute("data-axis", "y");
    expect(viewportOf(container)).toHaveClass("kapiuara-fade-y");
    expect(viewportOf(container)).toHaveAttribute("data-edge-end");
  });

  it("fade={false} no pone la clase de máscara", () => {
    const { container } = renderKapiuara(<KapiuaraScrollArea fade={false}>contenido</KapiuaraScrollArea>);
    expect(viewportOf(container).className).not.toMatch(/kapiuara-fade/);
  });

  it("paging={false} no renderiza zonas de borde", () => {
    renderKapiuara(<KapiuaraScrollArea paging={false}>contenido</KapiuaraScrollArea>);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("click en la zona del borde final scrollea un page (170px) hacia adelante", async () => {
    const { container, user } = renderKapiuara(<KapiuaraScrollArea>contenido</KapiuaraScrollArea>);
    const vp = viewportOf(container);
    const spy = vi.fn();
    vp.scrollTo = spy as unknown as typeof vp.scrollTo;
    await user.click(screen.getByRole("button", { name: "Ver contenido siguiente" }));
    expect(spy).toHaveBeenCalledWith({ left: 170, behavior: "smooth" });
  });

  it("click en la zona del borde inicial vuelve un page y se acota en 0", async () => {
    const { container, user } = renderKapiuara(<KapiuaraScrollArea>contenido</KapiuaraScrollArea>);
    const vp = viewportOf(container);
    await scrollTo(vp, 100);
    const spy = vi.fn();
    vp.scrollTo = spy as unknown as typeof vp.scrollTo;
    await user.click(screen.getByRole("button", { name: "Ver contenido anterior" }));
    expect(spy).toHaveBeenCalledWith({ left: 0, behavior: "smooth" });
  });

  it("con movimiento reducido (SO) el page es instantáneo", async () => {
    setMediaMatches((q) => q.includes("prefers-reduced-motion"));
    const { container, user } = renderKapiuara(<KapiuaraScrollArea>contenido</KapiuaraScrollArea>);
    const spy = vi.fn();
    viewportOf(container).scrollTo = spy as unknown as HTMLElement["scrollTo"];
    await user.click(screen.getByRole("button", { name: "Ver contenido siguiente" }));
    expect(spy).toHaveBeenCalledWith({ left: 170, behavior: "auto" });
  });

  it("sin Element.scrollTo (jsdom) cae a asignar scrollLeft", async () => {
    const { container, user } = renderKapiuara(<KapiuaraScrollArea>contenido</KapiuaraScrollArea>);
    const vp = viewportOf(container);
    expect(typeof vp.scrollTo).not.toBe("function");
    await user.click(screen.getByRole("button", { name: "Ver contenido siguiente" }));
    expect(vp.scrollLeft).toBe(170);
  });

  it("los textos se resuelven por el registro de locale", () => {
    renderKapiuara(
      <KapiuaraLocaleProvider labels={{ scrollArea: { next: "Next page" } }}>
        <KapiuaraScrollArea>contenido</KapiuaraScrollArea>
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Next page" })).toBeInTheDocument();
  });

  it("la prop labels gana sobre el provider", () => {
    renderKapiuara(<KapiuaraScrollArea labels={{ next: "Siguiente" }}>contenido</KapiuaraScrollArea>);
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeInTheDocument();
  });

  it("passthrough: className/id/style/data al contenedor y refs a cada elemento", () => {
    const ref = { current: null as HTMLDivElement | null };
    const viewportRef = { current: null as HTMLDivElement | null };
    const { container } = renderKapiuara(
      <KapiuaraScrollArea
        id="x"
        className="mi"
        data-k="v"
        style={{ height: 40 }}
        ref={ref}
        viewportRef={viewportRef}
      >
        contenido
      </KapiuaraScrollArea>
    );
    const root = container.querySelector(".kapiuara-scroll-area")!;
    expect(root).toHaveAttribute("id", "x");
    expect(root).toHaveClass("mi");
    expect(root).toHaveAttribute("data-k", "v");
    expect(ref.current).toBe(root);
    expect(viewportRef.current).toBe(viewportOf(container));
  });

  it("la zona que scrollea es enfocable (scroll con el teclado)", () => {
    const { container } = renderKapiuara(<KapiuaraScrollArea>contenido</KapiuaraScrollArea>);
    expect(viewportOf(container)).toHaveAttribute("tabindex", "0");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(
      <KapiuaraScrollArea aria-label="Lista">contenido</KapiuaraScrollArea>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

function Probe({ onReady }: { onReady: (r: ReturnType<typeof useScrollEdges<HTMLDivElement>>) => void }) {
  const r = useScrollEdges<HTMLDivElement>({ axis: "x" });
  onReady(r);
  return (
    <div ref={r.ref} className="kapiuara-scroll-area__viewport">
      <span>a</span>
    </div>
  );
}

describe("useScrollEdges (geometría simulada)", () => {
  it("reveal mueve lo mínimo para dejar el ítem a la vista", () => {
    let api!: ReturnType<typeof useScrollEdges<HTMLDivElement>>;
    const { container } = renderKapiuara(<Probe onReady={(r) => (api = r)} />);
    const vp = viewportOf(container);
    vp.scrollLeft = 300;
    vp.getBoundingClientRect = () => ({ left: 10, right: 210, top: 0, bottom: 100 }) as DOMRect;
    const item = document.createElement("button");
    // Ítem cortado por adelante: su borde derecho está 40px más allá de la zona visible.
    item.getBoundingClientRect = () => ({ left: 150, right: 250, top: 0, bottom: 30 }) as DOMRect;
    const spy = vi.fn();
    vp.scrollTo = spy as unknown as HTMLElement["scrollTo"];
    api.reveal(item, { padding: 0 });
    // start=140, end=240 → delta = 240 - 200 = 40
    expect(spy).toHaveBeenCalledWith({ left: 340, behavior: "smooth" });
    spy.mockClear();
    item.getBoundingClientRect = () => ({ left: 20, right: 80, top: 0, bottom: 30 }) as DOMRect;
    api.reveal(item); // ya visible: no mueve
    expect(spy).not.toHaveBeenCalled();
    api.reveal(item, { instant: true, padding: 20 }); // el margen lo empuja
    expect(spy).toHaveBeenCalledWith({ left: 290, behavior: "auto" });
  });
});
