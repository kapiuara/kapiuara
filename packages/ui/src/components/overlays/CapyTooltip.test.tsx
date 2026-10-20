import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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
});
