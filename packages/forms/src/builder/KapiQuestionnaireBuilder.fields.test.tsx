import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { KapiFormQuestion, KapiQuestionnaire } from "../model";
import { RICH, questionOf } from "./builder.fixtures";
import { SMALL } from "./builderScreens.fixtures";
import { button, menuAction, setup } from "./builderTestKit";

const only = (question: KapiFormQuestion): KapiQuestionnaire => ({
  schemaVersion: 1,
  title: "T",
  sections: [{ id: "s", title: "S", questions: [question] }]
});
const field = (name: string) => screen.getByRole("textbox", { name });
const toggle = (name: string) => screen.getByRole("switch", { name });
const open = async (question: KapiFormQuestion, props = {}) => {
  const view = setup(only(question), props);
  await view.user.click(screen.getByRole("button", { name: /^(1\. )?Q$/ }));
  return { ...view, asked: () => questionOf(view.value(), question.id) };
};
const pick = async (user: Awaited<ReturnType<typeof open>>["user"], label: string, option: string) => {
  await user.click(screen.getByRole("combobox", { name: label }));
  await user.click(screen.getByRole("option", { name: option }));
};
const OPTIONS = [
  { id: "a", label: "A" },
  { id: "b", label: "B" },
  { id: "c", label: "C" }
];
const CHOICE: KapiFormQuestion = { id: "q", type: "single_choice", title: "Q", options: OPTIONS };

describe("builder: options and rows", () => {
  it("Enter adds an option after the current one and focuses it", async () => {
    const { user, asked } = await open(CHOICE);
    await user.click(field("Opción 1"));
    await user.keyboard("{Enter}Nueva");
    expect(asked()).toMatchObject({
      options: [{ id: "a" }, { id: "n1", label: "Nueva" }, { id: "b" }, { id: "c" }]
    });
    expect(field("Opción 2")).toHaveFocus();
  });

  it("pasting several lines adds them all: the first one completes an empty option", async () => {
    const { user, asked } = await open({ ...CHOICE, options: [{ id: "a", label: "" }] });
    await user.click(field("Opción 1"));
    await user.paste("Norte\n\n  Sur \nEste");
    expect(asked()).toMatchObject({
      options: [{ id: "a", label: "Norte" }, { label: "Sur" }, { label: "Este" }]
    });
    expect(field("Opción 3")).toHaveFocus();
  });

  it("pasting one line is an ordinary paste", async () => {
    const { user, asked } = await open(CHOICE);
    await user.click(field("Opción 3"));
    await user.paste("ena");
    expect(asked()).toMatchObject({ options: [{ id: "a" }, { id: "b" }, { id: "c", label: "Cena" }] });
  });

  it("a held Backspace removes nothing: it can only empty the option", async () => {
    const { user, asked } = await open({ ...CHOICE, options: [...OPTIONS, { id: "d", label: "" }] });
    await user.click(field("Opción 4"));
    fireEvent.keyDown(field("Opción 4"), { key: "Backspace", repeat: true });
    expect(asked()).toMatchObject({ options: { length: 4 } });
    fireEvent.keyDown(field("Opción 4"), { key: "Backspace" });
    expect(asked()).toMatchObject({ options: OPTIONS });
  });

  it("correcting an option with an error keeps the focus while typing", async () => {
    const errors = [{ questionId: "q", field: "options", itemId: "b", message: "Repetida" }];
    // An error that arrives opens its question and takes the focus.
    const { user, value } = setup(only(CHOICE), { errors });
    expect(field("Opción 2")).toHaveFocus();
    await user.keyboard("xyz");
    expect(field("Opción 2")).toHaveFocus();
    expect(questionOf(value(), "q")).toMatchObject({
      options: [{ id: "a" }, { label: "Bxyz" }, { id: "c" }]
    });
  });

  it("reorders with the buttons and with Alt and the arrows, and the focus follows", async () => {
    const { user, asked } = await open(CHOICE);
    await user.click(button("Bajar: Opción 1"));
    expect(asked()).toMatchObject({ options: [{ id: "b" }, { id: "a" }, { id: "c" }] });
    expect(button("Bajar: Opción 2")).toHaveFocus();
    await user.click(field("Opción 3"));
    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
    expect(asked()).toMatchObject({ options: [{ id: "b" }, { id: "c" }, { id: "a" }] });
    expect(field("Opción 2")).toHaveFocus();
  });

  it("Backspace in an empty option removes it", async () => {
    const { user, asked } = await open({ ...CHOICE, options: [...OPTIONS, { id: "d", label: "" }] });
    await user.click(field("Opción 4"));
    await user.keyboard("{Backspace}");
    expect(asked()).toMatchObject({ options: OPTIONS });
    expect(field("Opción 3")).toHaveFocus();
  });

  it("removing an option asks only when conditions look at it", async () => {
    const { user, value } = setup(SMALL);
    await user.click(button("1. Uso"));
    await user.click(button("Quitar: Opción 2"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(questionOf(value(), "uso")).toMatchObject({ options: [{ id: "a" }] });
    await user.click(button("Quitar: Opción 1"));
    expect(screen.getByRole("dialog")).toHaveTextContent("1 condición mira esto");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Quitar" }));
    expect(questionOf(value(), "motivo")).not.toHaveProperty("visibleIf");
  });

  it("edits the rows of a matrix apart from its options", async () => {
    const { user, asked } = await open({ id: "q", type: "matrix", title: "Q", rows: [], options: OPTIONS });
    await user.click(button("Agregar fila"));
    await user.keyboard("Trato{Enter}Orden");
    expect(asked()).toMatchObject({ rows: [{ label: "Trato" }, { label: "Orden" }], options: OPTIONS });
  });

  it("adds an image and pins an option from its menu, and keeps the rest of the option", async () => {
    const { user, asked } = await open({ ...CHOICE, shuffleOptions: true });
    await menuAction(user, "Más: Opción 1", "Agregar imagen");
    await user.type(field("Dirección de la imagen"), "/a.png");
    await menuAction(user, "Más: Opción 1", "Dejar en su lugar al mezclar");
    expect(asked()).toMatchObject({
      options: [{ id: "a", label: "A", image: { src: "/a.png" }, fixed: true }, {}, {}]
    });
  });
});

describe("builder: properties of each type", () => {
  it("edits what every question has", async () => {
    const { user, asked } = await open({ id: "q", type: "short_text", title: "Q" });
    await user.type(field("Pregunta"), "ué");
    await user.type(field("Ayuda"), "Corta");
    await user.click(toggle("Obligatoria"));
    expect(asked()).toEqual({ id: "q", type: "short_text", title: "Qué", help: "Corta", required: true });
    await user.clear(field("Ayuda"));
    await user.click(toggle("Obligatoria"));
    expect(asked()).toEqual({ id: "q", type: "short_text", title: "Qué" });
  });

  it("number: a minimum and a maximum that can be emptied", async () => {
    const { user, asked } = await open({ id: "q", type: "number", title: "Q", max: 9 });
    await user.type(field("Mínimo"), "2");
    await user.clear(field("Máximo"));
    expect(asked()).toEqual({ id: "q", type: "number", title: "Q", min: 2 });
  });

  it("scale: from, to, the texts of its ends and a known scale", async () => {
    const { user, asked } = await open({ id: "q", type: "scale", title: "Q", from: 1, to: 5 });
    await pick(user, "Hasta", "7");
    await user.type(field("Texto del valor más bajo"), "Mal");
    expect(asked()).toEqual({ id: "q", type: "scale", title: "Q", from: 1, to: 7, fromLabel: "Mal" });
    await pick(user, "Escala conocida", "Recomendación (0 a 10)");
    expect(asked()).toMatchObject({ from: 0, to: 10, preset: "nps" });
    expect(screen.queryByRole("combobox", { name: "Hasta" })).toBeNull();
  });

  it("single choice: Other with its text, a dropdown and shuffling", async () => {
    const { user, asked } = await open(CHOICE);
    await user.click(toggle("Agregar «Otro»"));
    await user.type(field("Texto de «Otro»"), "Otra");
    await user.click(toggle("Mostrar en una lista desplegable"));
    await user.click(toggle("Mezclar las opciones"));
    expect(asked()).toMatchObject({
      other: true,
      otherLabel: "Otra",
      presentation: "dropdown",
      shuffleOptions: true
    });
  });

  it("multiple choice and ranking: how many", async () => {
    const many = await open({ ...CHOICE, type: "multiple_choice" } as KapiFormQuestion);
    await many.user.type(field("Marcar como mínimo"), "1");
    await many.user.type(field("Marcar como máximo"), "2");
    expect(many.asked()).toMatchObject({ min: 1, max: 2 });
    many.unmount();
    const ranking = await open({ id: "q", type: "ranking", title: "Q", options: OPTIONS });
    await ranking.user.type(field("Cuántas se ordenan"), "3");
    expect(ranking.asked()).toMatchObject({ max: 3 });
  });

  it("matrix: columns that are options or a scale, never both", async () => {
    const { user, asked } = await open({
      id: "q",
      type: "matrix",
      title: "Q",
      rows: [{ id: "r", label: "R" }],
      options: OPTIONS,
      multiple: true
    });
    await user.click(screen.getByRole("radio", { name: "Una escala" }));
    expect(asked()).toEqual({
      id: "q",
      type: "matrix",
      title: "Q",
      rows: [{ id: "r", label: "R" }],
      scale: { from: 1, to: 5 }
    });
    await pick(user, "Hasta", "4");
    expect(asked()).toMatchObject({ scale: { from: 1, to: 4 } });
    await user.click(screen.getByRole("radio", { name: "Opciones" }));
    expect(asked()).toMatchObject({ options: [] });
    expect(asked()).not.toHaveProperty("scale");
  });

  it("the rest: total, files, consent and dates", async () => {
    const sum = await open({ id: "q", type: "constant_sum", title: "Q", options: OPTIONS, total: 100 });
    await sum.user.clear(field("Total a repartir"));
    await sum.user.type(field("Total a repartir"), "50");
    expect(sum.asked()).toMatchObject({ total: 50 });
    sum.unmount();
    const file = await open({ id: "q", type: "file", title: "Q" });
    await file.user.type(field("Cuántos archivos"), "3");
    await file.user.type(field("Tamaño máximo de cada uno (MB)"), "5");
    await file.user.type(field("Formatos"), ".pdf{Enter}");
    expect(file.asked()).toMatchObject({ maxFiles: 3, maxSizeMb: 5, accept: [".pdf"] });
    file.unmount();
    const consent = await open({ id: "q", type: "consent", title: "Q", statement: "" });
    await consent.user.type(field("Lo que se acepta"), "Acepto");
    expect(consent.asked()).toMatchObject({ statement: "Acepto" });
    consent.unmount();
    const date = await open({ id: "q", type: "date", title: "Q" });
    fireEvent.change(field("Desde"), { target: { value: "05/02/2026" } });
    fireEvent.blur(field("Desde"));
    expect(date.asked()).toMatchObject({ min: "2026-02-05" });
  });

  it("changing the type keeps what the new one can use", async () => {
    const { user, asked } = await open({ ...CHOICE, help: "H", required: true });
    await pick(user, "Tipo", "Ordenar");
    expect(asked()).toEqual({
      id: "q",
      type: "ranking",
      title: "Q",
      help: "H",
      required: true,
      options: OPTIONS
    });
  });

  it("section: text, repetition by a list of the app and how to skip an element", async () => {
    const lists = [
      { name: "salas", label: "Salas" },
      { name: "turnos", label: "Turnos" }
    ];
    const { user, value } = setup(only(CHOICE), { lists });
    await user.click(button("Editar: Sección 1: S"));
    await user.type(field("Texto de la sección"), "Hola");
    await user.click(toggle("Repetir por cada elemento de una lista"));
    await pick(user, "Lista", "Turnos");
    await user.click(toggle("Se puede saltear un elemento"));
    await user.type(field("Texto para saltearlo"), "No fui");
    expect(value().sections[0]).toMatchObject({
      description: "Hola",
      repeatFor: { list: "turnos", allowNotApplicable: true, notApplicableLabel: "No fui" }
    });
    await user.click(toggle("Repetir por cada elemento de una lista"));
    expect(value().sections[0]).not.toHaveProperty("repeatFor");
  });
});

describe("builder: what the app offers", () => {
  it("offers only the given types, and shows the current one even when it is not offered", async () => {
    const { user } = await open({ id: "q", type: "file", title: "Q" }, { types: ["short_text", "date"] });
    await user.click(screen.getByRole("combobox", { name: "Tipo" }));
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Texto corto",
      "Fecha",
      "Archivo"
    ]);
    await user.keyboard("{Escape}");
    await user.click(button("Agregar pregunta: S"));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByRole("button", { name: "Archivo" })).toBeNull();
    expect(within(dialog).getByRole("button", { name: "Fecha" })).toBeInTheDocument();
  });

  it("a hidden property is not drawn and survives any edit", async () => {
    const before = questionOf(RICH, "uso");
    const { user, asked } = await open({ ...before, title: "Q" } as KapiFormQuestion, {
      hiddenProperties: [
        "single_choice.shuffleOptions",
        "single_choice.presentation",
        "option.fixed",
        "option.image",
        "question.help"
      ]
    });
    expect(screen.queryByRole("switch", { name: "Mezclar las opciones" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "Ayuda" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Más: Opción 1" })).toBeNull();
    await user.type(field("Opción 1"), "!");
    const { options, ...rest } = before as Extract<KapiFormQuestion, { type: "single_choice" }>;
    expect(asked()).toEqual({
      ...rest,
      title: "Q",
      options: [{ ...options[0], label: { es: "Opción A!", en: "Option A" } }, ...options.slice(1)]
    });
  });

  it("writes in the chosen language and keeps the others", async () => {
    const { user, asked } = await open(
      { id: "q", type: "short_text", title: "Q" },
      {
        locales: [
          { id: "es", label: "Español" },
          { id: "en", label: "Inglés" }
        ]
      }
    );
    await user.click(screen.getByRole("radio", { name: "Inglés" }));
    expect(field("Pregunta")).toHaveValue("");
    await user.type(field("Pregunta"), "Why");
    expect(asked()).toMatchObject({ title: { es: "Q", en: "Why" } });
  });

  it("an option that is only empty in this language keeps its other languages", async () => {
    const options = [
      { id: "a", label: "Rojo" },
      { id: "b", label: { es: "Azul", pt: "Azul-pt" } }
    ];
    const locales = [
      { id: "es", label: "Español" },
      { id: "en", label: "Inglés" }
    ];
    const { user, asked, sent } = await open({ ...CHOICE, options }, { locales });
    await user.click(screen.getByRole("radio", { name: "Inglés" }));
    await user.click(field("Opción 1"));
    await user.keyboard("{Backspace}");
    expect(sent).toHaveLength(0);
    await user.click(field("Opción 2"));
    await user.paste("Blue\nGreen");
    expect(asked()).toMatchObject({
      options: [
        { id: "a", label: "Rojo" },
        { id: "b", label: { es: "Azul", pt: "Azul-pt", en: "Blue" } },
        { label: { en: "Green" } }
      ]
    });
  });
});
