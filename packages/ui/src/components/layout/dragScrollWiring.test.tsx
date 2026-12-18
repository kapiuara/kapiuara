import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { KapiAppFrame } from "./KapiAppFrame";
import { KapiRoot } from "./KapiRoot";
import { KapiScrollArea } from "./KapiScrollArea";
import { KapiShell } from "./KapiShell";

/*
 * Cableado del arrastre para scrollear en las áreas que scrollean. jsdom no aplica el CSS de la
 * librería ni tiene layout: se inyectan los `overflow` reales y se fijan las medidas del prototipo.
 * Lo que se mira es que cada área quede conectada al hook (la manito sólo sale si el ref, la medición
 * de desborde y el disparador de la raíz llegaron hasta ahí).
 */
let style: HTMLStyleElement;
const proto = HTMLElement.prototype;
const saved = ["clientWidth", "clientHeight", "scrollWidth", "scrollHeight"].map(
  (key) =>
    [
      key,
      Object.getOwnPropertyDescriptor(proto, key) ?? Object.getOwnPropertyDescriptor(Element.prototype, key)
    ] as const
);

beforeEach(() => {
  style = document.createElement("style");
  style.textContent = `
    .kapi-scroll-area__viewport { overflow-x: auto; overflow-y: hidden; }
    .kapi-frame__content, .kapi-content { overflow-y: auto; }
  `;
  document.head.append(style);
  Object.defineProperty(proto, "clientWidth", { configurable: true, get: () => 100 });
  Object.defineProperty(proto, "clientHeight", { configurable: true, get: () => 100 });
  Object.defineProperty(proto, "scrollWidth", { configurable: true, get: () => 400 });
  Object.defineProperty(proto, "scrollHeight", { configurable: true, get: () => 400 });
});

afterEach(() => {
  style.remove();
  for (const [key, desc] of saved) {
    if (desc) Object.defineProperty(proto, key, desc);
    else delete (proto as unknown as Record<string, unknown>)[key];
  }
});

describe("arrastre para scrollear: dónde está cableado", () => {
  it("KapiScrollArea: manito con el primario de la raíz; sin raíz que lo pida, nada", () => {
    const on = render(
      <KapiRoot dragScrollTrigger="primary">
        <KapiScrollArea>contenido</KapiScrollArea>
      </KapiRoot>
    );
    expect(
      on.container.querySelector(".kapi-scroll-area__viewport")?.classList.contains("kapi-dragscroll")
    ).toBe(true);
    on.unmount();

    const off = render(
      <KapiRoot>
        <KapiScrollArea>contenido</KapiScrollArea>
      </KapiRoot>
    );
    expect(
      off.container.querySelector(".kapi-scroll-area__viewport")?.classList.contains("kapi-dragscroll")
    ).toBe(false);
  });

  it("KapiAppFrame: el contenido lleva la manito con el primario de la raíz", () => {
    const { container } = render(
      <KapiRoot dragScrollTrigger="both">
        <KapiAppFrame>contenido</KapiAppFrame>
      </KapiRoot>
    );
    expect(container.querySelector(".kapi-frame__content")?.classList.contains("kapi-dragscroll")).toBe(true);
  });

  it("KapiAppFrame con el secundario de la raíz: sin manito (promete el botón izquierdo)", () => {
    const { container } = render(
      <KapiRoot dragScrollTrigger="secondary">
        <KapiAppFrame>contenido</KapiAppFrame>
      </KapiRoot>
    );
    expect(container.querySelector(".kapi-frame__content")?.classList.contains("kapi-dragscroll")).toBe(
      false
    );
  });

  it("KapiShell: su `main` toma el disparador de su propia prop", () => {
    const { container } = render(<KapiShell dragScrollTrigger="primary">contenido</KapiShell>);
    expect(container.querySelector("main.kapi-content")?.classList.contains("kapi-dragscroll")).toBe(true);
  });

  it("KapiShell sin disparador: ni manito ni cambios", () => {
    const { container } = render(<KapiShell>contenido</KapiShell>);
    expect(container.querySelector("main.kapi-content")?.classList.contains("kapi-dragscroll")).toBe(false);
  });
});
