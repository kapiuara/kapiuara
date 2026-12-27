import { describe, expect, it } from "vitest";
import {
  filterBarChildActive,
  filterBarGridColumns,
  filterBarGridRows,
  filterBarGridVisible,
  filterBarGroupWidth,
  filterBarOverflow,
  filterBarPlan,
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

/*
 * 2.51.0, «nunca esconder 1 o 2 cosas»: a row that left one filter over drew «Más filtros» for it.
 * `filterBarPlan` is the whole decision of the row: what fits, what the toggle may hold (`minOverflow`)
 * and whether the row wraps instead. A group (a date range) is ONE unit that holds several filters.
 */
describe("filterBarPlan: overflow never hides fewer than `minOverflow` filters", () => {
  // Reserved 256 + 140, toggle 120, gaps 8, six filters of 100.
  const six = { ...base, items: [100, 100, 100, 100, 100, 100], minOverflow: 3 };
  // k filters and the toggle: 396 + 100k + 8(k-1) + 120 + 3*8 = 532 + 108k. All six, no toggle: 1052.
  it("everything fits: nothing hidden, no wrap", () => {
    expect(filterBarPlan({ ...six, available: 1052 })).toEqual({ visible: 6, wrap: false, tight: false });
  });

  // A last filter wider than the toggle (200): all six need 1152; five and the toggle, 1072.
  const wideLast = { ...six, items: [100, 100, 100, 100, 100, 200], available: 1100 };
  it("1 left over: none hidden, the row wraps", () => {
    expect(filterBarVisibleCount(wideLast)).toBe(5);
    expect(filterBarPlan(wideLast)).toEqual({ visible: 6, wrap: true, tight: false });
  });

  it("2 left over: none hidden, the row wraps", () => {
    const input = { ...six, available: 970 };
    expect(filterBarVisibleCount(input)).toBe(4);
    expect(filterBarPlan(input)).toEqual({ visible: 6, wrap: true, tight: false });
  });

  it("3 left over: the 3 are hidden", () => {
    const input = { ...six, available: 860 };
    expect(filterBarVisibleCount(input)).toBe(3);
    expect(filterBarPlan(input)).toEqual({ visible: 3, wrap: false, tight: false });
  });

  it("a group at the boundary moves whole, and counts the filters it holds", () => {
    // Three filters, a date range (one unit of 208 that holds two fields) and one more filter. The
    // first field of the range alone would fit; the unit does not, so both fields go behind the toggle.
    const input = { ...six, items: [100, 100, 100, 208, 100], sizes: [1, 1, 1, 2, 1], available: 970 };
    expect(filterBarVisibleCount(input)).toBe(3);
    // Range (2) + the last filter (1) = 3 hidden: allowed.
    expect(filterBarPlan(input)).toEqual({ visible: 3, wrap: false, tight: false });
    // Only the range left over: 2 filters, so it stays in view and the row wraps.
    const tail = { ...six, items: [100, 100, 100, 208], sizes: [1, 1, 1, 2], available: 940 };
    expect(filterBarVisibleCount(tail)).toBe(3);
    expect(filterBarPlan(tail)).toEqual({ visible: 4, wrap: true, tight: false });
  });

  it("the filters already behind the toggle (`more`) count: the panel is the same one", () => {
    // One left over and two in `more`: the panel holds three, so the one may hide.
    const input = { ...six, available: 1100, toggleAlways: true, extra: 2 };
    expect(filterBarVisibleCount(input)).toBe(5);
    expect(filterBarPlan(input)).toEqual({ visible: 5, wrap: false, tight: false });
    expect(filterBarPlan({ ...input, extra: 1 })).toEqual({ visible: 6, wrap: true, tight: false });
  });

  it("`minOverflow: 1` is the row of before: one filter left over hides", () => {
    expect(filterBarPlan({ ...wideLast, minOverflow: 1 })).toEqual({ visible: 5, wrap: false, tight: false });
  });

  it("a kept (active) lead filter that does not fit makes the row tight, unless too few would hide", () => {
    // Nothing fits (available 500): four filters, the first one kept → three hidden, tight.
    const four = { ...six, items: [100, 100, 100, 100], available: 500, keep: 1 };
    expect(filterBarPlan(four)).toEqual({ visible: 1, wrap: false, tight: true });
    // Three filters: keeping one would hide two → all stay, wrapped, and the search keeps its minimum.
    expect(filterBarPlan({ ...four, items: [100, 100, 100] })).toEqual({
      visible: 3,
      wrap: true,
      tight: false
    });
    // The only filter is the kept one: nothing hides, the search yields (the row of before).
    expect(filterBarPlan({ ...four, items: [100] })).toEqual({ visible: 1, wrap: false, tight: true });
  });

  it("before wrapping, the search yields its minimum: fits tight → one line, no toggle", () => {
    // One filter of 238, the docked tools (132) and two actions (108 + 150) beside a search of 256:
    // 256 + 238 + 132 + 108 + 150 + 4 gaps = 916 does not fit in 816, and the toggle (120) in place of
    // the filter does. With the search at 128 the row needs 788: every filter stays, on ONE line.
    const docked = { ...six, reserved: [256, 132, 108, 150], items: [238], available: 816, searchYield: 128 };
    expect(filterBarVisibleCount(docked)).toBe(0);
    expect(filterBarPlan(docked)).toEqual({ visible: 1, wrap: false, tight: true });
    // Without a search to yield (or one already at its floor) the row wraps, as before.
    expect(filterBarPlan({ ...docked, searchYield: 0 })).toEqual({ visible: 1, wrap: true, tight: false });
  });

  it("does not fit even with the search yielding → the row wraps, the search keeps its minimum", () => {
    const docked = { ...six, reserved: [256, 132, 108, 150], items: [238], available: 780, searchYield: 128 };
    expect(filterBarPlan(docked)).toEqual({ visible: 1, wrap: true, tight: false });
    // Exactly the tight width fits.
    expect(filterBarPlan({ ...docked, available: 788 })).toEqual({ visible: 1, wrap: false, tight: true });
  });

  it("the search never yields to hide fewer filters: with enough left over they hide as before", () => {
    const input = { ...six, available: 860, searchYield: 128 };
    expect(filterBarPlan(input)).toEqual({ visible: 3, wrap: false, tight: false });
  });

  it("without a measure every filter stays, unwrapped", () => {
    expect(filterBarPlan({ ...six, available: 0 })).toEqual({ visible: 6, wrap: false, tight: false });
  });
});

describe("filterBarGridRows", () => {
  it("fills the columns row by row", () => {
    expect(filterBarGridRows(4, [1, 1, 1, 1])).toBe(1);
    expect(filterBarGridRows(4, [1, 1, 1, 1, 1])).toBe(2);
    expect(filterBarGridRows(4, [])).toBe(0);
  });

  it("a cell of two columns that does not fit at the end of a row starts the next one", () => {
    // Row 1: three cells and a hole; row 2: the range.
    expect(filterBarGridRows(4, [1, 1, 1, 2])).toBe(2);
    // A span wider than the grid is the whole row.
    expect(filterBarGridRows(1, [2, 1])).toBe(2);
  });
});

describe("filterBarGridVisible: «Más filtros» only when the filters pass two rows", () => {
  const grid = { columns: 4, pinned: [1], items: [1, 1, 1, 1, 1, 1, 1], maxRows: 2, minOverflow: 3 };

  it("two rows or fewer: every filter in view", () => {
    // One pinned and seven filters are eight cells: two rows of four.
    expect(filterBarGridVisible(grid)).toBe(7);
    expect(filterBarGridVisible({ ...grid, items: [1, 1] })).toBe(2);
  });

  it("1 or 2 past the second row stay in view (a third row)", () => {
    expect(filterBarGridVisible({ ...grid, items: Array(8).fill(1) })).toBe(8);
    expect(filterBarGridVisible({ ...grid, items: Array(9).fill(1) })).toBe(9);
  });

  it("3 past the second row hide", () => {
    expect(filterBarGridVisible({ ...grid, items: Array(10).fill(1) })).toBe(7);
  });

  it("a range of two columns at the boundary moves whole", () => {
    // Pinned + six filters = seven cells; the range needs two and only one is left in row 2.
    const input = { ...grid, items: [1, 1, 1, 1, 1, 1, 2, 1], sizes: [1, 1, 1, 1, 1, 1, 2, 1] };
    expect(filterBarGridVisible(input)).toBe(6);
  });

  it("the active filters keep their cell first, and the hidden ones in `more` count", () => {
    // Ten filters, the last one active: it stays and the three before it hide.
    const priority = [9, 0, 1, 2, 3, 4, 5, 6, 7, 8];
    expect(filterBarGridVisible({ ...grid, items: Array(10).fill(1), priority })).toBe(7);
    // One past the second row and two already in `more`: three in the panel.
    expect(filterBarGridVisible({ ...grid, items: Array(8).fill(1), extra: 2 })).toBe(7);
  });

  it("without a measure (no columns) every filter stays", () => {
    expect(filterBarGridVisible({ ...grid, columns: 0, items: Array(20).fill(1) })).toBe(20);
  });
});

describe("filterBarGridColumns: the page scrollbar does not flip the decision", () => {
  it("keeps the fewest columns measured while only a scrollbar comes and goes", () => {
    const wide = filterBarGridColumns(null, { width: 1152, columns: 5 });
    const narrow = filterBarGridColumns(wide, { width: 1137, columns: 4 });
    expect(narrow.columns).toBe(4);
    expect(filterBarGridColumns(narrow, { width: 1152, columns: 5 })).toBe(narrow);
  });

  it("takes the new count once the width really changes", () => {
    const at = { width: 1152, columns: 4 };
    expect(filterBarGridColumns(at, { width: 1200, columns: 5 }).columns).toBe(5);
    expect(filterBarGridColumns(at, { width: 700, columns: 3 }).columns).toBe(3);
  });

  it("a small real widening keeps the fewer columns: some filters stay stored, nothing flips", () => {
    const at = { width: 1140, columns: 4 };
    expect(filterBarGridColumns(at, { width: 1155, columns: 5 }).columns).toBe(4);
  });

  it("a slow resize gets there too: small steps do not move the reference", () => {
    let at = { width: 1140, columns: 4 };
    for (let width = 1142; width <= 1170; width += 2)
      at = filterBarGridColumns(at, { width, columns: width >= 1152 ? 5 : 4 });
    expect(at.columns).toBe(5);
  });
});
