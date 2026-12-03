import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";

import { KapiEdgeTab } from "./KapiEdgeTab";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";

const tab = (): HTMLElement => screen.getByRole("button");

describe("KapiEdgeTab", () => {
  it("es un botón con el texto como nombre accesible", async () => {
    const { container } = renderKapi(<KapiEdgeTab label="Índice" />);
    expect(tab()).toHaveAccessibleName("Índice");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("se pega al lado que corresponde y publica su offset", () => {
    renderKapi(<KapiEdgeTab label="Índice" offset={120} />);
    expect(tab()).toHaveAttribute("data-side", "start");
    expect(tab().style.getPropertyValue("--kapi-edgetab-offset")).toBe("120px");
  });

  it("el lado viaja lógico al DOM: lo da vuelta el CSS, no el JS", () => {
    // Fija la decisión: `data-side` guarda `start`/`end` y las reglas usan `inset-inline-*`, así
    // que en RTL se invierte sin que el componente calcule nada. Si alguien resolviera el lado en
    // JS, acá aparecería `left`/`right` y el CSS lógico lo daría vuelta una segunda vez.
    renderKapi(<KapiEdgeTab label="Índice" side="end" />);
    expect(tab()).toHaveAttribute("data-side", "end");
  });

  it("el ícono queda fuera del árbol de accesibilidad para no duplicar el texto", () => {
    renderKapi(<KapiEdgeTab label="Índice" icon={<svg />} />);
    expect(tab().querySelector(".kapi-edgetab__ico")).toHaveAttribute("aria-hidden", "true");
    expect(tab()).toHaveAccessibleName("Índice");
  });

  it("responde al click y a la tecla, porque es un button nativo", async () => {
    const onClick = vi.fn();
    const { user } = renderKapi(<KapiEdgeTab label="Índice" onClick={onClick} />);
    await user.click(tab());
    tab().focus();
    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("no se desplaza al apuntarlo: el hover de la librería no mueve", () => {
    // Fija la decisión, no el detalle: el invariante de `styles/motionLifts.test.ts` prohíbe que
    // un :hover desplace, así que este componente no declara ningún `transform` propio. El
    // centrado vive en `translate`, que es posición y no movimiento.
    renderKapi(<KapiEdgeTab label="Índice" />);
    expect(tab().style.transform).toBe("");
  });

  it("pasa className, style e id sin pisar lo propio", () => {
    renderKapi(<KapiEdgeTab label="Índice" id="ir-al-indice" className="mio" style={{ zIndex: 9 }} />);
    expect(tab()).toHaveAttribute("id", "ir-al-indice");
    expect(tab()).toHaveClass("kapi-edgetab", "mio");
    expect(tab().style.zIndex).toBe("9");
    expect(tab().style.getPropertyValue("--kapi-edgetab-offset")).toBe("50%");
  });
});
