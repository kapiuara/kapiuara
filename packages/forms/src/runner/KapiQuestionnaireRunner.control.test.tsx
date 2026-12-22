import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  KAPI_QUESTIONNAIRE_COVER_STEP,
  KapiQuestionnaireRunner,
  KapiQuestionnaireSubmitError
} from "../index";
import type { KapiFormAnswers, KapiQuestionnaireError, KapiQuestionnaireRunnerProps } from "../index";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import { AREAS, REPEATED, WALK } from "./runner.fixtures";

const heading = (name: string) => screen.getByRole("heading", { level: 2, name });
const next = () => screen.getByRole("button", { name: "Siguiente" });
const previous = () => screen.getByRole("button", { name: "Anterior" });

/** Every answer of WALK is valid: two steps (Tus datos, Cierre) and the review. */
const VALID: KapiFormAnswers = {
  answers: { nombre: { text: "Ana" }, usa: { yesNo: false }, acepta: { accepted: true } }
};
/** The first step is fine, the second (the consent) is not. */
const HALF: KapiFormAnswers = { answers: { nombre: { text: "Ana" }, usa: { yesNo: false } } };

/** With «usa: sí» there are three steps: Tus datos, Detalle and Cierre. */
const THREE: KapiFormAnswers = {
  answers: { nombre: { text: "Ana" }, usa: { yesNo: true }, acepta: { accepted: true } }
};
/** The same, with the first step made invalid from outside. */
const THREE_WITHOUT_NAME: KapiFormAnswers = { answers: { usa: { yesNo: true }, acepta: { accepted: true } } };
const NOTHING: KapiFormAnswers = { answers: {} };

/** A promise the test settles by hand, to look at the runner while the request is in flight. */
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const walk = (props: Partial<KapiQuestionnaireRunnerProps> = {}) => (
  <KapiQuestionnaireRunner questionnaire={WALK} cover={false} onSubmit={() => {}} {...props} />
);

describe("KapiQuestionnaireRunner · step", () => {
  it("without step props it moves on its own, as in 0.1.0, and reports each move", async () => {
    const onStepChange = vi.fn();
    const { user } = renderKapi(walk({ defaultValue: VALID, onStepChange }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(onStepChange).not.toHaveBeenCalled();

    await user.click(next());
    expect(heading("Cierre")).toHaveFocus();
    expect(onStepChange).toHaveBeenLastCalledWith(1, {
      key: "cierre",
      sectionId: "cierre",
      elementId: null,
      questionId: null,
      reason: "navigation"
    });

    await user.click(previous());
    expect(heading("Tus datos")).toHaveFocus();
    expect(onStepChange).toHaveBeenLastCalledWith(0, expect.objectContaining({ key: "datos" }));
    expect(onStepChange).toHaveBeenCalledTimes(2);
  });

  it("`defaultStep` is where it starts, and it skips the cover", () => {
    renderKapi(walk({ cover: {}, defaultValue: VALID, defaultStep: 1 }));
    expect(heading("Cierre")).toBeInTheDocument();
    expect(screen.getByText("Paso 2 de 2")).toBeInTheDocument();
  });

  it("`step` decides the step: a click only asks, and the heading takes focus when the prop arrives", async () => {
    const onStepChange = vi.fn();
    const { user, rerender } = renderKapi(walk({ value: VALID, step: 0, onStepChange }));
    await user.click(next());
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenLastCalledWith(1, expect.objectContaining({ reason: "navigation" }));
    // The app did not change the prop: nothing moved.
    expect(heading("Tus datos")).toBeInTheDocument();

    rerender(walk({ value: VALID, step: 1, onStepChange }));
    expect(heading("Cierre")).toHaveFocus();
    // The browser's Back button: the app passes the previous step again.
    rerender(walk({ value: VALID, step: 0, onStepChange }));
    expect(heading("Tus datos")).toHaveFocus();
    expect(onStepChange).toHaveBeenCalledTimes(1);
  });

  it("a step beyond the first incomplete one is clamped to it, and the clamp is reported", () => {
    const onStepChange = vi.fn();
    renderKapi(walk({ value: HALF, step: 7, onStepChange }));
    expect(heading("Cierre")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 2, name: "Revisa tus respuestas" })
    ).not.toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenCalledWith(1, {
      key: "cierre",
      sectionId: "cierre",
      elementId: null,
      questionId: null,
      reason: "clamp"
    });
    // Clamping is not an attempt to go on: nothing is marked as wrong.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("with nothing answered, any later step is clamped to the first", () => {
    const onStepChange = vi.fn();
    renderKapi(walk({ step: 1, onStepChange }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledWith(0, expect.objectContaining({ key: "datos", reason: "clamp" }));
  });

  it("an uncontrolled `defaultStep` is clamped too", () => {
    renderKapi(walk({ defaultValue: HALF, defaultStep: 9 }));
    expect(heading("Cierre")).toBeInTheDocument();
  });

  it("the cover is step -1 and the review is the step after the last", async () => {
    const onStepChange = vi.fn();
    const props = { cover: {}, value: VALID, onStepChange };
    const { user, rerender } = renderKapi(walk({ ...props, step: KAPI_QUESTIONNAIRE_COVER_STEP }));
    expect(KAPI_QUESTIONNAIRE_COVER_STEP).toBe(-1);
    expect(heading("Encuesta de uso")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Continuar" }));
    expect(onStepChange).toHaveBeenLastCalledWith(0, expect.objectContaining({ key: "datos" }));

    rerender(walk({ ...props, step: 1 }));
    await user.click(screen.getByRole("button", { name: "Revisar respuestas" }));
    expect(onStepChange).toHaveBeenLastCalledWith(2, {
      key: "@review",
      sectionId: null,
      elementId: null,
      questionId: null,
      reason: "navigation"
    });
    rerender(walk({ ...props, step: 2 }));
    expect(heading("Revisa tus respuestas")).toHaveFocus();

    // Anything past the review is the review, and the number is corrected.
    onStepChange.mockClear();
    rerender(walk({ ...props, step: 40 }));
    expect(heading("Revisa tus respuestas")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ key: "@review", reason: "clamp" })
    );

    // Without a cover, -1 is the first step.
    onStepChange.mockClear();
    rerender(walk({ ...props, cover: false, step: -1 }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledWith(0, expect.objectContaining({ reason: "clamp" }));
  });

  it("without a review, the step after the last is the last", () => {
    const onStepChange = vi.fn();
    renderKapi(walk({ review: false, value: VALID, step: 2, onStepChange }));
    expect(heading("Cierre")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledWith(1, expect.objectContaining({ reason: "clamp" }));
  });

  it("a step that is not a number is the first", () => {
    renderKapi(walk({ value: VALID, step: Number("x") }));
    expect(heading("Tus datos")).toBeInTheDocument();
  });

  it("names each step with a key: section, question in question mode, and element when repeated", async () => {
    const onStepChange = vi.fn();
    const answers: KapiFormAnswers = {
      answers: {},
      repeated: { por_area: { ventas: { answers: { nota: { number: 4 } } } } }
    };
    const props = { questionnaire: REPEATED, lists: AREAS, cover: false as const, onSubmit: () => {} };
    const { user, unmount } = renderKapi(
      <KapiQuestionnaireRunner {...props} defaultValue={answers} onStepChange={onStepChange} />
    );
    await user.click(next());
    expect(onStepChange).toHaveBeenLastCalledWith(1, {
      key: "por_area@compras",
      sectionId: "por_area",
      elementId: "compras",
      questionId: null,
      reason: "navigation"
    });
    unmount();

    const { user: other } = renderKapi(
      <KapiQuestionnaireRunner
        {...props}
        mode="question"
        defaultValue={answers}
        onStepChange={onStepChange}
      />
    );
    await other.click(next());
    expect(onStepChange).toHaveBeenLastCalledWith(1, {
      key: "por_area.nota@compras",
      sectionId: "por_area",
      elementId: "compras",
      questionId: "nota",
      reason: "navigation"
    });
  });

  it("when the steps change under a controlled step, it stays on the same one and reports its new number", () => {
    const yes: KapiFormAnswers = {
      answers: { nombre: { text: "Ana" }, usa: { yesNo: true }, acepta: { accepted: true } }
    };
    const onStepChange = vi.fn();
    // With «usa: sí» there are three steps and Cierre is the third.
    const { rerender } = renderKapi(walk({ value: yes, step: 2, onStepChange }));
    expect(heading("Cierre")).toBeInTheDocument();
    expect(onStepChange).not.toHaveBeenCalled();

    rerender(walk({ value: VALID, step: 2, onStepChange }));
    expect(heading("Cierre")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenCalledWith(1, expect.objectContaining({ key: "cierre", reason: "shift" }));
  });
});

describe("KapiQuestionnaireRunner · step requested from outside", () => {
  const review = () => screen.queryByRole("heading", { level: 2, name: "Revisa tus respuestas" });

  it("a clamp the app has not applied is not asked again on a later render", async () => {
    const onStepChange = vi.fn();
    const onChange = vi.fn();
    const props = { step: 7, onStepChange, onChange };
    const { user, rerender } = renderKapi(walk({ ...props, value: HALF }));
    expect(heading("Cierre")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenLastCalledWith(1, expect.objectContaining({ reason: "clamp" }));

    // The person completes the step while the app still passes the old number.
    const consent = screen.getByRole("checkbox", { name: "Acepto" });
    await user.click(consent);
    const answered = onChange.mock.calls.at(-1)?.[0] as KapiFormAnswers;
    rerender(walk({ ...props, value: answered }));
    expect(heading("Cierre")).toBeInTheDocument();
    expect(review()).not.toBeInTheDocument();
    expect(consent).toHaveFocus();
    expect(onStepChange).toHaveBeenCalledTimes(1);

    // Once `step` really changes it is a request again, and so is the old number after that.
    rerender(walk({ ...props, value: answered, step: 0 }));
    expect(heading("Tus datos")).toHaveFocus();
    rerender(walk({ ...props, value: answered, step: 7 }));
    expect(heading("Revisa tus respuestas")).toHaveFocus();
    expect(onStepChange).toHaveBeenCalledTimes(2);
    expect(onStepChange).toHaveBeenLastCalledWith(
      2,
      expect.objectContaining({ key: "@review", reason: "clamp" })
    );
  });

  it("a draft that arrives after the first render is resumed at the step still asked", () => {
    const onStepChange = vi.fn();
    const { rerender } = renderKapi(walk({ value: NOTHING, step: 1, onStepChange }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenLastCalledWith(0, expect.objectContaining({ reason: "clamp" }));

    // The app kept `step` while it loaded the draft: the answers land and the step is reachable.
    rerender(walk({ value: VALID, step: 1, onStepChange }));
    expect(heading("Cierre")).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledTimes(1);
  });

  it("an app that already applied the clamp lost the step it asked for", () => {
    const onStepChange = vi.fn();
    const { rerender } = renderKapi(walk({ value: NOTHING, step: 1, onStepChange }));
    rerender(walk({ value: NOTHING, step: 0, onStepChange }));
    rerender(walk({ value: VALID, step: 0, onStepChange }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledTimes(1);
  });

  it("going back to the cover through `step` moves the focus to its heading", () => {
    const onStepChange = vi.fn();
    const props = { cover: {}, value: VALID, onStepChange };
    const { rerender } = renderKapi(walk({ ...props, step: 0 }));
    expect(heading("Tus datos")).toBeInTheDocument();
    rerender(walk({ ...props, step: KAPI_QUESTIONNAIRE_COVER_STEP }));
    expect(heading("Encuesta de uso")).toHaveFocus();
    expect(screen.getByRole("button", { name: "Continuar" })).toBeInTheDocument();
    expect(onStepChange).not.toHaveBeenCalled();
  });
});

describe("KapiQuestionnaireRunner · the buttons move one step", () => {
  it("«Anterior» and «Siguiente» move exactly one step when an earlier one became invalid, and the review shows why it goes back", async () => {
    const onStepChange = vi.fn();
    const props = { defaultStep: 2, onStepChange };
    const { user, rerender } = renderKapi(walk({ ...props, value: THREE }));
    expect(heading("Cierre")).toBeInTheDocument();
    // The name is emptied from outside while the person is two steps ahead.
    rerender(walk({ ...props, value: THREE_WITHOUT_NAME }));
    expect(heading("Cierre")).toBeInTheDocument();
    expect(onStepChange).not.toHaveBeenCalled();

    await user.click(previous());
    expect(heading("Detalle")).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onStepChange).toHaveBeenLastCalledWith(
      1,
      expect.objectContaining({ key: "detalle", reason: "navigation" })
    );

    await user.click(next());
    expect(heading("Cierre")).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onStepChange).toHaveBeenLastCalledWith(
      2,
      expect.objectContaining({ key: "cierre", reason: "navigation" })
    );
    expect(onStepChange).toHaveBeenCalledTimes(2);

    // The review needs every step right: it goes to the first one that is not, saying what is wrong.
    await user.click(screen.getByRole("button", { name: "Revisar respuestas" }));
    expect(heading("Tus datos")).toBeInTheDocument();
    const summary = screen.getByRole("alert");
    expect(summary).toHaveFocus();
    expect(within(summary).getByRole("link", { name: /¿Cómo te llamas\?/ })).toBeInTheDocument();
    expect(onStepChange).toHaveBeenLastCalledWith(
      0,
      expect.objectContaining({ key: "datos", reason: "errors" })
    );
  });

  it("with a controlled step, the step a button asked for is shown as asked", async () => {
    const onStepChange = vi.fn();
    const { user, rerender } = renderKapi(walk({ value: THREE, step: 2, onStepChange }));
    rerender(walk({ value: THREE_WITHOUT_NAME, step: 2, onStepChange }));
    await user.click(previous());
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenLastCalledWith(1, expect.objectContaining({ reason: "navigation" }));
    rerender(walk({ value: THREE_WITHOUT_NAME, step: 1, onStepChange }));
    expect(heading("Detalle")).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledTimes(1);

    // The same number asked from outside later (a link, the URL) is clamped as always.
    rerender(walk({ value: THREE_WITHOUT_NAME, step: 0, onStepChange }));
    rerender(walk({ value: THREE_WITHOUT_NAME, step: 1, onStepChange }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenLastCalledWith(0, expect.objectContaining({ reason: "clamp" }));
  });
});

describe("KapiQuestionnaireRunner · errors", () => {
  const NAME: KapiQuestionnaireError = {
    sectionId: "datos",
    questionId: "nombre",
    message: "Ese nombre ya respondió esta encuesta."
  };
  const CONSENT: KapiQuestionnaireError = {
    sectionId: "cierre",
    elementId: null,
    questionId: "acepta",
    message: "El consentimiento venció: acéptalo de nuevo."
  };

  it("without `errors`, the summary is the evaluator's and only after trying to go on, as in 0.1.0", async () => {
    const { user } = renderKapi(walk());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.click(next());
    const summary = screen.getByRole("alert");
    expect(summary).toHaveFocus();
    expect(within(summary).getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ })).toHaveAccessibleDescription(
      /Responde esta pregunta\./
    );
  });

  it("when they arrive it goes to the step of the first, shows each message on its field and in the focused summary", async () => {
    const onStepChange = vi.fn();
    const props = { defaultValue: VALID, defaultStep: 2, onStepChange };
    const { rerender, container, user } = renderKapi(walk(props));
    expect(heading("Revisa tus respuestas")).toBeInTheDocument();

    rerender(walk({ ...props, errors: [NAME, CONSENT] }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenLastCalledWith(
      0,
      expect.objectContaining({ key: "datos", reason: "errors" })
    );

    const summary = screen.getByRole("alert");
    expect(summary).toHaveFocus();
    expect(within(summary).getByText("Revisa estas respuestas antes de seguir")).toBeInTheDocument();
    // Only the errors of this step, announced once.
    expect(within(summary).getAllByRole("link")).toHaveLength(1);
    expect(within(summary).getByRole("link", { name: /¿Cómo te llamas\?/ })).toBeInTheDocument();
    expect(summary).toHaveTextContent("Ese nombre ya respondió esta encuesta.");
    expect(screen.getAllByRole("alert")).toHaveLength(1);

    const name = screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ });
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription(/Ese nombre ya respondió esta encuesta\./);
    expect(name).toHaveValue("Ana");
    expect(await axe(container)).toHaveNoViolations();

    // The other one waits on its own step, in the field and in the summary.
    await user.click(next());
    expect(heading("Cierre")).toHaveFocus();
    expect(screen.getByRole("alert")).toHaveTextContent("El consentimiento venció: acéptalo de nuevo.");
    const consent = screen.getByRole("group", { name: /Consentimiento/ });
    expect(within(consent).getByText("El consentimiento venció: acéptalo de nuevo.")).toBeInTheDocument();
    expect(within(consent).getByRole("checkbox", { name: "Acepto" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("on the same step it does not move, and the summary still takes focus", () => {
    const onStepChange = vi.fn();
    const { rerender } = renderKapi(walk({ defaultValue: VALID, onStepChange }));
    rerender(walk({ defaultValue: VALID, onStepChange, errors: [NAME] }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveFocus();
    expect(onStepChange).not.toHaveBeenCalled();
  });

  it("changing that answer removes its message and tells the app which ones are left", async () => {
    const onErrorsChange = vi.fn();
    const errors = [NAME, CONSENT];
    const { user } = renderKapi(walk({ defaultValue: VALID, errors, onErrorsChange }));
    const name = screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ });
    expect(name).toHaveAttribute("aria-invalid", "true");

    await user.type(name, "b");
    expect(name).not.toHaveAttribute("aria-invalid");
    expect(name).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("Ese nombre ya respondió esta encuesta.")).not.toBeInTheDocument();
    expect(onErrorsChange).toHaveBeenCalledTimes(1);
    expect(onErrorsChange).toHaveBeenCalledWith([CONSENT]);

    // The app never took it out of its list: it stays hidden, and the other one is still there.
    await user.type(name, "c");
    expect(onErrorsChange).toHaveBeenCalledTimes(1);
    await user.click(next());
    expect(screen.getByRole("alert")).toHaveTextContent("El consentimiento venció: acéptalo de nuevo.");
  });

  it("when the app takes the answered one out of its list, the person keeps the focus", async () => {
    const { user, rerender } = renderKapi(walk({ defaultValue: VALID, errors: [NAME, CONSENT] }));
    const name = screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ });
    await user.type(name, "b");
    rerender(walk({ defaultValue: VALID, errors: [CONSENT] }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(name).toHaveFocus();
  });

  it("the same errors after another submit count as new: they show again", async () => {
    const onSubmit = vi.fn();
    const props = { defaultValue: VALID, review: false, onSubmit };
    const { user, rerender } = renderKapi(walk({ ...props, errors: [NAME] }));
    await user.type(screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ }), "b");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.click(next());
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rerender(walk({ ...props, errors: [{ ...NAME }] }));
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveFocus();
    expect(screen.getByRole("alert")).toHaveTextContent("Ese nombre ya respondió esta encuesta.");
  });

  /** The person got a 422 on the name, fixed it, went to the review and pressed «Enviar». */
  const resubmit = async (onSubmit: () => Promise<void>, onStepChange: () => void) => {
    // The app maps its errors inline (a new array on every render) and never clears them.
    const props = { defaultValue: VALID, onSubmit, onStepChange };
    const result = renderKapi(walk({ ...props, errors: [{ ...NAME }] }));
    await result.user.type(screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ }), "b");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await result.user.click(next());
    await result.user.click(screen.getByRole("button", { name: "Revisar respuestas" }));
    expect(heading("Revisa tus respuestas")).toHaveFocus();
    await result.user.click(screen.getByRole("button", { name: "Enviar" }));
    return { ...result, again: () => result.rerender(walk({ ...props, errors: [{ ...NAME }] })) };
  };

  it("while a resubmit is in flight nothing moves, and a success brings nothing back", async () => {
    const sent = deferred<void>();
    const onSubmit = vi.fn(() => sent.promise);
    const onStepChange = vi.fn();
    const { again } = await resubmit(onSubmit, onStepChange);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    onStepChange.mockClear();

    // The parent re-renders while sending.
    again();
    again();
    expect(heading("Revisa tus respuestas")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("Ese nombre ya respondió esta encuesta.")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Enviar/ }));
    expect(onStepChange).not.toHaveBeenCalled();

    await act(async () => sent.resolve());
    expect(heading("Revisa tus respuestas")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onStepChange).not.toHaveBeenCalled();
  });

  it("the same 422 again after the resubmit answered goes back to the step and shows it", async () => {
    const sent = deferred<void>();
    const onStepChange = vi.fn();
    const { again } = await resubmit(() => sent.promise, onStepChange);
    onStepChange.mockClear();
    again();
    expect(onStepChange).not.toHaveBeenCalled();

    // The server answered, with the very same rejection.
    await act(async () => sent.resolve());
    again();
    expect(heading("Tus datos")).toBeInTheDocument();
    const summary = screen.getByRole("alert");
    expect(summary).toHaveFocus();
    expect(summary).toHaveTextContent("Ese nombre ya respondió esta encuesta.");
    expect(screen.getByRole("textbox", { name: /¿Cómo te llamas\?/ })).toHaveAttribute(
      "aria-invalid",
      "true"
    );
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenLastCalledWith(0, expect.objectContaining({ reason: "errors" }));
  });

  it("an entry that is not an error is ignored instead of throwing", () => {
    const onStepChange = vi.fn();
    const errors = [null, 3, "x", { sectionId: "datos" }, CONSENT] as unknown as KapiQuestionnaireError[];
    renderKapi(walk({ defaultValue: VALID, errors, onStepChange }));
    expect(heading("Cierre")).toBeInTheDocument();
    const summary = screen.getByRole("alert");
    expect(summary).toHaveFocus();
    expect(within(summary).getAllByRole("link")).toHaveLength(1);
    expect(summary).toHaveTextContent("El consentimiento venció: acéptalo de nuevo.");
    expect(onStepChange).toHaveBeenCalledTimes(1);
    expect(onStepChange).toHaveBeenLastCalledWith(1, expect.objectContaining({ reason: "errors" }));
  });

  it("an array written inline, new on every render, does not steal the focus again", async () => {
    const { user } = renderKapi(walk({ defaultValue: VALID, errors: [{ ...CONSENT }] }));
    expect(heading("Cierre")).toBeInTheDocument();
    await user.click(previous());
    expect(heading("Tus datos")).toHaveFocus();
  });

  it("errors of a hidden or unknown question are ignored without breaking anything", () => {
    const onStepChange = vi.fn();
    const errors: KapiQuestionnaireError[] = [
      // Hidden: «usa» is «no», so neither the question nor the section is shown.
      { sectionId: "datos", questionId: "frecuencia", message: "Oculta." },
      { sectionId: "detalle", questionId: "comentario", message: "Sección oculta." },
      { sectionId: "no_existe", questionId: "nada", message: "Desconocida." },
      { sectionId: "datos", elementId: "ventas", questionId: "nombre", message: "Elemento que no es." },
      CONSENT
    ];
    renderKapi(walk({ defaultValue: VALID, errors, onStepChange }));
    // It goes to the first one it can place.
    expect(heading("Cierre")).toBeInTheDocument();
    expect(onStepChange).toHaveBeenCalledWith(1, expect.objectContaining({ reason: "errors" }));
    const summary = screen.getByRole("alert");
    expect(within(summary).getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByText(/Oculta|Desconocida|Elemento que no es/)).not.toBeInTheDocument();
  });

  it("with only errors it cannot place, it stays where it was", () => {
    renderKapi(
      walk({ defaultValue: VALID, errors: [{ sectionId: "x", questionId: "y", message: "Desconocida." }] })
    );
    expect(heading("Tus datos")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("in a repeated section the error goes to its element", () => {
    const answers: KapiFormAnswers = {
      answers: {},
      repeated: {
        por_area: {
          ventas: { answers: { nota: { number: 4 } } },
          compras: { answers: { nota: { number: 2 } } }
        }
      }
    };
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={REPEATED}
        lists={AREAS}
        cover={false}
        defaultValue={answers}
        onSubmit={() => {}}
        errors={[
          { sectionId: "por_area", elementId: "compras", questionId: "nota", message: "Nota rechazada." }
        ]}
      />
    );
    expect(heading("Área Compras")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Nota rechazada.");
    expect(screen.getByRole("alert")).toHaveFocus();
  });
});

describe("KapiQuestionnaireRunner · submit failure text", () => {
  const send = async (props: Partial<KapiQuestionnaireRunnerProps>) => {
    const result = renderKapi(walk({ defaultValue: VALID, defaultStep: 2, ...props }));
    await result.user.click(screen.getByRole("button", { name: "Enviar" }));
    return result;
  };

  it("a rejection without its own message keeps the default text, as in 0.1.0", async () => {
    await send({ onSubmit: vi.fn().mockRejectedValue(new Error("ECONNRESET 10.0.0.3")) });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudieron enviar tus respuestas");
    expect(alert).toHaveTextContent("Tus respuestas no se perdieron. Vuelve a intentarlo en un momento.");
    expect(alert).not.toHaveTextContent("ECONNRESET");
  });

  it("a rejection with `KapiQuestionnaireSubmitError` shows its message", async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(new KapiQuestionnaireSubmitError("Sin red: no se envió nada, no se va a duplicar."));
    const { user } = await send({ onSubmit });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudieron enviar tus respuestas");
    expect(alert).toHaveTextContent("Sin red: no se envió nada, no se va a duplicar.");
    expect(alert).not.toHaveTextContent("Vuelve a intentarlo en un momento.");
    expect(screen.getByText("Ana")).toBeInTheDocument();

    // The next failure, without a message, goes back to the default text.
    onSubmit.mockRejectedValue(new Error("otra cosa"));
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByText(/Vuelve a intentarlo en un momento\./)).toBeInTheDocument();
  });

  it("an `onSubmit` that throws it right away shows it too", async () => {
    await send({
      onSubmit: () => {
        throw new KapiQuestionnaireSubmitError("El plazo cerró hace un minuto.");
      }
    });
    expect(screen.getByRole("alert")).toHaveTextContent("El plazo cerró hace un minuto.");
  });

  it("`submitError` shows what the app passes, also over a rejection, and on the last step without a review", async () => {
    const props = { defaultValue: VALID, defaultStep: 2 };
    const { rerender, unmount } = renderKapi(walk(props));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    rerender(walk({ ...props, submitError: <strong>Sin red, no se va a duplicar.</strong> }));
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("No se pudieron enviar tus respuestas");
    expect(within(alert).getByText("Sin red, no se va a duplicar.").tagName).toBe("STRONG");
    expect(alert).not.toHaveTextContent("Vuelve a intentarlo");
    rerender(walk(props));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    unmount();

    const onSubmit = vi.fn().mockRejectedValue(new KapiQuestionnaireSubmitError("Del rechazo."));
    const last = renderKapi(
      walk({ defaultValue: VALID, defaultStep: 1, review: false, onSubmit, submitError: "De la app." })
    );
    await last.user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const shown = await screen.findByRole("alert");
    expect(shown).toHaveTextContent("De la app.");
    expect(shown).not.toHaveTextContent("Del rechazo.");
  });

  it("an empty `submitError` shows no alert", () => {
    const props = { defaultValue: VALID, defaultStep: 2 };
    const { rerender, unmount } = renderKapi(walk({ ...props, submitError: "" }));
    expect(heading("Revisa tus respuestas")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    for (const empty of [false, null, undefined]) {
      rerender(walk({ ...props, submitError: empty }));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    }
    unmount();

    // Also on the last step, when it is the one that sends.
    renderKapi(walk({ defaultValue: VALID, defaultStep: 1, review: false, submitError: "" }));
    expect(heading("Cierre")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("on the last step, the error summary is the only alert: the failure notice waits", () => {
    const consent: KapiQuestionnaireError = {
      sectionId: "cierre",
      questionId: "acepta",
      message: "El consentimiento venció: acéptalo de nuevo."
    };
    const props = { defaultValue: VALID, defaultStep: 1, review: false, submitError: "De la app." };
    const { rerender } = renderKapi(walk(props));
    expect(screen.getByRole("alert")).toHaveTextContent("De la app.");

    rerender(walk({ ...props, errors: [consent] }));
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveFocus();
    expect(alerts[0]).toHaveTextContent("El consentimiento venció: acéptalo de nuevo.");
    expect(screen.queryByText("De la app.")).not.toBeInTheDocument();

    // Without the summary, the notice is back.
    rerender(walk({ ...props, errors: [] }));
    expect(screen.getByRole("alert")).toHaveTextContent("De la app.");
  });
});
