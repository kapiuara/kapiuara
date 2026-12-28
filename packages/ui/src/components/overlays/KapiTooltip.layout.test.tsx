import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTooltip } from "./KapiTooltip";

const overlaysCss = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiTooltip.css"), "utf8");

const rect = (left: number, top: number, width: number, height: number) =>
  ({
    top,
    bottom: top + height,
    left,
    right: left + width,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => ({})
  }) as DOMRect;

/*
 * Hueco 6 de la migración del Portal: el envoltorio `span.kapi-tip` era `inline-flex` y un hijo que
 * era flex item de su contenedor dejaba de serlo (donde se estiraba, pasaba a medir su contenido).
 */
describe("KapiTooltip: el envoltorio no cambia el layout del disparador", () => {
  it("con un único elemento de disparador, el envoltorio es transparente al layout", () => {
    const { container } = renderKapi(
      <KapiTooltip label="Editar">
        <button type="button">Editar</button>
      </KapiTooltip>
    );
    expect(container.querySelector(".kapi-tip")).toHaveClass("kapi-tip--contents");
  });

  it("el CSS lo saca de la caja (`display: contents`) sólo donde la burbuja va a la top layer", () => {
    const supports = overlaysCss.slice(overlaysCss.indexOf("@supports selector(:popover-open)"));
    expect(supports).toMatch(/\.kapi-tip\.kapi-tip--contents\s*\{\s*display:\s*contents;/);
  });

  it("sin caja propia, mide al DISPARADOR para ubicar la burbuja", () => {
    const { container } = renderKapi(
      <KapiTooltip label="Mi trabajo">
        <button type="button" aria-label="Mi trabajo" />
      </KapiTooltip>
    );
    const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
    const boton = screen.getByRole("button", { name: "Mi trabajo" });
    wrapper.getBoundingClientRect = () => rect(0, 0, 0, 0);
    boton.getBoundingClientRect = () => rect(20, 100, 44, 40);
    fireEvent.mouseEnter(boton);
    expect(wrapper.style.getPropertyValue("--kapi-tip-x")).toBe("74px");
    expect(wrapper.style.getPropertyValue("--kapi-tip-y")).toBe("120px");
  });

  it("el lado cambia junto con la posición, sin esperar al render (no se ve un cuadro corrido)", async () => {
    const { container } = renderKapi(
      <KapiTooltip label="Volvería a usarla">
        <button type="button" aria-label="Dato" />
      </KapiTooltip>
    );
    const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
    const boton = screen.getByRole("button", { name: "Dato" });
    boton.getBoundingClientRect = () => rect(60, 200, window.innerWidth - 80, 40);
    await act(async () => {
      boton.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body }));
      // Todavía dentro de `act`: React no volvió a renderizar.
      expect(wrapper.style.getPropertyValue("--kapi-tip-y")).not.toBe("");
      expect(wrapper).toHaveAttribute("data-side", "top");
    });
    expect(wrapper).toHaveAttribute("data-side", "top");
  });

  it("con texto suelto el envoltorio conserva su caja (es el disparador)", () => {
    const { container } = renderKapi(<KapiTooltip label="Ayuda">texto suelto</KapiTooltip>);
    expect(container.querySelector(".kapi-tip")).not.toHaveClass("kapi-tip--contents");
  });

  it("con `className` o `style` el envoltorio conserva su caja: estilarlo es pedir que exista", () => {
    const { container } = renderKapi(
      <>
        <KapiTooltip label="A" className="mi-columna">
          <button type="button">A</button>
        </KapiTooltip>
        <KapiTooltip label="B" style={{ height: 40 }}>
          <button type="button">B</button>
        </KapiTooltip>
      </>
    );
    for (const wrapper of container.querySelectorAll(".kapi-tip")) {
      expect(wrapper).not.toHaveClass("kapi-tip--contents");
    }
  });
});

/* Hueco 5: la burbuja no apuntaba a nada cuando había varios disparadores cerca. */
describe("KapiTooltip: arrow", () => {
  it("`arrow` dibuja la flecha en la burbuja", async () => {
    const { container } = renderKapi(
      <KapiTooltip label="Editar" arrow>
        <button type="button">Editar</button>
      </KapiTooltip>
    );
    expect(screen.getByRole("tooltip", { hidden: true })).toHaveClass("kapi-tip__bubble--arrow");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin `arrow` la burbuja sigue sin flecha (default)", () => {
    renderKapi(
      <KapiTooltip label="Editar">
        <button type="button">Editar</button>
      </KapiTooltip>
    );
    expect(screen.getByRole("tooltip", { hidden: true })).not.toHaveClass("kapi-tip__bubble--arrow");
  });

  it("la flecha sale del lado resuelto y se pinta con el token de la burbuja", () => {
    // Burbuja a la derecha del disparador: la flecha va en su borde izquierdo y apunta a la izquierda,
    // o sea un triángulo de bordes con el borde DERECHO pintado. Igual en los otros tres.
    const borde = { right: "left", left: "right", top: "bottom", bottom: "top" } as const;
    for (const [side, edge] of Object.entries(borde)) {
      const rule = new RegExp(
        `\\.kapi-tip\\[data-side="${side}"\\] \\.kapi-tip__bubble--arrow::after\\s*\\{[^}]*border-${side}-color:\\s*var\\(--kapi-tip-bg\\)`
      );
      expect(overlaysCss, `lado ${side} (flecha en el borde ${edge})`).toMatch(rule);
    }
  });
});
