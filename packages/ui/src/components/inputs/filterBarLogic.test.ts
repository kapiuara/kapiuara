import { describe, expect, it } from "vitest";
import {
  filterBarChildActive,
  filterBarGroupWidth,
  filterBarOverflow,
  filterBarLeadRest,
  filterBarPriority,
  filterBarPhoneActions,
  filterBarRowWidth,
  filterBarSettle,
  filterBarVisibleCount,
  type FilterBarFitInput
} from "./filterBarLogic";

// Búsqueda a su mínimo (256) y una acción (140); tres filtros de 150, botón de 120, gaps de 8.
const base: FilterBarFitInput = {
  available: 1000,
  reserved: [256, 140],
  items: [150, 150, 150],
  toggle: 120,
  toggleAlways: false,
  gap: 8,
  itemGap: 8
};

describe("filterBarRowWidth", () => {
  it("adds the boxes, the filters and the gaps between them", () => {
    // 256 + 140 + 150*3 + 2*8 (dentro del grupo) + 2*8 (entre las tres cajas)
    expect(filterBarRowWidth(base, 3, false)).toBe(256 + 140 + 450 + 16 + 16);
    // Con el botón: una caja más y su gap.
    expect(filterBarRowWidth(base, 1, true)).toBe(256 + 140 + 150 + 120 + 3 * 8);
  });
});

describe("filterBarVisibleCount", () => {
  it("keeps every filter in the row when they fit (wide desktop bar)", () => {
    expect(filterBarVisibleCount(base)).toBe(3);
  });

  it("moves the filters that do not fit to «Más filtros», leaving room for its button", () => {
    // Con 2 + botón: 256+140+300+8+120+3*8 = 848 entra en 850; con los 3 sin botón (878) no.
    expect(filterBarVisibleCount({ ...base, available: 850 })).toBe(2);
    expect(filterBarVisibleCount({ ...base, available: 700 })).toBe(1);
  });

  it("never pushes the search under its minimum or the actions off the row: zero filters stay", () => {
    expect(filterBarVisibleCount({ ...base, available: 500 })).toBe(0);
  });

  it("counts the button when it shows anyway because of `more`", () => {
    // 878 sin botón entraría en 900; con el botón obligado (1006) ya no.
    expect(filterBarVisibleCount({ ...base, available: 900 })).toBe(3);
    expect(filterBarVisibleCount({ ...base, available: 900, toggleAlways: true })).toBe(2);
  });

  it("without a measure (no layout) keeps every filter", () => {
    expect(filterBarVisibleCount({ ...base, available: 0 })).toBe(3);
  });
});

describe("filterBarGroupWidth", () => {
  it("adds the boxes of a group and the gaps between them (pinned without a box of its own)", () => {
    expect(filterBarGroupWidth([240, 139], 8)).toBe(387);
  });
  it("one box has no gap", () => {
    expect(filterBarGroupWidth([120], 8)).toBe(120);
  });
  it("an empty group takes no room", () => {
    expect(filterBarGroupWidth([], 8)).toBe(0);
  });
});

describe("filterBarPhoneActions", () => {
  it("keeps the last action (the primary one) in view and sends the rest to the ⋯ menu", () => {
    expect(filterBarPhoneActions(["exportar", "codigos", "agregar"])).toEqual({
      lead: "agregar",
      overflow: ["exportar", "codigos"]
    });
  });
  it("a single action stays in view with no menu", () => {
    expect(filterBarPhoneActions(["agregar"])).toEqual({ lead: "agregar", overflow: [] });
  });
  it("without actions there is nothing to show", () => {
    expect(filterBarPhoneActions([])).toEqual({ lead: null, overflow: [] });
  });
});

describe("filterBarChildActive", () => {
  const el = (props: Record<string, unknown>) => ({ props });
  it("a child with a set value is active", () => {
    expect(filterBarChildActive(el({ value: "Norte" }))).toBe(true);
    expect(filterBarChildActive(el({ value: 0 }))).toBe(true);
    expect(filterBarChildActive(el({ value: ["a"] }))).toBe(true);
    expect(filterBarChildActive(el({ value: { from: new Date(2026, 0, 1), to: null } }))).toBe(true);
    expect(filterBarChildActive(el({ checked: true }))).toBe(true);
  });
  it("an empty value, no value or plain text is not active", () => {
    expect(filterBarChildActive(el({ value: null }))).toBe(false);
    expect(filterBarChildActive(el({ value: "" }))).toBe(false);
    expect(filterBarChildActive(el({ value: [] }))).toBe(false);
    expect(filterBarChildActive(el({ value: { from: null, to: null } }))).toBe(false);
    expect(filterBarChildActive(el({ checked: false }))).toBe(false);
    expect(filterBarChildActive(el({}))).toBe(false);
    expect(filterBarChildActive("Sede")).toBe(false);
    expect(filterBarChildActive(null)).toBe(false);
  });
  it("looks inside a wrapper (a field around the select)", () => {
    expect(filterBarChildActive(el({ children: el({ value: "Norte" }) }))).toBe(true);
    expect(filterBarChildActive(el({ children: [el({}), el({ value: "Norte" })] }))).toBe(true);
    expect(filterBarChildActive(el({ children: el({ value: null }) }))).toBe(false);
  });
});

describe("filterBarPriority", () => {
  it("puts the active filters first, keeping the order inside each group", () => {
    expect(filterBarPriority([false, false, true, false, true])).toEqual([2, 4, 0, 1, 3]);
  });
  it("with nothing active it is the given order", () => {
    expect(filterBarPriority([false, false, false])).toEqual([0, 1, 2]);
  });
});

describe("filterBarLeadRest", () => {
  const input = {
    available: 830,
    reserved: [137, 131],
    items: [],
    toggle: 141,
    toggleAlways: false,
    gap: 8,
    itemGap: 6
  };
  it("adds every other box and the gaps between the five boxes of the row", () => {
    // 137 + 131 + 141 + 4 × 8 (búsqueda, filtro, botón, limpiar, herramientas)
    expect(filterBarLeadRest(input, true, true)).toBe(441);
  });
  it("without the toggle or the search there is one box and one gap less each", () => {
    expect(filterBarLeadRest(input, false, true)).toBe(137 + 131 + 3 * 8);
    expect(filterBarLeadRest(input, true, false)).toBe(137 + 131 + 141 + 3 * 8);
  });
});

/*
 * Un filtro que dibuja varias cajas (un fragmento con la sede y el estado, las dos cortadas con «…» en
 * la fila justa) sumaba sólo el corte más grande: su ancho «natural» daba de menos, la fila parecía
 * entrar, la barra salía de la fila justa, ahí no entraba y volvía a entrar: un render sin fin
 * (`Maximum update depth exceeded`) en cuanto el filtro fijo de al lado era ancho.
 */
describe("filterBarOverflow", () => {
  it("suma el corte de cada caja cortada", () => {
    expect(
      filterBarOverflow([
        { group: 0, cut: 60 },
        { group: 1, cut: 52 }
      ])
    ).toBe(112);
  });
  it("de cajas cortadas una dentro de otra cuenta la mayor, una sola vez", () => {
    expect(
      filterBarOverflow([
        { group: 0, cut: 40 },
        { group: 0, cut: 44 },
        { group: 1, cut: 10 }
      ])
    ).toBe(54);
  });
  it("sin cortes es 0", () => {
    expect(filterBarOverflow([])).toBe(0);
  });
});

describe("filterBarSettle: una vez por ancho, sin oscilar", () => {
  const loose = { tight: false, visible: 3 };
  const tight = { tight: true, visible: 1 };

  it("acepta la primera decisión y un cambio dentro del mismo ancho", () => {
    const a = filterBarSettle(null, 700, loose);
    expect(a.layout).toEqual(loose);
    const b = filterBarSettle(a.latch, 700, tight);
    expect(b.layout).toEqual(tight);
    // Repetir la misma decisión es estable: no cuenta como vuelta.
    expect(filterBarSettle(b.latch, 700, tight).layout).toEqual(tight);
  });

  it("mediciones que alternan entre holgada y justa quedan fijas en la que entra", () => {
    // Lo que pasó en la v2: holgada mide 621 (no entra) → justa mide 383 (entra) → holgada otra vez…
    let state = filterBarSettle(null, 700, loose);
    const layouts = [state.layout];
    for (let i = 0; i < 20; i += 1) {
      state = filterBarSettle(state.latch, 700, i % 2 === 0 ? tight : loose);
      layouts.push(state.layout);
    }
    // Un solo cambio (holgada → justa) y después nunca más.
    const changes = layouts.filter((l, i) => i > 0 && JSON.stringify(l) !== JSON.stringify(layouts[i - 1]));
    expect(changes).toHaveLength(1);
    expect(layouts.at(-1)).toEqual(tight);
  });

  it("un vaivén del conteo de filtros se queda con el menor, que entra", () => {
    let state = filterBarSettle(null, 900, { tight: false, visible: 3 });
    for (let i = 0; i < 9; i += 1) {
      state = filterBarSettle(state.latch, 900, { tight: false, visible: i % 2 === 0 ? 2 : 3 });
    }
    expect(state.layout).toEqual({ tight: false, visible: 2 });
  });

  it("otro ancho de contenedor vuelve a decidir", () => {
    let state = filterBarSettle(null, 700, loose);
    state = filterBarSettle(state.latch, 700, tight);
    state = filterBarSettle(state.latch, 700, loose);
    expect(state.layout).toEqual(tight);
    // Más ancho: la holgada entra y se acepta.
    expect(filterBarSettle(state.latch, 1000, loose).layout).toEqual(loose);
    // Medio píxel no es otro ancho (redondeo del navegador).
    expect(filterBarSettle(state.latch, 700.4, loose).layout).toEqual(tight);
  });
});
