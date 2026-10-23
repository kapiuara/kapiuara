import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraNumberStepper, type KapiuaraNumberStepperProps } from "./KapiuaraNumberStepper";

const Harness = ({
  initial = 2,
  onValue,
  ...props
}: Partial<Omit<KapiuaraNumberStepperProps, "value" | "onChange">> & {
  initial?: number;
  onValue?: (v: number) => void;
}) => {
  const [value, setValue] = useState(initial);
  return (
    <KapiuaraNumberStepper
      label="Cuotas"
      min={1}
      max={5}
      {...props}
      value={value}
      onChange={(v) => {
        onValue?.(v);
        setValue(v);
      }}
    />
  );
};

const spin = () => screen.getByRole("spinbutton", { name: "Cuotas" });

describe("KapiuaraNumberStepper (DOM)", () => {
  it("es un spinbutton nombrado con valor y límites; los botones quedan fuera del tab", () => {
    renderKapiuara(<Harness />);
    expect(spin()).toHaveAttribute("aria-valuenow", "2");
    expect(spin()).toHaveAttribute("aria-valuemin", "1");
    expect(spin()).toHaveAttribute("aria-valuemax", "5");
    expect(screen.getByRole("button", { name: "Aumentar" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("button", { name: "Disminuir" })).toHaveAttribute("tabindex", "-1");
  });

  it("flechas Arriba/Abajo pasan de a un paso y respetan los límites", async () => {
    const onValue = vi.fn();
    const { user } = renderKapiuara(<Harness initial={4} onValue={onValue} />);
    await user.click(spin());
    await user.keyboard("{ArrowUp}");
    expect(spin()).toHaveAttribute("aria-valuenow", "5");
    await user.keyboard("{ArrowUp}");
    expect(onValue).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Aumentar" })).toBeDisabled();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(spin()).toHaveValue("3");
    expect(onValue).toHaveBeenLastCalledWith(3);
  });

  it("los botones − / + pasan de a un paso y se deshabilitan en el mínimo", async () => {
    const { user } = renderKapiuara(<Harness initial={2} />);
    await user.click(screen.getByRole("button", { name: "Disminuir" }));
    expect(spin()).toHaveValue("1");
    expect(screen.getByRole("button", { name: "Disminuir" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Aumentar" }));
    expect(spin()).toHaveValue("2");
  });

  it("el texto libre se confirma acotado al salir o con Enter; basura vuelve al valor", async () => {
    const onValue = vi.fn();
    const { user } = renderKapiuara(<Harness onValue={onValue} />);
    await user.clear(spin());
    await user.type(spin(), "9{Enter}");
    expect(onValue).toHaveBeenLastCalledWith(5);
    expect(spin()).toHaveValue("5");
    await user.clear(spin());
    await user.type(spin(), "abc");
    await user.tab();
    expect(spin()).toHaveValue("5");
    expect(onValue).toHaveBeenCalledTimes(1);
  });

  it("status=err marca aria-invalid; disabled deshabilita todo", () => {
    renderKapiuara(<Harness status="err" disabled />);
    expect(spin()).toHaveAttribute("aria-invalid", "true");
    expect(spin()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Aumentar" })).toBeDisabled();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<Harness help="Entre 1 y 5" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
