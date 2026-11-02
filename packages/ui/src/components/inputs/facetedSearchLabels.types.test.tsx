/**
 * El defecto concreto que motivó el barrido genérico de `components/labels.types.test.tsx`: la clave
 * del prefijo del campo de fecha se llamaba `valueOf`, y con ese nombre un override parcial de
 * CUALQUIER otra clave no compilaba (`labels={{ placeholder: "Buscar…" }}` daba TS2322 hablando de
 * `valueOf`). Acá se fija el nombre nuevo y que el override parcial vuelva a compilar; el barrido
 * genérico cubre la clase entera para todos los labels de la librería.
 */
import { describe, expectTypeOf, it } from "vitest";
import { DEFAULT_FACETED_SEARCH_LABELS, type KapiFacetedSearchLabels } from "./KapiFacetedSearch";
import type { KapiLabelsOverride } from "../labelsLogic";

describe("tipos de los textos de KapiFacetedSearch", () => {
  it("un override parcial de una sola clave compila (el contrato de `labels`)", () => {
    const partial: KapiLabelsOverride<KapiFacetedSearchLabels> = { placeholder: "Buscar…" };
    expectTypeOf(partial.placeholder).toEqualTypeOf<string | undefined>();
    const empty: KapiLabelsOverride<KapiFacetedSearchLabels> = {};
    void empty;
    const undef: KapiLabelsOverride<KapiFacetedSearchLabels> = { placeholder: undefined };
    void undef;
  });

  it("el prefijo del campo de fecha se llama `valuePrefix`", () => {
    expectTypeOf<KapiFacetedSearchLabels["valuePrefix"]>().toEqualTypeOf<string>();
    expectTypeOf(DEFAULT_FACETED_SEARCH_LABELS.valuePrefix).toEqualTypeOf<string>();
  });

  it("`valueOf` ya no es una clave de labels", () => {
    expectTypeOf<"valueOf">().not.toExtend<keyof KapiFacetedSearchLabels>();
    // @ts-expect-error — BREAKING: `valueOf` se renombró a `valuePrefix`.
    const renamed: KapiLabelsOverride<KapiFacetedSearchLabels> = { valueOf: "Valor de" };
    void renamed;
  });
});
