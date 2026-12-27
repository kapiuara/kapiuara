import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import { parseText } from "./datePickerLogic";

describe("parseText: año a medio escribir", () => {
  it("un año de 3 dígitos es texto inválido; 2 y 4 dígitos siguen valiendo", () => {
    expect(parseText("12/05/202", "date")).toBeUndefined();
    expect(parseText("12/05/25", "date")?.getFullYear()).toBe(2025);
    expect(parseText("12/05/2025", "date")?.getFullYear()).toBe(2025);
  });
});

describe("KapiDatePicker: bordes del valor (DOM)", () => {
  it("un año a medio escribir (12/05/202) no se confirma: queda a la vista, inválido, y no avisa", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiDatePicker aria-label="Fecha" onChange={onChange} />);
    const input = screen.getByLabelText<HTMLInputElement>("Fecha");
    await user.type(input, "1205202");
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe("12/05/202");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("KapiDateRangePicker tampoco confirma un año de 3 dígitos", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<KapiDateRangePicker aria-label="Rango" onChange={onChange} />);
    await user.type(screen.getByLabelText("Rango"), "0105202510052");
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("«Hoy» en modo fecha avisa una sola vez, a medianoche como un día de la grilla", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <>
        <KapiDatePicker aria-label="Fecha" onChange={onChange} />
        <button>Otro</button>
      </>
    );
    await user.click(screen.getByLabelText("Fecha"));
    await user.click(screen.getByRole("button", { name: "Hoy" }));
    await user.click(screen.getByRole("button", { name: "Otro" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const picked = onChange.mock.calls[0]![0] as Date;
    expect([picked.getHours(), picked.getMinutes(), picked.getSeconds(), picked.getMilliseconds()]).toEqual([
      0, 0, 0, 0
    ]);
  });

  it("un `value` que es Invalid Date se trata como vacío en vez de romper el render", () => {
    renderKapi(<KapiDatePicker aria-label="Fecha" value={new Date("nope")} onChange={() => {}} />);
    expect(screen.getByLabelText<HTMLInputElement>("Fecha").value).toBe("");
  });

  it("un `defaultValue` inválido también arranca vacío", () => {
    renderKapi(<KapiDatePicker aria-label="Fecha" defaultValue={new Date(Number.NaN)} />);
    expect(screen.getByLabelText<HTMLInputElement>("Fecha").value).toBe("");
  });

  it("KapiDateRangePicker con fechas inválidas en `value` arranca vacío", () => {
    renderKapi(
      <KapiDateRangePicker
        aria-label="Rango"
        value={{ from: new Date("nope"), to: new Date("nope") }}
        onChange={() => {}}
      />
    );
    expect(screen.getByLabelText<HTMLInputElement>("Rango").value).toBe("");
  });
});
