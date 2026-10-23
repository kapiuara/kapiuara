import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraWizard, type KapiuaraWizardStep } from "./KapiuaraWizard";

const makeSteps = (validate?: () => boolean): KapiuaraWizardStep[] => [
  { title: "Datos", content: <p>Paso datos</p>, validate },
  { title: "Domicilio", content: <p>Paso domicilio</p> },
  { title: "Confirmar", content: <p>Paso confirmar</p> }
];

const stepButton = (name: string) => screen.getByRole("button", { name: new RegExp(name) });

describe("KapiuaraWizard (DOM)", () => {
  it("marca el paso actual con aria-current=step y el primer paso ofrece Cancelar", async () => {
    const onCancel = vi.fn();
    const { user } = renderKapiuara(<KapiuaraWizard steps={makeSteps()} onCancel={onCancel} />);
    expect(stepButton("Datos")).toHaveAttribute("aria-current", "step");
    expect(stepButton("Domicilio")).not.toHaveAttribute("aria-current");
    expect(screen.getByText("Paso datos")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("Siguiente avanza, Atrás retrocede y el último paso termina con Finalizar", async () => {
    const onFinish = vi.fn();
    const onStepChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraWizard steps={makeSteps()} onFinish={onFinish} onStepChange={onStepChange} />
    );
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(onStepChange).toHaveBeenLastCalledWith(1);
    expect(stepButton("Domicilio")).toHaveAttribute("aria-current", "step");
    await user.click(screen.getByRole("button", { name: "Atrás" }));
    expect(stepButton("Datos")).toHaveAttribute("aria-current", "step");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Paso confirmar")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Finalizar" }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("validate() en false bloquea el avance", async () => {
    const validate = vi.fn(() => false);
    const { user } = renderKapiuara(<KapiuaraWizard steps={makeSteps(validate)} />);
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(validate).toHaveBeenCalledTimes(1);
    expect(stepButton("Datos")).toHaveAttribute("aria-current", "step");
  });

  it("por click sólo se salta hacia atrás, nunca adelante", async () => {
    const onStepChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraWizard steps={makeSteps()} defaultStep={1} onStepChange={onStepChange} />
    );
    await user.click(stepButton("Confirmar"));
    expect(onStepChange).not.toHaveBeenCalled();
    await user.click(stepButton("Datos"));
    expect(onStepChange).toHaveBeenCalledWith(0);
    expect(stepButton("Datos")).toHaveAttribute("aria-current", "step");
  });

  it("controlado: step manda y vertical también marca aria-current", async () => {
    const onStepChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraWizard steps={makeSteps()} step={2} orientation="vertical" onStepChange={onStepChange} />
    );
    expect(stepButton("Confirmar")).toHaveAttribute("aria-current", "step");
    await user.click(screen.getByRole("button", { name: "Atrás" }));
    expect(onStepChange).toHaveBeenCalledWith(1);
    expect(stepButton("Confirmar")).toHaveAttribute("aria-current", "step");
  });

  it("no tiene violaciones de axe (horizontal y vertical)", async () => {
    const { container, rerender } = renderKapiuara(<KapiuaraWizard steps={makeSteps()} defaultStep={1} />);
    expect(await axe(container)).toHaveNoViolations();
    rerender(<KapiuaraWizard steps={makeSteps()} defaultStep={1} orientation="vertical" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
