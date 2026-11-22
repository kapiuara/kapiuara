import { describe, expect, it } from "vitest";
import { activeTocId, isAtBottom, visibleTocItems } from "./tocLogic";

const pos = [
  { id: "uno", top: 0 },
  { id: "dos", top: 500 },
  { id: "tres", top: 1000 }
];

describe("activeTocId", () => {
  it("marca el último título que ya pasó el tope", () => {
    expect(activeTocId(pos, 0)).toBe("uno");
    expect(activeTocId(pos, 600)).toBe("dos");
    expect(activeTocId(pos, 1200)).toBe("tres");
  });

  it("descuenta el `offset` del header pegajoso", () => {
    // Con 80px de header, el título de 500 se activa 80px antes de llegar al borde.
    expect(activeTocId(pos, 430, 80)).toBe("dos");
    expect(activeTocId(pos, 430, 0)).toBe("uno");
  });

  it("un scroll EXACTO sobre el título lo marca a él, no al anterior", () => {
    // Es lo que pasa al hacer clic en un enlace del índice: si acá fuera `<`, el índice marcaría
    // el título que la persona acaba de dejar.
    expect(activeTocId(pos, 500)).toBe("dos");
    expect(activeTocId(pos, 1000)).toBe("tres");
  });

  it("arriba de todo marca el primero, no ninguno", () => {
    // Un índice sin nada marcado se ve roto.
    expect(activeTocId([{ id: "uno", top: 300 }], 0)).toBe("uno");
  });

  it("al fondo de la página marca el ÚLTIMO, aunque no haya llegado al tope", () => {
    /* Sin esto, los últimos títulos de un documento corto no se activan nunca: el scroll se
       termina antes de que lleguen arriba, y el índice se queda clavado en el penúltimo mientras
       la persona está mirando el último. */
    expect(activeTocId(pos, 600, 0, true)).toBe("tres");
  });

  it("sin títulos devuelve null", () => {
    expect(activeTocId([], 0)).toBeNull();
    expect(activeTocId([], 0, 0, true)).toBeNull();
  });
});

describe("isAtBottom", () => {
  it("es cierto cuando no queda nada para scrollear", () => {
    expect(isAtBottom(1200, 800, 2000)).toBe(true);
    expect(isAtBottom(1100, 800, 2000)).toBe(false);
  });

  it("tolera el decimal del scroll", () => {
    // Un scroll real llega a 1199.5 y nunca a 1200 exacto; sin margen, el fondo no se detecta.
    expect(isAtBottom(1199.5, 800, 2000)).toBe(true);
  });
});

describe("visibleTocItems", () => {
  const items = [
    { id: "a", label: "A", level: 2 },
    { id: "b", label: "B", level: 3 },
    { id: "c", label: "C", level: 4 },
    { id: "d", label: "D" }
  ];

  it("corta por nivel", () => {
    expect(visibleTocItems(items, 3).map((i) => i.id)).toEqual(["a", "b", "d"]);
    expect(visibleTocItems(items, 2).map((i) => i.id)).toEqual(["a", "d"]);
  });

  it("un ítem sin nivel cuenta como 2, que es el `<h2>` de siempre", () => {
    expect(visibleTocItems([{ id: "d", label: "D" }], 2)).toHaveLength(1);
  });
});
