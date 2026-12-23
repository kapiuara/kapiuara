import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KapiQuestionResult } from "../index";
import type { KapiResultQuestion } from "../index";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import * as fx from "./results.fixtures";

const show = (question: KapiResultQuestion, cutLabel?: string) =>
  renderKapi(<KapiQuestionResult question={question} cutLabel={cutLabel} />);

/** The data table of the chart named by the question. */
const openTable = async (user: ReturnType<typeof renderKapi>["user"], title: string) => {
  const chart = screen.getByRole("group", { name: title });
  await user.click(within(chart).getByRole("radio", { name: "Tabla" }));
  return within(chart).getByRole("table");
};
const cells = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .map((row) => Array.from(row.children, (cell) => cell.textContent));

describe("KapiQuestionResult · total and cut (S4)", () => {
  it("draws both in one chart, paired by option id whatever the order", async () => {
    const { user } = show(fx.yesNo, "Norte");
    expect(screen.getByRole("heading", { level: 3, name: fx.yesNo.title })).toBeInTheDocument();
    expect(cells(await openTable(user, fx.yesNo.title))).toEqual([
      ["Serie", "Sí", "No"],
      ["Total", "≈75 % (90)", "≈25 % (30)"],
      ["Norte", "≈100 % (12)", "≈0 % (0)"]
    ]);
  });

  it("without a filter there is only the total", async () => {
    const { user } = show({ ...fx.yesNo, cut: null });
    expect(cells(await openTable(user, fx.yesNo.title))).toHaveLength(2);
    expect(screen.queryByText("Con filtro")).not.toBeInTheDocument();
  });

  it("each side says how many answered the question, under the title", () => {
    const withAnswers = (detail: KapiResultQuestion["total"], answers: number) =>
      detail.kind === "absent" ? detail : { ...detail, answers };
    const cut = fx.yesNo.cut ?? fx.yesNo.total;
    const question = { ...fx.yesNo, total: withAnswers(fx.yesNo.total, 120) };
    const { rerender } = show({ ...question, cut: withAnswers(cut, 12) }, "Norte");
    const total = screen.getByText("Total · 120 respuestas");
    // Los dos lados en un renglón: son vecinos en el mismo grupo que se acomoda al ancho.
    expect(total.nextElementSibling).toHaveTextContent("Norte · 12 respuestas");
    expect(total.parentElement).toHaveClass("kapi-clusterx");
    rerender(<KapiQuestionResult question={{ ...question, cut: null }} />);
    expect(screen.getByText("120 respuestas")).toBeInTheDocument();
  });

  it("an option that only one side has says so instead of drawing a zero", async () => {
    const { user } = show({
      ...fx.yesNo,
      cut: { kind: "options", options: [fx.option("si", "Sí", 12, 100)] }
    });
    expect(cells(await openTable(user, fx.yesNo.title))[2]).toEqual([
      "Con filtro",
      "≈100 % (12)",
      "Sin respuestas"
    ]);
  });
});

describe("KapiQuestionResult · by type (S5)", () => {
  it("options: long labels, zeros and what was written in «Otro» with its total", () => {
    const { container } = show(fx.multiple);
    expect(container).toHaveTextContent(fx.LONG_LABEL);
    expect(container).toHaveTextContent("≈0 % (0)");
    expect(screen.getByText("Por la radio")).toBeInTheDocument();
    expect(screen.getByText("2 de 7 respuestas")).toBeInTheDocument();
  });

  it("scale: the average of each side and the distribution", () => {
    show(fx.scale, "Norte");
    expect(screen.getByText("Promedio · Total").nextSibling).toHaveTextContent("4,2 de 5");
    expect(screen.getByText("Promedio · Norte").nextSibling).toHaveTextContent("3,9 de 5");
    expect(screen.getByRole("group", { name: fx.scale.title })).toHaveTextContent("≈96.7 % (116)");
  });

  it("number: average, lowest and highest, without rounding them", () => {
    show(fx.numeric);
    expect(screen.getByText("Promedio").nextSibling).toHaveTextContent("6,3 visitas");
    expect(screen.getByText("Mínimo").nextSibling).toHaveTextContent("0,5");
    expect(screen.getByText("Máximo").nextSibling).toHaveTextContent(/^1\.?250$/);
    expect(screen.getByRole("group", { name: fx.numeric.title })).toHaveTextContent("6 o más");
  });

  it("date: the distribution", () => {
    show(fx.dated);
    expect(screen.getByRole("group", { name: fx.dated.title })).toHaveTextContent("≈83.3 % (100)");
  });

  it.each(["number", "date"] as const)(
    "%s: one item per distinct value, so a long distribution opens in parts",
    async (kind) => {
      const distribution = Array.from({ length: 30 }, (_, i) => fx.option(`v${i}`, `valor-${i}`, 1, 3.3));
      const question: KapiResultQuestion = {
        ...fx.dated,
        total:
          kind === "date"
            ? { kind, distribution }
            : { kind, distribution, averageText: "15", minimum: 0, maximum: 29 },
        cut: null
      };
      const { user } = show(question);
      const chart = () => screen.getByRole("group", { name: question.title });
      expect(chart()).toHaveTextContent("valor-11");
      expect(chart()).not.toHaveTextContent("valor-12");
      expect(screen.getByText("12 de 30 valores")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: `Mostrar más: ${question.title}` }));
      expect(chart()).toHaveTextContent("valor-29");
      expect(screen.getByRole("button", { name: `Mostrar menos: ${question.title}` })).toHaveFocus();
    }
  );

  it("matrix: one bar per row and side, with its answers and average", async () => {
    const { user } = show(fx.matrix, "Norte");
    expect(cells(await openTable(user, fx.matrix.title))).toEqual([
      [
        "Serie",
        "La luz · Total · Promedio 2,6 pts · 118 respuestas",
        "La luz · Norte · Promedio 3,0 pts · 11 respuestas",
        "El ruido · Total · 117 respuestas",
        "El ruido · Norte · 12 respuestas"
      ],
      ["Nada", "≈10 % (10)", "≈0 % (0)", "≈50 % (50)", "≈40 % (40)"],
      ["Poco", "≈20 % (20)", "≈0 % (0)", "≈30 % (30)", "≈40 % (40)"],
      ["Mucho", "≈70 % (70)", "≈100 % (100)", "≈20 % (20)", "≈20 % (20)"]
    ]);
  });

  it("matrix: a tiny last option is drawn although the rounded row adds up to more than 100", () => {
    const options = [33.4, 33.4, 33.4, 0.1].map((value, i) => fx.option(`o${i}`, `O${i}`, 1, value));
    const { container } = show({
      ...fx.matrix,
      total: { kind: "matrix", rows: [{ id: "f", label: "Fila", answers: 300, options }] },
      cut: null
    });
    expect(container.querySelectorAll(".kapi-barchart__bar")).toHaveLength(4);
  });

  it("matrix with more columns than colors: a table with every column", () => {
    show(fx.wideMatrix);
    const table = screen.getByRole("table", { name: fx.wideMatrix.title });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(11);
    expect(within(table).getAllByText("≈10 % (10)")).toHaveLength(10);
  });

  it("matrix table with a cut: the row on its own line, then the side with its answers", () => {
    show({ ...fx.wideMatrix, cut: fx.wideMatrix.total }, "Norte");
    const rows = cells(screen.getByRole("table", { name: fx.wideMatrix.title }));
    expect(rows.map(([first]) => first)).toEqual([
      "Fila",
      "Sala norteTotal · 100 respuestas",
      "Sala norteNorte · 100 respuestas"
    ]);
    expect(screen.getAllByText("Sala norte")).toHaveLength(2);
  });

  it("ranking: average position and times first, in the order of the total", () => {
    show(fx.ranking, "Norte");
    expect(cells(screen.getByRole("table", { name: fx.ranking.title }))).toEqual([
      ["Opción", "Posición promedio", "Veces en primer lugar"],
      ["El horarioTotal", "1,4.º", "71"],
      ["El horarioNorte", "1,8.º", "3"],
      ["Las sillasTotal", "2,1.º", "0"],
      ["Las sillasNorte", "1,2.º", "9"]
    ]);
  });

  it("text: a short list with its total, and a button that opens the rest and keeps the focus", async () => {
    const { user } = show(fx.texts);
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByText("5 de 640 respuestas")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: `Mostrar más: ${fx.texts.title}` }));
    expect(screen.getAllByRole("listitem")).toHaveLength(12);
    expect(screen.getByText("12 de 640 respuestas")).toBeInTheDocument();
    const less = screen.getByRole("button", { name: `Mostrar menos: ${fx.texts.title}` });
    expect(less).toHaveFocus();
    await user.click(less);
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });
});

describe("KapiQuestionResult · not enough answers (S6)", () => {
  it.each(fx.absentTotals)("$title: only the message", (question) => {
    const { container } = show(question);
    if (question.total.kind !== "absent") throw new Error("fixture");
    expect(screen.getByText(question.total.message)).toBeInTheDocument();
    expect(container).toHaveTextContent(`${question.title}${question.total.message}`, {
      normalizeWhitespace: true
    });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it.each(fx.absentCuts)("$title: the total stays and the cut gives its message", (question) => {
    const { container } = show(question, "Norte");
    if (question.cut?.kind !== "absent") throw new Error("fixture");
    expect(screen.getByText(question.cut.message)).toBeInTheDocument();
    expect(screen.getByText("Norte")).toBeInTheDocument();
    expect(container).toHaveTextContent(question.total.kind === "text" ? "Comentario 1" : /≈\d/);
  });

  it("the same message on both sides is written once, without naming a side", () => {
    const both = fx.absent("minimum", fx.MINIMUM_MESSAGE);
    show({ ...fx.yesNo, total: both, cut: both }, "Norte");
    expect(screen.getAllByText(fx.MINIMUM_MESSAGE)).toHaveLength(1);
    expect(screen.queryByText("Norte")).not.toBeInTheDocument();
  });

  it("figures that arrive with an absent detail are never drawn", () => {
    const leaky = {
      ...fx.absent("minimum", fx.MINIMUM_MESSAGE),
      count: 3,
      options: [fx.option("x", "X", 3, 100)]
    };
    const { container } = show({ ...fx.yesNo, cut: leaky }, "Norte");
    expect(container).not.toHaveTextContent("≈100 % (3)");
    expect(screen.getByRole("group", { name: fx.yesNo.title })).not.toHaveTextContent("Norte");
  });
});

describe("KapiQuestionResult · received texts (S7)", () => {
  it("the bar, the tooltip and the table write the received percentage", async () => {
    const question: KapiResultQuestion = {
      ...fx.yesNo,
      total: { kind: "options", options: [fx.option("si", "Sí", 1, 33.3333, "un tercio")] },
      cut: null
    };
    const { user } = show(question);
    const chart = screen.getByRole("group", { name: question.title });
    expect(within(chart).getByText("un tercio (1)")).toBeInTheDocument();
    expect(chart).toHaveTextContent("Total · Sí: un tercio (1)");
    expect(await openTable(user, question.title)).toHaveTextContent("un tercio (1)");
    expect(chart).not.toHaveTextContent("33,3");
  });
});

describe("KapiQuestionResult · previous versions (S8)", () => {
  it("marks the question only when it applies", () => {
    const { rerender } = show(fx.yesNo);
    expect(screen.queryByText("Sólo en versiones anteriores")).not.toBeInTheDocument();
    rerender(<KapiQuestionResult question={{ ...fx.yesNo, previousVersionsOnly: true }} />);
    expect(screen.getByText("Sólo en versiones anteriores")).toBeInTheDocument();
  });
});

it("takes its own texts, title level and an id, and passes axe (S9)", async () => {
  const { container } = renderKapi(
    <KapiQuestionResult id="p1" titleAs="h2" question={fx.scale} labels={{ average: "Media" }} />
  );
  expect(container.querySelector("#p1")).not.toBeNull();
  expect(screen.getByRole("heading", { level: 2, name: fx.scale.title })).toBeInTheDocument();
  expect(screen.getByText("Media · Total")).toBeInTheDocument();
  expect(await axe(container)).toHaveNoViolations();
});
