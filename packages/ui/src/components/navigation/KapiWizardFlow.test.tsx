import { useState } from "react";
import { createPortal } from "react-dom";
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiWizard, type KapiWizardStep } from "./KapiWizard";

/*
 * The four things a questionnaire asked for: a step that is a real form (Enter advances), a busy
 * primary button, steps that come and go with an earlier answer, and a step title that takes the
 * focus on every step change.
 */

const fieldSteps = (validate?: () => boolean): KapiWizardStep[] => [
  { title: "Datos", content: <input aria-label="Nombre" />, validate },
  { title: "Motivo", content: <textarea aria-label="Motivo" /> },
  { title: "Confirmar", content: <input aria-label="Aclaración" /> }
];

const idSteps = (ids: readonly string[]): KapiWizardStep[] =>
  ids.map((id) => ({ id, title: `Paso ${id}`, content: <input aria-label={`Campo ${id}`} /> }));

const current = () => screen.getByRole("button", { current: "step" });

describe("KapiWizard · asForm", () => {
  it("without asForm there is no form and Enter in a field does not advance", async () => {
    const validate = vi.fn(() => true);
    const { container, user } = renderKapi(<KapiWizard steps={fieldSteps(validate)} />);
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getByRole("button", { name: "Siguiente" })).toHaveAttribute("type", "button");
    await user.type(screen.getByLabelText("Nombre"), "Ana{Enter}");
    expect(validate).not.toHaveBeenCalled();
    expect(current()).toHaveTextContent("Datos");
  });

  it("the step is a form whose submit button is the primary one: Enter in a field advances once", async () => {
    const validate = vi.fn(() => true);
    const onStepChange = vi.fn();
    const { container, user } = renderKapi(
      <KapiWizard steps={fieldSteps(validate)} asForm onStepChange={onStepChange} />
    );
    const form = container.querySelector("form")!;
    expect(form).toHaveClass("kapi-wz__pane");
    expect(form.noValidate).toBe(true);
    const next = screen.getByRole("button", { name: "Siguiente" });
    expect(next).toHaveAttribute("type", "submit");
    expect(next).toHaveAttribute("form", form.id);
    // «Cancelar» never submits.
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveAttribute("type", "button");
    await user.type(screen.getByLabelText("Nombre"), "Ana{Enter}");
    expect(validate).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenLastCalledWith(1);
    expect(current()).toHaveTextContent("Motivo");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("Enter in a textarea writes a line break and does not advance", async () => {
    const { user } = renderKapi(<KapiWizard steps={fieldSteps()} asForm defaultStep={1} />);
    await user.type(screen.getByLabelText("Motivo"), "uno{Enter}dos");
    expect(screen.getByLabelText("Motivo")).toHaveValue("uno\ndos");
    expect(current()).toHaveTextContent("Motivo");
  });

  it("Enter or a click on the primary button advances exactly once, and the last step finishes", async () => {
    const onFinish = vi.fn();
    const onStepChange = vi.fn();
    const { user } = renderKapi(
      <KapiWizard steps={fieldSteps()} asForm onFinish={onFinish} onStepChange={onStepChange} />
    );
    screen.getByRole("button", { name: "Siguiente" }).focus();
    await user.keyboard("{Enter}");
    expect(onStepChange.mock.calls).toEqual([[1]]);
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(onStepChange.mock.calls).toEqual([[1], [2]]);
    await user.type(screen.getByLabelText("Aclaración"), "ok{Enter}");
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenCalledTimes(2);
  });

  it("validate() false still blocks a submit by Enter", async () => {
    const { user } = renderKapi(<KapiWizard steps={fieldSteps(() => false)} asForm />);
    await user.type(screen.getByLabelText("Nombre"), "Ana{Enter}");
    expect(current()).toHaveTextContent("Datos");
  });

  it("a form of the consumer portaled out of the step does not advance the wizard", async () => {
    const onInner = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    const steps: KapiWizardStep[] = [
      {
        title: "Datos",
        content: createPortal(
          <form onSubmit={onInner}>
            <input aria-label="Buscar" />
          </form>,
          document.body
        )
      },
      { title: "Confirmar", content: <p>Fin</p> }
    ];
    const { user } = renderKapi(<KapiWizard steps={steps} asForm />);
    await user.type(screen.getByLabelText("Buscar"), "x{Enter}");
    expect(onInner).toHaveBeenCalledTimes(1);
    expect(current()).toHaveTextContent("Datos");
  });
});

describe("KapiWizard · loading", () => {
  it("without loading the primary button is not busy", () => {
    renderKapi(<KapiWizard steps={fieldSteps()} />);
    const next = screen.getByRole("button", { name: "Siguiente" });
    expect(next).not.toHaveAttribute("aria-busy");
    expect(next).not.toHaveClass("is-loading");
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeEnabled();
  });

  it("puts the final button in the loading state, blocks a second finish and disables «Atrás»", async () => {
    const onFinish = vi.fn();
    const validate = vi.fn(() => true);
    const steps: KapiWizardStep[] = [
      { title: "Datos", content: <p>Uno</p> },
      { title: "Confirmar", content: <input aria-label="Aclaración" />, validate }
    ];
    const { container, user } = renderKapi(
      <KapiWizard steps={steps} defaultStep={1} asForm loading onFinish={onFinish} />
    );
    const finish = screen.getByRole("button", { name: "Finalizar" });
    expect(finish).toHaveClass("is-loading");
    expect(finish).toHaveAttribute("aria-busy", "true");
    expect(finish).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Atrás" })).toBeDisabled();
    await user.click(finish);
    await user.type(screen.getByLabelText("Aclaración"), "ok{Enter}");
    expect(validate).not.toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("also covers «Siguiente» and «Cancelar» on the first step, without a form", async () => {
    const onStepChange = vi.fn();
    const { user } = renderKapi(<KapiWizard steps={fieldSteps()} loading onStepChange={onStepChange} />);
    const next = screen.getByRole("button", { name: "Siguiente" });
    expect(next).toHaveClass("is-loading");
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    await user.click(next);
    expect(onStepChange).not.toHaveBeenCalled();
  });
});

describe("KapiWizard · steps that change through logic", () => {
  it("follows the current step by id when an earlier step disappears, without remounting it", async () => {
    const onStepChange = vi.fn();
    const onStepIdChange = vi.fn();
    const props = { defaultStepId: "c", onStepChange, onStepIdChange } as const;
    const { container, user, rerender } = renderKapi(
      <KapiWizard steps={idSteps(["a", "b", "c", "d"])} {...props} />
    );
    const compact = container.querySelector(".kapi-wz__compact")!;
    expect(compact).toHaveTextContent("Paso 3 de 4 · Paso c");
    await user.type(screen.getByLabelText("Campo c"), "escrito");
    rerender(<KapiWizard steps={idSteps(["a", "c", "d"])} {...props} />);
    expect(current()).toHaveTextContent("Paso c");
    expect(compact).toHaveTextContent("Paso 2 de 3 · Paso c");
    expect(
      compact.querySelector<HTMLElement>(".kapi-wz__progress")!.style.getPropertyValue("--kapi-wz-progress")
    ).toBe("66.67%");
    expect(container.querySelectorAll(".kapi-wz__step")).toHaveLength(3);
    // Same step, same DOM: what the person typed is still there.
    expect(screen.getByLabelText("Campo c")).toHaveValue("escrito");
    // The index moved under the consumer, so it is told; the id did not change.
    expect(onStepChange.mock.calls).toEqual([[1]]);
    expect(onStepIdChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(onStepIdChange.mock.calls).toEqual([["d"]]);
    expect(onStepChange).toHaveBeenLastCalledWith(2);
  });

  it("goes to the nearest previous step when the current one disappears", () => {
    const onStepIdChange = vi.fn();
    const { container, rerender } = renderKapi(
      <KapiWizard steps={idSteps(["a", "b", "c", "d"])} defaultStepId="c" onStepIdChange={onStepIdChange} />
    );
    rerender(
      <KapiWizard steps={idSteps(["a", "b", "d"])} defaultStepId="c" onStepIdChange={onStepIdChange} />
    );
    expect(current()).toHaveTextContent("Paso b");
    expect(container.querySelector(".kapi-wz__compact")).toHaveTextContent("Paso 2 de 3 · Paso b");
    expect(onStepIdChange.mock.calls).toEqual([["b"]]);
  });

  it("controlled by id: stepId decides and onStepIdChange reports the id asked for", async () => {
    const onStepIdChange = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiWizard steps={idSteps(["a", "b", "c"])} stepId="b" onStepIdChange={onStepIdChange} />
    );
    expect(current()).toHaveTextContent("Paso b");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(onStepIdChange.mock.calls).toEqual([["c"]]);
    // The parent did not move: neither does the wizard.
    expect(current()).toHaveTextContent("Paso b");
    rerender(<KapiWizard steps={idSteps(["a", "b", "c"])} stepId="c" onStepIdChange={onStepIdChange} />);
    expect(current()).toHaveTextContent("Paso c");
    // The controlled step disappears: the wizard shows the previous one and says so.
    rerender(<KapiWizard steps={idSteps(["a", "b"])} stepId="c" onStepIdChange={onStepIdChange} />);
    expect(current()).toHaveTextContent("Paso b");
    expect(onStepIdChange).toHaveBeenLastCalledWith("b");
  });

  it("steps without id keep the index: removing one leaves the wizard on the same position", () => {
    const plain = (titles: string[]): KapiWizardStep[] =>
      titles.map((title) => ({ title, content: <p>{title}</p> }));
    const onStepChange = vi.fn();
    const { rerender } = renderKapi(
      <KapiWizard steps={plain(["Uno", "Dos", "Tres"])} defaultStep={1} onStepChange={onStepChange} />
    );
    rerender(<KapiWizard steps={plain(["Uno", "Tres"])} defaultStep={1} onStepChange={onStepChange} />);
    expect(current()).toHaveTextContent("Tres");
    expect(onStepChange).not.toHaveBeenCalled();
  });

  it("a step that appears by an earlier answer becomes the next one", async () => {
    const Questionnaire = () => {
      const [extra, setExtra] = useState(false);
      const steps: KapiWizardStep[] = [
        {
          id: "inicio",
          title: "Inicio",
          content: (
            <label>
              <input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} />
              Tengo hijos
            </label>
          )
        },
        ...(extra ? [{ id: "hijos", title: "Hijos", content: <p>Datos de hijos</p> }] : []),
        { id: "fin", title: "Fin", content: <p>Listo</p> }
      ];
      return <KapiWizard steps={steps} />;
    };
    const { container, user } = renderKapi(<Questionnaire />);
    expect(container.querySelector(".kapi-wz__compact")).toHaveTextContent("Paso 1 de 2");
    await user.click(screen.getByLabelText("Tengo hijos"));
    expect(container.querySelector(".kapi-wz__compact")).toHaveTextContent("Paso 1 de 3 · Inicio");
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("Datos de hijos")).toBeInTheDocument();
  });
});

describe("KapiWizard · step title and focus on step change", () => {
  afterEach(() => vi.restoreAllMocks());

  it("without titleAs there is no heading; the step region is named and takes the focus on a step change", async () => {
    const { container, user } = renderKapi(<KapiWizard steps={fieldSteps()} />);
    expect(container.querySelector(".kapi-wz__title")).toBeNull();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    // Mounting does not steal the focus.
    expect(document.body).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    const pane = screen.getByRole("group", { name: "Paso 2 de 3 · Motivo" });
    expect(pane).toHaveClass("kapi-wz__pane");
    expect(pane).toHaveAttribute("tabindex", "-1");
    expect(pane).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("titleAs draws the step title as that heading and moves the focus to it on every step change", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    const { container, user } = renderKapi(<KapiWizard steps={fieldSteps()} titleAs="h1" asForm />);
    const first = screen.getByRole("heading", { level: 1, name: "Datos" });
    expect(first).toHaveClass("kapi-wz__title");
    expect(first).toHaveAttribute("tabindex", "-1");
    expect(first).not.toHaveFocus();
    expect(scroll).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Nombre"), "Ana{Enter}");
    const second = screen.getByRole("heading", { level: 1, name: "Motivo" });
    expect(second).toHaveFocus();
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(second);
    expect(scroll).toHaveBeenLastCalledWith({ block: "nearest", behavior: "smooth" });
    // The step region takes its name from the heading.
    expect(container.querySelector(".kapi-wz__pane")).toHaveAccessibleName("Motivo");
    await user.click(screen.getByRole("button", { name: "Atrás" }));
    expect(screen.getByRole("heading", { level: 1, name: "Datos" })).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("scrolls without animation under reduced motion", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    const { user } = renderKapi(
      <div className="kapi" data-motion="reduced">
        <KapiWizard steps={fieldSteps()} titleAs="h2" orientation="vertical" />
      </div>
    );
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("heading", { level: 2, name: "Motivo" })).toHaveFocus();
    expect(scroll).toHaveBeenLastCalledWith({ block: "nearest", behavior: "auto" });
  });

  it("focusOnStepChange={false} leaves the focus where the consumer has it", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    const { container, user } = renderKapi(
      <KapiWizard steps={fieldSteps()} titleAs="h1" focusOnStepChange={false} />
    );
    const next = screen.getByRole("button", { name: "Siguiente" });
    await user.click(next);
    expect(screen.getByRole("heading", { level: 1, name: "Motivo" })).not.toHaveAttribute("tabindex");
    expect(container.querySelector(".kapi-wz__pane")).not.toHaveAttribute("tabindex");
    expect(next).toHaveFocus();
    expect(scroll).not.toHaveBeenCalled();
  });

  it("a step that only changes position (an earlier one disappeared) does not move the focus", () => {
    const { rerender } = renderKapi(<KapiWizard steps={idSteps(["a", "b", "c"])} defaultStepId="c" />);
    rerender(<KapiWizard steps={idSteps(["a", "c"])} defaultStepId="c" />);
    expect(document.body).toHaveFocus();
  });
});
