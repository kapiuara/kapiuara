import { screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraDateRangePicker, type KapiuaraDateRange } from "./KapiuaraDateRangePicker";

// Keyboard on the grid, Escape and axe live in KapiuaraDatePicker.test.tsx; this file covers the rest.
// Only `Date` is faked (fixed "today"), timers stay real for user-event.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 9, 21, 10, 0));
});
afterEach(() => vi.useRealTimers());

const Owner = ({
  initial = { from: null, to: null },
  onChange,
  disabled
}: {
  initial?: KapiuaraDateRange;
  onChange?: (r: KapiuaraDateRange) => void;
  disabled?: boolean;
}) => {
  const [value, setValue] = useState<KapiuaraDateRange>(initial);
  return (
    <>
      <KapiuaraDateRangePicker
        aria-label="Período"
        value={value}
        disabled={disabled}
        onChange={(r) => {
          setValue(r);
          onChange?.(r);
        }}
      />
      <button type="button">Afuera</button>
    </>
  );
};

const toggle = () => screen.getByRole("button", { name: "Abrir selector" });
const field = () => screen.getByRole("textbox", { name: "Período" });
const day = (name: string) => screen.getByRole("gridcell", { name });

describe("KapiuaraDateRangePicker (DOM)", () => {
  it("el botón refleja aria-expanded y la pista anuncia qué punta se elige", async () => {
    const { user } = renderKapiuara(<Owner />);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Elige la fecha de inicio")).toHaveAttribute("aria-live", "polite");
    await user.click(day("jueves 15 de octubre de 2026"));
    expect(screen.getByText("Elige la fecha de fin")).toBeInTheDocument();
  });

  it("con el mouse, dos clicks en cualquier orden forman el rango ordenado y cierran", async () => {
    const onChange = vi.fn();
    const { user } = renderKapiuara(<Owner onChange={onChange} />);
    await user.click(toggle());
    await user.click(day("viernes 23 de octubre de 2026"));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(day("lunes 12 de octubre de 2026"));
    expect(onChange).toHaveBeenCalledWith({ from: new Date(2026, 9, 12), to: new Date(2026, 9, 23) });
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(field()).toHaveValue("12/10/2026 – 23/10/2026");
    expect(field()).toHaveFocus();
  });

  it("cerrar con sólo el inicio elegido (click afuera) vuelve al último rango", async () => {
    const onChange = vi.fn();
    const initial = { from: new Date(2026, 9, 1), to: new Date(2026, 9, 5) };
    const { user } = renderKapiuara(<Owner initial={initial} onChange={onChange} />);
    await user.click(toggle());
    await user.click(day("martes 20 de octubre de 2026"));
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(field()).toHaveValue("01/10/2026 – 05/10/2026");
  });

  it("tipear un rango lo emite al salir del campo; texto inválido vuelve al anterior", async () => {
    const onChange = vi.fn();
    const { user } = renderKapiuara(<Owner onChange={onChange} />);
    await user.click(field());
    await user.keyboard("{Escape}");
    await user.type(field(), "0110202610102026");
    expect(field()).toHaveValue("01/10/2026 – 10/10/2026");
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(onChange).toHaveBeenLastCalledWith({ from: new Date(2026, 9, 1), to: new Date(2026, 9, 10) });
    await user.clear(field());
    await user.type(field(), "99");
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(field()).toHaveValue("01/10/2026 – 10/10/2026");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("Borrar vacía el rango y cierra", async () => {
    const onChange = vi.fn();
    const initial = { from: new Date(2026, 9, 1), to: new Date(2026, 9, 5) };
    const { user } = renderKapiuara(<Owner initial={initial} onChange={onChange} />);
    await user.click(toggle());
    await user.click(screen.getByRole("button", { name: "Borrar" }));
    expect(onChange).toHaveBeenCalledWith({ from: null, to: null });
    expect(field()).toHaveValue("");
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("deshabilitado no abre", async () => {
    const { user } = renderKapiuara(<Owner disabled />);
    expect(field()).toBeDisabled();
    expect(toggle()).toBeDisabled();
    await user.click(toggle());
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });
});
