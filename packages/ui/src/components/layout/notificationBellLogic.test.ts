import { describe, expect, it } from "vitest";
import {
  NOTIFICATION_BELL_PLACEMENT,
  badgeText,
  bellTriggerLabel,
  notificationDateTime,
  relativeTime,
  unreadCount
} from "./notificationBellLogic";

const NOW = new Date("2026-10-21T12:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("unreadCount", () => {
  it("cuenta los ítems sin `read: true` (sin valor cuenta como no leído)", () => {
    expect(unreadCount([{ read: true }, { read: false }, {}])).toBe(2);
  });
  it("lista vacía → 0", () => {
    expect(unreadCount([])).toBe(0);
  });
});

describe("badgeText", () => {
  it("0, negativo o no finito → vacío (badge oculto)", () => {
    expect(badgeText(0)).toBe("");
    expect(badgeText(-3)).toBe("");
    expect(badgeText(Number.NaN)).toBe("");
  });
  it("hasta el tope muestra el número", () => {
    expect(badgeText(3)).toBe("3");
    expect(badgeText(9)).toBe("9");
  });
  it("por encima del tope muestra `max+` (default 9)", () => {
    expect(badgeText(10)).toBe("9+");
    expect(badgeText(150, 99)).toBe("99+");
  });
  it("redondea hacia abajo los conteos fraccionarios", () => {
    expect(badgeText(2.7)).toBe("2");
  });
});

describe("bellTriggerLabel", () => {
  it("sin no leídas usa solo el título", () => {
    expect(bellTriggerLabel("Notificaciones", 0, "sin leer")).toBe("Notificaciones");
  });
  it("con no leídas suma el conteo real (no el tope del badge)", () => {
    expect(bellTriggerLabel("Notificaciones", 3, "sin leer")).toBe("Notificaciones, 3 sin leer");
    expect(bellTriggerLabel("Notificaciones", 42, "sin leer")).toBe("Notificaciones, 42 sin leer");
  });
});

describe("relativeTime", () => {
  it("trunca cerca del borde de cada unidad en vez de saltar al tope", () => {
    expect(relativeTime(ago(59.5 * MIN), NOW)).toBe("hace 59 minutos");
    expect(relativeTime(ago(23.5 * HOUR), NOW)).toBe("hace 23 horas");
    expect(relativeTime(ago(6.5 * DAY), NOW)).toBe("hace 6 días");
    expect(relativeTime(ago(359 * DAY), NOW)).toBe("hace 11 meses");
  });

  it("menos de un minuto → ahora", () => {
    expect(relativeTime(ago(20_000), NOW)).toBe("ahora");
  });
  it("minutos, horas y días en castellano neutro", () => {
    expect(relativeTime(ago(5 * MIN), NOW)).toBe("hace 5 minutos");
    expect(relativeTime(ago(3 * HOUR), NOW)).toBe("hace 3 horas");
    expect(relativeTime(ago(DAY), NOW)).toBe("ayer");
    expect(relativeTime(ago(3 * DAY), NOW)).toBe("hace 3 días");
  });
  it("semanas, meses y años", () => {
    expect(relativeTime(ago(14 * DAY), NOW)).toBe("hace 2 semanas");
    expect(relativeTime(ago(60 * DAY), NOW)).toBe("hace 2 meses");
    expect(relativeTime(ago(800 * DAY), NOW)).toBe("hace 2 años");
  });
  it("acepta strings ISO y fechas futuras", () => {
    expect(relativeTime(ago(2 * HOUR).toISOString(), NOW)).toBe("hace 2 horas");
    expect(relativeTime(new Date(NOW.getTime() + 10 * MIN), NOW)).toBe("dentro de 10 minutos");
  });
  it("fecha inválida → vacío", () => {
    expect(relativeTime("no es fecha", NOW)).toBe("");
  });
  it("respeta el locale", () => {
    expect(relativeTime(ago(5 * MIN), NOW, "en")).toBe("5 minutes ago");
  });
});

describe("NOTIFICATION_BELL_PLACEMENT", () => {
  it("abre debajo, alineado al final del disparador", () => {
    expect(NOTIFICATION_BELL_PLACEMENT).toMatchObject({ side: "bottom", align: "end" });
  });
});

describe("notificationDateTime", () => {
  it("ISO para un Date válido, el string tal cual y null si la fecha es inválida", () => {
    expect(notificationDateTime(new Date("2026-03-01T10:00:00Z"))).toBe("2026-03-01T10:00:00.000Z");
    expect(notificationDateTime("2026-03-01")).toBe("2026-03-01");
    expect(notificationDateTime(new Date("no es fecha"))).toBeNull();
    expect(notificationDateTime("no es fecha")).toBeNull();
  });
});
