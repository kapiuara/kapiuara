import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";

/** `pointerdown` fuera de todo: lo que escucha el motor de "clic afuera" (`useDismiss`). */
const pressOutside = () =>
  act(() => void fireEvent(document.body, new Event("pointerdown", { bubbles: true, composed: true })));

/** Cuenta los listeners de `pointerdown` que `run` engancha en el documento. */
const pointerdownListeners = (run: () => void): number => {
  const spy = vi.spyOn(document, "addEventListener");
  run();
  const count = spy.mock.calls.filter(([type]) => type === "pointerdown").length;
  spy.mockRestore();
  return count;
};

/** Cuántas veces un `pointerdown` afuera consulta las zonas de una capa (una por picker suscripto). */
const zoneChecksOnPress = (): number => {
  const spy = vi.spyOn(Event.prototype, "composedPath");
  pressOutside();
  const count = spy.mock.calls.length;
  spy.mockRestore();
  return count;
};

describe("date pickers: el clic afuera sólo se escucha con el calendario abierto", () => {
  it("50 KapiDatePicker y 50 KapiDateRangePicker cerrados no se suscriben al pointerdown del documento", () => {
    const listeners = pointerdownListeners(() => {
      renderKapi(
        <>
          {Array.from({ length: 50 }, (_, i) => (
            <KapiDatePicker key={`d${i}`} aria-label={`Fecha ${i}`} />
          ))}
          {Array.from({ length: 50 }, (_, i) => (
            <KapiDateRangePicker key={`r${i}`} aria-label={`Período ${i}`} />
          ))}
        </>
      );
    });
    expect(listeners).toBe(0);
    // Cada pointerdown del documento no recorre ningún picker cerrado.
    expect(zoneChecksOnPress()).toBe(0);
  });

  it("al abrir uno se suscribe sólo ese, y al cerrarlo deja de escuchar", async () => {
    const { user } = renderKapi(
      <>
        {Array.from({ length: 10 }, (_, i) => (
          <KapiDatePicker key={i} aria-label={`Fecha ${i}`} />
        ))}
      </>
    );
    await user.click(screen.getAllByRole("button", { name: "Abrir selector" })[3]!);
    expect(screen.getByRole("grid")).toBeInTheDocument();
    expect(zoneChecksOnPress()).toBe(1);
    expect(screen.queryByRole("grid")).toBeNull();
    expect(zoneChecksOnPress()).toBe(0);
  });
});

describe("date pickers: comportamiento que no cambia", () => {
  it("KapiDatePicker abierto se cierra con un clic afuera", async () => {
    const { user } = renderKapi(
      <>
        <KapiDatePicker aria-label="Fecha" defaultValue={new Date(2026, 9, 19)} />
        <button type="button">Afuera</button>
      </>
    );
    await user.click(screen.getByRole("button", { name: "Abrir selector" }));
    expect(screen.getByRole("grid")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.queryByRole("grid")).toBeNull();
  });

  it("KapiDatePicker abierto con el foco en el calendario: el clic afuera cierra y dispara onBlur", async () => {
    const onBlur = vi.fn();
    const { user } = renderKapi(
      <KapiDatePicker aria-label="Fecha" defaultValue={new Date(2026, 9, 19)} onBlur={onBlur} />
    );
    await user.click(screen.getByRole("button", { name: "Abrir selector" }));
    expect(screen.getByRole("grid").contains(document.activeElement)).toBe(true);
    pressOutside();
    expect(screen.queryByRole("grid")).toBeNull();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("KapiDatePicker cerrado: lo tipeado se confirma al salir del campo", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiDatePicker aria-label="Fecha" onChange={onChange} />
        <button type="button">Afuera</button>
      </>
    );
    const input = screen.getByRole("textbox", { name: "Fecha" });
    await user.click(input);
    // Escape cierra el calendario y deja el foco en el campo: se tipea con el picker cerrado.
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("grid")).toBeNull();
    await user.keyboard("12052026");
    expect(onChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const picked = onChange.mock.calls[0]![0] as Date;
    expect([picked.getFullYear(), picked.getMonth(), picked.getDate()]).toEqual([2026, 4, 12]);
    expect(input).toHaveValue("12/05/2026");
  });

  it("KapiDateRangePicker abierto con sólo el inicio elegido: el clic afuera cierra y vuelve al último rango", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiDateRangePicker
          aria-label="Período"
          defaultValue={{ from: new Date(2026, 9, 5), to: new Date(2026, 9, 9) }}
          onChange={onChange}
        />
        <button type="button">Afuera</button>
      </>
    );
    await user.click(screen.getByRole("button", { name: "Abrir selector" }));
    await user.click(screen.getByRole("gridcell", { name: /\s12 de octubre de 2026/ }));
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.queryByRole("grid")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    // Al reabrir, el borrador a medias se descartó: el rango elegido sigue siendo el anterior.
    await user.click(screen.getByRole("button", { name: "Abrir selector" }));
    expect(screen.getByRole("gridcell", { name: /\s5 de octubre de 2026/ })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("gridcell", { name: /\s12 de octubre de 2026/ })).toHaveAttribute(
      "aria-selected",
      "false"
    );
  });

  it("KapiDateRangePicker cerrado: lo tipeado se confirma al salir del campo", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiDateRangePicker aria-label="Período" onChange={onChange} />
        <button type="button">Afuera</button>
      </>
    );
    const input = screen.getByRole("textbox", { name: "Período" });
    await user.click(input);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("grid")).toBeNull();
    await user.keyboard("0510202609102026");
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const range = onChange.mock.calls[0]![0] as { from: Date; to: Date };
    expect([range.from.getDate(), range.to.getDate()]).toEqual([5, 9]);
  });
});
