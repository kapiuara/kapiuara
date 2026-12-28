import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { KapiQuestionnaireRunner } from "../index";
import type { KapiFormLists, KapiQuestionnaire } from "../index";
import { renderKapi } from "../test/renderKapi";

const COURSES: KapiQuestionnaire = {
  schemaVersion: 1,
  title: "Encuesta",
  sections: [
    {
      id: "materia",
      title: "Materia {{element.label}}",
      repeatFor: { list: "materias" },
      questions: [{ id: "claro", type: "yes_no", title: "¿Fue clara?" }]
    },
    {
      id: "docente",
      title: "Docente {{element.label}}",
      repeatFor: { list: "docentes", within: { section: "materia", key: "materia" } },
      questions: [{ id: "puntual", type: "yes_no", title: "¿Fue puntual?" }]
    }
  ]
};
/* Two flat lists: one teacher in two courses, and a course without any. */
const LISTS: KapiFormLists = {
  materias: [
    { id: "m1", label: "Álgebra" },
    { id: "m2", label: "Física" },
    { id: "m3", label: "Taller" }
  ],
  docentes: [
    { id: "d1-m2", label: "Ana", context: { materia: "m2" } },
    { id: "d1-m1", label: "Ana", context: { materia: "m1" } },
    { id: "d2-m1", label: "Luz", context: { materia: "m1" } }
  ]
};
const ORDER = [
  ["Materia Álgebra", "materia@m1"],
  ["Docente Ana", "docente@d1-m1"],
  ["Docente Luz", "docente@d2-m1"],
  ["Materia Física", "materia@m2"],
  ["Docente Ana", "docente@d1-m2"],
  ["Materia Taller", "materia@m3"]
] as const;
const shown = (position: number) => {
  expect(screen.getByRole("heading", { level: 2, name: ORDER[position]![0] })).toBeInTheDocument();
  expect(screen.getByText(`Paso ${position + 1} de ${ORDER.length}`)).toBeInTheDocument();
};

describe("KapiQuestionnaireRunner · a repeated section inside another", () => {
  it("goes forward and back course by course, with its count and its step keys", async () => {
    const onStepChange = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={COURSES}
        lists={LISTS}
        cover={false}
        onSubmit={() => {}}
        onStepChange={onStepChange}
      />
    );
    shown(0);
    for (let i = 1; i < ORDER.length; i++) {
      await user.click(screen.getByRole("button", { name: "Siguiente" }));
      shown(i);
      expect(onStepChange).toHaveBeenLastCalledWith(i, expect.objectContaining({ key: ORDER[i]![1] }));
    }
    for (let i = ORDER.length - 2; i >= 0; i--) {
      await user.click(screen.getByRole("button", { name: "Anterior" }));
      shown(i);
    }
  });

  it("skipping a course takes its teachers out of the walk, and undoing it brings them back", async () => {
    const [course, teacher] = COURSES.sections;
    const skippable = {
      ...COURSES,
      sections: [{ ...course!, repeatFor: { list: "materias", allowNotApplicable: true } }, teacher!]
    };
    const { user } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={skippable} lists={LISTS} cover={false} onSubmit={() => {}} />
    );
    const skip = () => screen.getByRole("checkbox", { name: "No corresponde" });
    expect(screen.getByText("Paso 1 de 6")).toBeInTheDocument();
    await user.click(skip());
    expect(screen.getByText("Paso 1 de 4")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByRole("heading", { level: 2, name: "Materia Física" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Anterior" }));
    await user.click(skip());
    expect(screen.getByText("Paso 1 de 6")).toBeInTheDocument();
  });

  it("opens at a saved step", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={COURSES}
        lists={LISTS}
        cover={false}
        defaultStep={4}
        onSubmit={() => {}}
      />
    );
    shown(4);
  });
});
