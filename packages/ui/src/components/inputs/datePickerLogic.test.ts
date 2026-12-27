import { describe, expect, it } from "vitest";
import {
  chipFieldSize,
  clampDayToBounds,
  dayInBounds,
  minuteOptions,
  buildDays,
  calendarDayLabel,
  calendarNames,
  calendarRows,
  DEFAULT_CALENDAR_LABELS,
  localizedCalendarLabels,
  MESES,
  WEEKDAY_NAMES,
  WEEKDAYS,
  formatValue,
  formDateValue,
  maskInput,
  monthTitle,
  moveCalendarFocus,
  parseText,
  sameDay,
  sameMonth,
  weekdayOrder
} from "./datePickerLogic";

const NOW = new Date(2026, 9, 14, 9, 30);

describe("maskInput", () => {
  it("arma dd/mm/aaaa y descarta lo que no es dígito", () => {
    expect(maskInput("1", "date")).toBe("1");
    expect(maskInput("140", "date")).toBe("14/0");
    expect(maskInput("14102026", "date")).toBe("14/10/2026");
    expect(maskInput("14/10/2026xx99", "date")).toBe("14/10/2026");
  });
  it("arma hh:mm para hora", () => {
    expect(maskInput("0930", "time")).toBe("09:30");
    expect(maskInput("093", "time")).toBe("09:3");
    expect(maskInput("09301", "time")).toBe("09:30");
  });
  it("arma fecha + hora para datetime", () => {
    expect(maskInput("141020260930", "datetime")).toBe("14/10/2026 09:30");
    expect(maskInput("1410202609", "datetime")).toBe("14/10/2026 09");
  });
});

describe("formatValue", () => {
  const d = new Date(2026, 0, 5, 7, 4);
  it("formatea según el modo", () => {
    expect(formatValue(d, "date")).toBe("05/01/2026");
    expect(formatValue(d, "time")).toBe("07:04");
    expect(formatValue(d, "datetime")).toBe("05/01/2026 07:04");
    expect(formatValue(null, "date")).toBe("");
  });
});

describe("parseText", () => {
  it("vacío => null, inválido => undefined", () => {
    expect(parseText("  ", "date", null, NOW)).toBeNull();
    expect(parseText("abc", "date", null, NOW)).toBeUndefined();
    expect(parseText("14/10", "date", null, NOW)).toBeUndefined();
  });
  it("parsea fecha y año de 2 dígitos", () => {
    expect(parseText("14/10/2026", "date", null, NOW)).toEqual(new Date(2026, 9, 14));
    expect(parseText("1/2/27", "date", null, NOW)).toEqual(new Date(2027, 1, 1));
  });
  it("rechaza desbordes en vez de normalizarlos", () => {
    expect(parseText("31/02/2026", "date", null, NOW)).toBeUndefined();
    expect(parseText("10/13/2026", "date", null, NOW)).toBeUndefined();
    expect(parseText("14/10/2026 25:00", "datetime", null, NOW)).toBeUndefined();
    expect(parseText("14/10/2026 10:75", "datetime", null, NOW)).toBeUndefined();
  });
  it("hora conserva el día del valor actual (o now)", () => {
    expect(parseText("18:45", "time", new Date(2026, 0, 1, 1, 1), NOW)).toEqual(new Date(2026, 0, 1, 18, 45));
    expect(parseText("18:45", "time", null, NOW)).toEqual(new Date(2026, 9, 14, 18, 45));
    expect(parseText("18", "time", null, NOW)).toBeUndefined();
  });
  it("datetime sin hora queda a las 00:00", () => {
    expect(parseText("14/10/2026 25", "datetime", null, NOW)).toBeUndefined();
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

describe("moveCalendarFocus (navegación de la grilla)", () => {
  const d = (y: number, m: number, day: number) => new Date(y, m, day);
  const key = (k: string, shiftKey = false) => ({ key: k, shiftKey });

  it("flechas: ±1 día y ±7 días, cruzando de mes", () => {
    expect(moveCalendarFocus(d(2026, 9, 19), key("ArrowRight"))).toEqual(d(2026, 9, 20));
    expect(moveCalendarFocus(d(2026, 9, 1), key("ArrowLeft"))).toEqual(d(2026, 8, 30));
    expect(moveCalendarFocus(d(2026, 9, 28), key("ArrowDown"))).toEqual(d(2026, 10, 4));
    expect(moveCalendarFocus(d(2026, 9, 5), key("ArrowUp"))).toEqual(d(2026, 8, 28));
  });

  it("Home/End: inicio (lunes) y fin (domingo) de la semana", () => {
    // 2026-10-21 es miércoles.
    expect(moveCalendarFocus(d(2026, 9, 21), key("Home"))).toEqual(d(2026, 9, 19));
    expect(moveCalendarFocus(d(2026, 9, 21), key("End"))).toEqual(d(2026, 9, 25));
    // Domingo 25: Home vuelve al lunes 19; End se queda.
    expect(moveCalendarFocus(d(2026, 9, 25), key("Home"))).toEqual(d(2026, 9, 19));
    expect(moveCalendarFocus(d(2026, 9, 25), key("End"))).toEqual(d(2026, 9, 25));
  });

  it("PageUp/PageDown: ±1 mes, recortando el día al último del mes", () => {
    expect(moveCalendarFocus(d(2026, 9, 19), key("PageDown"))).toEqual(d(2026, 10, 19));
    expect(moveCalendarFocus(d(2026, 0, 31), key("PageDown"))).toEqual(d(2026, 1, 28));
    expect(moveCalendarFocus(d(2026, 0, 15), key("PageUp"))).toEqual(d(2025, 11, 15));
  });

  it("Shift+PageUp/PageDown: ±1 año (29/02 → 28/02)", () => {
    expect(moveCalendarFocus(d(2026, 9, 19), key("PageUp", true))).toEqual(d(2025, 9, 19));
    expect(moveCalendarFocus(d(2028, 1, 29), key("PageDown", true))).toEqual(d(2029, 1, 28));
  });

  it("otras teclas devuelven undefined", () => {
    expect(moveCalendarFocus(d(2026, 9, 19), key("a"))).toBeUndefined();
    expect(moveCalendarFocus(d(2026, 9, 19), key("Enter"))).toBeUndefined();
  });
});

describe("calendarDayLabel / calendarRows / sameMonth", () => {
  it("nombre accesible con la fecha completa en castellano", () => {
    expect(calendarDayLabel(new Date(2026, 9, 19))).toBe("lunes 19 de octubre de 2026");
    expect(calendarDayLabel(new Date(2026, 9, 25))).toBe("domingo 25 de octubre de 2026");
  });

  it("respeta los labels (meses y días)", () => {
    const labels = {
      ...DEFAULT_CALENDAR_LABELS,
      months: DEFAULT_CALENDAR_LABELS.months.map((m) => m.toUpperCase()),
      weekdayNames: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
    };
    expect(calendarDayLabel(new Date(2026, 9, 19), labels)).toBe("mon 19 de OCTUBRE de 2026");
  });

  it("con un locale no castellano usa Intl (sin el molde con ' de ')", () => {
    const label = calendarDayLabel(new Date(2026, 9, 19), DEFAULT_CALENDAR_LABELS, "en");
    expect(label).toBe("Monday, October 19, 2026");
    expect(label).not.toContain(" de ");
  });

  it("en castellano (o con locale inválido) mantiene el molde actual", () => {
    const d = new Date(2026, 9, 19);
    expect(calendarDayLabel(d, DEFAULT_CALENDAR_LABELS, "es")).toBe("lunes 19 de octubre de 2026");
    expect(calendarDayLabel(d, DEFAULT_CALENDAR_LABELS, "es-AR")).toBe("lunes 19 de octubre de 2026");
    expect(calendarDayLabel(d, DEFAULT_CALENDAR_LABELS, "no es un locale")).toBe(
      "lunes 19 de octubre de 2026"
    );
  });

  it("parte la grilla de 42 celdas en 6 semanas de 7", () => {
    const rows = calendarRows(buildDays(2026, 9));
    expect(rows).toHaveLength(6);
    expect(rows.every((r) => r.length === 7)).toBe(true);
  });

  it("sameMonth compara año y mes", () => {
    expect(sameMonth(new Date(2026, 9, 1), new Date(2026, 9, 31))).toBe(true);
    expect(sameMonth(new Date(2026, 9, 1), new Date(2025, 9, 1))).toBe(false);
  });
});

describe("calendarNames (Intl)", () => {
  it("en `es` coincide exacto con las constantes", () => {
    const es = calendarNames("es");
    expect(es.months).toEqual(MESES);
    expect(es.weekdays).toEqual(WEEKDAYS);
    expect(es.weekdayNames).toEqual(WEEKDAY_NAMES);
  });
  it("deriva meses y días del locale, lunes primero", () => {
    const en = calendarNames("en");
    expect(en.months[0]).toBe("January");
    expect(en.months[11]).toBe("December");
    expect(en.weekdays).toEqual(["M", "T", "W", "T", "F", "S", "S"]);
    expect(en.weekdayNames[0]).toBe("Monday");
    expect(en.weekdayNames[6]).toBe("Sunday");
  });
  it("sin locale o con uno inválido usa `es`; cachea por locale", () => {
    expect(calendarNames().months).toEqual(MESES);
    expect(calendarNames("no es un locale").months).toEqual(MESES);
    expect(calendarNames("en")).toBe(calendarNames("en"));
  });
  it("localizedCalendarLabels: defaults sin locale, nombres del locale con el resto del copy", () => {
    expect(localizedCalendarLabels()).toBe(DEFAULT_CALENDAR_LABELS);
    const en = localizedCalendarLabels("en");
    expect(en.months[9]).toBe("October");
    expect(en.openPicker).toBe(DEFAULT_CALENDAR_LABELS.openPicker);
    expect(localizedCalendarLabels("en")).toBe(en);
  });
});

describe("calendario gregoriano y dígitos latinos", () => {
  const gregory = (locale: string) =>
    new Intl.DateTimeFormat(locale, {
      month: "long",
      timeZone: "UTC",
      calendar: "gregory",
      numberingSystem: "latn"
    }).format(Date.UTC(2024, 0, 1));
  it("los meses salen del calendario gregoriano aunque el locale use otro (fa-IR)", () => {
    expect(calendarNames("fa-IR").months[0]).toBe(gregory("fa-IR"));
    expect(calendarNames("ar-SA").months[0]).toBe(gregory("ar-SA"));
  });
  it("el nombre de cada día usa el año gregoriano con dígitos latinos", () => {
    const d = new Date(2026, 9, 19);
    expect(calendarDayLabel(d, DEFAULT_CALENDAR_LABELS, "fa-IR")).toContain("2026");
    expect(calendarDayLabel(d, DEFAULT_CALENDAR_LABELS, "ar-SA")).toContain("2026");
  });
});

describe("formDateValue", () => {
  it("serializa como los inputs nativos según el modo; vacío sin fecha", () => {
    const d = new Date(2026, 2, 5, 9, 7);
    expect(formDateValue(d, "date")).toBe("2026-03-05");
    expect(formDateValue(d, "time")).toBe("09:07");
    expect(formDateValue(d, "datetime")).toBe("2026-03-05T09:07");
    expect(formDateValue(null, "date")).toBe("");
  });
});

describe("minuteOptions", () => {
  it("lista los minutos de a `step` (de a uno por defecto)", () => {
    expect(minuteOptions()).toHaveLength(60);
    expect(minuteOptions(15)).toEqual([0, 15, 30, 45]);
    expect(minuteOptions(5)).toHaveLength(12);
  });
  it("suma el minuto elegido si no cae en la grilla (un valor tipeado sigue marcado)", () => {
    expect(minuteOptions(15, 7)).toEqual([0, 7, 15, 30, 45]);
    expect(minuteOptions(15, 30)).toEqual([0, 15, 30, 45]);
  });
  it("un paso inválido vuelve a 1", () => {
    expect(minuteOptions(0)).toHaveLength(60);
    expect(minuteOptions(2.5)).toHaveLength(60);
    expect(minuteOptions(90)).toHaveLength(60);
  });
});

describe("chipFieldSize", () => {
  it("un carácter por carácter del molde que se va a tipear", () => {
    expect(chipFieldSize("dd/mm/aaaa")).toBe(10);
    expect(chipFieldSize("hh:mm")).toBe(5);
    expect(chipFieldSize("dd/mm/aaaa – dd/mm/aaaa")).toBe(23);
  });
  it("nunca 0: `size=0` es inválido y el navegador lo ignora", () => {
    expect(chipFieldSize("")).toBe(1);
    expect(chipFieldSize("   ")).toBe(1);
  });
});

describe("primer día de la semana (weekStartsOn)", () => {
  it("buildDays sin argumento sigue arrancando el lunes", () => {
    // Octubre 2026 empieza un jueves: tres días de septiembre antes (lun 28, mar 29, mié 30).
    const cells = buildDays(2026, 9);
    expect(cells[0]!.date.getDay()).toBe(1);
    expect(cells.slice(0, 3).map((c) => c.day)).toEqual([28, 29, 30]);
    expect(cells).toHaveLength(42);
  });

  it("buildDays con domingo (0) arranca el domingo", () => {
    const cells = buildDays(2026, 9, 0);
    expect(cells[0]!.date.getDay()).toBe(0);
    expect(cells.slice(0, 5).map((c) => c.day)).toEqual([27, 28, 29, 30, 1]);
    expect(cells[4]!.out).toBe(false);
    expect(cells).toHaveLength(42);
  });

  it("buildDays con sábado (6) y un mes que empieza ese día no agrega relleno", () => {
    // Agosto 2026 empieza un sábado.
    const cells = buildDays(2026, 7, 6);
    expect(cells[0]!.day).toBe(1);
    expect(cells[0]!.out).toBe(false);
  });

  it("weekdayOrder rota la lista (lunes primero) al día de inicio", () => {
    expect(weekdayOrder(WEEKDAYS)).toEqual(["L", "M", "X", "J", "V", "S", "D"]);
    expect(weekdayOrder(WEEKDAYS, 0)).toEqual(["D", "L", "M", "X", "J", "V", "S"]);
    expect(weekdayOrder(WEEKDAYS, 6)).toEqual(["S", "D", "L", "M", "X", "J", "V"]);
  });

  it("Home/End van al inicio y fin de la semana según el día de inicio", () => {
    const thu = new Date(2026, 9, 22); // jueves
    expect(moveCalendarFocus(thu, { key: "Home" })!.getDate()).toBe(19); // lunes
    expect(moveCalendarFocus(thu, { key: "End" })!.getDate()).toBe(25); // domingo
    expect(moveCalendarFocus(thu, { key: "Home" }, 0)!.getDate()).toBe(18); // domingo
    expect(moveCalendarFocus(thu, { key: "End" }, 0)!.getDate()).toBe(24); // sábado
    const sun = new Date(2026, 9, 18);
    expect(moveCalendarFocus(sun, { key: "Home" }, 0)!.getDate()).toBe(18);
    expect(moveCalendarFocus(sun, { key: "Home" })!.getDate()).toBe(12);
  });
});

describe("dayInBounds / clampDayToBounds (min/max)", () => {
  const MIN = new Date(2026, 9, 10);
  const MAX = new Date(2026, 9, 20);

  it("sin min ni max todo día vale y nada se recorta", () => {
    expect(dayInBounds(new Date(1990, 0, 1))).toBe(true);
    expect(dayInBounds(new Date(2990, 0, 1), undefined, undefined)).toBe(true);
    const d = new Date(2026, 0, 1);
    expect(clampDayToBounds(d)).toBe(d);
  });

  it("compara por día, con los bordes incluidos y sin mirar la hora", () => {
    expect(dayInBounds(new Date(2026, 9, 10, 23, 59), MIN, MAX)).toBe(true);
    expect(dayInBounds(new Date(2026, 9, 20, 18, 0), new Date(2026, 9, 10, 12, 0), MAX)).toBe(true);
    expect(dayInBounds(new Date(2026, 9, 10), new Date(2026, 9, 10, 15, 0), MAX)).toBe(true);
    expect(dayInBounds(new Date(2026, 9, 9, 23, 59), MIN, MAX)).toBe(false);
    expect(dayInBounds(new Date(2026, 9, 21), MIN, MAX)).toBe(false);
    expect(dayInBounds(new Date(2026, 9, 1), MIN)).toBe(false);
    expect(dayInBounds(new Date(2026, 9, 30), undefined, MAX)).toBe(false);
  });

  it("recorta al día de la punta más cercana; dentro, devuelve el mismo día", () => {
    expect(clampDayToBounds(new Date(2026, 9, 3), MIN, MAX)).toEqual(new Date(2026, 9, 10));
    expect(clampDayToBounds(new Date(2026, 10, 3), MIN, MAX)).toEqual(new Date(2026, 9, 20));
    const inside = new Date(2026, 9, 15);
    expect(clampDayToBounds(inside, MIN, MAX)).toBe(inside);
  });

  it("un Invalid Date en min o max no limita", () => {
    expect(dayInBounds(new Date(2026, 0, 1), new Date(""), new Date(""))).toBe(true);
  });
});
