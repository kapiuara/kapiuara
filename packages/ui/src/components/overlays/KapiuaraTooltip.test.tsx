import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraTooltip } from "./KapiuaraTooltip";

describe("KapiuaraTooltip (DOM)", () => {
  it("el disparador único queda descripto por el tooltip, sumando su aria-describedby previo", () => {
    renderKapiuara(
      <>
        <span id="hint">Atajo: E</span>
        <KapiuaraTooltip label="Editar">
          <button type="button" aria-label="Editar alumno" aria-describedby="hint" />
        </KapiuaraTooltip>
      </>
    );
    const button = screen.getByRole("button", { name: "Editar alumno" });
    const tip = screen.getByRole("tooltip", { hidden: true });
    expect(tip).toHaveTextContent("Editar");
    expect(button.getAttribute("aria-describedby")?.split(" ")).toEqual(["hint", tip.id]);
    expect(button).toHaveAccessibleDescription("Atajo: E Editar");
  });

  it("con contenido que no es un elemento único, el envoltorio lleva el aria-describedby", () => {
    const { container } = renderKapiuara(<KapiuaraTooltip label="Ayuda">texto suelto</KapiuaraTooltip>);
    const wrapper = container.querySelector(".kapiuara-tip");
    expect(wrapper).toHaveAttribute("aria-describedby", screen.getByRole("tooltip", { hidden: true }).id);
  });

  it("Escape lo descarta mientras tiene foco; al salir y volver se rearma", async () => {
    const { user, container } = renderKapiuara(
      <>
        <KapiuaraTooltip label="Borrar">
          <button type="button" aria-label="Borrar" />
        </KapiuaraTooltip>
        <button type="button">Otro</button>
      </>
    );
    const wrapper = container.querySelector(".kapiuara-tip")!;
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
    const { user, container } = renderKapiuara(
      <KapiuaraTooltip label="Info">
        <button type="button" aria-label="Info" />
      </KapiuaraTooltip>
    );
    const wrapper = container.querySelector(".kapiuara-tip")!;
    await user.hover(wrapper);
    fireEvent.keyDown(wrapper, { key: "Escape" });
    expect(wrapper).toHaveAttribute("data-dismissed", "true");
    await user.unhover(wrapper);
    expect(wrapper).not.toHaveAttribute("data-dismissed");
  });

  it("data-side arranca en el lado preferido", () => {
    const { container } = renderKapiuara(
      <KapiuaraTooltip label="Arriba" prefer="top">
        <button type="button" aria-label="X" />
      </KapiuaraTooltip>
    );
    expect(container.querySelector(".kapiuara-tip")).toHaveAttribute("data-side", "top");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(
      <KapiuaraTooltip label="Editar">
        <button type="button" aria-label="Editar" />
      </KapiuaraTooltip>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("al abrir fija la burbuja en coordenadas de viewport (no la recorta un contenedor con overflow)", () => {
    const { container } = renderKapiuara(
      <div style={{ overflow: "hidden", width: 40 }}>
        <KapiuaraTooltip label="Mi trabajo">
          <button type="button" aria-label="Mi trabajo" />
        </KapiuaraTooltip>
      </div>
    );
    const wrapper = container.querySelector<HTMLElement>(".kapiuara-tip")!;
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
    expect(wrapper.style.getPropertyValue("--kapiuara-tip-x")).toBe("74px");
    expect(wrapper.style.getPropertyValue("--kapiuara-tip-y")).toBe("120px");
    expect(wrapper).toHaveAttribute("data-side", "right");
  });

  describe("top layer (popover)", () => {
    const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
    const original = {
      show: Object.getOwnPropertyDescriptor(proto, "showPopover"),
      hide: Object.getOwnPropertyDescriptor(proto, "hidePopover")
    };
    afterEach(() => {
      vi.restoreAllMocks();
      for (const [key, desc] of [
        ["showPopover", original.show],
        ["hidePopover", original.hide]
      ] as const) {
        if (desc) Object.defineProperty(proto, key, desc);
        else delete proto[key];
      }
    });

    // jsdom no trae popover: los stubs llevan el estado y `:popover-open` lo lee (como el navegador).
    const stubPopover = () => {
      const opened = new Set<Element>();
      const show = vi.fn(function (this: Element) {
        opened.add(this);
      });
      const hide = vi.fn(function (this: Element) {
        opened.delete(this);
      });
      proto.showPopover = show;
      proto.hidePopover = hide;
      const matches = Element.prototype.matches;
      vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, sel: string) {
        return sel === ":popover-open" ? opened.has(this) : matches.call(this, sel);
      });
      return { show, hide, opened };
    };

    const renderTip = () => {
      const { container } = renderKapiuara(
        <KapiuaraTooltip label="Mi trabajo">
          <button type="button" aria-label="Mi trabajo" />
        </KapiuaraTooltip>
      );
      return {
        wrapper: container.querySelector<HTMLElement>(".kapiuara-tip")!,
        button: screen.getByRole("button", { name: "Mi trabajo" })
      };
    };

    // jsdom decide `:focus-visible` con su propia heurística: el test fija si el foco es de teclado o de mouse.
    const setFocusVisible = (el: Element, visible: boolean) => {
      const matches = Element.prototype.matches;
      vi.spyOn(el, "matches").mockImplementation((sel) =>
        sel === ":focus-visible" ? visible : matches.call(el, sel)
      );
    };

    it("abre con hover o foco de teclado y cierra recién cuando no queda ninguno; al cerrar suelta el scroll", () => {
      const { show, hide } = stubPopover();
      const removeSpy = vi.spyOn(window, "removeEventListener");
      const { wrapper, button } = renderTip();
      setFocusVisible(button, true);
      expect(screen.getByRole("tooltip", { hidden: true })).toHaveAttribute("popover", "manual");
      fireEvent.mouseEnter(wrapper);
      act(() => button.focus());
      expect(show).toHaveBeenCalledTimes(1);
      fireEvent.mouseLeave(wrapper);
      expect(hide).not.toHaveBeenCalled();
      act(() => button.blur());
      expect(hide).toHaveBeenCalledTimes(1);
      expect(removeSpy.mock.calls.some(([type]) => type === "scroll")).toBe(true);
    });

    it("un clic con el mouse (foco sin :focus-visible) no lo deja abierto al salir", () => {
      const { hide } = stubPopover();
      const { wrapper, button } = renderTip();
      setFocusVisible(button, false);
      fireEvent.mouseEnter(wrapper);
      act(() => button.focus());
      fireEvent.mouseLeave(wrapper);
      expect(hide).toHaveBeenCalledTimes(1);
    });

    it("si el navegador lo cerró por su cuenta, el próximo hover lo vuelve a abrir", () => {
      const { show, opened } = stubPopover();
      const { wrapper } = renderTip();
      fireEvent.mouseEnter(wrapper);
      opened.clear();
      fireEvent.mouseLeave(wrapper);
      fireEvent.mouseEnter(wrapper);
      expect(show).toHaveBeenCalledTimes(2);
    });
  });
});
