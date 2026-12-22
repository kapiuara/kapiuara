import { describe, expect, it } from "vitest";
import { DEFAULT_QUESTIONNAIRE_LABELS as tx } from "../labels";
import { scaleDisplay } from "./scaleLogic";

const none = { fromLabel: "", toLabel: "" };

describe("scaleDisplay", () => {
  it("sin preset usa los textos de la pregunta en los extremos", () => {
    const display = scaleDisplay({ from: 1, to: 5 }, { fromLabel: "Poco", toLabel: "Mucho" }, tx);
    expect(display.points).toEqual([1, 2, 3, 4, 5].map((value) => ({ value })));
    expect(display).toMatchObject({ startLabel: "Poco", endLabel: "Mucho", narrow: false });
  });

  it("un NPS sin textos toma los del preset y en angosto pasa a lista", () => {
    const display = scaleDisplay({ from: 0, to: 10, preset: "nps" }, none, tx);
    expect(display.points).toHaveLength(11);
    expect(display).toMatchObject({ startLabel: tx.npsStart, endLabel: tx.npsEnd, narrow: true });
  });

  it("una escala de acuerdo lleva un texto por punto", () => {
    const five = scaleDisplay({ from: 1, to: 5, preset: "likert5" }, none, tx);
    expect(five.points.map((point) => point.label)).toEqual([...tx.likert5]);
    expect(five.startLabel).toBeUndefined();
    const seven = scaleDisplay({ from: 1, to: 7, preset: "likert7" }, none, tx);
    expect(seven.points.map((point) => point.label)).toEqual([...tx.likert7]);
  });

  it("los textos de la pregunta ganan sobre los del preset", () => {
    const display = scaleDisplay(
      { from: 1, to: 5, preset: "likert5" },
      { fromLabel: "Nunca", toLabel: "" },
      tx
    );
    expect(display.points.every((point) => point.label === undefined)).toBe(true);
    expect(display).toMatchObject({ startLabel: "Nunca", endLabel: undefined });
  });

  it("un preset con otro rango no impone sus textos por punto", () => {
    const display = scaleDisplay({ from: 0, to: 4, preset: "likert5" }, none, tx);
    expect(display.points.every((point) => point.label === undefined)).toBe(true);
  });

  it("el diferencial semántico sólo tiene los textos que trae", () => {
    const display = scaleDisplay(
      { from: 1, to: 7, preset: "semantic" },
      { fromLabel: "Lento", toLabel: "Rápido" },
      tx
    );
    expect(display).toMatchObject({ startLabel: "Lento", endLabel: "Rápido" });
  });
});
