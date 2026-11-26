import { describe as suite, expect, it } from "vitest";
import {
  DAY_MS,
  DEFAULT_COUNTDOWN_LABELS,
  DEFAULT_NEAR_MS,
  HOUR_MS,
  MINUTE_MS,
  SECOND_MS,
  breakdown,
  bucketFor,
  chipText,
  describe as describeRemaining,
  type KapiCountdownLabels,
  formatClock,
  formatDuration,
  parseTarget,
  remainingMs,
  resolveTones
} from "./countdownLogic";

const NOW = Date.UTC(2026, 9, 15, 12, 0, 0);

suite("parseTarget", () => {
  it("acepta Date, ISO y epoch", () => {
    expect(parseTarget(new Date(NOW))).toBe(NOW);
    expect(parseTarget(new Date(NOW).toISOString())).toBe(NOW);
    expect(parseTarget(NOW)).toBe(NOW);
  });
  it("devuelve NaN para entradas inválidas", () => {
    expect(parseTarget("no-es-fecha")).toBeNaN();
    expect(parseTarget("   ")).toBeNaN();
    expect(parseTarget("")).toBeNaN();
    expect(parseTarget(Number.NaN)).toBeNaN();
    expect(parseTarget(Number.POSITIVE_INFINITY)).toBeNaN();
    expect(parseTarget(new Date("x"))).toBeNaN();
  });
});

suite("remainingMs", () => {
  it("es positivo a futuro, cero justo y negativo vencido", () => {
    expect(remainingMs(NOW + 5000, NOW)).toBe(5000);
    expect(remainingMs(NOW, NOW)).toBe(0);
    expect(remainingMs(NOW - 5000, NOW)).toBe(-5000);
  });
  it("propaga NaN si el target es inválido", () => {
    expect(remainingMs("x", NOW)).toBeNaN();
  });
});

suite("breakdown", () => {
  it("descompone en d/h/m/s", () => {
    const ms = 3 * DAY_MS + 4 * HOUR_MS + 5 * MINUTE_MS + 6 * SECOND_MS;
    expect(breakdown(ms)).toEqual({ overdue: false, days: 3, hours: 4, minutes: 5, seconds: 6 });
  });
  it("cero exacto está vencido y todo en 0", () => {
    expect(breakdown(0)).toEqual({ overdue: true, days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
  it("negativo usa el valor absoluto y marca overdue", () => {
    expect(breakdown(-(2 * HOUR_MS + 30 * SECOND_MS))).toEqual({
      overdue: true,
      days: 0,
      hours: 2,
      minutes: 0,
      seconds: 30
    });
  });
  it("trunca los milisegundos sobrantes", () => {
    expect(breakdown(1999).seconds).toBe(1);
    expect(breakdown(999)).toMatchObject({ overdue: false, seconds: 0 });
  });
  it("maneja valores grandes (años)", () => {
    const b = breakdown(1000 * DAY_MS + 23 * HOUR_MS);
    expect(b.days).toBe(1000);
    expect(b.hours).toBe(23);
  });
  it("valores no finitos se tratan como vencidos en cero", () => {
    expect(breakdown(Number.NaN)).toEqual({ overdue: true, days: 0, hours: 0, minutes: 0, seconds: 0 });
    expect(breakdown(Number.POSITIVE_INFINITY).overdue).toBe(true);
  });
});

suite("bucketFor", () => {
  it("lejos por encima del umbral", () => {
    expect(bucketFor(DEFAULT_NEAR_MS + 1)).toBe("far");
    expect(bucketFor(30 * DAY_MS)).toBe("far");
  });
  it("el límite exacto todavía es 'near'", () => {
    expect(bucketFor(DEFAULT_NEAR_MS)).toBe("near");
    expect(bucketFor(1)).toBe("near");
  });
  it("cero y negativos son overdue", () => {
    expect(bucketFor(0)).toBe("overdue");
    expect(bucketFor(-1)).toBe("overdue");
    expect(bucketFor(-30 * DAY_MS)).toBe("overdue");
  });
  it("respeta un umbral custom", () => {
    expect(bucketFor(2 * HOUR_MS, HOUR_MS)).toBe("far");
    expect(bucketFor(HOUR_MS, HOUR_MS)).toBe("near");
  });
  it("NaN cae en overdue (nunca 'far' por error)", () => {
    expect(bucketFor(Number.NaN)).toBe("overdue");
  });
});

suite("resolveTones", () => {
  it("defaults: info / warning / danger", () => {
    expect(resolveTones()).toEqual({ far: "info", near: "warning", overdue: "danger" });
  });
  it("mergea overrides parciales", () => {
    expect(resolveTones({ far: "neutral" })).toEqual({ far: "neutral", near: "warning", overdue: "danger" });
  });
});

suite("formatClock", () => {
  it("menos de un día: HH:MM:SS con ceros", () => {
    expect(formatClock(5 * HOUR_MS + 4 * MINUTE_MS + 3 * SECOND_MS)).toBe("05:04:03");
    expect(formatClock(SECOND_MS)).toBe("00:00:01");
  });
  it("un día o más: antepone los días", () => {
    expect(formatClock(DAY_MS)).toBe("1d 00:00:00");
    expect(formatClock(12 * DAY_MS + 23 * HOUR_MS + 59 * MINUTE_MS + 59 * SECOND_MS)).toBe("12d 23:59:59");
  });
  it("cero y vencido muestran 00:00:00", () => {
    expect(formatClock(0)).toBe("00:00:00");
    expect(formatClock(-5 * HOUR_MS)).toBe("00:00:00");
  });
});

suite("formatDuration", () => {
  it("días y horas", () => {
    expect(formatDuration(3 * DAY_MS + 4 * HOUR_MS + 5 * MINUTE_MS)).toBe("3 días y 4 horas");
    expect(formatDuration(DAY_MS)).toBe("1 día");
  });
  it("horas y minutos", () => {
    expect(formatDuration(HOUR_MS + 30 * MINUTE_MS)).toBe("1 hora y 30 minutos");
    expect(formatDuration(2 * HOUR_MS)).toBe("2 horas");
  });
  it("minutos y segundos", () => {
    expect(formatDuration(MINUTE_MS + SECOND_MS)).toBe("1 minuto y 1 segundo");
    expect(formatDuration(5 * MINUTE_MS)).toBe("5 minutos");
  });
  it("solo segundos y cero", () => {
    expect(formatDuration(7 * SECOND_MS)).toBe("7 segundos");
    expect(formatDuration(0)).toBe("0 segundos");
  });
  it("usa el valor absoluto", () => {
    expect(formatDuration(-2 * HOUR_MS)).toBe("2 horas");
  });
});

suite("chipText", () => {
  it("muestra el reloj mientras corre", () => {
    expect(chipText(HOUR_MS)).toBe("01:00:00");
  });
  it("muestra 'Vencido' en cero y negativo", () => {
    expect(chipText(0)).toBe("Vencido");
    expect(chipText(-1)).toBe("Vencido");
  });
  it("acepta etiquetas custom", () => {
    expect(chipText(0, { ...DEFAULT_COUNTDOWN_LABELS, overdue: "Cerrado" })).toBe("Cerrado");
  });
});

suite("describe", () => {
  it("restante", () => {
    expect(describeRemaining(2 * HOUR_MS)).toBe("Faltan 2 horas");
  });
  it("menos de un segundo restante", () => {
    expect(describeRemaining(500)).toBe("Faltan menos de 1 segundo");
  });
  it("cero exacto y menos de un segundo vencido: solo 'Vencido'", () => {
    expect(describeRemaining(0)).toBe("Vencido");
    expect(describeRemaining(-999)).toBe("Vencido");
  });
  it("vencido hace un rato", () => {
    expect(describeRemaining(-(3 * DAY_MS + 2 * HOUR_MS))).toBe("Venció hace 3 días y 2 horas");
  });
  it("NaN da cadena vacía", () => {
    expect(describeRemaining(Number.NaN)).toBe("");
  });
});

const EN_LABELS: KapiCountdownLabels = {
  overdue: "Overdue",
  overduePrefix: "Overdue by",
  remainingPrefix: "Remaining:",
  day: { one: "day", other: "days" },
  hour: { one: "hour", other: "hours" },
  minute: { one: "minute", other: "minutes" },
  second: { one: "second", other: "seconds" },
  conjunction: "and",
  lessThanSecond: "less than 1 second"
};

suite("formatDuration con locale", () => {
  it("unidades y conjunción desde las etiquetas, plural por Intl.PluralRules", () => {
    expect(formatDuration(DAY_MS + HOUR_MS, EN_LABELS, "en")).toBe("1 day and 1 hour");
    expect(formatDuration(2 * MINUTE_MS, EN_LABELS, "en")).toBe("2 minutes");
  });
  it("elige la categoría plural del locale (few/many) y cae en `other` si falta", () => {
    const pl: KapiCountdownLabels = {
      ...DEFAULT_COUNTDOWN_LABELS,
      second: { one: "sekunda", few: "sekundy", many: "sekund", other: "sekundy" }
    };
    expect(formatDuration(2 * SECOND_MS, pl, "pl")).toBe("2 sekundy");
    expect(formatDuration(5 * SECOND_MS, pl, "pl")).toBe("5 sekund");
    expect(formatDuration(1_000_000 * DAY_MS, DEFAULT_COUNTDOWN_LABELS, "es")).toBe("1000000 días");
  });
  it("un locale inválido no rompe: usa las reglas de `es`", () => {
    expect(formatDuration(SECOND_MS, DEFAULT_COUNTDOWN_LABELS, "no es un locale")).toBe("1 segundo");
  });
  it("describe usa las etiquetas y el locale", () => {
    expect(describeRemaining(500, EN_LABELS, "en")).toBe("Remaining: less than 1 second");
    expect(describeRemaining(-HOUR_MS, EN_LABELS, "en")).toBe("Overdue by 1 hour");
  });
});

suite("plural coherente con las palabras", () => {
  it("con las unidades por defecto (castellano) el plural sigue a `es`, no al locale", () => {
    expect(formatDuration(21 * SECOND_MS, DEFAULT_COUNTDOWN_LABELS, "ru")).toBe("21 segundos");
    expect(describeRemaining(21 * MINUTE_MS, DEFAULT_COUNTDOWN_LABELS, "ru")).toBe("Faltan 21 minutos");
  });
  it("las seis claves nuevas son opcionales: se completan con los defaults", () => {
    const legacy: KapiCountdownLabels = {
      overdue: "Off",
      overduePrefix: "Off by",
      remainingPrefix: "Left"
    };
    expect(describeRemaining(HOUR_MS, legacy)).toBe("Left 1 hora");
    expect(describeRemaining(500, legacy)).toBe("Left menos de 1 segundo");
    expect(formatDuration(HOUR_MS + MINUTE_MS, legacy)).toBe("1 hora y 1 minuto");
  });
});
