import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KapiQuestionnaireRunner } from "../index";
import type {
  KapiFormAnswers,
  KapiFormLists,
  KapiQuestionRender,
  KapiQuestionnaire,
  KapiQuestionnaireRunnerProps
} from "../index";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import {
  HOSTILE_COURSES,
  SAFE_COURSES,
  everyQuestion,
  everyTypePlain,
  everyTypeRepeated
} from "./walkthrough.fixtures";

const next = () => screen.getByRole("button", { name: /Siguiente|Revisar respuestas/ });
const lastCall = <T,>(spy: { mock: { calls: T[][] } }): T => spy.mock.calls.at(-1)?.[0] as T;
const upload = async (file: File) => ({ id: "f1", name: file.name, size: file.size });

/** The DOM id the runner gives each question, per element, as `renderQuestion` reports it. */
const captureIds = () => {
  const ids = new Map<string, Map<string, string>>();
  const renderQuestion: KapiQuestionRender = (context) => {
    const element = context.element?.id ?? "";
    const perElement = ids.get(element) ?? new Map<string, string>();
    perElement.set(context.question.id, context.id);
    ids.set(element, perElement);
    return undefined;
  };
  return { ids, renderQuestion };
};

/** Every id an ARIA relation or a `<label for>` points to, with the element that points. */
const idReferences = (root: Element): { from: Element; attribute: string; id: string }[] =>
  ["aria-labelledby", "aria-describedby", "for"].flatMap((attribute) =>
    Array.from(root.querySelectorAll(`[${attribute}]`)).flatMap((from) =>
      (from.getAttribute(attribute) ?? "")
        .split(/\s+/)
        .filter((id) => id !== "")
        .map((id) => ({ from, attribute, id }))
    )
  );

/** The types that carry title and help on the element with the question's id. */
const NAMED_BY_ID = [
  "short",
  "long",
  "number",
  "date",
  "yesno",
  "single",
  "dropdown",
  "multi",
  "scale",
  "matrix",
  "ranking",
  "sum",
  "file"
];

const expectStepIsWellFormed = (container: HTMLElement, ids: Map<string, string>) => {
  expect(ids.size).toBe(everyQuestion().length);
  for (const [questionId, id] of ids) {
    expect(id, questionId).toMatch(/^\S+$/);
    expect(id, questionId).toMatch(/^[A-Za-z0-9_-]+$/);
    const field = document.getElementById(id);
    expect(field, questionId).not.toBeNull();
    if (NAMED_BY_ID.includes(questionId)) {
      expect(field).toHaveAccessibleName(expect.stringContaining(`T ${questionId}`));
      expect(field).toHaveAccessibleDescription(expect.stringContaining(`H ${questionId}`));
    }
  }
  // A consent is a group with the title and the help, around a checkbox described by the statement.
  const consent = screen.getByRole("group", { name: /T consent/ });
  expect(consent).toHaveAccessibleDescription(expect.stringContaining("H consent"));
  const accept = within(consent).getByRole("checkbox", { name: "Acepto" });
  expect(accept.id).toBe(ids.get("consent"));
  expect(accept).toHaveAccessibleDescription(expect.stringContaining("Lo que se acepta."));
  expect(document.getElementById(ids.get("info") ?? "")).toHaveTextContent("T info");

  // No id has whitespace, none repeats, and every relation points to something that exists.
  const all = Array.from(container.querySelectorAll("[id]")).map((element) => element.id);
  for (const id of all) expect(id).toMatch(/^\S+$/);
  expect(new Set(all).size).toBe(all.length);
  for (const reference of idReferences(container)) {
    expect(
      document.getElementById(reference.id),
      `${reference.attribute}="${reference.from.getAttribute(reference.attribute)}"`
    ).not.toBeNull();
  }
};

describe("KapiQuestionnaireRunner · DOM ids in a repeated section (S1)", () => {
  it("with a plain element id every question type has its name and its description, as in 0.2.0", () => {
    const { ids, renderQuestion } = captureIds();
    const { container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypeRepeated()}
        lists={SAFE_COURSES}
        cover={false}
        onSubmit={() => {}}
        onUpload={upload}
        renderQuestion={renderQuestion}
      />
    );
    expectStepIsWellFormed(container, ids.get("c1") ?? new Map());
  });

  it("with element ids that an id cannot carry, every type keeps its name and description, and no id repeats across elements", async () => {
    const { ids, renderQuestion } = captureIds();
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypeRepeated()}
        lists={HOSTILE_COURSES}
        cover={false}
        onSubmit={() => {}}
        onUpload={upload}
        renderQuestion={renderQuestion}
      />
    );
    const courses = HOSTILE_COURSES.cursos ?? [];
    for (const [index, course] of courses.entries()) {
      expect(screen.getByRole("heading", { level: 2, name: `Curso ${course.label}` })).toBeInTheDocument();
      expectStepIsWellFormed(container, ids.get(course.id) ?? new Map());
      if (index === 0) expect(await axe(container)).toHaveNoViolations();
      if (index < courses.length - 1) await user.click(next());
    }
    // `C 1`, `C_1` and `C-1` differ only in what an id cannot carry: their fields are still apart.
    const everyId = Array.from(ids.values()).flatMap((perElement) => Array.from(perElement.values()));
    expect(everyId).toHaveLength(courses.length * everyQuestion().length);
    expect(new Set(everyId).size).toBe(everyId.length);
  });

  it("the scale of an element with a space in its id is a named, described radiogroup", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypeRepeated()}
        lists={{ cursos: [{ id: "C 1", label: "Uno" }] }}
        cover={false}
        onSubmit={() => {}}
      />
    );
    const scale = screen.getByRole("radiogroup", { name: /T scale/ });
    expect(scale).toHaveAccessibleDescription(expect.stringContaining("H scale"));
    expect(scale.id).not.toMatch(/\s/);
  });

  it("the error summary link of such an element focuses its field", async () => {
    const lists: KapiFormLists = { cursos: [{ id: 'C 1/"ñ"', label: "Uno" }] };
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypeRepeated(["short", "scale"])}
        lists={lists}
        cover={false}
        onSubmit={() => {}}
      />
    );
    await user.click(next());
    const summary = screen.getByRole("alert");
    expect(summary).toHaveFocus();
    await user.click(within(summary).getByRole("link", { name: /T short/ }));
    expect(screen.getByRole("textbox", { name: /T short/ })).toHaveFocus();
    const link = within(summary).getByRole("link", { name: /T scale/ });
    const target = decodeURIComponent(link.getAttribute("href") ?? "").replace(/^#/, "");
    expect(target).toBe(screen.getByRole("radiogroup", { name: /T scale/ }).id);
  });

  it("the answers still use the element id as it came", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypeRepeated()}
        lists={{ cursos: [{ id: "C 1", label: "Uno" }] }}
        cover={false}
        onChange={onChange}
        onSubmit={() => {}}
      />
    );
    await user.click(screen.getByRole("radio", { name: "Sí" }));
    expect(lastCall<KapiFormAnswers>(onChange)).toEqual({
      answers: {},
      repeated: { por_curso: { "C 1": { answers: { yesno: { yesNo: true } } } } }
    });
  });

  it("outside a repeated section the id is the same as in 0.2.0: the runner's prefix and the question id", () => {
    const { ids, renderQuestion } = captureIds();
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        onSubmit={() => {}}
        renderQuestion={renderQuestion}
      />
    );
    expect(ids.get("")?.get("short")).toMatch(/-short$/);
    expect(screen.getByRole("textbox", { name: /T short/ }).id).toBe(ids.get("")?.get("short"));
  });
});

/** Every type answered, as a draft would bring it. */
const ANSWERED: KapiFormAnswers = {
  answers: {
    short: { text: "hola" },
    long: { text: "hola" },
    number: { number: 3 },
    date: { date: "2026-03-03" },
    yesno: { yesNo: true },
    single: { option: "a" },
    dropdown: { option: "b" },
    multi: { options: ["a"] },
    scale: { number: 4 },
    matrix: { rows: { r1: { option: "a" } } },
    ranking: { order: ["b", "a"] },
    sum: { amounts: { a: 10 } },
    consent: { accepted: true }
  }
};

/** The types that cannot go back to «unanswered» with their own control. */
const CLEARABLE = ["yesno", "single", "dropdown", "scale", "matrix", "ranking"];
const clearButton = (questionId: string) =>
  screen.queryByRole("button", { name: new RegExp(`^Borrar mi respuesta.*T ${questionId}$`) });

describe("KapiQuestionnaireRunner · clearing an optional answer (S2)", () => {
  it.each(CLEARABLE)(
    "an answered optional %s goes back to unanswered, and the focus stays in the question",
    async (questionId) => {
      const onChange = vi.fn();
      const { ids, renderQuestion } = captureIds();
      const { user } = renderKapi(
        <KapiQuestionnaireRunner
          questionnaire={everyTypePlain()}
          cover={false}
          defaultValue={ANSWERED}
          onChange={onChange}
          onSubmit={() => {}}
          renderQuestion={renderQuestion}
        />
      );
      const button = clearButton(questionId);
      expect(button).not.toBeNull();
      // What is seen is the same short text on every question; the name says which one it clears.
      expect(button).toHaveTextContent(/^Borrar mi respuesta/);
      await user.click(button as HTMLElement);

      const { [questionId]: _cleared, ...rest } = ANSWERED.answers ?? {};
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(lastCall<KapiFormAnswers>(onChange)).toEqual({ answers: rest });
      expect(Object.keys(lastCall<KapiFormAnswers>(onChange).answers ?? {})).not.toContain(questionId);
      // Unanswered, it is not offered any more, and the other questions keep theirs.
      expect(clearButton(questionId)).toBeNull();
      for (const other of CLEARABLE.filter((id) => id !== questionId)) {
        expect(clearButton(other)).not.toBeNull();
      }
      // The focus did not fall to the page: it is on the question's own control.
      const field = document.getElementById(ids.get("")?.get(questionId) ?? "");
      expect(document.activeElement).not.toBe(document.body);
      expect(field?.contains(document.activeElement)).toBe(true);
    }
  );

  it("the cleared control shows nothing chosen", async () => {
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        defaultValue={ANSWERED}
        onSubmit={() => {}}
      />
    );
    const yesNo = screen.getByRole("radiogroup", { name: /T yesno/ });
    expect(within(yesNo).getByRole("radio", { name: "Sí" })).toBeChecked();
    await user.click(clearButton("yesno") as HTMLElement);
    expect(within(yesNo).getByRole("radio", { name: "Sí" })).not.toBeChecked();
    expect(within(yesNo).getByRole("radio", { name: "No" })).not.toBeChecked();

    const scale = screen.getByRole("radiogroup", { name: /T scale/ });
    await user.click(clearButton("scale") as HTMLElement);
    expect(within(scale).queryByRole("radio", { checked: true })).toBeNull();
  });

  it("is offered only on the types that cannot be emptied with their own control", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        defaultValue={ANSWERED}
        onSubmit={() => {}}
        onUpload={upload}
      />
    );
    const offered = screen.getAllByRole("button", { name: /^Borrar mi respuesta/ });
    expect(offered).toHaveLength(CLEARABLE.length);
    for (const questionId of ["short", "long", "number", "date", "multi", "sum", "file", "consent"]) {
      expect(clearButton(questionId)).toBeNull();
    }
  });

  it("an unanswered question does not offer it", () => {
    renderKapi(
      <KapiQuestionnaireRunner questionnaire={everyTypePlain()} cover={false} onSubmit={() => {}} />
    );
    expect(screen.queryByRole("button", { name: /Borrar mi respuesta/ })).toBeNull();
  });

  it("a required question does not offer it", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain(CLEARABLE)}
        cover={false}
        defaultValue={ANSWERED}
        onSubmit={() => {}}
      />
    );
    expect(screen.queryByRole("button", { name: /Borrar mi respuesta/ })).toBeNull();
  });

  it("the text comes from `labels.clearAnswer`, and the name still says which question", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        defaultValue={ANSWERED}
        labels={{ clearAnswer: "Quitar" }}
        onSubmit={() => {}}
      />
    );
    expect(screen.queryByRole("button", { name: /Borrar mi respuesta/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Quitar.*T yesno$/ })).toHaveTextContent(/^Quitar/);
  });

  it("while the runner is busy it cannot be used", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        defaultValue={ANSWERED}
        submitting
        onSubmit={() => {}}
      />
    );
    expect(clearButton("yesno")).toBeDisabled();
  });

  it("in a repeated section it clears the answer of that element only", async () => {
    const onChange = vi.fn();
    const value: KapiFormAnswers = {
      answers: {},
      repeated: {
        por_curso: {
          "C 1": { answers: { scale: { number: 2 }, yesno: { yesNo: false } } },
          "C 2": { answers: { scale: { number: 5 } } }
        }
      }
    };
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypeRepeated()}
        lists={{
          cursos: [
            { id: "C 1", label: "Uno" },
            { id: "C 2", label: "Dos" }
          ]
        }}
        cover={false}
        defaultValue={value}
        onChange={onChange}
        onSubmit={() => {}}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
    await user.click(clearButton("scale") as HTMLElement);
    expect(lastCall<KapiFormAnswers>(onChange)).toEqual({
      answers: {},
      repeated: {
        por_curso: {
          "C 1": { answers: { yesno: { yesNo: false } } },
          "C 2": { answers: { scale: { number: 5 } } }
        }
      }
    });
  });

  it("the dropdown can also be emptied from the field itself", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        defaultValue={{ answers: { dropdown: { option: "b" } } }}
        onChange={onChange}
        onSubmit={() => {}}
      />
    );
    const combobox = screen.getByRole("combobox", { name: /T dropdown/ });
    combobox.focus();
    await user.keyboard("{Backspace}");
    expect(lastCall<KapiFormAnswers>(onChange)).toEqual({ answers: {} });
  });
});

/** Answers the evaluator rejects, one per error the consumer names. */
const TYPED_ERRORS: KapiQuestionnaire = {
  schemaVersion: 1,
  id: "errores",
  title: "Errores",
  sections: [
    {
      id: "s1",
      title: "Errores",
      questions: [
        { id: "numero", type: "number", title: "Número" },
        { id: "fecha", type: "date", title: "Fecha" },
        { id: "rango", type: "number", title: "Rango", min: 1, max: 5 },
        {
          id: "opcion",
          type: "single_choice",
          title: "Opción",
          options: [{ id: "a", label: "A" }]
        },
        {
          id: "filas",
          type: "matrix",
          title: "Filas",
          required: true,
          rows: [
            { id: "r1", label: "Fila uno" },
            { id: "r2", label: "Fila dos" }
          ],
          options: [{ id: "a", label: "A" }]
        },
        {
          id: "orden",
          type: "ranking",
          title: "Orden",
          required: true,
          options: [
            { id: "a", label: "A" },
            { id: "b", label: "B" }
          ]
        },
        { id: "texto", type: "short_text", title: "Texto", required: true }
      ]
    }
  ]
};

const REJECTED_ANSWERS = {
  answers: {
    numero: { text: "doce" },
    fecha: { date: "ayer" },
    rango: { number: 9 },
    opcion: { option: "zzz" },
    filas: { rows: { r1: { option: "a" } } },
    orden: { order: ["a"] }
  }
} as KapiFormAnswers;

const summaryMessages = async (labels: KapiQuestionnaireRunnerProps["labels"]) => {
  const { user } = renderKapi(
    <KapiQuestionnaireRunner
      questionnaire={TYPED_ERRORS}
      cover={false}
      defaultValue={REJECTED_ANSWERS}
      labels={labels}
      onSubmit={() => {}}
    />
  );
  await user.click(next());
  return within(screen.getByRole("alert"))
    .getAllByRole("listitem")
    .map((item) => item.textContent);
};

describe("KapiQuestionnaireRunner · error texts by question type (S3)", () => {
  it("the error labels receive the question last, so the text can depend on its type", async () => {
    const messages = await summaryMessages({
      errorFormat: (question) =>
        question.type === "date" ? "Escribe una fecha válida" : "Escribe un número",
      errorRange: (min, max, question) => `${question.id}: entre ${min} y ${max}`,
      errorOption: (question) => `Elige una opción de «${question.id}»`,
      errorIncomplete: (question) =>
        question.type === "ranking" ? "Ordena todas las opciones" : "Responde todas las filas",
      errorRequired: (question) => `Falta «${question.id}»`
    });
    expect(messages).toEqual([
      expect.stringContaining("Escribe un número"),
      expect.stringContaining("Escribe una fecha válida"),
      expect.stringContaining("rango: entre 1 y 5"),
      expect.stringContaining("Elige una opción de «opcion»"),
      expect.stringContaining("Responde todas las filas"),
      expect.stringContaining("Ordena todas las opciones"),
      expect.stringContaining("Falta «texto»")
    ]);
  });

  it("without overrides, and with the overrides of 0.2.0, the texts are the same as before", async () => {
    const defaults = await summaryMessages(undefined);
    expect(defaults).toEqual([
      expect.stringContaining("Revisa esta respuesta: no tiene la forma esperada."),
      expect.stringContaining("Revisa esta respuesta: no tiene la forma esperada."),
      expect.stringContaining("Elige un valor entre 1 y 5."),
      expect.stringContaining("Elige una de las opciones."),
      expect.stringContaining("Completa todo lo que pide esta pregunta."),
      expect.stringContaining("Completa todo lo que pide esta pregunta."),
      expect.stringContaining("Responde esta pregunta.")
    ]);
  });

  it("a plain text and a function with fewer parameters still work", async () => {
    const messages = await summaryMessages({
      errorFormat: "Formato",
      errorRange: (min, max) => `De ${min} a ${max}`,
      errorIncomplete: "Incompleta"
    });
    expect(messages.slice(0, 3)).toEqual([
      expect.stringContaining("Formato"),
      expect.stringContaining("Formato"),
      expect.stringContaining("De 1 a 5")
    ]);
    expect(messages[4]).toContain("Incompleta");
  });
});

describe("KapiQuestionnaireRunner · the question title leads (S4)", () => {
  it("every question title is drawn larger than the text of its control, and names the control as before", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        onSubmit={() => {}}
        onUpload={upload}
      />
    );
    for (const question of everyQuestion().filter((q) => q.type !== "info")) {
      const title = screen.getByText(new RegExp(`^\\d+\\. T ${question.id}$`));
      // The title is the label or the legend itself, not a styled span inside it: it is the
      // control's name, and its size is the field's (`labelSize`), which also scales gap and help.
      expect(title.matches("label, legend"), question.id).toBe(true);
      expect(title.querySelector(".kapi-text"), question.id).toBeNull();
      expect(
        title.parentElement?.matches(".kapi-field--label-xl, .kapi-fieldset--label-xl"),
        question.id
      ).toBe(true);
    }
    expect(screen.getByRole("textbox", { name: "1. T short" })).toBeInTheDocument();
    // The help is a line of that same field, so it follows the title's step.
    expect(screen.getByText("H short").parentElement).toHaveClass("kapi-field--label-xl");
  });

  it("the review does not change: its rows keep their size", async () => {
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        defaultValue={ANSWERED}
        onSubmit={() => {}}
      />
    );
    await user.click(next());
    expect(screen.getByRole("heading", { level: 2, name: "Revisa tus respuestas" })).toBeInTheDocument();
    expect(screen.getByText("1. T short")).not.toHaveClass("kapi-text--xl");
    expect(document.querySelector("[class*='--label-xl']")).toBeNull();
  });
});

describe("KapiQuestionnaireRunner · questionSurface (S5)", () => {
  const cardOf = (element: Element | null) => element?.closest(".kapi-card") ?? null;

  it("by default no question is drawn in a card, as in 0.2.0", () => {
    const { container } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={everyTypePlain()} cover={false} onSubmit={() => {}} />
    );
    expect(container.querySelector(".kapi-card")).toBeNull();
  });

  it('with "card" each question has its own card; the info block, the summary and the buttons stay outside', async () => {
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain(["short"])}
        cover={false}
        defaultValue={{ answers: { yesno: { yesNo: true } } }}
        questionSurface="card"
        onSubmit={() => {}}
        onUpload={upload}
      />
    );
    const answerable = everyQuestion().filter((question) => question.type !== "info");
    const cards = answerable.map((question) =>
      cardOf(screen.getByText(new RegExp(`^\\d+\\. T ${question.id}$`)))
    );
    for (const card of cards) expect(card).not.toBeNull();
    expect(new Set(cards).size).toBe(answerable.length);
    expect(container.querySelectorAll(".kapi-card")).toHaveLength(answerable.length);
    // Nothing nested, and its help and its clear button travel with the question.
    for (const card of cards) expect(card?.querySelector(".kapi-card")).toBeNull();
    expect(cardOf(screen.getByText("H scale"))).toBe(cards[answerable.findIndex((q) => q.id === "scale")]);
    expect(cardOf(clearButton("yesno"))).toBe(cards[answerable.findIndex((q) => q.id === "yesno")]);

    expect(cardOf(screen.getByText("T info"))).toBeNull();
    expect(cardOf(screen.getByRole("heading", { level: 2, name: "Única" }))).toBeNull();
    expect(cardOf(next())).toBeNull();

    await user.click(next());
    const summary = screen.getByRole("alert");
    expect(cardOf(summary)).toBeNull();
    // The error is inside the card of its question, and the link still reaches the field.
    const short = screen.getByRole("textbox", { name: /T short/ });
    expect(short).toHaveAccessibleDescription(/Responde esta pregunta\./);
    await user.click(within(summary).getByRole("link", { name: /T short/ }));
    expect(short).toHaveFocus();

    // A card is a plain box: no extra landmark and no heading between the step's h2 and the fields.
    expect(container.querySelectorAll("section, article, [role='region']")).toHaveLength(0);
    expect(screen.getAllByRole("heading").filter((heading) => !summary.contains(heading))).toHaveLength(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('"card" in question mode draws the one question of the step in its card', () => {
    const { container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        mode="question"
        questionSurface="card"
        onSubmit={() => {}}
      />
    );
    expect(container.querySelectorAll(".kapi-card")).toHaveLength(1);
    expect(cardOf(screen.getByRole("textbox", { name: /T short/ }))).not.toBeNull();
  });

  it("a question drawn by the app with `renderQuestion` gets the card too", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        questionSurface="card"
        renderQuestion={(context) =>
          context.question.id === "short" ? <p id={context.id}>A medida</p> : undefined
        }
        onSubmit={() => {}}
      />
    );
    expect(cardOf(screen.getByText("A medida"))).not.toBeNull();
  });
});

describe("KapiQuestionnaireRunner · where there is no scrollIntoView (S6)", () => {
  const original = Object.getOwnPropertyDescriptor(Element.prototype, "scrollIntoView");
  afterEach(() => {
    if (original !== undefined) Object.defineProperty(Element.prototype, "scrollIntoView", original);
  });

  it("changing step does not throw, and the heading still takes the focus", async () => {
    // jsdom does not implement it: this is what a consumer's test suite runs on, without our polyfill.
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    expect("scrollIntoView" in document.createElement("h2")).toBe(false);
    const failures: unknown[] = [];
    const onError = (event: ErrorEvent) => failures.push(event.error);
    window.addEventListener("error", onError);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { user } = renderKapi(
        <KapiQuestionnaireRunner questionnaire={everyTypePlain()} onSubmit={() => {}} />
      );
      await user.click(screen.getByRole("button", { name: "Comenzar" }));
      expect(screen.getByRole("heading", { level: 2, name: "Única" })).toHaveFocus();
      expect(failures).toEqual([]);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("error", onError);
      spy.mockRestore();
    }
  });

  it("where it exists, it is still called on the heading of the new step", async () => {
    const scroll = vi.fn();
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      writable: true,
      value: scroll
    });
    const { user } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={everyTypePlain()} onSubmit={() => {}} />
    );
    await user.click(screen.getByRole("button", { name: "Comenzar" }));
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(screen.getByRole("heading", { level: 2, name: "Única" }));
  });
});
