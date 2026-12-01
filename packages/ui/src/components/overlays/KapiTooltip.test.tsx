import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTooltip } from "./KapiTooltip";

describe("KapiTooltip (DOM)", () => {
  it("el disparador único queda descripto por el tooltip, sumando su aria-describedby previo", () => {
    renderKapi(
      <>
        <span id="hint">Atajo: E</span>
        <KapiTooltip label="Editar">
          <button type="button" aria-label="Editar alumno" aria-describedby="hint" />
        </KapiTooltip>
      </>
    );
    const button = screen.getByRole("button", { name: "Editar alumno" });
    const tip = screen.getByRole("tooltip", { hidden: true });
    expect(tip).toHaveTextContent("Editar");
    expect(button.getAttribute("aria-describedby")?.split(" ")).toEqual(["hint", tip.id]);
    expect(button).toHaveAccessibleDescription("Atajo: E Editar");
  });

  it("con contenido que no es un elemento único, el envoltorio lleva el aria-describedby", () => {
    const { container } = renderKapi(<KapiTooltip label="Ayuda">texto suelto</KapiTooltip>);
    const wrapper = container.querySelector(".kapi-tip");
    expect(wrapper).toHaveAttribute("aria-describedby", screen.getByRole("tooltip", { hidden: true }).id);
  });

  it("Escape lo descarta mientras tiene foco; al salir y volver se rearma", async () => {
    const { user, container } = renderKapi(
      <>
        <KapiTooltip label="Borrar">
          <button type="button" aria-label="Borrar" />
        </KapiTooltip>
        <button type="button">Otro</button>
      </>
    );
    const wrapper = container.querySelector(".kapi-tip")!;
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
    const { user, container } = renderKapi(
      <KapiTooltip label="Info">
        <button type="button" aria-label="Info" />
      </KapiTooltip>
    );
    const wrapper = container.querySelector(".kapi-tip")!;
    await user.hover(wrapper);
    fireEvent.keyDown(wrapper, { key: "Escape" });
    expect(wrapper).toHaveAttribute("data-dismissed", "true");
    await user.unhover(wrapper);
    expect(wrapper).not.toHaveAttribute("data-dismissed");
  });

  it("data-side arranca en el lado preferido", () => {
    const { container } = renderKapi(
      <KapiTooltip label="Arriba" prefer="top">
        <button type="button" aria-label="X" />
      </KapiTooltip>
    );
    expect(container.querySelector(".kapi-tip")).toHaveAttribute("data-side", "top");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <KapiTooltip label="Editar">
        <button type="button" aria-label="Editar" />
      </KapiTooltip>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("al abrir fija la burbuja en coordenadas de viewport (no la recorta un contenedor con overflow)", () => {
    const { container } = renderKapi(
      <div style={{ overflow: "hidden", width: 40 }}>
        <KapiTooltip label="Mi trabajo">
          <button type="button" aria-label="Mi trabajo" />
        </KapiTooltip>
      </div>
    );
    const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
    // Envolviendo un único elemento, el envoltorio no tiene caja: se mide al disparador.
    (wrapper.firstElementChild as HTMLElement).getBoundingClientRect = () => ({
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
    expect(wrapper.style.getPropertyValue("--kapi-tip-x")).toBe("74px");
    expect(wrapper.style.getPropertyValue("--kapi-tip-y")).toBe("120px");
    expect(wrapper).toHaveAttribute("data-side", "right");
  });

  it("pegado al borde derecho da vuelta a la izquierda y fija el punto de ese lado (pin T14)", () => {
    const { container } = renderKapi(
      <KapiTooltip label="Mi trabajo">
        <button type="button" aria-label="Mi trabajo" />
      </KapiTooltip>
    );
    const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
    const right = window.innerWidth - 4;
    // Envolviendo un único elemento, el envoltorio no tiene caja: se mide al disparador.
    (wrapper.firstElementChild as HTMLElement).getBoundingClientRect = () => ({
      top: 100.4,
      bottom: 140.4,
      left: right - 44,
      right,
      width: 44,
      height: 40,
      x: right - 44,
      y: 100.4,
      toJSON: () => ({})
    });
    fireEvent.mouseEnter(wrapper);
    expect(wrapper).toHaveAttribute("data-side", "left");
    expect(wrapper.style.getPropertyValue("--kapi-tip-x")).toBe(`${right - 44 - 10}px`);
    expect(wrapper.style.getPropertyValue("--kapi-tip-y")).toBe("120px");
  });

  it("pegado arriba con prefer top da vuelta abajo (pin T14)", () => {
    const { container } = renderKapi(
      <KapiTooltip label="Mi trabajo" prefer="top">
        <button type="button" aria-label="Mi trabajo" />
      </KapiTooltip>
    );
    const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
    // Envolviendo un único elemento, el envoltorio no tiene caja: se mide al disparador.
    (wrapper.firstElementChild as HTMLElement).getBoundingClientRect = () => ({
      top: 2,
      bottom: 32,
      left: 100,
      right: 131,
      width: 31,
      height: 30,
      x: 100,
      y: 2,
      toJSON: () => ({})
    });
    fireEvent.mouseEnter(wrapper);
    expect(wrapper).toHaveAttribute("data-side", "bottom");
    expect(wrapper.style.getPropertyValue("--kapi-tip-x")).toBe("116px");
    expect(wrapper.style.getPropertyValue("--kapi-tip-y")).toBe("40px");
  });

  it("modo `target`: cambiar `label` vuelve a medir, no queda el closure viejo", () => {
    const LARGO = "Un texto larguísimo que no entra a la derecha de un disparador pegado al borde";
    const vista = (label: string) => (
      <>
        <button type="button" id="disparador" aria-label="Disparador" />
        <KapiTooltip target="disparador" label={label} prefer="right" />
      </>
    );
    const { container, rerender } = renderKapi(vista("Ir"));
    const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
    const boton = screen.getByRole("button", { name: "Disparador" });
    // Cerca del borde derecho: una etiqueta corta entra a la derecha, una larga no.
    boton.getBoundingClientRect = () =>
      ({
        top: 100,
        bottom: 140,
        left: 856,
        right: 900,
        width: 44,
        height: 40,
        x: 856,
        y: 100,
        toJSON: () => ({})
      }) as DOMRect;

    fireEvent.mouseEnter(boton);
    expect(wrapper).toHaveAttribute("data-side", "right");
    fireEvent.mouseLeave(boton);

    // En modo `target` los listeners se cuelgan UNA vez y `label` no está en las dependencias de
    // ese efecto, así que siguen viendo el `place` del render en que se colgaron. Si no se llama al
    // más reciente, acá se mide con "Ir" y el lado no cambia.
    rerender(vista(LARGO));
    fireEvent.mouseEnter(boton);
    expect(wrapper).toHaveAttribute("data-side", "left");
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
      const { container } = renderKapi(
        <KapiTooltip label="Mi trabajo">
          <button type="button" aria-label="Mi trabajo" />
        </KapiTooltip>
      );
      return {
        wrapper: container.querySelector<HTMLElement>(".kapi-tip")!,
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

    it("controlado: Escape lo descarta, y cuando `opened` vuelve a true se rearma", () => {
      stubPopover();
      const tip = (opened: boolean) => (
        <KapiTooltip label="Mi trabajo" opened={opened}>
          <button type="button" aria-label="Mi trabajo" />
        </KapiTooltip>
      );
      const { container, rerender } = renderKapi(tip(true));
      const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
      expect(wrapper).toHaveAttribute("data-open", "");
      fireEvent.keyDown(wrapper, { key: "Escape" });
      expect(wrapper).toHaveAttribute("data-dismissed", "true");
      expect(wrapper).not.toHaveAttribute("data-open");
      // El consumidor lo cierra y lo vuelve a abrir. `activate`/`deactivate` salen temprano cuando
      // es controlado, y son los dos únicos lugares que rearman el descarte: si no se rearma acá,
      // el tooltip no se muestra nunca más en toda la vida del componente.
      rerender(tip(false));
      rerender(tip(true));
      expect(wrapper).not.toHaveAttribute("data-dismissed");
      expect(wrapper).toHaveAttribute("data-open", "");
    });

    it("controlado: cambiar `label` NO rearma un descarte", () => {
      // El efecto controlado depende de `label` y `prefer` (el ancho estimado cambia el lado), así
      // que rearmar el descarte en CADA corrida hacía reaparecer un tooltip que la persona ya había
      // cerrado con Escape, apenas la etiqueta se actualizara sola. Se rearma en la transición de
      // cerrado a abierto, no en cualquier re-render.
      stubPopover();
      const tip = (label: string) => (
        <KapiTooltip label={label} opened>
          <button type="button" aria-label="Mi trabajo" />
        </KapiTooltip>
      );
      const { container, rerender } = renderKapi(tip("Uno"));
      const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
      fireEvent.keyDown(wrapper, { key: "Escape" });
      expect(wrapper).toHaveAttribute("data-dismissed", "true");

      rerender(tip("Dos"));
      expect(wrapper).toHaveAttribute("data-dismissed", "true");
    });

    it("`disabled` mientras está abierto cierra el popover y descarta el retardo pendiente", () => {
      vi.useFakeTimers();
      try {
        const { show, hide } = stubPopover();
        const tip = (disabled: boolean) => (
          <KapiTooltip label="Mi trabajo" disabled={disabled} openDelay={200}>
            <button type="button" aria-label="Mi trabajo" />
          </KapiTooltip>
        );
        const { container, rerender } = renderKapi(tip(false));
        const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
        fireEvent.mouseEnter(wrapper);
        act(() => vi.advanceTimersByTime(200));
        expect(show).toHaveBeenCalledTimes(1);
        // `disabled` enmascara `open`, pero eso solo saca `data-open`: el popover sigue MOSTRADO y
        // `.kapi-tip:hover:not([data-dismissed]) .kapi-tip__bubble` (kapi.css) lo sigue revelando.
        rerender(tip(true));
        expect(hide).toHaveBeenCalledTimes(1);
        // Y estando deshabilitado, ningún retardo pendiente puede volver a abrirlo.
        fireEvent.mouseEnter(wrapper);
        act(() => vi.advanceTimersByTime(400));
        expect(show).toHaveBeenCalledTimes(1);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  const rectAt = (left: number) => () => ({
    top: 100,
    bottom: 140,
    left,
    right: left + 44,
    width: 44,
    height: 40,
    x: left,
    y: 100,
    toJSON: () => ({})
  });

  it("RTL: sin prefer abre hacia el fin, que es la izquierda", () => {
    const { container } = renderKapi(
      <KapiTooltip label="Mi trabajo">
        <button type="button" aria-label="Mi trabajo" />
      </KapiTooltip>
    );
    container.setAttribute("dir", "rtl");
    const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
    // Envolviendo un único elemento, el envoltorio no tiene caja: se mide al disparador.
    (wrapper.firstElementChild as HTMLElement).getBoundingClientRect = rectAt(400);
    fireEvent.mouseEnter(wrapper);
    expect(wrapper).toHaveAttribute("data-side", "left");
    expect(wrapper.style.getPropertyValue("--kapi-tip-x")).toBe(`${400 - 10}px`);
  });

  it("RTL: prefer right (físico) sigue abriendo a la derecha", () => {
    const { container } = renderKapi(
      <KapiTooltip label="Mi trabajo" prefer="right">
        <button type="button" aria-label="Mi trabajo" />
      </KapiTooltip>
    );
    container.setAttribute("dir", "rtl");
    const wrapper = container.querySelector<HTMLElement>(".kapi-tip")!;
    // Envolviendo un único elemento, el envoltorio no tiene caja: se mide al disparador.
    (wrapper.firstElementChild as HTMLElement).getBoundingClientRect = rectAt(400);
    fireEvent.mouseEnter(wrapper);
    expect(wrapper).toHaveAttribute("data-side", "right");
  });

  it("LTR sin cambios: prefer start abre a la izquierda y end a la derecha", () => {
    const { container } = renderKapi(
      <>
        <KapiTooltip label="Inicio" prefer="start">
          <button type="button" aria-label="Inicio" />
        </KapiTooltip>
        <KapiTooltip label="Fin" prefer="end">
          <button type="button" aria-label="Fin" />
        </KapiTooltip>
      </>
    );
    const [a, b] = container.querySelectorAll<HTMLElement>(".kapi-tip");
    (a!.firstElementChild as HTMLElement).getBoundingClientRect = rectAt(400);
    (b!.firstElementChild as HTMLElement).getBoundingClientRect = rectAt(400);
    fireEvent.mouseEnter(a!);
    fireEvent.mouseEnter(b!);
    expect(a).toHaveAttribute("data-side", "left");
    expect(b).toHaveAttribute("data-side", "right");
  });
});
