import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { evaluateQuestionnaire, validateQuestionnaire } from "../logic";
import type { KapiFormSection, KapiQuestionnaire } from "../model";
import { axe } from "../test/axe";
import { button, setup } from "./builderTestKit";
import { previewLists } from "./previewLogic";
import { duplicateSection } from "./structureLogic";

const section = (id: string, title: string, repeatFor?: KapiFormSection["repeatFor"]): KapiFormSection => ({
  id,
  title,
  questions: [{ id: `q_${id}`, type: "yes_no", title: `Pregunta ${title}` }],
  ...(repeatFor === undefined ? {} : { repeatFor })
});
const form = (...sections: KapiFormSection[]): KapiQuestionnaire => ({
  schemaVersion: 1,
  title: "T",
  sections
});
const COURSE = section("m", "Materia", { list: "materias" });
const TEACHER = section("d", "Docente", { list: "docentes" });
const WITHIN = { section: "m", key: "materia" };
const NESTED = section("d", "Docente", { list: "docentes", within: WITHIN });
const lists = [
  { name: "materias", label: "Materias" },
  { name: "docentes", label: "Docentes", within: { list: "materias", key: "materia" } }
];
const within = () => screen.queryByRole("switch", { name: 'Dentro de cada elemento de "Materias"' });

describe("builder: a repeated section inside another", () => {
  it("offers it when the list depends on the one before, and undoes it", async () => {
    const { user, value, container } = setup(form(COURSE, TEACHER), { lists });
    await user.click(button("Editar: Sección 2: Docente"));
    await user.click(within()!);
    expect(value().sections[1]!.repeatFor).toEqual({ list: "docentes", within: WITHIN });
    expect(validateQuestionnaire(value())).toEqual([]);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(within()!);
    expect(value().sections[1]!.repeatFor).toStrictEqual({ list: "docentes" });
  });

  it("does not offer it when the list depends on none, or the other section is not right before", async () => {
    const { user } = setup(form(COURSE, section("x", "Otra"), TEACHER), { lists });
    await user.click(button("Editar: Sección 1: Materia"));
    expect(screen.queryByRole("switch", { name: /^Dentro de/ })).toBeNull();
    await user.click(button("Editar: Sección 3: Docente"));
    expect(within()).toBeNull();
  });

  it("changing the list takes it out", async () => {
    const { user, value } = setup(form(COURSE, NESTED), { lists });
    await user.click(button("Editar: Sección 2: Docente"));
    await user.click(screen.getByRole("combobox", { name: "Lista" }));
    await user.click(screen.getByRole("option", { name: "Materias" }));
    expect(value().sections[1]!.repeatFor).toStrictEqual({ list: "materias" });
  });

  it("copying the outer section leaves the copy after everything it holds", () => {
    const { questionnaire } = duplicateSection(form(COURSE, NESTED, section("f", "Fin")), "m");
    expect(questionnaire.sections.map(({ title }) => title)).toEqual([
      "Materia",
      "Docente",
      "Materia",
      "Fin"
    ]);
    expect(validateQuestionnaire(questionnaire)).toEqual([]);
  });

  it("the preview gives each outer element an example of the inner list", () => {
    const asked = form(COURSE, NESTED);
    const filled = previewLists(asked, {}, (n) => `Ejemplo ${n}`);
    expect(
      evaluateQuestionnaire(asked, { answers: {} }, filled).visible.map(({ sectionId }) => sectionId)
    ).toEqual(["m", "d", "m", "d"]);
  });
});
