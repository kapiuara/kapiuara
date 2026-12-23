import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { KapiFormQuestion, KapiFormRule, KapiQuestionnaire } from "../model";
import { questionOf } from "./builder.fixtures";
import { SMALL } from "./builderScreens.fixtures";
import { button, setup } from "./builderTestKit";

const rule = (...conditions: KapiFormRule["conditions"]): KapiFormRule => ({ combine: "all", conditions });
const WATCHED: KapiFormQuestion[] = [
  { id: "texto", type: "short_text", title: "Texto" },
  { id: "num", type: "number", title: "Num" },
  { id: "nota", type: "scale", title: "Nota", from: 1, to: 5 },
  { id: "dia", type: "date", title: "Día" },
  { id: "sino", type: "yes_no", title: "Sino" },
  { id: "una", type: "single_choice", title: "Una", options: [{ id: "a", label: "Aa" }], other: true }
];
const ALL: KapiQuestionnaire = {
  schemaVersion: 1,
  title: "T",
  sections: [
    { id: "s", title: "S", questions: [...WATCHED, { id: "fin", type: "short_text", title: "Fin" }] }
  ]
};
const CHECK = "Mostrar solo en algunos casos";
const combo = (name: string) => screen.getByRole("combobox", { name });
const options = async (user: ReturnType<typeof setup>["user"], name: string) => {
  await user.click(combo(name));
  return screen.getAllByRole("option").map((o) => o.textContent);
};
const pick = async (user: ReturnType<typeof setup>["user"], name: string, option: string | RegExp) => {
  await user.click(combo(name));
  await user.click(screen.getByRole("option", { name: option }));
};

describe("builder: conditions", () => {
  it("the checkbox adds a rule and takes it away", async () => {
    const { user, value } = setup(SMALL);
    await user.click(button("3. Nombre"));
    await user.click(screen.getByRole("checkbox", { name: CHECK }));
    expect(questionOf(value(), "nombre").visibleIf).toEqual(rule({ question: "motivo", operator: "is" }));
    expect(combo("Pregunta")).toHaveFocus();
    await user.click(screen.getByRole("checkbox", { name: CHECK }));
    expect(questionOf(value(), "nombre")).not.toHaveProperty("visibleIf");
  });

  it("offers only earlier questions, and of repeated sections only the own one", async () => {
    const { user } = setup({
      ...SMALL,
      sections: [SMALL.sections[2]!, ...SMALL.sections.slice(0, 2)]
    });
    await user.click(button("3. Motivo"));
    expect(await options(user, "Pregunta")).toEqual(["2. Uso"]);
  });

  it("can not start where there is nothing to look at", async () => {
    const { user } = setup(SMALL);
    await user.click(button("1. Uso"));
    expect(screen.getByRole("checkbox", { name: CHECK })).toBeDisabled();
    expect(screen.getByText("No hay preguntas anteriores que se puedan mirar.")).toBeInTheDocument();
  });

  it("gives each kind of question its comparisons and the right control for the value", async () => {
    const { user, value } = setup(ALL);
    const looked = () => questionOf(value(), "fin").visibleIf!.conditions[0];
    await user.click(button("7. Fin"));
    await user.click(screen.getByRole("checkbox", { name: CHECK }));
    await pick(user, "Valor", "Otro");
    expect(looked()).toEqual({ question: "una", operator: "is", value: "other" });
    await pick(user, "Pregunta", "5. Sino");
    await pick(user, "Valor", "No");
    expect(looked()).toEqual({ question: "sino", operator: "is", value: "no" });
    await pick(user, "Pregunta", "3. Nota");
    await pick(user, "Comparación", "es como mínimo");
    await pick(user, "Valor", "4");
    expect(looked()).toEqual({ question: "nota", operator: "gte", value: "4" });
    await pick(user, "Pregunta", "2. Num");
    await user.clear(screen.getByRole("textbox", { name: "Valor" }));
    await user.type(screen.getByRole("textbox", { name: "Valor" }), "7,5");
    expect(looked()).toEqual({ question: "num", operator: "gte", value: "7.5" });
    await pick(user, "Pregunta", "1. Texto");
    await pick(user, "Comparación", "contiene");
    await user.type(screen.getByRole("textbox", { name: "Valor" }), "hola");
    expect(looked()).toEqual({ question: "texto", operator: "contains", value: "hola" });
    await pick(user, "Comparación", "tiene respuesta");
    expect(looked()).toEqual({ question: "texto", operator: "answered" });
    expect(screen.queryByRole("textbox", { name: "Valor" })).toBeNull();
  });

  it("combines several with all or any, up to the cap of the app", async () => {
    const { user, value } = setup(SMALL, { maxConditions: 2 });
    await user.click(button("2. Motivo"));
    expect(screen.queryByRole("radio", { name: "Alguna" })).toBeNull();
    await user.click(button("Agregar condición"));
    await user.click(screen.getByRole("radio", { name: "Alguna" }));
    expect(questionOf(value(), "motivo").visibleIf).toMatchObject({ combine: "any", conditions: [{}, {}] });
    expect(button("Agregar condición")).toBeDisabled();
    expect(screen.getByText("Se admiten hasta 2 condiciones.")).toBeInTheDocument();
    await user.click(button("Quitar: Condición 1"));
    expect(questionOf(value(), "motivo").visibleIf?.conditions).toHaveLength(1);
  });

  it("a condition left looking forward is marked and never fixed by itself", async () => {
    const { user, value } = setup(SMALL);
    await user.click(button("Bajar: 1. Uso"));
    expect(questionOf(value(), "motivo").visibleIf).toEqual(questionOf(SMALL, "motivo").visibleIf);
    expect(button("1. Motivo").closest("[role=listitem]")).toHaveTextContent("1 por corregir");
    await user.click(button("1. Motivo"));
    const condition = screen.getByRole("group", { name: "Condición 1" });
    expect(condition).toHaveTextContent("Esa pregunta quedó después de esta.");
    expect(within(condition).getByRole("combobox", { name: "Pregunta" })).toHaveAttribute(
      "aria-invalid",
      "true"
    );
  });

  it("turning off Other asks first when a condition looks at it, and that condition goes too", async () => {
    const visibleIf = rule({ question: "una", operator: "is", value: "other" });
    const { user, value } = setup({
      ...ALL,
      sections: [{ id: "s", title: "S", questions: [WATCHED[5]!, { ...WATCHED[0]!, visibleIf }] }]
    });
    await user.click(button("1. Una"));
    await user.click(screen.getByRole("switch", { name: "Agregar «Otro»" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("1 condición mira esto");
    await user.click(within(dialog).getByRole("button", { name: "Quitar" }));
    expect(questionOf(value(), "una")).not.toHaveProperty("other");
    expect(questionOf(value(), "texto")).not.toHaveProperty("visibleIf");
  });

  it("edits the rule of a section too", async () => {
    const { user, value } = setup(SMALL);
    await user.click(button("Editar: Sección 3: Por sala"));
    await user.click(screen.getByRole("checkbox", { name: CHECK }));
    expect(value().sections[2]!.visibleIf).toEqual(rule({ question: "cierre", operator: "is" }));
  });
});
