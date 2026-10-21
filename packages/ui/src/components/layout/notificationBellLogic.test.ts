import { describe, expect, it } from "vitest";
import {
  NOTIFICATION_BELL_PLACEMENT,
  badgeText,
  bellTriggerLabel,
  notificationDateTime,
  unreadCount
} from "./notificationBellLogic";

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
