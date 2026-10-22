import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyTooltip } from "./CapyTooltip";

describe("CapyTooltip (DOM)", () => {
  it("el disparador único queda descripto por el tooltip, sumando su aria-describedby previo", () => {
    renderSuave(
      <>
        <span id="hint">Atajo: E</span>
        <CapyTooltip label="Editar">
          <button type="button" aria-label="Editar alumno" aria-describedby="hint" />
        </CapyTooltip>
      </>
    );
    const button = screen.getByRole("button", { name: "Editar alumno" });
    const tip = screen.getByRole("tooltip", { hidden: true });
    expect(tip).toHaveTextContent("Editar");
    expect(button.getAttribute("aria-describedby")?.split(" ")).toEqual(["hint", tip.id]);
    expect(button).toHaveAccessibleDescription("Atajo: E Editar");
  });

  it("con contenido que no es un elemento único, el envoltorio lleva el aria-describedby", () => {
    const { container } = renderSuave(<CapyTooltip label="Ayuda">texto suelto</CapyTooltip>);
    const wrapper = container.querySelector(".capy-tip");
    expect(wrapper).toHaveAttribute("aria-describedby", screen.getByRole("tooltip", { hidden: true }).id);
  });

  it("Escape lo descarta mientras tiene foco; al salir y volver se rearma", async () => {
    const { user, container } = renderSuave(
      <>
        <CapyTooltip label="Borrar">
          <button type="button" aria-label="Borrar" />
        </CapyTooltip>
        <button type="button">Otro</button>
      </>
    );
    const wrapper = container.querySelector(".capy-tip")!;
    await user.tab();
    expect(screen.getByRole("button", { name: "Borrar" })).toHaveFocus();
    expect(wrapper).not.toHaveAttribute("data-dismissed");
    await user.keyboard("{Escape}");
    expect(wrapper).toHaveAttribute("data-dismissed", "true");
    await user.tab();
    expect(wrapper).not.toHaveAttribute("data-dismissed");
    await user.tab({ shift: true });
    expect(wrapper).not.toHaveAttribute("data-dismissed");
  });

  it("hover con Escape descarta y mouseleave rearma", async () => {
    const { user, container } = renderSuave(
      <CapyTooltip label="Info">
        <button type="button" aria-label="Info" />
      </CapyTooltip>
    );
    const wrapper = container.querySelector(".capy-tip")!;
    await user.hover(wrapper);
    fireEvent.keyDown(wrapper, { key: "Escape" });
    expect(wrapper).toHaveAttribute("data-dismissed", "true");
    await user.unhover(wrapper);
    expect(wrapper).not.toHaveAttribute("data-dismissed");
  });

  it("data-side arranca en el lado preferido", () => {
    const { container } = renderSuave(
      <CapyTooltip label="Arriba" prefer="top">
        <button type="button" aria-label="X" />
      </CapyTooltip>
    );
    expect(container.querySelector(".capy-tip")).toHaveAttribute("data-side", "top");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderSuave(
      <CapyTooltip label="Editar">
        <button type="button" aria-label="Editar" />
      </CapyTooltip>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("al abrir fija la burbuja en coordenadas de viewport (no la recorta un contenedor con overflow)", () => {
    const { container } = renderSuave(
      <div style={{ overflow: "hidden", width: 40 }}>
        <CapyTooltip label="Mi trabajo">
          <button type="button" aria-label="Mi trabajo" />
        </CapyTooltip>
      </div>
    );
    const wrapper = container.querySelector<HTMLElement>(".capy-tip")!;
    wrapper.getBoundingClientRect = () => ({
      top: 100,
      bottom: 140,
      left: 20,
      right: 64,
      width: 44,
      height: 40,
      x: 20,
      y: 100,
      toJSON: () => ({})
    });
    fireEvent.mouseEnter(wrapper);
    expect(wrapper.style.getPropertyValue("--capy-tip-x")).toBe("74px");
    expect(wrapper.style.getPropertyValue("--capy-tip-y")).toBe("120px");
    expect(wrapper).toHaveAttribute("data-side", "right");
  });

  describe("top layer (popover)", () => {
    const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
    afterEach(() => {
      delete proto.showPopover;
      delete proto.hidePopover;
    });

    it("abre con hover o foco y cierra recién cuando no queda ninguno; al cerrar suelta el scroll", () => {
      const show = vi.fn();
      const hide = vi.fn();
      proto.showPopover = show;
      proto.hidePopover = hide;
      const removeSpy = vi.spyOn(window, "removeEventListener");
      const { container } = renderSuave(
        <CapyTooltip label="Mi trabajo">
          <button type="button" aria-label="Mi trabajo" />
        </CapyTooltip>
      );
      const wrapper = container.querySelector<HTMLElement>(".capy-tip")!;
      const bubble = screen.getByRole("tooltip", { hidden: true });
      expect(bubble).toHaveAttribute("popover", "manual");
      fireEvent.mouseEnter(wrapper);
      fireEvent.focus(wrapper);
      expect(show).toHaveBeenCalledTimes(1);
      fireEvent.mouseLeave(wrapper);
      expect(hide).not.toHaveBeenCalled();
      fireEvent.blur(wrapper);
      expect(hide).toHaveBeenCalledTimes(1);
      expect(removeSpy.mock.calls.some(([type]) => type === "scroll")).toBe(true);
      removeSpy.mockRestore();
    });
  });
});
