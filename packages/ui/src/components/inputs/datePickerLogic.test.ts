import { describe, expect, it } from "vitest";
import {
  buildDays,
  DEFAULT_CALENDAR_LABELS,
  formatValue,
  maskInput,
  monthTitle,
  parseText,
  sameDay
} from "./datePickerLogic";

const NOW = new Date(2026, 9, 14, 9, 30);

describe("maskInput", () => {
  it("arma dd/mm/aaaa y descarta lo que no es dígito", () => {
    expect(maskInput("1", "fecha")).toBe("1");
    expect(maskInput("140", "fecha")).toBe("14/0");
    expect(maskInput("14102026", "fecha")).toBe("14/10/2026");
    expect(maskInput("14/10/2026xx99", "fecha")).toBe("14/10/2026");
  });
  it("arma hh:mm para hora", () => {
    expect(maskInput("0930", "hora")).toBe("09:30");
    expect(maskInput("093", "hora")).toBe("09:3");
    expect(maskInput("09301", "hora")).toBe("09:30");
  });
  it("arma fecha + hora para datetime", () => {
    expect(maskInput("141020260930", "datetime")).toBe("14/10/2026 09:30");
    expect(maskInput("1410202609", "datetime")).toBe("14/10/2026 09");
  });
});

describe("formatValue", () => {
  const d = new Date(2026, 0, 5, 7, 4);
  it("formatea según el tipo", () => {
    expect(formatValue(d, "fecha")).toBe("05/01/2026");
    expect(formatValue(d, "hora")).toBe("07:04");
    expect(formatValue(d, "datetime")).toBe("05/01/2026 07:04");
    expect(formatValue(null, "fecha")).toBe("");
  });
});

describe("parseText", () => {
  it("vacío => null, inválido => undefined", () => {
    expect(parseText("  ", "fecha", null, NOW)).toBeNull();
    expect(parseText("abc", "fecha", null, NOW)).toBeUndefined();
    expect(parseText("14/10", "fecha", null, NOW)).toBeUndefined();
  });
  it("parsea fecha y año de 2 dígitos", () => {
    expect(parseText("14/10/2026", "fecha", null, NOW)).toEqual(new Date(2026, 9, 14));
    expect(parseText("1/2/27", "fecha", null, NOW)).toEqual(new Date(2027, 1, 1));
  });
  it("rechaza desbordes en vez de normalizarlos", () => {
    expect(parseText("31/02/2026", "fecha", null, NOW)).toBeUndefined();
    expect(parseText("10/13/2026", "fecha", null, NOW)).toBeUndefined();
    expect(parseText("14/10/2026 25:00", "datetime", null, NOW)).toBeUndefined();
    expect(parseText("14/10/2026 10:75", "datetime", null, NOW)).toBeUndefined();
  });
  it("hora conserva el día del valor actual (o now)", () => {
    expect(parseText("18:45", "hora", new Date(2026, 0, 1, 1, 1), NOW)).toEqual(new Date(2026, 0, 1, 18, 45));
    expect(parseText("18:45", "hora", null, NOW)).toEqual(new Date(2026, 9, 14, 18, 45));
    expect(parseText("18", "hora", null, NOW)).toBeUndefined();
  });
  it("datetime sin hora queda a las 00:00", () => {
    expect(parseText("14/10/2026", "datetime", null, NOW)).toEqual(new Date(2026, 9, 14, 0, 0));
    expect(parseText("14/10/2026 08:05", "datetime", null, NOW)).toEqual(new Date(2026, 9, 14, 8, 5));
  });
});

describe("buildDays", () => {
  it("siempre 42 celdas y la semana arranca en lunes", () => {
    // Octubre 2026 arranca jueves => 3 celdas de relleno (lun, mar, mié).
    const cells = buildDays(2026, 9);
    expect(cells).toHaveLength(42);
    expect(cells.slice(0, 3).every((c) => c.out)).toBe(true);
    expect(cells[3]).toMatchObject({ day: 1, out: false });
    expect(cells[0]!.date).toEqual(new Date(2026, 8, 28));
    expect(cells.filter((c) => !c.out)).toHaveLength(31);
  });
  it("mes que arranca lunes no tiene relleno previo", () => {
    // Junio 2026 arranca lunes.
    expect(buildDays(2026, 5)[0]).toMatchObject({ day: 1, out: false });
  });
});

describe("sameDay", () => {
  it("compara sólo el día", () => {
    expect(sameDay(new Date(2026, 0, 1, 1), new Date(2026, 0, 1, 23))).toBe(true);
    expect(sameDay(new Date(2026, 0, 1), new Date(2026, 0, 2))).toBe(false);
    expect(sameDay(null, new Date())).toBe(false);
  });
});

describe("calendarios: textos", () => {
  it("DEFAULT_CALENDAR_LABELS trae 12 meses y 7 días (arranca en lunes)", () => {
    expect(DEFAULT_CALENDAR_LABELS.months).toHaveLength(12);
    expect(DEFAULT_CALENDAR_LABELS.weekdays).toEqual(["L", "M", "X", "J", "V", "S", "D"]);
    expect(DEFAULT_CALENDAR_LABELS.today).toBe("Hoy");
  });
  it("monthTitle usa los meses recibidos", () => {
    expect(monthTitle(new Date(2026, 9, 18))).toBe("octubre 2026");
    const en = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    expect(monthTitle(new Date(2026, 9, 18), en)).toBe("Oct 2026");
  });
});
