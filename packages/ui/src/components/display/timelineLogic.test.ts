import { describe, expect, it } from "vitest";
import { isTimelineTone, needsToneResolver, showConnector, timelineDotClass } from "./timelineLogic";

describe("timelineDotClass", () => {
  it("default primary", () => {
    expect(timelineDotClass()).toBe("kapi-tl-dot kapi-timeline__dot--primary");
  });
  it("tono explícito", () => {
    expect(timelineDotClass("danger")).toBe("kapi-tl-dot kapi-timeline__dot--danger");
  });
  it("una familia va por `--family`, que lee los slots locales, y nunca por su nombre", () => {
    // Una clase `kapi-timeline__dot--ucuBlue` no existe en ninguna hoja: el punto quedaría sin
    // color. El nombre de la familia NO aparece en el CSS; sus valores llegan por `style`.
    expect(timelineDotClass(undefined, true)).toBe("kapi-tl-dot kapi-timeline__dot--family");
  });
  it("la familia gana sobre un tono propio si llegaran los dos", () => {
    expect(timelineDotClass("danger", true)).toBe("kapi-tl-dot kapi-timeline__dot--family");
  });
});

describe("isTimelineTone", () => {
  it("acepta los seis propios, `muted` incluido", () => {
    for (const tone of ["primary", "success", "info", "warning", "danger", "muted"]) {
      expect(isTimelineTone(tone), tone).toBe(true);
    }
  });
  it("rechaza lo que no es un tono propio", () => {
    expect(isTimelineTone("ucuBlue")).toBe(false);
    expect(isTimelineTone("neutral")).toBe(false);
    expect(isTimelineTone(undefined)).toBe(false);
  });
});

describe("needsToneResolver", () => {
  it("`muted` NO va al resolver, aunque no sea un nombre reservado", () => {
    // Es el filo de este componente: `muted` es un tono de acá y no está en RESERVED_TONE_NAMES,
    // así que sin `isTimelineTone` el resolver lo leería como una familia sin registrar, el punto
    // caería al default y la consola se llenaría de avisos por un valor correcto.
    expect(needsToneResolver("muted")).toBe(false);
  });
  it("sin tono no se le pregunta a nadie", () => {
    expect(needsToneResolver(undefined)).toBe(false);
  });
  it("un nombre que no es de acá sí va al resolver", () => {
    expect(needsToneResolver("ucuBlue")).toBe(true);
  });
});

describe("showConnector", () => {
  it("oculta sólo en el último", () => {
    expect(showConnector(0, 3)).toBe(true);
    expect(showConnector(1, 3)).toBe(true);
    expect(showConnector(2, 3)).toBe(false);
  });
  it("un único ítem no tiene conector", () => {
    expect(showConnector(0, 1)).toBe(false);
  });
});
