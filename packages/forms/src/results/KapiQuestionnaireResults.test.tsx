import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { KapiQuestionnaireResults } from "../index";
import type { KapiQuestionnaireResultsProps, KapiResultFilterValue, KapiResultQuestion } from "../index";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import * as fx from "./results.fixtures";

const base: KapiQuestionnaireResultsProps = {
  results: fx.RESULTS,
  filterValue: {},
  onFilterChange: () => undefined
};
const uncut = {
  ...fx.RESULTS,
  sections: fx.RESULTS.sections.map((section) => ({
    ...section,
    cut: null,
    questions: section.questions.map((question) => ({ ...question, cut: null }))
  }))
};

describe("KapiQuestionnaireResults", () => {
  it("S1 · participation with the received percentage, included, pending, minimum and notice", () => {
    renderKapi(<KapiQuestionnaireResults {...base} />);
    const block = screen.getByRole("region", { name: "Participación" });
    for (const text of ["300", "120", "40,0 % exacto", "131", "128 incluidas · 3 pendientes"])
      expect(within(block).getByText(text)).toBeInTheDocument();
    expect(block).toHaveTextContent("a partir de 5 respuestas");
    expect(screen.getByText("Las respuestas nuevas entran cada noche.")).toBeInTheDocument();
  });

  it("the note about the minimum is inside the card of the answers", () => {
    renderKapi(<KapiQuestionnaireResults {...base} />);
    const card = screen.getByText("Respuestas").closest<HTMLElement>(".kapi-statcard");
    expect(within(card!).getByText(/a partir de 5 respuestas/)).toBeInTheDocument();
    expect(within(card!).getByText("128 incluidas · 3 pendientes")).toBeInTheDocument();
  });

  it("the heading of a section, its marks and its counts are inside a card, apart from the questions", () => {
    renderKapi(<KapiQuestionnaireResults {...base} results={uncut} sectionLevel={3} />);
    const heading = screen.getByRole("heading", { level: 3, name: "Sobre el uso" });
    const card = heading.closest<HTMLElement>(".kapi-panelcard");
    expect(within(card!).getByText("120 respuestas")).toBeInTheDocument();
    expect(within(card!).getAllByRole("heading")).toEqual([heading]);
    expect(screen.getAllByRole("heading", { level: 4 }).length).toBeGreaterThan(0);
  });

  it("S1 · an open survey, without invitations, shows only its answers", () => {
    const participation = { ...fx.RESULTS.participation, invited: 0, responded: 0, percentage: 0 };
    renderKapi(<KapiQuestionnaireResults {...base} results={{ ...fx.RESULTS, participation }} />);
    const block = screen.getByRole("region", { name: "Participación" });
    expect(within(block).getByText("131")).toBeInTheDocument();
    expect(within(block).queryByText("Personas invitadas")).not.toBeInTheDocument();
    expect(within(block).queryByText("Respondieron")).not.toBeInTheDocument();
  });

  it("S2 · a disabled filter cannot be opened", () => {
    const filters = fx.RESULTS.filters.map((filter) => ({ ...filter, disabled: filter.id === "turno" }));
    renderKapi(<KapiQuestionnaireResults {...base} results={{ ...fx.RESULTS, filters }} />);
    expect(screen.getByRole("combobox", { name: "Turno" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Sede" })).toBeEnabled();
  });

  it("S2 · clearing skips a disabled filter when it moves the focus", async () => {
    const filters = fx.RESULTS.filters.map((filter) => ({ ...filter, disabled: filter.id === "sede" }));
    const { user } = renderKapi(
      <KapiQuestionnaireResults {...base} results={{ ...fx.RESULTS, filters }} filterValue={{ turno: "m" }} />
    );
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveFocus();
  });

  it("S2 · the app's own fields share the bar, its count and «Limpiar filtros»", async () => {
    const onFilterChange = vi.fn();
    const onClearFilters = vi.fn();
    const own = {
      filterFields: <input aria-label="Desde" />,
      activeFilterFields: 1,
      onFilterChange,
      onClearFilters
    };
    const { user, rerender } = renderKapi(<KapiQuestionnaireResults {...base} {...own} />);
    expect(screen.getByRole("textbox", { name: "Desde" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
    expect(onFilterChange).not.toHaveBeenCalled();
    rerender(<KapiQuestionnaireResults {...base} {...own} results={{ ...fx.RESULTS, filters: [] }} />);
    expect(screen.getByRole("textbox", { name: "Desde" })).toBeInTheDocument();
  });

  it("S4 · the app can name the cut and describe it before the questions", () => {
    renderKapi(
      <KapiQuestionnaireResults
        {...base}
        filterValue={{ sede: "n" }}
        cutLabel="Norte, desde marzo"
        cutSummary={<p>12 respuestas, del 3 al 9 de marzo</p>}
      />
    );
    expect(screen.getByText("Norte, desde marzo · 12 respuestas · 2 no corresponde")).toBeInTheDocument();
    const summary = screen.getByText("12 respuestas, del 3 al 9 de marzo");
    const section = screen.getByRole("heading", { name: "Sobre el uso" });
    expect(summary.compareDocumentPosition(section)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("S6 · hidden counts are not drawn, and the other side keeps its name", () => {
    const [uso, salas] = fx.RESULTS.sections;
    if (uso === undefined || salas === undefined) throw new Error("fixture");
    const sections = [
      { ...uso, cut: "hidden" as const },
      { ...salas, total: "hidden" as const, cut: null }
    ];
    renderKapi(<KapiQuestionnaireResults {...base} results={{ ...fx.RESULTS, sections }} />);
    expect(screen.getByText("Total · 120 respuestas")).toBeInTheDocument();
    expect(screen.queryByText(/210 respuestas/)).not.toBeInTheDocument();
  });

  it("S2 · a filter reports the whole value, and an unavailable option cannot be chosen", async () => {
    const onFilterChange = vi.fn();
    const { user } = renderKapi(
      <KapiQuestionnaireResults {...base} filterValue={{ turno: "m" }} onFilterChange={onFilterChange} />
    );
    await user.click(screen.getByRole("combobox", { name: "Sede" }));
    const south = screen.getByRole("option", { name: "Sur" });
    expect(south).toHaveAttribute("aria-disabled", "true");
    await user.click(south);
    expect(onFilterChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("option", { name: "Norte" }));
    expect(onFilterChange).toHaveBeenLastCalledWith({ turno: "m", sede: "n" });
    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    await user.click(screen.getByRole("option", { name: "Todas las respuestas" }));
    expect(onFilterChange).toHaveBeenLastCalledWith({});
  });

  it("S2 · clearing the filters empties the value and keeps the focus in the filters", async () => {
    const Controlled = () => {
      const [value, setValue] = useState<KapiResultFilterValue>({ sede: "n" });
      return <KapiQuestionnaireResults {...base} filterValue={value} onFilterChange={setValue} />;
    };
    const { user } = renderKapi(<Controlled />);
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Sede" })).toHaveFocus();
  });

  it("S2 · while loading, the filters keep the focus and no figure of the old cut stays", async () => {
    const Refetching = () => {
      const [value, setValue] = useState<KapiResultFilterValue>({});
      return (
        <KapiQuestionnaireResults
          {...base}
          filterValue={value}
          onFilterChange={setValue}
          loading={value.sede !== undefined}
        />
      );
    };
    const { user } = renderKapi(<Refetching />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await user.click(screen.getByRole("combobox", { name: "Sede" }));
    await user.click(screen.getByRole("option", { name: "Norte" }));
    expect(screen.getByRole("status")).toHaveTextContent("Actualizando los resultados…");
    // A live region inside a busy one may stay silent.
    expect(screen.getByRole("status").closest("[aria-busy='true']")).toBeNull();
    expect(document.querySelectorAll("[aria-busy='true']")).toHaveLength(1);
    expect(screen.getByRole("combobox", { name: "Sede" })).toHaveFocus();
    expect(screen.queryByRole("heading", { name: fx.yesNo.title })).not.toBeInTheDocument();
  });

  it("S3 · sections and questions in the received order, with counts and the repeated mark", () => {
    renderKapi(<KapiQuestionnaireResults {...base} results={uncut} />);
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual(
      fx.RESULTS.sections.flatMap((section) => [section.title, ...section.questions.map((q) => q.title)])
    );
    const repeated = screen.getByRole("region", { name: "Sobre cada sala" });
    expect(within(repeated).getByText("Se responde más de una vez")).toBeInTheDocument();
    expect(within(repeated).getByText("210 respuestas · 14 no corresponde")).toBeInTheDocument();
    expect(screen.getAllByText("Se responde más de una vez")).toHaveLength(1);
  });

  it("S4 · the cut is named by the chosen values", () => {
    renderKapi(<KapiQuestionnaireResults {...base} filterValue={{ turno: "m", sede: "n" }} />);
    const uso = screen.getByRole("region", { name: "Sobre el uso" });
    expect(within(uso).getByText("Norte, Mañana · 12 respuestas · 2 no corresponde")).toBeInTheDocument();
    expect(within(uso).getByRole("group", { name: fx.yesNo.title })).toHaveTextContent("Norte, Mañana");
  });

  it("a question repeats its answers only when they are not the ones of its section", () => {
    const answered = (total: number, cut: number): KapiResultQuestion => ({
      ...fx.yesNo,
      total: { kind: "options", options: [fx.option("si", "Sí", 9, 100)], answers: total },
      cut: { kind: "options", options: [fx.option("si", "Sí", 9, 100)], answers: cut }
    });
    const section = {
      id: "s",
      title: "Sección",
      total: { answers: 120, notApplicable: 0 },
      cut: { answers: 12, notApplicable: 0 },
      questions: [
        { ...answered(120, 12), id: "a", title: "Igual" },
        { ...answered(120, 9), id: "b", title: "Distinta" }
      ]
    };
    const { rerender } = renderKapi(
      <KapiQuestionnaireResults
        {...base}
        results={{ ...fx.RESULTS, sections: [section] }}
        filterValue={{ sede: "n" }}
      />
    );
    expect(screen.getAllByText("Total · 120 respuestas")).toHaveLength(2);
    expect(screen.getAllByText("Norte · 12 respuestas")).toHaveLength(1);
    expect(screen.getByText("Norte · 9 respuestas")).toBeInTheDocument();
    // Si la sección no muestra sus cantidades, cada pregunta dice las suyas.
    rerender(
      <KapiQuestionnaireResults
        {...base}
        results={{ ...fx.RESULTS, sections: [{ ...section, total: "hidden", cut: "hidden" }] }}
        filterValue={{ sede: "n" }}
      />
    );
    expect(screen.getAllByText("Total · 120 respuestas")).toHaveLength(2);
    expect(screen.getAllByText("Norte · 12 respuestas")).toHaveLength(1);
  });

  it("S6 · the counts of a section cut under the minimum are not drawn", () => {
    renderKapi(<KapiQuestionnaireResults {...base} filterValue={{ sede: "n" }} />);
    const salas = screen.getByRole("region", { name: "Sobre cada sala" });
    expect(within(salas).getByText("Total · 210 respuestas · 14 no corresponde")).toBeInTheDocument();
    expect(salas).not.toHaveTextContent("3 respuestas");
  });

  it("draws the actions of the app, with and without filters", () => {
    const actions = <button type="button">Descargar</button>;
    const { rerender } = renderKapi(<KapiQuestionnaireResults {...base} actions={actions} />);
    expect(screen.getByRole("button", { name: "Descargar" })).toBeInTheDocument();
    rerender(
      <KapiQuestionnaireResults {...base} results={{ ...fx.RESULTS, filters: [] }} actions={actions} />
    );
    expect(screen.getByRole("button", { name: "Descargar" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filtros" })).not.toBeInTheDocument();
  });

  it("S9 · a full screen passes axe, with a filter and while loading", async () => {
    const { container, rerender } = renderKapi(
      <KapiQuestionnaireResults {...base} filterValue={{ sede: "n" }} />
    );
    expect(await axe(container)).toHaveNoViolations();
    rerender(<KapiQuestionnaireResults {...base} filterValue={{ sede: "n" }} loading />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
