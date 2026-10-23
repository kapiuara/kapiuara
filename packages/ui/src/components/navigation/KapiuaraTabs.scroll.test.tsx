import { act, fireEvent } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraTabs } from "./KapiuaraTabs";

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
      <KapiuaraTabs tabs={tabs.map((t) => ({ ...t }))} value={value} onChange={setValue} />
    </>
  );
}

describe("KapiuaraTabs con scroll (geometría simulada)", () => {
  it("al desbordar marca `data-edge-end` y lleva la clase de fade", () => {
    const { getByRole } = renderKapiuara(<Harness />);
    const list = getByRole("tablist");
    expect(list).toHaveClass("kapiuara-fade-x");
    expect(list).toHaveAttribute("data-edge-end");
    expect(list).not.toHaveAttribute("data-edge-start");
  });

  it("al activar una pestaña fuera de vista pide scrollear a ella (anima) y no antes", async () => {
    const { getByRole, user } = renderKapiuara(<Harness />);
    const list = getByRole("tablist");
    layoutTabs(list);
    const spy = vi.fn();
    list.scrollTo = spy as unknown as HTMLElement["scrollTo"];
    expect(spy).not.toHaveBeenCalled();
    // Pestaña C: left 300, right 450; zona visible 200 → delta 250 → scrollLeft 250.
    await user.click(getByRole("tab", { name: "C" }));
    expect(spy).toHaveBeenCalledWith({ left: 250, behavior: "smooth" });
  });

  it("una pestaña ya visible no dispara scroll", async () => {
    const { getByRole, user } = renderKapiuara(<Harness />);
    const list = getByRole("tablist");
    layoutTabs(list);
    const spy = vi.fn();
    list.scrollTo = spy as unknown as HTMLElement["scrollTo"];
    await user.click(getByRole("tab", { name: "A" }));
    expect(spy).not.toHaveBeenCalled();
  });

  it("el scroll del usuario no se revierte en un re-render sin cambio de `value`", async () => {
    const { getByRole, user } = renderKapiuara(<Harness />);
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
