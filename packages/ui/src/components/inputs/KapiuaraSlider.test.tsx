import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraSlider, type KapiuaraSliderProps } from "./KapiuaraSlider";

const Harness = ({
  onValue,
  ...props
}: Partial<Omit<KapiuaraSliderProps, "value" | "onChange">> & { onValue?: (v: number) => void }) => {
  const [value, setValue] = useState(40);
  return (
    <KapiuaraSlider
      label="Volumen"
      step={10}
      showValue
      formatValue={(v) => `${v}%`}
      {...props}
      value={value}
      onChange={(v) => {
        onValue?.(v);
        setValue(v);
      }}
    />
  );
};

describe("KapiuaraSlider (DOM)", () => {
  it("es un slider nombrado por su label con min/max/step y el valor visible en un output", () => {
    const { container } = renderKapiuara(<Harness />);
    const slider = screen.getByRole("slider", { name: "Volumen" });
    expect(slider).toHaveAttribute("min", "0");
    expect(slider).toHaveAttribute("max", "100");
    expect(slider).toHaveAttribute("step", "10");
    expect(slider).toHaveValue("40");
    const output = container.querySelector("output")!;
    expect(output).toHaveTextContent("40%");
    expect(output).toHaveAttribute("for", slider.id);
  });

  it("emite el número ajustado al paso y actualiza el relleno y el valor", () => {
    const onValue = vi.fn();
    const { container } = renderKapiuara(<Harness onValue={onValue} />);
    const slider = screen.getByRole("slider", { name: "Volumen" });
    fireEvent.change(slider, { target: { value: "73" } });
    expect(onValue).toHaveBeenLastCalledWith(70);
    expect(slider).toHaveValue("70");
    expect(slider.style.getPropertyValue("--kapiuara-slider-pct")).toBe("70%");
    expect(container.querySelector("output")).toHaveTextContent("70%");
  });

  it("con formatValue anuncia el valor formateado en aria-valuetext; sin él no lo pone", () => {
    const { rerender } = renderKapiuara(<Harness />);
    const slider = screen.getByRole("slider", { name: "Volumen" });
    expect(slider).toHaveAttribute("aria-valuetext", "40%");
    fireEvent.change(slider, { target: { value: "60" } });
    expect(slider).toHaveAttribute("aria-valuetext", "60%");
    rerender(<KapiuaraSlider aria-label="Nivel" value={30} onChange={() => {}} />);
    expect(screen.getByRole("slider", { name: "Nivel" })).not.toHaveAttribute("aria-valuetext");
  });

  it("un value fuera de rango se acota al mostrarlo", () => {
    renderKapiuara(<KapiuaraSlider aria-label="Nivel" value={250} onChange={() => {}} />);
    expect(screen.getByRole("slider", { name: "Nivel" })).toHaveValue("100");
  });

  it("disabled e invalid se reflejan en el input nativo", () => {
    renderKapiuara(<Harness disabled invalid />);
    const slider = screen.getByRole("slider", { name: "Volumen" });
    expect(slider).toBeDisabled();
    expect(slider).toHaveAttribute("aria-invalid", "true");
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
