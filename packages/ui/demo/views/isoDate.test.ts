import { describe, expect, it } from "vitest";
import { formatIsoDay } from "./isoDate";

describe("formatIsoDay", () => {
  it("da dd/mm/aaaa numérico, no el 'medium' de formatDate", () => {
    expect(formatIsoDay("2026-03-12")).toBe("12/03/2026");
    expect(formatIsoDay("2026-10-24")).toBe("24/10/2026");
    expect(formatIsoDay("2026-01-05")).toBe("05/01/2026");
  });

  it("no corre el día en un huso negativo (la trampa del parseo UTC)", () => {
    // Node relee `process.env.TZ` al cambiarla, así que el huso se fija acá y no depende de la máquina que
    // corra el test (CI está en UTC, donde el bug no se ve).
    const previous = process.env.TZ;
    process.env.TZ = "America/Montevideo"; // UTC−3 todo el año
    try {
      // Control: parseado como UTC, este huso ve el día anterior. Si el control falla, el test no prueba nada.
      expect(new Date("2026-10-24").getDate()).toBe(23);
      expect(formatIsoDay("2026-10-24")).toBe("24/10/2026");
      expect(formatIsoDay("2026-01-01")).toBe("01/01/2026");
    } finally {
      if (previous === undefined) delete process.env.TZ;
      else process.env.TZ = previous;
    }
  });

  it("devuelve tal cual lo que no es un día ISO válido", () => {
    expect(formatIsoDay("")).toBe("");
    expect(formatIsoDay("24/10/2026")).toBe("24/10/2026");
    expect(formatIsoDay("2026-10-24T10:00:00Z")).toBe("2026-10-24T10:00:00Z");
    expect(formatIsoDay("2026-02-31")).toBe("2026-02-31");
    expect(formatIsoDay("2026-13-01")).toBe("2026-13-01");
  });
});
