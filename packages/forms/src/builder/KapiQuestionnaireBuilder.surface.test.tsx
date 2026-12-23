import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../test/axe";
import type { KapiQuestionnaire } from "../model";
import { SMALL } from "./builderScreens.fixtures";
import { button, setup } from "./builderTestKit";

const EMPTY_SECTION: KapiQuestionnaire = {
  schemaVersion: 1,
  title: "T",
  sections: [{ id: "s", title: "S", questions: [] }]
};
const NO_QUESTIONS = "Esta sección no tiene preguntas.";
const cardOf = (element: Element) => element.closest<HTMLElement>(".kapi-panelcard");
const isNested = (card: Element | null) => card?.classList.contains("kapi-card--nested");
const follows = (before: Element, after: Element) =>
  Boolean(before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING);
const tree = () => screen.getByRole("tree", { name: "Índice" });

describe("builder: what belongs to a section is inside its card", () => {
  it("an empty section says so and offers to add, inside its card", () => {
    setup(EMPTY_SECTION);
    const card = cardOf(button("Sección 1: S"))!;
    expect(card).toContainElement(screen.getByText(NO_QUESTIONS));
    expect(card).toContainElement(button("Agregar pregunta: S"));
  });

  it("read-only, an empty section says so inside its card and offers nothing", () => {
    setup(EMPTY_SECTION, { readOnly: true });
    expect(cardOf(button("Sección 1: S"))).toContainElement(screen.getByText(NO_QUESTIONS));
    expect(screen.queryByRole("button", { name: "Agregar pregunta: S" })).toBeNull();
  });

  it("with questions, the button is the last thing in the card of its section", () => {
    setup(SMALL);
    const card = cardOf(button("Sección 1: Primera"))!;
    const add = button("Agregar pregunta: Primera");
    expect(card).toContainElement(add);
    expect(card).not.toContainElement(button("Agregar pregunta: Segunda"));
    expect(card).not.toContainElement(button("4. Cierre"));
    const inside = within(card).getAllByRole("button");
    expect(inside[0]).toBe(button("Sección 1: Primera"));
    expect(inside.at(-1)).toBe(add);
    expect(follows(button("3. Nombre"), add)).toBe(true);
  });

  it("a folded section shows neither", async () => {
    const { user } = setup(EMPTY_SECTION);
    await user.click(button("Sección 1: S"));
    expect(screen.queryByText(NO_QUESTIONS)).toBeNull();
    expect(screen.queryByRole("button", { name: "Agregar pregunta: S" })).toBeNull();
  });

  it("undoing a move of the section from one of its questions still goes to the section", async () => {
    const { user } = setup(SMALL);
    await user.click(button("Bajar: Sección 1: Primera"));
    button("2. Uso").focus();
    await user.keyboard("{Control>}z{/Control}");
    expect(button("Sección 1: Primera")).toHaveFocus();
  });
});

describe("builder: surface", () => {
  it("by default the sections are cards on the page, and the index has no card", () => {
    setup(SMALL);
    expect(cardOf(tree())).toBeNull();
    expect(cardOf(screen.getByRole("textbox", { name: "Título del cuestionario" }))).toBeNull();
    const section = cardOf(button("Sección 1: Primera"));
    expect(isNested(section)).toBe(false);
    expect(section!.parentElement!.closest(".kapi-panelcard")).toBeNull();
    expect(isNested(cardOf(button("1. Uso")))).toBe(true);
  });

  it("panels: the index in one card, the content in another, and no shadow inside", async () => {
    const { container } = setup(SMALL, { surface: "panels" });
    const index = cardOf(tree())!;
    const content = cardOf(screen.getByRole("textbox", { name: "Título del cuestionario" }))!;
    expect(index).not.toBe(content);
    expect([isNested(index), isNested(content)]).toEqual([false, false]);
    for (const name of ["Deshacer", "Sección 1: Primera", "4. Cierre", "Agregar sección"])
      expect(content).toContainElement(button(name));
    const inside = [...content.querySelectorAll(".kapi-panelcard")];
    expect(inside.length).toBeGreaterThan(0);
    expect(inside.every(isNested)).toBe(true);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("panels: without sections there is only the content", () => {
    const { container } = setup({ ...SMALL, sections: [] }, { surface: "panels" });
    expect(container.querySelectorAll(".kapi-panelcard")).toHaveLength(1);
    expect(cardOf(button("Agregar sección"))).not.toBeNull();
  });

  it("nested: every card is without shadow, and there is no panel", () => {
    const { container } = setup(SMALL, { surface: "nested" });
    expect(cardOf(tree())).toBeNull();
    expect(cardOf(button("Deshacer"))).toBeNull();
    const cards = [...container.querySelectorAll(".kapi-panelcard")];
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every(isNested)).toBe(true);
  });

  it.each(["page", "panels", "nested"] as const)("%s: the index opens in a drawer", async (surface) => {
    const { user } = setup(SMALL, { surface });
    await user.click(button("Índice"));
    const drawer = screen.getByRole("dialog", { name: "Índice" });
    expect(cardOf(within(drawer).getByRole("tree"))).toBeNull();
    await user.click(within(drawer).getByRole("treeitem", { name: /4\. Cierre/ }).firstElementChild!);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("textbox", { name: "Pregunta" })).toHaveValue("Cierre");
  });
});

describe("builder: the initial value of skipping an element", () => {
  const lists = [{ name: "salas", label: "Salas" }];
  const repeat = () => screen.getByRole("switch", { name: "Repetir por cada elemento de una lista" });
  const skip = () => screen.getByRole("switch", { name: "Se puede saltear un elemento" });

  it("is off unless the app asks for it", async () => {
    const { user, value } = setup(EMPTY_SECTION, { lists });
    await user.click(button("Editar: Sección 1: S"));
    await user.click(repeat());
    expect(value().sections[0]!.repeatFor).toStrictEqual({ list: "salas" });
    expect(skip()).not.toBeChecked();
  });

  it("starts on when the app asks for it, and can be turned off", async () => {
    const { user, value } = setup(EMPTY_SECTION, { lists, defaultAllowNotApplicable: true });
    await user.click(button("Editar: Sección 1: S"));
    await user.click(repeat());
    expect(value().sections[0]!.repeatFor).toEqual({ list: "salas", allowNotApplicable: true });
    await user.click(skip());
    expect(value().sections[0]!.repeatFor).toEqual({ list: "salas" });
  });

  it("does not change a section that already repeats", async () => {
    const { user, sent } = setup(SMALL, {
      lists: [...lists, { name: "turnos", label: "Turnos" }],
      defaultAllowNotApplicable: true
    });
    await user.click(button("Editar: Sección 3: Por sala"));
    expect(skip()).not.toBeChecked();
    expect(sent).toEqual([]);
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    await user.click(screen.getByRole("option", { name: "Turnos" }));
    expect(sent.at(-1)!.sections[2]!.repeatFor).toEqual({ list: "turnos" });
  });
});
