import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { evaluateQuestionnaire } from "../evaluateLogic";
import { RICH, outline, questionOf } from "./builder.fixtures";
import { LONG, SMALL } from "./builderScreens.fixtures";
import { button, menuAction, setup, status } from "./builderTestKit";

const title = () => screen.getByRole("textbox", { name: "Pregunta" });

describe("builder: undo and redo", () => {
  it("undoes and redoes with the buttons, says so and follows the change", async () => {
    const { user, value } = setup(SMALL);
    expect(button("Deshacer")).toBeDisabled();
    await user.click(button("Bajar: 1. Uso"));
    await user.click(button("Deshacer"));
    expect(value()).toEqual(SMALL);
    expect(status()).toHaveTextContent("Se deshizo el último cambio.");
    expect(button("1. Uso")).toHaveFocus();
    await user.click(button("Rehacer"));
    expect(outline(value())[0]).toBe("uno: motivo uso nombre");
  });

  it("the typing in one field is one step, also with the shortcut inside that field", async () => {
    const { user, value } = setup(SMALL);
    await user.click(button("1. Uso"));
    await user.type(title(), " diario");
    await user.keyboard("{Control>}z{/Control}");
    expect(questionOf(value(), "uso").title).toBe("Uso");
    expect(title()).toHaveFocus();
    await user.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
    expect(questionOf(value(), "uso").title).toBe("Uso diario");
  });

  it("leaves the shortcut to a field with typing that is not an edit", async () => {
    const { user, value } = setup(SMALL);
    await user.click(button("Bajar: 1. Uso"));
    await user.click(button("Agregar pregunta: Primera"));
    const search = screen.getByRole("searchbox");
    await user.type(search, "fe");
    const event = new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true });
    act(() => void search.dispatchEvent(event));
    expect(event.defaultPrevented).toBe(false);
    expect(outline(value())[0]).toBe("uno: motivo uso nombre");
  });

  it("undoing a removal from its place brings back the question and its conditions", async () => {
    const { user, value } = setup(SMALL);
    await menuAction(user, "Más: 1. Uso", "Quitar");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Quitar" }));
    await user.keyboard("{Control>}z{/Control}");
    expect(value()).toEqual(SMALL);
  });

  it("undoing inside an open question keeps the focus in it", async () => {
    const { user } = setup(SMALL);
    await user.click(button("3. Nombre"));
    await user.click(screen.getByRole("checkbox", { name: "Mostrar solo en algunos casos" }));
    await user.keyboard("{Control>}z{/Control}");
    expect(button("3. Nombre")).toHaveFocus();
    await user.click(button("1. Uso"));
    await user.click(button("Quitar: Opción 2"));
    await user.keyboard("{Control>}z{/Control}");
    expect(screen.getByRole("textbox", { name: "Opción 2" })).toHaveFocus();
  });

  it("another questionnaire from the app starts the history again", async () => {
    const { user, replace } = setup(SMALL);
    await user.click(button("Bajar: 1. Uso"));
    act(() => replace(RICH));
    expect(button("Deshacer")).toBeDisabled();
    expect(button("2. Uso")).toBeInTheDocument();
  });
});

describe("builder: errors of the app", () => {
  const errors = [
    { questionId: "cierre", field: "title", message: "Título repetido" },
    { questionId: "uso", field: "options", itemId: "b", message: "Muy larga" }
  ];

  it("opens the first question with an error, unfolds its section and focuses the field", async () => {
    const { user, update } = setup(SMALL);
    await user.click(button("Plegar todo"));
    update({ errors });
    const field = screen.getByRole("textbox", { name: "Opción 2" });
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Muy larga")).toBeInTheDocument();
    expect(button("1. Uso").closest("[role=listitem]")).toHaveTextContent("1 por corregir");
    // La misma lista en otro arreglo no vuelve a mover el foco.
    await user.click(button("3. Nombre"));
    update({ errors: errors.map((e) => ({ ...e })) });
    expect(button("3. Nombre")).toHaveAttribute("aria-expanded", "true");
  });

  it("hides an error when its field changes", async () => {
    const { user } = setup(SMALL, { errors });
    await user.type(screen.getByRole("textbox", { name: "Opción 2" }), "!");
    expect(screen.queryByText("Muy larga")).toBeNull();
    expect(button("1. Uso").closest("[role=listitem]")).not.toHaveTextContent("por corregir");
  });

  it("shows the error of a field that is not on the screen", () => {
    setup(SMALL, {
      errors: [{ questionId: "nombre", field: "help", message: "Sin enlaces" }],
      hiddenProperties: ["question.help"]
    });
    expect(screen.getByText("Sin enlaces")).toBeInTheDocument();
  });

  it("focuses the errors of the questionnaire, of a section and of a condition", () => {
    const { update } = setup(SMALL, { errors: [{ field: "title", message: "Falta" }] });
    expect(screen.getByRole("textbox", { name: "Título del cuestionario" })).toHaveFocus();
    update({ errors: [{ sectionId: "dos", field: "title", message: "Corto" }] });
    expect(screen.getByRole("textbox", { name: "Título de la sección" })).toHaveFocus();
    update({ errors: [{ questionId: "motivo", field: "visibleIf", index: 0, message: "No se admite" }] });
    expect(screen.getByRole("group", { name: "Condición 1" })).toHaveTextContent("No se admite");
    expect(screen.getByRole("combobox", { name: "Pregunta" })).toHaveFocus();
  });
});

describe("builder: locks and read-only", () => {
  const locks = { nombre: { fixes: ["type", "repeat"] as const, reason: "Ya tiene respuestas." } };

  it("a locked question can not change its type nor go to a repeated section, and says why", async () => {
    const { user, sent } = setup(SMALL, { locks });
    await user.click(button("3. Nombre"));
    expect(screen.getByRole("combobox", { name: "Tipo" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Ya tiene respuestas.")).toBeInTheDocument();
    await menuAction(user, "Más: 3. Nombre", "Llevar a otra sección");
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("button", { name: "Por sala" })).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "Por sala" })).toHaveAccessibleDescription(
      /Ya tiene respuestas\./
    );
    expect(within(dialog).getByRole("button", { name: "Segunda" })).toBeEnabled();
    expect(sent).toHaveLength(0);
  });

  it("its section can not start repeating", async () => {
    const { user } = setup(SMALL, { locks, lists: [{ name: "salas", label: "Salas" }] });
    await user.click(button("Editar: Sección 1: Primera"));
    expect(screen.getByRole("switch", { name: "Repetir por cada elemento de una lista" })).toBeDisabled();
    expect(screen.getByText("Ya tiene respuestas.")).toBeInTheDocument();
  });

  it("read-only shows everything and changes nothing", async () => {
    const { user, sent } = setup(SMALL, { readOnly: true });
    for (const name of [/^Agregar/, /^Subir/, /^Quitar/, /^Deshacer/])
      expect(screen.queryByRole("button", { name })).toBeNull();
    await user.click(button("Ver: Sección 1: Primera"));
    expect(screen.getByRole("textbox", { name: "Título de la sección" })).toHaveAttribute("readonly");
    await user.click(button("1. Uso"));
    expect(title()).toHaveAttribute("readonly");
    await user.type(title(), "x");
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Opción 1" }), { key: "Enter" });
    expect(sent).toHaveLength(0);
  });
});

describe("builder: preview", () => {
  it("runs the real questionnaire from a step with conditions and saves nothing", async () => {
    const { user, sent } = setup(SMALL);
    await menuAction(user, "Más: 4. Cierre", "Probar desde aquí");
    expect(screen.getByRole("heading", { name: "Segunda" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Cierre/ })).toBeInTheDocument();
    expect(screen.getByText(/se completaron las que hacían falta/)).toBeInTheDocument();
    expect(screen.getByText("Es una prueba: no se guarda nada.")).toBeInTheDocument();
    await user.click(button("Volver a editar"));
    expect(button("4. Cierre")).toHaveFocus();
    expect(sent).toHaveLength(0);
  });

  it("keeps what is required: an earlier step is still asked before sending", async () => {
    const required = {
      ...SMALL,
      sections: [
        { id: "a", title: "A", questions: [{ id: "x", type: "short_text", title: "X", required: true }] },
        { id: "b", title: "B", questions: [{ id: "y", type: "short_text", title: "Y" }] }
      ]
    } as typeof SMALL;
    const { user } = setup(required);
    await menuAction(user, "Más: Sección 2: B", "Probar desde aquí");
    expect(screen.getByRole("heading", { name: "B" })).toBeInTheDocument();
    expect(screen.queryByText(/se completaron las que hacían falta/)).toBeNull();
    await user.click(button("Revisar respuestas"));
    expect(screen.getByRole("heading", { name: "A" })).toBeInTheDocument();
    expect(screen.getAllByText("Responde esta pregunta.")[0]).toBeInTheDocument();
  });

  it("goes to the end and starts again", async () => {
    const one = {
      ...SMALL,
      sections: [{ id: "a", title: "A", questions: [SMALL.sections[1]!.questions[0]!] }]
    };
    const { user, sent } = setup(one);
    await user.click(button("Vista previa"));
    await user.click(button("Comenzar"));
    await user.click(button("Revisar respuestas"));
    await user.click(button("Enviar"));
    expect(screen.getByText("Terminó la prueba")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Empezar de nuevo" })[0]!);
    expect(button("Comenzar")).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  it("repeats a section by the elements of the app", async () => {
    const lists = [{ name: "salas", label: "Salas", elements: [{ id: "n", label: "Norte" }] }];
    const { user } = setup(SMALL, { lists });
    await menuAction(user, "Más: 5. Sala", "Probar desde aquí");
    expect(screen.getByRole("heading", { name: "Por sala: Norte" })).toBeInTheDocument();
  });
});

describe("builder: three hundred questions", () => {
  it("starts with the sections folded after the first one, and typing draws only one card", async () => {
    const moveUp = vi.fn((action: string, name: string) => `${action}: ${name}`);
    const { user, value } = setup(LONG, { labels: { actionOn: moveUp } });
    expect(screen.getAllByRole("button", { name: /^\d+\. Pregunta/ })).toHaveLength(30);
    await user.click(button("Desplegar todo"));
    expect(screen.getAllByRole("button", { name: /^\d+\. Pregunta/ })).toHaveLength(300);
    await user.click(button("5. Pregunta 0-4"));
    await user.type(title(), "a");
    moveUp.mockClear();
    const start = performance.now();
    await user.type(title(), "b");
    const spent = performance.now() - start;
    const drawn = new Set(moveUp.mock.calls.map(([, name]) => name).filter((name) => /^\d+\. /.test(name)));
    console.info(`one key with 300 cards open: ${spent.toFixed(0)} ms, cards drawn: ${drawn.size}`);
    expect([...drawn]).toEqual(["5. Pregunta 0-4ab"]);
    expect(questionOf(value(), "q0_4").title).toBe("Pregunta 0-4ab");
    expect(evaluateQuestionnaire(value(), { answers: {} }).visible).toHaveLength(10);
  }, 60000);
});
