import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../test/axe";
import { BROKEN, EMPTY, RICH, outline, questionOf } from "./builder.fixtures";
import { SMALL } from "./builderScreens.fixtures";
import { button, menuAction, setup, status } from "./builderTestKit";

const title = () => screen.getByRole("textbox", { name: "Pregunta" });

describe("builder: summary cards and one question open at a time", () => {
  it("shows number, title, type and marks of each question without opening it", () => {
    setup(SMALL);
    const card = button("2. Motivo").closest("[role=listitem]")!;
    expect(card).toHaveTextContent("Texto corto");
    expect(card).toHaveTextContent("Obligatoria");
    expect(card).toHaveTextContent("Según otra respuesta");
    expect(screen.queryByRole("textbox", { name: "Pregunta" })).toBeNull();
  });

  it("counts what is missing in a question, in its section and in the index", async () => {
    const { user } = setup({
      ...SMALL,
      sections: [
        { id: "s", title: "S", questions: [{ id: "q", type: "single_choice", title: "", options: [] }] }
      ]
    });
    expect(button("1. Sin título").closest("[role=listitem]")).toHaveTextContent("2 por corregir");
    expect(screen.getByRole("tree", { name: "Índice" })).toHaveTextContent("2");
    await user.click(button("1. Sin título"));
    const list = screen.getByRole("list", { name: "Por corregir" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((li) => li.textContent)
    ).toEqual(["Escribe el título.", "Agrega al menos dos opciones."]);
  });

  it("an empty section is counted once, and the index says what the questionnaire itself lacks", () => {
    setup({ ...SMALL, title: "", sections: [{ id: "s", title: "", questions: [] }] });
    expect(screen.getByRole("tree", { name: "Índice" })).toHaveTextContent("2");
    expect(screen.getByText("3 por corregir")).toBeInTheDocument();
    expect(screen.getByText("Título del cuestionario: Escribe el título.")).toBeInTheDocument();
    expect(screen.queryByText("Agrega al menos una pregunta para responder.")).toBeNull();
  });

  it("with a title, the index and the empty section show the same number", () => {
    setup({ ...SMALL, sections: [{ id: "s", title: "", questions: [] }] });
    expect(screen.getByRole("tree", { name: "Índice" })).toHaveTextContent("2");
    expect(screen.getAllByText("2 por corregir").length).toBeGreaterThan(0);
    expect(screen.queryByText("3 por corregir")).toBeNull();
  });

  it("opens one question at a time and closes it from its title", async () => {
    const { user } = setup(SMALL);
    await user.click(button("1. Uso"));
    expect(title()).toHaveValue("Uso");
    await user.click(button("3. Nombre"));
    expect(screen.getAllByRole("textbox", { name: "Pregunta" })).toHaveLength(1);
    expect(title()).toHaveValue("Nombre");
    expect(button("3. Nombre")).toHaveAttribute("aria-expanded", "true");
    await user.click(button("3. Nombre"));
    expect(screen.queryByRole("textbox", { name: "Pregunta" })).toBeNull();
  });

  it("folds a section, and a folded one does not mount its questions", async () => {
    const { user } = setup(SMALL);
    await user.click(button("Sección 1: Primera"));
    expect(button("Sección 1: Primera")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: "1. Uso" })).toBeNull();
    await user.click(button("Desplegar todo"));
    expect(button("1. Uso")).toBeInTheDocument();
    await user.click(button("Plegar todo"));
    expect(screen.queryByRole("button", { name: "1. Uso" })).toBeNull();
  });

  it("goes from the index to a question of a folded section, open and focused", async () => {
    const { user } = setup(SMALL);
    await user.click(button("Plegar todo"));
    await user.click(screen.getByRole("treeitem", { name: /4\. Cierre/ }).firstElementChild!);
    expect(title()).toHaveValue("Cierre");
    expect(title()).toHaveFocus();
  });
});

describe("builder: question actions", () => {
  it("adds a question of the chosen type between two, open with its title focused", async () => {
    const { user, value } = setup(SMALL);
    await user.click(button("Agregar una pregunta después de: 1. Uso"));
    const dialog = screen.getByRole("dialog", { name: "¿Qué tipo de pregunta?" });
    expect(within(dialog).getByRole("searchbox")).toHaveFocus();
    await user.click(within(dialog).getByRole("button", { name: "Escala" }));
    expect(outline(value())[0]).toBe("uno: uso n1 motivo nombre");
    expect(value().sections[0]!.questions[1]).toEqual({ id: "n1", type: "scale", title: "", from: 1, to: 5 });
    expect(title()).toHaveFocus();
    expect(title()).toHaveValue("");
  });

  it("adds at the beginning and at the end of a section", async () => {
    const { user, value } = setup(SMALL);
    await user.click(button("Agregar una pregunta al principio de: Primera"));
    await user.click(screen.getByRole("button", { name: "Fecha" }));
    await user.click(button("Agregar pregunta: Primera"));
    await user.click(screen.getByRole("button", { name: "Número" }));
    expect(outline(value())[0]).toBe("uno: n1 uso motivo nombre n2");
  });

  it("moves a question without opening it: the focus stays on the button and it is announced once", async () => {
    const { user, value, sent } = setup(SMALL);
    await user.click(button("Bajar: 1. Uso"));
    expect(outline(value())[0]).toBe("uno: motivo uso nombre");
    expect(sent).toHaveLength(1);
    expect(button("Bajar: 2. Uso")).toHaveFocus();
    expect(status()).toHaveTextContent("Movida. Ahora es la 2, en Primera.");
    // En la punta el botón se apaga: el foco pasa al título de la misma pregunta.
    await user.click(button("Bajar: 2. Uso"));
    expect(button("Bajar: 3. Uso")).toBeDisabled();
    expect(button("3. Uso")).toHaveFocus();
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });

  it("duplicates below and opens the copy", async () => {
    const { user, value } = setup(SMALL);
    await menuAction(user, "Más: 1. Uso", "Duplicar");
    expect(outline(value())[0]).toBe("uno: uso n1 motivo nombre");
    expect(title()).toHaveFocus();
    expect(button("2. Uso")).toHaveAttribute("aria-expanded", "true");
  });

  it("takes a question to another section and follows it", async () => {
    const { user, value } = setup(SMALL);
    await menuAction(user, "Más: 3. Nombre", "Llevar a otra sección");
    const dialog = screen.getByRole("dialog", { name: "¿A qué sección?" });
    expect(within(dialog).queryByRole("button", { name: "Primera" })).toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Segunda" }));
    expect(outline(value())).toEqual(["uno: uso motivo", "dos: cierre nombre", "tres: sala"]);
    expect(button("4. Nombre")).toHaveFocus();
    expect(status()).toHaveTextContent("Ahora es la 4, en Segunda.");
  });

  it("asks before removing, says how many conditions go too and focuses what follows", async () => {
    const { user, value, sent } = setup(SMALL);
    await menuAction(user, "Más: 1. Uso", "Quitar");
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("2 condiciones miran esto");
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(sent).toHaveLength(0);
    expect(button("Más: 1. Uso")).toHaveFocus();
    await menuAction(user, "Más: 1. Uso", "Quitar");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Quitar" }));
    expect(outline(value())[0]).toBe("uno: motivo nombre");
    expect(JSON.stringify(value())).not.toContain("visibleIf");
    expect(button("1. Motivo")).toHaveFocus();
    expect(status()).toHaveTextContent('Se quitó "1. Uso" y 2 condiciones que la miraban.');
  });
});

describe("builder: sections", () => {
  it("starts empty and adds the first section with its title focused", async () => {
    const { user, value } = setup(EMPTY);
    await user.click(button("Agregar sección"));
    expect(value().sections).toEqual([{ id: "n1", title: "", questions: [] }]);
    const field = screen.getByRole("textbox", { name: "Título de la sección" });
    expect(field).toHaveFocus();
    await user.type(field, "A");
    expect(value().sections[0]!.title).toBe("A");
  });

  it("moves, duplicates, inserts below and removes a section", async () => {
    const { user, value } = setup(SMALL);
    await user.click(button("Bajar: Sección 1: Primera"));
    expect(value().sections.map((s) => s.id)).toEqual(["dos", "uno", "tres"]);
    expect(button("Bajar: Sección 2: Primera")).toHaveFocus();
    expect(status()).toHaveTextContent("Sección movida: ahora es la 2 de 3.");
    await menuAction(user, "Más: Sección 1: Segunda", "Duplicar");
    expect(value().sections.map((s) => s.id)).toEqual(["dos", "n1", "uno", "tres"]);
    await menuAction(user, "Más: Sección 4: Por sala", "Agregar una sección debajo");
    expect(value().sections).toHaveLength(5);
    await menuAction(user, "Más: Sección 3: Primera", "Quitar");
    expect(screen.getByRole("dialog")).toHaveTextContent("Se quitan también 3 preguntas.");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Quitar" }));
    expect(value().sections.map((s) => s.id)).toEqual(["dos", "n1", "tres", expect.any(String)]);
  });

  it("edits the title and the text of the questionnaire", async () => {
    const { user, value } = setup(EMPTY);
    await user.type(screen.getByRole("textbox", { name: "Título del cuestionario" }), "Mi encuesta");
    await user.type(screen.getByRole("textbox", { name: "Presentación" }), "Hola");
    expect(value()).toMatchObject({ title: "Mi encuesta", description: "Hola" });
    await user.clear(screen.getByRole("textbox", { name: "Presentación" }));
    expect(value()).not.toHaveProperty("description");
  });
});

describe("builder: on a phone", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("max-width"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {}
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("puts the actions of each row in one menu, and all of them are there", async () => {
    const { user, value } = setup(SMALL);
    expect(screen.queryByRole("button", { name: "Bajar: 1. Uso" })).toBeNull();
    await menuAction(user, "Más: 1. Uso", "Bajar");
    expect(outline(value())[0]).toBe("uno: motivo uso nombre");
    expect(button("Más: 2. Uso")).toHaveFocus();
    await menuAction(user, "Más: Sección 1: Primera", "Editar");
    expect(screen.getByRole("textbox", { name: "Título de la sección" })).toHaveFocus();
    await user.click(button("2. Uso"));
    await menuAction(user, "Más: Opción 1", "Bajar");
    expect(questionOf(value(), "uso")).toMatchObject({ options: [{ id: "b" }, { id: "a" }] });
  });

  it("the index opens over the page and closes when something is chosen", async () => {
    const { user } = setup(SMALL);
    await user.click(button("Índice"));
    const panel = screen.getByRole("dialog", { name: "Índice" });
    await user.click(within(panel).getByRole("treeitem", { name: /4\. Cierre/ }).firstElementChild!);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(title()).toHaveValue("Cierre");
    expect(title()).toHaveFocus();
  });
});

describe("builder: any draft", () => {
  it("draws a broken draft and opens what has a form", async () => {
    const { user } = setup(BROKEN);
    for (const toggle of screen.getAllByRole("button", { expanded: false })) {
      if (/^\d+\. /.test(toggle.textContent ?? "")) await user.click(toggle);
    }
    expect(screen.getByRole("group", { name: "Armador del cuestionario" })).toBeInTheDocument();
  });

  it("has no accessibility violations closed, with each kind of question open, and with a dialog", async () => {
    const { user, container } = setup(RICH);
    await waitFor(async () => expect(await axe(container)).toHaveNoViolations());
    for (const name of ["3. Motivos", "5. Atención", "4. Nota", "10. Desde"]) {
      await user.click(button(name));
      expect(await axe(container)).toHaveNoViolations();
    }
    await user.click(button(/^Agregar pregunta: General/));
    expect(await axe(document.body)).toHaveNoViolations();
  }, 30000);
});
