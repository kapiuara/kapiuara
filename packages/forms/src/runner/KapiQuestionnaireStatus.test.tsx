import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DEFAULT_QUESTIONNAIRE_LABELS, KapiQuestionnaireCover, KapiQuestionnaireStatus } from "../index";
import type { KapiQuestionnaireStatusValue } from "../index";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import { WALK } from "./runner.fixtures";

const tx = DEFAULT_QUESTIONNAIRE_LABELS;
const STATUSES: [KapiQuestionnaireStatusValue, string, string][] = [
  ["submitted", tx.statusSubmittedTitle, tx.statusSubmittedDescription],
  ["closed", tx.statusClosedTitle, tx.statusClosedDescription],
  ["not_open", tx.statusNotOpenTitle, tx.statusNotOpenDescription],
  ["already_answered", tx.statusAlreadyAnsweredTitle, tx.statusAlreadyAnsweredDescription],
  ["not_found", tx.statusNotFoundTitle, tx.statusNotFoundDescription],
  ["expired", tx.statusExpiredTitle, tx.statusExpiredDescription]
];

describe("KapiQuestionnaireStatus", () => {
  it.each(STATUSES)("%s: título y detalle de los textos", (status, title, description) => {
    renderKapi(<KapiQuestionnaireStatus status={status} />);
    expect(screen.getByRole("heading", { level: 2, name: title })).toBeInTheDocument();
    expect(screen.getByText(description)).toBeInTheDocument();
  });

  it("acepta textos propios y una acción, y pasa axe", async () => {
    const { container } = renderKapi(
      <KapiQuestionnaireStatus
        status="submitted"
        labels={{ statusSubmittedTitle: "Listo" }}
        action={<a href="/inicio">Volver al inicio</a>}
      />
    );
    expect(screen.getByRole("heading", { name: "Listo" })).toBeInTheDocument();
    expect(screen.getByText(tx.statusSubmittedDescription)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver al inicio" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiQuestionnaireCover", () => {
  it("suelta: título, cantidad de preguntas y «Comenzar»", async () => {
    let started = 0;
    const { user } = renderKapi(
      <KapiQuestionnaireCover questionnaire={WALK} anonymous={false} onStart={() => started++} />
    );
    expect(screen.getByRole("heading", { level: 2, name: "Encuesta de uso" })).toBeInTheDocument();
    expect(screen.getByText("3 preguntas")).toBeInTheDocument();
    expect(screen.getByText(tx.identifiedNotice)).toBeInTheDocument();
    expect(screen.queryByText(/minuto/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Comenzar" }));
    expect(started).toBe(1);
  });
});
