import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { KapiQuestionnaireRunner } from "../index";
import type { KapiQuestionnaire } from "../index";
import { renderKapi } from "../test/renderKapi";

const DATED: KapiQuestionnaire = {
  schemaVersion: 1,
  id: "fechas",
  title: "Fechas",
  sections: [
    { id: "s1", title: "Primera", questions: [{ id: "fecha", type: "date", title: "Fecha" }] },
    { id: "s2", title: "Segunda", questions: [{ id: "nota", type: "short_text", title: "Nota" }] }
  ]
};

it("does not move on with a typed date that was not accepted", async () => {
  const { user } = renderKapi(<KapiQuestionnaireRunner questionnaire={DATED} onSubmit={() => {}} />);
  const field = () => screen.getByRole("textbox", { name: /Fecha/ });
  const next = () => screen.getByRole("button", { name: "Siguiente" });
  await user.click(screen.getByRole("button", { name: "Comenzar" }));
  await user.type(field(), "01102026");
  await user.tab();
  await user.clear(field());
  await user.type(field(), "45");
  await user.click(next());
  expect(field()).toHaveValue("45");
  expect(field()).toHaveFocus();
  await user.clear(field());
  await user.type(field(), "02102026");
  await user.click(next());
  expect(screen.getByRole("textbox", { name: /Nota/ })).toBeInTheDocument();
});
