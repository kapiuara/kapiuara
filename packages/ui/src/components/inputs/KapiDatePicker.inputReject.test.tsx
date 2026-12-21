import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";

const MIN = new Date(2026, 9, 10);
const MAX = new Date(2026, 9, 20);
const typeAndLeave = (field: HTMLElement, text: string) => {
  fireEvent.change(field, { target: { value: text } });
  fireEvent.blur(field);
};

describe("aviso al rechazar una fecha tipeada (`onInputReject`)", () => {
  it("KapiDatePicker avisa `out-of-range` con el texto tipeado y vuelve a la última fecha válida", () => {
    const onInputReject = vi.fn();
    renderKapi(
      <KapiDatePicker
        aria-label="Fecha"
        defaultValue={new Date(2026, 9, 15)}
        min={MIN}
        max={MAX}
        onInputReject={onInputReject}
      />
    );
    const field = screen.getByRole("textbox", { name: "Fecha" });
    typeAndLeave(field, "25/10/2026");
    expect(onInputReject).toHaveBeenCalledWith("25/10/2026", "out-of-range");
    expect(field).toHaveValue("15/10/2026");
  });

  it("KapiDatePicker avisa `invalid` con un texto que no es una fecha", () => {
    const onInputReject = vi.fn();
    renderKapi(<KapiDatePicker aria-label="Fecha" onInputReject={onInputReject} />);
    typeAndLeave(screen.getByRole("textbox", { name: "Fecha" }), "45/13");
    expect(onInputReject).toHaveBeenCalledWith("45/13", "invalid");
  });

  it("una fecha válida dentro del rango no avisa nada", () => {
    const onInputReject = vi.fn();
    renderKapi(<KapiDatePicker aria-label="Fecha" min={MIN} max={MAX} onInputReject={onInputReject} />);
    typeAndLeave(screen.getByRole("textbox", { name: "Fecha" }), "12/10/2026");
    expect(onInputReject).not.toHaveBeenCalled();
  });

  it("KapiDateRangePicker avisa `out-of-range` cuando una punta queda afuera", () => {
    const onInputReject = vi.fn();
    renderKapi(
      <KapiDateRangePicker aria-label="Período" min={MIN} max={MAX} onInputReject={onInputReject} />
    );
    typeAndLeave(screen.getByRole("textbox", { name: "Período" }), "12/10/2026 – 25/10/2026");
    expect(onInputReject).toHaveBeenCalledWith("12/10/2026 – 25/10/2026", "out-of-range");
  });

  it("KapiDateRangePicker avisa `invalid` con un texto que no es un rango", () => {
    const onInputReject = vi.fn();
    renderKapi(<KapiDateRangePicker aria-label="Período" onInputReject={onInputReject} />);
    typeAndLeave(screen.getByRole("textbox", { name: "Período" }), "45/13");
    expect(onInputReject).toHaveBeenCalledWith("45/13", "invalid");
  });
});
