import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KapiQuestionnaireRunner } from "../index";
import type { KapiFormAnswers, KapiQuestionnaire } from "../model";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import { everyTypePlain } from "./walkthrough.fixtures";

/* What surrounds a question's control: the accessible names its title gives, the number field, the
   button that clears an answer and where the ends of a scale matrix are said. */

const ANSWERED: KapiFormAnswers = { answers: { number: { number: 30 }, yesno: { yesNo: true } } };

describe("KapiQuestionnaireRunner · the title is the label of the control", () => {
  it("gives every control the same accessible name as its plain title", () => {
    renderKapi(
      <KapiQuestionnaireRunner questionnaire={everyTypePlain()} cover={false} onSubmit={() => {}} />
    );
    expect(screen.getByRole("textbox", { name: "1. T short" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "2. T long" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "3. T number" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "5. T yesno" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "6. T single" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "7. T dropdown" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "9. T scale" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "10. T matrix" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "11. T ranking" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "14. T consent" })).toBeInTheDocument();
  });
});

describe("KapiQuestionnaireRunner · the number question", () => {
  it("reads from the start, in a box of its own width under a full-width title", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        defaultValue={ANSWERED}
        onSubmit={() => {}}
      />
    );
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "3. T number" });
    expect(input).toHaveValue("30");
    expect(input).toHaveClass("kapi-numberinput--start");
    expect(input.style.width).toBe("min(160px, var(--kapi-field-avail, 100%))");
    // Only the box is narrow: the field keeps the row for the title and the help.
    expect(input.closest(".kapi-field")?.getAttribute("style")).toBeNull();
  });
});

describe("KapiQuestionnaireRunner · the button that clears an answer", () => {
  it("is a link-shaped button: no box, so its text starts where the control starts", () => {
    renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={everyTypePlain()}
        cover={false}
        defaultValue={ANSWERED}
        onSubmit={() => {}}
      />
    );
    const button = screen.getByRole("button", { name: "Borrar mi respuesta: 5. T yesno" });
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveClass("kapi-btn--link");
    expect(button).not.toHaveClass("kapi-btn--ghost");
  });
});

const SCALE_MATRIX: KapiQuestionnaire = {
  schemaVersion: 1,
  id: "matriz",
  title: "Matriz",
  sections: [
    {
      id: "s",
      title: "Sección",
      questions: [
        {
          id: "atencion",
          type: "matrix",
          title: "Califica la atención",
          help: "De 1 (muy malo) a 5 (muy bueno).",
          rows: [
            { id: "espera", label: "La espera" },
            { id: "trato", label: "El trato" }
          ],
          scale: { from: 1, to: 5, fromLabel: "Pésimo", toLabel: "Excelente" }
        }
      ]
    }
  ]
};

describe("KapiQuestionnaireRunner · the ends of a scale matrix", () => {
  it("go in the header of the first and the last column, not in the help", async () => {
    const { container } = renderKapi(
      <KapiQuestionnaireRunner questionnaire={SCALE_MATRIX} cover={false} onSubmit={() => {}} />
    );
    const group = screen.getByRole("group", { name: "1. Califica la atención" });
    // The help is the author's, as written: the runner adds nothing to it.
    expect(group).toHaveAccessibleDescription("De 1 (muy malo) a 5 (muy bueno).");
    expect(
      within(group)
        .getAllByRole("columnheader")
        .map((th) => th.textContent)
    ).toEqual(["1 Pésimo", "2", "3", "4", "5 Excelente"]);
    // Each end is said once per place: once in its header, once in the name of each of its options.
    expect(within(group).getByRole("table").querySelectorAll("thead .kapi-matrix__coldesc")).toHaveLength(2);
    expect(within(group).getByRole("radio", { name: "La espera 1 Pésimo" })).toBeInTheDocument();
    expect(within(group).getByRole("radio", { name: "La espera 3" })).toBeInTheDocument();
    expect(within(group).getByRole("radio", { name: "El trato 5 Excelente" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("a scale without texts on its ends draws plain numbers", () => {
    const [section] = SCALE_MATRIX.sections;
    const [question] = section!.questions;
    const bare: KapiQuestionnaire = {
      ...SCALE_MATRIX,
      sections: [
        { ...section!, questions: [{ ...question!, scale: { from: 1, to: 3 } } as typeof question & object] }
      ]
    };
    renderKapi(<KapiQuestionnaireRunner questionnaire={bare} cover={false} onSubmit={() => {}} />);
    expect(screen.getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["1", "2", "3"]);
  });
});
