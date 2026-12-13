import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiWizard, type KapiWizardStep } from "./KapiWizard";

const makeSteps = (validate?: () => boolean): KapiWizardStep[] => [
  { title: "Datos", content: <p>Paso datos</p>, validate },
  { title: "Domicilio", content: <p>Paso domicilio</p> },
  { title: "Confirmar", content: <p>Paso confirmar</p> }
];

const stepButton = (name: string) => screen.getByRole("button", { name: new RegExp(name) });

describe("KapiWizard (DOM)", () => {
  it("dibuja una cabecera compacta «Paso N de M · título» con su barra de avance (la ve un contenedor angosto)", async () => {
    const six: KapiWizardStep[] = [
      "Identidad",
      "Datos personales",
      "Académica",
      "Documentación",
      "Antecedentes",
      "Confirmar"
    ].map((title) => ({ title, content: <p>Contenido de {title}</p> }));
    const { container, user } = renderKapi(<KapiWizard steps={six} defaultStep={1} />);
    const compact = container.querySelector(".kapi-wz__compact")!;
    expect(compact).toHaveTextContent("Paso 2 de 6 · Datos personales");
    const bar = compact.querySelector<HTMLElement>(".kapi-wz__progress")!;
    expect(bar.style.getPropertyValue("--kapi-wz-progress")).toBe("33.33%");
    // La lista completa sigue ahí (la que se ve en ancho): el CSS elige cuál mostrar por el ancho.
    expect(container.querySelector(".kapi-wz__head > .kapi-wz__steps")).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(compact).toHaveTextContent("Paso 3 de 6 · Académica");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("la plantilla de la cabecera compacta sale de los textos (`labels.stepOf`)", () => {
    const { container } = renderKapi(
      <KapiWizard steps={makeSteps()} labels={{ stepOf: "Step {current} of {total}" }} />
    );
    expect(container.querySelector(".kapi-wz__compact")).toHaveTextContent("Step 1 of 3 · Datos");
  });

  it("en vertical la cabecera compacta va arriba del contenido", () => {
    const { container } = renderKapi(<KapiWizard steps={makeSteps()} orientation="vertical" />);
    expect(container.querySelector(".kapi-wz__main > .kapi-wz__compact")).toHaveTextContent("Paso 1 de 3");
  });

  it("marca el paso actual con aria-current=step y el primer paso ofrece Cancelar", async () => {
    const onClose = vi.fn();
    const { user } = renderKapi(<KapiWizard steps={makeSteps()} onClose={onClose} />);
    expect(stepButton("Datos")).toHaveAttribute("aria-current", "step");
    expect(stepButton("Domicilio")).not.toHaveAttribute("aria-current");
    expect(screen.getByText("Paso datos")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Siguiente avanza, Atrás retrocede y el último paso termina con Finalizar", async () => {
    const onFinish = vi.fn();
    const onStepChange = vi.fn();
    const { user } = renderKapi(
      <KapiWizard steps={makeSteps()} onFinish={onFinish} onStepChange={onStepChange} />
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
    const { user } = renderKapi(<KapiWizard steps={makeSteps(validate)} />);
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(validate).toHaveBeenCalledTimes(1);
    expect(stepButton("Datos")).toHaveAttribute("aria-current", "step");
  });

  it("por click sólo se salta hacia atrás, nunca adelante", async () => {
    const onStepChange = vi.fn();
    const { user } = renderKapi(
      <KapiWizard steps={makeSteps()} defaultStep={1} onStepChange={onStepChange} />
    );
    await user.click(stepButton("Confirmar"));
    expect(onStepChange).not.toHaveBeenCalled();
    await user.click(stepButton("Datos"));
    expect(onStepChange).toHaveBeenCalledWith(0);
    expect(stepButton("Datos")).toHaveAttribute("aria-current", "step");
  });

  it("controlado: step manda y vertical también marca aria-current", async () => {
    const onStepChange = vi.fn();
    const { user } = renderKapi(
      <KapiWizard steps={makeSteps()} step={2} orientation="vertical" onStepChange={onStepChange} />
    );
    expect(stepButton("Confirmar")).toHaveAttribute("aria-current", "step");
    await user.click(screen.getByRole("button", { name: "Atrás" }));
    expect(onStepChange).toHaveBeenCalledWith(1);
    expect(stepButton("Confirmar")).toHaveAttribute("aria-current", "step");
  });

  it("el «Cancelar» del primer paso reporta `cancel`", async () => {
    // El wizard no es un overlay: es un flujo inline, y su único camino de cierre es abandonarlo a
    // propósito. Nada verificaba la razón que llegaba.
    const onClose = vi.fn();
    const { user } = renderKapi(<KapiWizard steps={makeSteps()} onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenLastCalledWith("cancel");
  });

  it("hideCancel quita «Cancelar» del primer paso y hideBack quita «Atrás» de los demás", async () => {
    const { user, rerender } = renderKapi(<KapiWizard steps={makeSteps()} hideCancel />);
    expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    // hideCancel no toca «Atrás».
    expect(screen.getByRole("button", { name: "Atrás" })).toBeInTheDocument();
    rerender(<KapiWizard steps={makeSteps()} hideBack />);
    expect(screen.queryByRole("button", { name: "Atrás" })).not.toBeInTheDocument();
    // hideBack no toca «Cancelar».
    await user.click(stepButton("Datos"));
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
  });

  it("un paso con hideBack esconde «Atrás» sólo en ese paso", async () => {
    const steps: KapiWizardStep[] = [
      { title: "Datos", content: <p>Paso datos</p> },
      { title: "Domicilio", content: <p>Paso domicilio</p>, hideBack: true },
      { title: "Confirmar", content: <p>Paso confirmar</p> }
    ];
    const { user } = renderKapi(<KapiWizard steps={steps} />);
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.queryByRole("button", { name: "Atrás" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("button", { name: "Atrás" })).toBeInTheDocument();
  });

  it("nextDisabled deshabilita «Siguiente» y «Finalizar» sin llamar a validate", async () => {
    const validate = vi.fn(() => true);
    const onFinish = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiWizard steps={makeSteps(validate)} nextDisabled onFinish={onFinish} />
    );
    const next = screen.getByRole("button", { name: "Siguiente" });
    expect(next).toBeDisabled();
    await user.click(next);
    expect(validate).not.toHaveBeenCalled();
    expect(stepButton("Datos")).toHaveAttribute("aria-current", "step");
    // «Cancelar» sigue habilitado: sólo se apaga avanzar.
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeEnabled();
    rerender(<KapiWizard steps={makeSteps(validate)} step={2} nextDisabled onFinish={onFinish} />);
    expect(screen.getByRole("button", { name: "Finalizar" })).toBeDisabled();
  });

  it("un paso con nextDisabled apaga avanzar sólo en ese paso", async () => {
    const steps: KapiWizardStep[] = [
      { title: "Datos", content: <p>Paso datos</p> },
      { title: "Domicilio", content: <p>Paso domicilio</p>, nextDisabled: true },
      { title: "Confirmar", content: <p>Paso confirmar</p> }
    ];
    const { user } = renderKapi(<KapiWizard steps={steps} />);
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Atrás" }));
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeEnabled();
  });

  it("no tiene violaciones de axe (horizontal y vertical)", async () => {
    const { container, rerender } = renderKapi(<KapiWizard steps={makeSteps()} defaultStep={1} />);
    expect(await axe(container)).toHaveNoViolations();
    rerender(<KapiWizard steps={makeSteps()} defaultStep={1} orientation="vertical" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
