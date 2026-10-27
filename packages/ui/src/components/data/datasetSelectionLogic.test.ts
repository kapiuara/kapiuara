import { describe, expect, it } from "vitest";
import {
  datasetActionLabel,
  datasetHintLabel,
  datasetNoticeState,
  datasetSelectedLabel
} from "./datasetSelectionLogic";

const base = { headerState: "all", shown: 10, total: 100, selected: false } as const;

describe("datasetNoticeState", () => {
  it("ofrece extender cuando la tabla tiene todo seleccionado y hay más afuera", () => {
    expect(datasetNoticeState(base)).toBe("offer");
  });
  it("«selected» gana sobre cualquier otro estado", () => {
    expect(datasetNoticeState({ ...base, selected: true })).toBe("selected");
    expect(datasetNoticeState({ ...base, headerState: "none", selected: true })).toBe("selected");
    expect(datasetNoticeState({ ...base, total: 10, selected: true })).toBe("selected");
  });
  it("no ofrece nada si no hay más filas afuera", () => {
    expect(datasetNoticeState({ ...base, total: 10 })).toBe("none");
    expect(datasetNoticeState({ ...base, total: 3 })).toBe("none");
  });
  it("no extrapola una selección parcial ni la ausencia de selección", () => {
    expect(datasetNoticeState({ ...base, headerState: "some" })).toBe("none");
    expect(datasetNoticeState({ ...base, headerState: "none" })).toBe("none");
  });
  it("no ofrece nada sin filas seleccionables", () => {
    expect(datasetNoticeState({ ...base, shown: 0 })).toBe("none");
  });
});

describe("textos del aviso", () => {
  it("hint: singular y plural", () => {
    expect(datasetHintLabel(1)).toBe("Seleccionaste la única de esta página.");
    expect(datasetHintLabel(10)).toBe("Seleccionaste las 10 de esta página.");
  });

  // El default sólo usa `shown`, y por eso declara UN parámetro: una función de menos parámetros es
  // asignable a una de más. Si alguien le agrega un `_total` sin usar para "que coincida la firma",
  // esta línea deja de tener sentido y el comentario explica que no hacía falta.
  it("el default encaja en `dataset.hintLabel` aunque declare un solo parámetro", () => {
    const asHintLabel: (shown: number, total: number) => string = datasetHintLabel;
    expect(asHintLabel(10, 1234)).toBe("Seleccionaste las 10 de esta página.");
  });
  it("action", () => {
    expect(datasetActionLabel(1234)).toBe("Seleccionar las 1234 del total");
  });
  it("selected: singular y plural", () => {
    expect(datasetSelectedLabel(1)).toBe("Está seleccionada la única del total.");
    expect(datasetSelectedLabel(250)).toBe("Están seleccionadas las 250 del total.");
  });
  it("agrupa recién desde cinco cifras", () => {
    expect(datasetActionLabel(4760)).toBe("Seleccionar las 4760 del total");
    expect(datasetActionLabel(14760)).toBe("Seleccionar las 14.760 del total");
    expect(datasetHintLabel(14760)).toBe("Seleccionaste las 14.760 de esta página.");
    expect(datasetSelectedLabel(14760)).toBe("Están seleccionadas las 14.760 del total.");
  });
});
