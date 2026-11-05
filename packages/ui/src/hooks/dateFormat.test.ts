import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDate, formatDayLabel, formatRelativeTime, isoDateTime } from "./dateFormat";

const NOW = new Date("2026-10-21T12:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("formatRelativeTime", () => {
  it("trunca cerca del borde de cada unidad en vez de saltar al tope", () => {
    expect(formatRelativeTime(ago(59.5 * MIN), NOW)).toBe("hace 59 minutos");
    expect(formatRelativeTime(ago(23.5 * HOUR), NOW)).toBe("hace 23 horas");
    expect(formatRelativeTime(ago(6.5 * DAY), NOW)).toBe("hace 6 días");
    expect(formatRelativeTime(ago(359 * DAY), NOW)).toBe("hace 11 meses");
  });

  it("menos de un minuto → ahora", () => {
    expect(formatRelativeTime(ago(20_000), NOW)).toBe("ahora");
  });
  it("minutos, horas y días en castellano neutro", () => {
    expect(formatRelativeTime(ago(5 * MIN), NOW)).toBe("hace 5 minutos");
    expect(formatRelativeTime(ago(3 * HOUR), NOW)).toBe("hace 3 horas");
    expect(formatRelativeTime(ago(DAY), NOW)).toBe("ayer");
    expect(formatRelativeTime(ago(3 * DAY), NOW)).toBe("hace 3 días");
  });
  it("semanas, meses y años", () => {
    expect(formatRelativeTime(ago(14 * DAY), NOW)).toBe("hace 2 semanas");
    expect(formatRelativeTime(ago(60 * DAY), NOW)).toBe("hace 2 meses");
    expect(formatRelativeTime(ago(800 * DAY), NOW)).toBe("hace 2 años");
  });
  it("acepta strings ISO y fechas futuras", () => {
    expect(formatRelativeTime(ago(2 * HOUR).toISOString(), NOW)).toBe("hace 2 horas");
    expect(formatRelativeTime(new Date(NOW.getTime() + 10 * MIN), NOW)).toBe("dentro de 10 minutos");
  });
  it("fecha inválida → vacío", () => {
    expect(formatRelativeTime("no es fecha", NOW)).toBe("");
  });
  it("respeta el locale", () => {
    expect(formatRelativeTime(ago(5 * MIN), NOW, "en")).toBe("5 minutes ago");
  });
});

describe("isoDateTime", () => {
  it("ISO para un Date válido, el string tal cual y null si la fecha es inválida", () => {
    expect(isoDateTime(new Date("2026-03-01T10:00:00Z"))).toBe("2026-03-01T10:00:00.000Z");
    expect(isoDateTime("2026-03-01")).toBe("2026-03-01");
    expect(isoDateTime("2026-03-01T10:00:00-03:00")).toBe("2026-03-01T10:00:00-03:00");
    expect(isoDateTime("Sun, 01 Mar 2026 10:00:00 GMT")).toBe("2026-03-01T10:00:00.000Z");
    expect(isoDateTime(new Date("no es fecha"))).toBeNull();
    expect(isoDateTime("no es fecha")).toBeNull();
  });
});

describe("formatDate", () => {
  it("fecha absoluta con Intl.DateTimeFormat (default dateStyle medium)", () => {
    expect(formatDate(new Date(2026, 2, 12))).toBe(
      new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(new Date(2026, 2, 12))
    );
    expect(formatDate("2026-03-12T10:00:00", "es", { day: "numeric", month: "long" })).toBe("12 de marzo");
  });
  it("fecha inválida → vacío", () => {
    expect(formatDate("no es fecha")).toBe("");
    expect(formatDate(new Date(Number.NaN))).toBe("");
  });
});

describe("formatDayLabel", () => {
  // Fechas locales (sin Z): el día se decide en hora local.
  const now = new Date("2026-10-21T15:00:00");
  const label = (iso: string) => formatDayLabel(new Date(iso), now);

  it("hoy y ayer salen de Intl", () => {
    expect(label("2026-10-21T00:01:00")).toBe("hoy");
    expect(label("2026-10-20T23:59:00")).toBe("ayer");
  });
  it("de 2 a 6 días atrás, el nombre del día", () => {
    expect(label("2026-10-19T12:00:00")).toBe("lunes");
    expect(label("2026-10-15T12:00:00")).toBe("jueves");
  });
  it("más viejo del mismo año: día y mes", () => {
    expect(label("2026-10-14T12:00:00")).toBe("14 de octubre");
    expect(label("2026-03-12T12:00:00")).toBe("12 de marzo");
  });
  it("otro año: día, mes y año", () => {
    expect(label("2025-12-31T12:00:00")).toBe("31 de diciembre de 2025");
  });
  it("fecha inválida devuelve vacío", () => {
    expect(formatDayLabel(new Date("x"), now)).toBe("");
  });
});

describe("formatos de fecha: un Intl.DateTimeFormat por locale y opciones", () => {
  afterEach(() => vi.restoreAllMocks());

  it("formatDate y formatDayLabel reusan el formateador entre llamadas", () => {
    const ctor = vi.spyOn(Intl, "DateTimeFormat");
    const now = new Date(2026, 9, 19, 12);
    for (let i = 0; i < 50; i++) {
      formatDate(new Date(2026, 2, 12), "es-PY");
      formatDate("2026-03-12", "es-PY", { day: "numeric", month: "short" });
      formatDayLabel(new Date(2026, 9, 15), now, "es-PY");
      formatDayLabel(new Date(2026, 2, 12), now, "es-PY");
    }
    expect(ctor.mock.calls.length).toBeLessThanOrEqual(4);
    expect(formatDate(new Date(2026, 2, 12), "es-PY")).toBe(
      new Intl.DateTimeFormat("es-PY", { dateStyle: "medium" }).format(new Date(2026, 2, 12))
    );
  });
});
