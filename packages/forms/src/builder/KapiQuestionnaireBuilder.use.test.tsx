// Lo que pidió el primer uso real del armador.
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { KapiFormQuestion, KapiQuestionnaire } from "../model";
import { EMPTY, questionOf } from "./builder.fixtures";
import { LONG, SMALL } from "./builderScreens.fixtures";
import { button, leaveField, setup, status } from "./builderTestKit";

const only = (...questions: KapiFormQuestion[]): KapiQuestionnaire => ({
  schemaVersion: 1,
  title: "T",
  sections: [{ id: "s", title: "S", questions }]
});
const field = (name: string) => screen.getByRole("textbox", { name });
const combo = (name: string) => screen.getByRole("combobox", { name });
const toggle = (name: string) => screen.getByRole("switch", { name });
const pick = async (user: ReturnType<typeof setup>["user"], label: string, option: string) => {
  await user.click(combo(label));
  await user.click(screen.getByRole("option", { name: option }));
};
const MATRIX: KapiFormQuestion = {
  id: "m",
  type: "matrix",
  title: "M",
  rows: [{ id: "r", label: "R" }],
  scale: { from: 1, to: 5 }
};

describe("builder: the index", () => {
  it("scrolls inside a plain box, so a long one can not squeeze its search box", () => {
    setup(LONG);
    const side = document.querySelector(".kapi-splitx-side > *")!;
    expect(side).toContainElement(screen.getByRole("searchbox", { name: "Buscar una pregunta" }));
    expect(side).toHaveClass("kapi-box");
  });
});

describe("builder: a list with a free name", () => {
  const lists = [{ name: "salas", label: "Salas" }];
  const REPEATED: KapiQuestionnaire = {
    ...only(),
    sections: [{ id: "s", title: "S", questions: [], repeatFor: { list: "salas" } }]
  };

  it("offers only the known ones unless the app asks for it", async () => {
    const { user } = setup(REPEATED, { lists });
    await user.click(button("Editar: Sección 1: S"));
    await user.click(combo("Lista"));
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Salas"]);
  });

  it("writes one next to the known ones, and goes back to a known one", async () => {
    const { user, value } = setup(REPEATED, { lists, allowCustomList: true });
    const list = () => value().sections[0]!.repeatFor?.list;
    await user.click(button("Editar: Sección 1: S"));
    await pick(user, "Lista", "Otra lista");
    expect(field("Nombre de la lista")).toHaveFocus();
    await user.type(field("Nombre de la lista"), "turnos_noche");
    expect(list()).toBe("turnos_noche");
    await pick(user, "Lista", "Salas");
    expect(list()).toBe("salas");
    expect(screen.queryByRole("textbox", { name: "Nombre de la lista" })).toBeNull();
  });

  it("writes a name that starts like a known one", async () => {
    const { user, value } = setup(REPEATED, { lists, allowCustomList: true });
    await user.click(button("Editar: Sección 1: S"));
    await pick(user, "Lista", "Otra lista");
    await user.type(field("Nombre de la lista"), "salas_noche");
    expect(field("Nombre de la lista")).toHaveValue("salas_noche");
    expect(value().sections[0]!.repeatFor?.list).toBe("salas_noche");
    // Leaving the field with exactly a known name chooses that one.
    await user.clear(field("Nombre de la lista"));
    await user.type(field("Nombre de la lista"), "salas");
    await user.tab();
    expect(screen.queryByRole("textbox", { name: "Nombre de la lista" })).toBeNull();
    expect(value().sections[0]!.repeatFor?.list).toBe("salas");
  });

  it("an unknown name shows in its field, and one that can not be saved says why there", async () => {
    const { user } = setup(
      { ...REPEATED, sections: [{ ...REPEATED.sections[0]!, repeatFor: { list: "turnos" } }] },
      { lists, allowCustomList: true }
    );
    await user.click(button("Editar: Sección 1: S"));
    expect(field("Nombre de la lista")).toHaveValue("turnos");
    await user.type(field("Nombre de la lista"), " Ñ");
    expect(field("Nombre de la lista")).toBeInvalid();
    expect(field("Nombre de la lista")).toHaveAccessibleDescription(/minúsculas/);
  });

  it("without known lists only the name is asked, and an error of the app takes the focus there", async () => {
    const { user, value, update } = setup(only(), { allowCustomList: true });
    await user.click(button("Editar: Sección 1: S"));
    await user.click(toggle("Repetir por cada elemento de una lista"));
    expect(screen.queryByRole("combobox", { name: "Lista" })).toBeNull();
    await user.type(field("Nombre de la lista"), "turnos");
    expect(value().sections[0]!.repeatFor).toEqual({ list: "turnos" });
    update({
      allowCustomList: true,
      errors: [{ sectionId: "s", field: "repeatFor", message: "No existe" }]
    });
    expect(field("Nombre de la lista")).toHaveFocus();
    expect(field("Nombre de la lista")).toHaveAccessibleDescription(/No existe$/);
  });
});

describe("builder: errors on a part of a field", () => {
  const RULE: KapiQuestionnaire = only(
    { id: "t", type: "short_text", title: "Texto" },
    {
      id: "q",
      type: "short_text",
      title: "Q",
      visibleIf: { combine: "all", conditions: [{ question: "t", operator: "contains", value: "a" }] }
    }
  );

  it.each([
    ["from", "Desde"],
    ["to", "Hasta"]
  ])("the %s of a matrix scale", (part, name) => {
    setup(only(MATRIX), { errors: [{ questionId: "m", field: "scale", part, message: "No va" }] });
    expect(combo(name)).toHaveFocus();
    expect(combo(name)).toBeInvalid();
    expect(combo(name)).toHaveAccessibleDescription(/^No va/);
    expect(screen.getAllByText("No va")).toHaveLength(1);
  });

  it("the whole scale of a matrix takes the focus too, and so does a part that is unknown", () => {
    const { update } = setup(only(MATRIX), {
      errors: [{ questionId: "m", field: "scale", message: "No va" }]
    });
    expect(screen.getByRole("radio", { name: "Una escala" })).toHaveFocus();
    update({ errors: [{ questionId: "m", field: "scale", part: "nada", message: "Tampoco" }] });
    expect(screen.getByText("Tampoco")).toBeInTheDocument();
  });

  it("the comparison and the value of a condition", async () => {
    const at = { questionId: "q", field: "visibleIf", index: 0 };
    const { user, update } = setup(RULE, { errors: [{ ...at, part: "operator", message: "No va" }] });
    expect(combo("Comparación")).toHaveFocus();
    expect(combo("Comparación")).toHaveAccessibleDescription(/^No va/);
    expect(combo("Pregunta")).not.toBeInvalid();
    leaveField();
    update({ errors: [{ ...at, part: "value", message: "Muy corto" }] });
    expect(field("Valor")).toHaveFocus();
    expect(field("Valor")).toHaveAccessibleDescription("Muy corto");
    await user.keyboard("b");
    expect(field("Valor")).not.toBeInvalid();
  });

  it("without a part it stays on the question of the condition", () => {
    setup(RULE, { errors: [{ questionId: "q", field: "visibleIf", index: 0, message: "No va" }] });
    expect(combo("Pregunta")).toHaveFocus();
    expect(combo("Pregunta")).toBeInvalid();
  });

  it("a value without a field shows on the question of its condition", () => {
    const answered = only(RULE.sections[0]!.questions[0]!, {
      ...RULE.sections[0]!.questions[1]!,
      visibleIf: { combine: "all", conditions: [{ question: "t", operator: "answered" }] }
    } as KapiFormQuestion);
    setup(answered, {
      errors: [{ questionId: "q", field: "visibleIf", index: 0, part: "value", message: "Sobra" }]
    });
    expect(combo("Pregunta")).toHaveFocus();
    expect(combo("Pregunta")).toHaveAccessibleDescription(/^Sobra/);
  });
});

describe("builder: the title of the questionnaire", () => {
  it("can be read-only, with the rest still editable", async () => {
    const { user, value } = setup(SMALL, { readOnlyTitle: true });
    expect(field("Título del cuestionario")).toHaveAttribute("readonly");
    await user.type(field("Presentación"), "Hola");
    expect(value()).toEqual({ ...SMALL, description: "Hola" });
  });

  it("hidden, its absence is not something to fix here", () => {
    setup({ ...SMALL, title: "" }, { hiddenProperties: ["questionnaire.title"] });
    expect(screen.queryByRole("textbox", { name: "Título del cuestionario" })).toBeNull();
    expect(screen.getByText("Nada por corregir")).toBeInTheDocument();
  });

  it("an error of a hidden title is still told and takes the focus", () => {
    setup(SMALL, {
      hiddenProperties: ["questionnaire.title"],
      errors: [{ field: "title", message: "Ya existe" }]
    });
    expect(document.activeElement).toHaveTextContent("Ya existe");
  });
});

describe("builder: the longest text", () => {
  it("keeps what is typed or pasted over the limit, says so in its field and counts it", async () => {
    const { user, value } = setup(only({ id: "q", type: "short_text", title: "" }), {
      maxLengths: { "question.title": 10 }
    });
    await user.click(button("1. Sin título"));
    await user.click(field("Pregunta"));
    await user.paste("12345678");
    expect(field("Pregunta")).toHaveAccessibleDescription("8 de 10 caracteres");
    expect(screen.getByText("Nada por corregir")).toBeInTheDocument();
    await user.paste("90123");
    expect(questionOf(value(), "q").title).toBe("1234567890123");
    expect(field("Pregunta")).toBeInvalid();
    expect(field("Pregunta")).toHaveAccessibleDescription("Tiene 13 caracteres y el máximo es 10.");
    expect(status()).toHaveTextContent("Tiene 13 caracteres y el máximo es 10.");
    expect(field("Pregunta")).toHaveFocus();
    expect(screen.getAllByText("1 por corregir").length).toBeGreaterThan(0);
    await user.keyboard("{Backspace}{Backspace}{Backspace}");
    expect(field("Pregunta")).not.toBeInvalid();
  });

  it("announces the text that was just passed, not another long one after it", async () => {
    const { user } = setup(
      only({ id: "q", type: "short_text", title: "abc" }, { id: "z", type: "short_text", title: "xxxxxxx" }),
      { maxLengths: { "question.title": 3 } }
    );
    await user.click(button("1. abc"));
    await user.type(field("Pregunta"), "d");
    expect(status()).toHaveTextContent("Tiene 4 caracteres y el máximo es 3.");
  });

  it("does not ask to shorten a text that has no field here", () => {
    setup(
      { ...only({ id: "q", type: "short_text", title: "Q", help: "xxx" }), title: "xxx" },
      {
        maxLengths: { "question.help": 2, "questionnaire.title": 2 },
        hiddenProperties: ["question.help"],
        readOnlyTitle: true
      }
    );
    expect(screen.getByText("Nada por corregir")).toBeInTheDocument();
  });

  it("has a limit for each kind of text", async () => {
    const question: KapiFormQuestion = {
      id: "q",
      type: "single_choice",
      title: "Q",
      help: "xxx",
      options: [
        { id: "a", label: "xxx", image: { src: "xxx", alt: "xxx" } },
        { id: "b", label: "B" }
      ],
      other: true,
      otherLabel: "xxx"
    };
    const { user } = setup(only(question), {
      maxLengths: {
        "question.help": 2,
        "question.otherLabel": 2,
        "option.label": 2,
        "option.imageSrc": 2,
        "option.imageAlt": 2
      }
    });
    await user.click(button("1. Q"));
    for (const name of [
      "Ayuda",
      "Opción 1",
      "Dirección de la imagen",
      "Qué se ve en la imagen",
      "Texto de «Otro»"
    ])
      expect(field(name), name).toHaveAccessibleDescription("Tiene 3 caracteres y el máximo es 2.");
    expect(field("Opción 2")).not.toBeInvalid();
    expect(within(screen.getByRole("tree", { name: "Índice" })).getAllByText("5").length).toBeGreaterThan(0);
  });

  it("covers sections, matrices, conditions and the questionnaire", async () => {
    const long = "xxx";
    const questionnaire: KapiQuestionnaire = {
      schemaVersion: 1,
      title: long,
      description: long,
      sections: [
        {
          id: "s",
          title: long,
          description: long,
          repeatFor: { list: "l", allowNotApplicable: true, notApplicableLabel: long },
          questions: [
            {
              ...MATRIX,
              rows: [{ id: "r", label: long }],
              scale: { from: 1, to: 5, toLabel: long }
            } as never,
            { id: "c", type: "consent", title: "C", statement: long },
            { id: "t", type: "short_text", title: "T" },
            {
              id: "z",
              type: "short_text",
              title: "Z",
              visibleIf: { combine: "all", conditions: [{ question: "t", operator: "is", value: long }] }
            }
          ]
        }
      ]
    };
    const { user } = setup(questionnaire, {
      lists: [{ name: "l", label: "L" }],
      maxLengths: {
        "questionnaire.title": 2,
        "questionnaire.description": 2,
        "section.title": 2,
        "section.description": 2,
        "section.notApplicableLabel": 2,
        "row.label": 2,
        "question.scaleLabel": 2,
        "question.statement": 2,
        "condition.value": 2
      }
    });
    const told = (...names: string[]) => {
      for (const name of names)
        expect(field(name), name).toHaveAccessibleDescription("Tiene 3 caracteres y el máximo es 2.");
    };
    told("Título del cuestionario", "Presentación");
    await user.click(button("Editar: Sección 1: xxx"));
    told("Título de la sección", "Texto de la sección", "Texto para saltearlo");
    await user.click(button("1. M"));
    told("Fila 1", "Texto del valor más alto");
    await user.click(button("2. C"));
    told("Lo que se acepta");
    await user.click(button("4. Z"));
    told("Valor");
  });

  it("counts characters as the package does, and says when the long one is another language", async () => {
    const { user } = setup(only({ id: "q", type: "short_text", title: { es: "👍👍", en: "Long" } }), {
      maxLengths: { "question.title": 2 },
      locales: [
        { id: "es", label: "Español" },
        { id: "en", label: "Inglés" }
      ]
    });
    await user.click(button(/^1\. /));
    expect(field("Pregunta")).toHaveAccessibleDescription(/Inglés: tiene 4 caracteres y el máximo es 2\.$/);
  });

  it("an error of the app in the same place is the one that shows, once", async () => {
    setup(only({ id: "q", type: "short_text", title: "Largo" }), {
      maxLengths: { "question.title": 2 },
      errors: [{ questionId: "q", field: "title", message: "Del servidor" }]
    });
    expect(field("Pregunta")).toHaveAccessibleDescription("Del servidor");
    expect(button("1. Largo").closest("[role=listitem]")).toHaveTextContent("1 por corregir");
  });
});

describe("builder: the preview and the texts", () => {
  it("can skip the cover", async () => {
    const { user, update } = setup(SMALL);
    await user.click(button("Vista previa"));
    expect(button("Comenzar")).toBeInTheDocument();
    await user.click(button("Volver a editar"));
    update({ preview: { cover: false } });
    await user.click(button("Vista previa"));
    expect(screen.queryByRole("button", { name: "Comenzar" })).toBeNull();
    expect(screen.getByRole("radio", { name: "Diario" })).toBeInTheDocument();
  });

  it("changes one name of a table and keeps the others", async () => {
    const { user } = setup(EMPTY, {
      labels: { types: { date: { name: "Día" } }, operators: { is: "es igual a" } }
    });
    await user.click(button("Agregar sección"));
    await user.click(button("Agregar pregunta: Sin título"));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("button", { name: /^Día/ })).toHaveTextContent("Un día del calendario.");
    expect(within(dialog).getByRole("button", { name: /^Número/ })).toBeInTheDocument();
  });
});
