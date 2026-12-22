import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiConstantSum } from "./KapiConstantSum";
import { KapiMatrix } from "./KapiMatrix";
import { KapiRankList } from "./KapiRankList";

/*
 * 2.52.1: the three group controls of a questionnaire always announced their error, so a form with
 * a `KapiErrorSummary` (which announces once) read every message twice.
 */
const OPTIONS = [
  { id: "a", label: "A" },
  { id: "b", label: "B" }
] as const;

const CONTROLS = {
  KapiMatrix: (announce?: boolean) => (
    <KapiMatrix
      label="Grupo"
      rows={OPTIONS}
      columns={OPTIONS}
      error="Falta responder"
      errorAnnounce={announce}
    />
  ),
  KapiRankList: (announce?: boolean) => (
    <KapiRankList label="Grupo" options={OPTIONS} error="Falta responder" errorAnnounce={announce} />
  ),
  KapiConstantSum: (announce?: boolean) => (
    <KapiConstantSum
      label="Grupo"
      options={OPTIONS}
      total={100}
      error="Falta responder"
      errorAnnounce={announce}
    />
  )
};

describe.each(Object.entries(CONTROLS))("%s · errorAnnounce", (_name, render) => {
  it("announces its error by default", () => {
    renderKapi(render());
    expect(screen.getByRole("alert")).toHaveTextContent("Falta responder");
  });

  it("with errorAnnounce={false} shows the error without an alert and keeps it tied to the group", () => {
    renderKapi(render(false));
    expect(screen.queryByRole("alert")).toBeNull();
    const message = screen.getByText("Falta responder");
    const id = message.closest("[id]")!.id;
    expect(screen.getByRole("group", { name: /Grupo/ }).getAttribute("aria-describedby")).toContain(id);
  });
});
