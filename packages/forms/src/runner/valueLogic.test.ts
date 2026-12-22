import { describe, expect, it } from "vitest";
import {
  acceptAttribute,
  amountsToValue,
  consentToValue,
  dateToIso,
  dateToValue,
  isoToDate,
  matrixColumnIds,
  matrixMultiToValue,
  matrixSingleToValue,
  multipleChoiceToValue,
  numberToValue,
  rankingSize,
  rankingToValue,
  scaleValues,
  singleChoiceToValue,
  textToValue,
  toControlChoice,
  unansweredMatrixRows,
  valueToMatrixMulti,
  valueToMatrixSingle,
  valueToMultipleChoice,
  valueToRanking,
  valueToSingleChoice,
  valueToYesNo,
  yesNoToValue
} from "./valueLogic";
import { offersClearAnswer } from "./valueLogic";
import type { KapiFormMatrixQuestion, KapiFormRankingQuestion } from "../model";

const OTHER = "__other__";

describe("texto, número, sí o no y consentimiento", () => {
  it("sin contenido no hay respuesta", () => {
    expect(textToValue("")).toBeUndefined();
    expect(textToValue(" a ")).toEqual({ text: " a " });
    expect(numberToValue(null)).toBeUndefined();
    expect(numberToValue(Number.NaN)).toBeUndefined();
    expect(numberToValue(0)).toEqual({ number: 0 });
    expect(consentToValue(false)).toBeUndefined();
    expect(consentToValue(true)).toEqual({ accepted: true });
  });

  it("sí o no va y vuelve", () => {
    expect(yesNoToValue("yes")).toEqual({ yesNo: true });
    expect(yesNoToValue("no")).toEqual({ yesNo: false });
    expect(valueToYesNo({ yesNo: false })).toBe("no");
    expect(valueToYesNo({ yesNo: true })).toBe("yes");
    expect(valueToYesNo(undefined)).toBeNull();
  });
});

describe("fechas", () => {
  it("una fecha se guarda por su día local", () => {
    expect(dateToIso(new Date(2026, 2, 3, 23, 59))).toBe("2026-03-03");
    expect(dateToValue(new Date(2026, 11, 31))).toEqual({ date: "2026-12-31" });
    expect(dateToValue(null)).toBeUndefined();
    expect(dateToValue(new Date(Number.NaN))).toBeUndefined();
  });

  it("vuelve a ser una fecha local a medianoche", () => {
    const date = isoToDate("2026-03-03");
    expect([date?.getFullYear(), date?.getMonth(), date?.getDate(), date?.getHours()]).toEqual([
      2026, 2, 3, 0
    ]);
    expect(dateToIso(isoToDate("0099-01-02") as Date)).toBe("0099-01-02");
  });

  it("lo que no es una fecha da null", () => {
    expect(isoToDate("2026-02-31")).toBeNull();
    expect(isoToDate("03/03/2026")).toBeNull();
    expect(isoToDate(undefined)).toBeNull();
  });
});

describe("opciones", () => {
  it("«Otro» se llama distinto en el control", () => {
    expect(toControlChoice("other", OTHER)).toBe(OTHER);
    expect(toControlChoice("rojo", OTHER)).toBe("rojo");
    expect(valueToSingleChoice({ option: "other", other: "x" }, OTHER)).toBe(OTHER);
    expect(valueToSingleChoice(undefined, OTHER)).toBeNull();
    expect(valueToMultipleChoice({ options: ["a", "other"] }, OTHER)).toEqual(["a", OTHER]);
    expect(valueToMultipleChoice(undefined, OTHER)).toEqual([]);
  });

  it("el texto de «Otro» viaja sólo con «Otro» elegida", () => {
    expect(singleChoiceToValue("rojo", "algo", OTHER)).toEqual({ option: "rojo" });
    expect(singleChoiceToValue(OTHER, "algo", OTHER)).toEqual({ option: "other", other: "algo" });
    expect(singleChoiceToValue(OTHER, "", OTHER)).toEqual({ option: "other", other: "" });
    expect(singleChoiceToValue(null, "algo", OTHER)).toBeUndefined();
    expect(multipleChoiceToValue(["a", OTHER], "algo", OTHER)).toEqual({
      options: ["a", "other"],
      other: "algo"
    });
    expect(multipleChoiceToValue(["a"], "algo", OTHER)).toEqual({ options: ["a"] });
    expect(multipleChoiceToValue([], "algo", OTHER)).toBeUndefined();
  });
});

describe("escala", () => {
  it("lista los valores del rango", () => {
    expect(scaleValues({ from: 0, to: 3 })).toEqual([0, 1, 2, 3]);
    expect(scaleValues({ from: 3, to: 1 })).toEqual([]);
    expect(scaleValues({ from: 0.5, to: 3 })).toEqual([]);
  });
});

describe("matriz", () => {
  const rows = [
    { id: "r1", label: "Uno" },
    { id: "r2", label: "Dos" }
  ];
  const withOptions: KapiFormMatrixQuestion = {
    id: "m",
    type: "matrix",
    title: "m",
    rows,
    options: [
      { id: "a", label: "A" },
      { id: "b", label: "B" }
    ]
  };
  const withScale: KapiFormMatrixQuestion = {
    id: "m",
    type: "matrix",
    title: "m",
    rows,
    scale: { from: 1, to: 3 }
  };
  const multiple: KapiFormMatrixQuestion = { ...withOptions, multiple: true };

  it("las columnas son las opciones o los valores de la escala", () => {
    expect(matrixColumnIds(withOptions)).toEqual(["a", "b"]);
    expect(matrixColumnIds(withScale)).toEqual(["1", "2", "3"]);
  });

  it("una opción por fila va y vuelve", () => {
    const value = matrixSingleToValue(withOptions, { r2: "b" });
    expect(value).toEqual({ rows: { r2: { option: "b" } } });
    expect(valueToMatrixSingle(withOptions, value)).toEqual({ r2: "b" });
    expect(matrixSingleToValue(withOptions, {})).toBeUndefined();
  });

  it("con escala la celda es un número", () => {
    const value = matrixSingleToValue(withScale, { r1: "3" });
    expect(value).toEqual({ rows: { r1: { number: 3 } } });
    expect(valueToMatrixSingle(withScale, value)).toEqual({ r1: "3" });
  });

  it("varias opciones por fila van y vuelven; una fila vacía sale del valor", () => {
    const value = matrixMultiToValue(multiple, { r1: ["a", "b"], r2: [] });
    expect(value).toEqual({ rows: { r1: { options: ["a", "b"] } } });
    expect(valueToMatrixMulti(multiple, value)).toEqual({ r1: ["a", "b"] });
  });

  it("una fila que la pregunta no tiene no entra", () => {
    expect(matrixSingleToValue(withOptions, { ajena: "a" })).toBeUndefined();
  });

  it("lista las filas sin responder", () => {
    expect(unansweredMatrixRows(withOptions, { rows: { r2: { option: "b" } } })).toEqual(["r1"]);
    expect(unansweredMatrixRows(multiple, undefined)).toEqual(["r1", "r2"]);
    expect(unansweredMatrixRows(withScale, { rows: { r1: { number: 1 }, r2: { number: 2 } } })).toEqual([]);
  });
});

describe("orden", () => {
  const options = ["a", "b", "c", "d"].map((id) => ({ id, label: id }));
  const all: KapiFormRankingQuestion = { id: "r", type: "ranking", title: "r", options };
  const top2: KapiFormRankingQuestion = { ...all, max: 2 };

  it("cuentan todas las opciones, o las primeras `max`", () => {
    expect(rankingSize(all)).toBe(4);
    expect(rankingSize(top2)).toBe(2);
    expect(rankingSize({ ...all, max: 9 })).toBe(4);
  });

  it("guarda sólo los lugares que cuentan", () => {
    expect(rankingToValue(all, ["d", "c", "b", "a"])).toEqual({ order: ["d", "c", "b", "a"] });
    expect(rankingToValue(top2, ["d", "c", "b", "a"])).toEqual({ order: ["d", "c"] });
    expect(rankingToValue(all, [])).toBeUndefined();
  });

  it("el control recibe el orden completo: lo ordenado y, debajo, el resto", () => {
    const ids = options.map((o) => o.id);
    expect(valueToRanking(ids, { order: ["d", "c"] })).toEqual(["d", "c", "a", "b"]);
    expect(valueToRanking(ids, undefined)).toEqual([]);
    expect(valueToRanking(ids, { order: ["zzz"] })).toEqual([]);
  });
});

describe("reparto y archivos", () => {
  it("las opciones sin número no entran al reparto", () => {
    expect(amountsToValue({ a: 40, b: undefined, c: 0 })).toEqual({ amounts: { a: 40, c: 0 } });
    expect(amountsToValue({})).toBeUndefined();
  });

  it("`accept` se arma como el atributo", () => {
    expect(acceptAttribute([".pdf", "image/*"])).toBe(".pdf,image/*");
    expect(acceptAttribute([])).toBeUndefined();
    expect(acceptAttribute(undefined)).toBeUndefined();
  });
});

describe("offersClearAnswer", () => {
  const question = (type: string, extra: object = {}) => ({ id: "q", type, title: "Q", ...extra }) as never;

  it("offers it on the types that cannot go back to unanswered from their own control", () => {
    for (const type of ["yes_no", "single_choice", "scale", "ranking", "matrix"]) {
      expect(offersClearAnswer(question(type))).toBe(true);
    }
  });

  it("does not offer it on a multiple matrix nor on types that empty from their control", () => {
    expect(offersClearAnswer(question("matrix", { multiple: true }))).toBe(false);
    for (const type of [
      "short_text",
      "long_text",
      "number",
      "date",
      "multiple_choice",
      "constant_sum",
      "file",
      "consent"
    ]) {
      expect(offersClearAnswer(question(type))).toBe(false);
    }
  });
});
