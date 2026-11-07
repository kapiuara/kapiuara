import { describe, expect, it } from "vitest";
import { fromResolvedMap, makeChecks } from "./core";

describe("makeChecks", () => {
  it("can: coincidencia exacta", () => {
    const { can } = makeChecks({ permissions: ["matricula:read"] });
    expect(can("matricula:read")).toBe(true);
    expect(can("matricula:write")).toBe(false);
  });

  it("comodín reportes:* habilita reportes:admin pero no matricula:write", () => {
    const { can } = makeChecks({ permissions: ["reportes:*"] });
    expect(can("reportes:admin")).toBe(true);
    expect(can("matricula:write")).toBe(false);
  });

  describe("comodines (caracterización)", () => {
    it("a:* habilita a:b y a:b:c", () => {
      const { can } = makeChecks({ permissions: ["a:*"] });
      expect(can("a:b")).toBe(true);
      expect(can("a:b:c")).toBe(true);
    });

    it("a:* no habilita el segmento pelado a", () => {
      const { can } = makeChecks({ permissions: ["a:*"] });
      expect(can("a")).toBe(false);
    });

    it("a:* no habilita otros prefijos", () => {
      const { can } = makeChecks({ permissions: ["a:*"] });
      expect(can("b:a")).toBe(false);
      expect(can("ab:c")).toBe(false);
      expect(can("x:a:b")).toBe(false);
    });
  });

  describe("comodines multinivel", () => {
    it("a:b:* habilita a:b:c y a:b:c:d", () => {
      const { can } = makeChecks({ permissions: ["a:b:*"] });
      expect(can("a:b:c")).toBe(true);
      expect(can("a:b:c:d")).toBe(true);
    });

    it("a:b:* no habilita a:x, a:b ni a", () => {
      const { can } = makeChecks({ permissions: ["a:b:*"] });
      expect(can("a:x")).toBe(false);
      expect(can("a:b")).toBe(false);
      expect(can("a")).toBe(false);
      expect(can("a:bc:d")).toBe(false);
    });

    it('"*" pelado no concede nada (no hay grant-all)', () => {
      const { can } = makeChecks({ permissions: ["*"] });
      expect(can("a")).toBe(false);
      expect(can("a:b")).toBe(false);
      expect(can("a:b:c")).toBe(false);
      expect(can("*")).toBe(true); // solo la coincidencia exacta del string opaco
    });
  });

  it("canAny: alcanza con uno", () => {
    const { canAny } = makeChecks({ permissions: ["a:x"] });
    expect(canAny(["a:x", "b:y"])).toBe(true);
    expect(canAny(["b:y", "c:z"])).toBe(false);
  });

  it("canAll: exige todos", () => {
    const { canAll } = makeChecks({ permissions: ["a:x", "b:y"] });
    expect(canAll(["a:x", "b:y"])).toBe(true);
    expect(canAll(["a:x", "c:z"])).toBe(false);
  });

  it("hasRole", () => {
    const { hasRole } = makeChecks({ permissions: [], roles: ["admin"] });
    expect(hasRole("admin")).toBe(true);
    expect(hasRole("user")).toBe(false);
  });

  it("acepta array y Set como entrada", () => {
    const fromArray = makeChecks({ permissions: ["a:x"], roles: ["r"] });
    const fromSet = makeChecks({ permissions: new Set(["a:x"]), roles: new Set(["r"]) });
    for (const c of [fromArray, fromSet]) {
      expect(c.can("a:x")).toBe(true);
      expect(c.hasRole("r")).toBe(true);
    }
  });
});

describe("decide: decisión ya resuelta", () => {
  it("gana sobre la evaluación local, en los dos sentidos", () => {
    // Concede algo que la lista no tiene...
    expect(makeChecks({ permissions: [], decide: () => true }).can("lo:que:sea")).toBe(true);
    // ...y niega algo que la lista sí tiene: el backend manda.
    expect(makeChecks({ permissions: ["a:b"], decide: () => false }).can("a:b")).toBe(false);
  });

  it("`undefined` es «no tengo opinión» y deja seguir el camino normal", () => {
    const checks = makeChecks({ permissions: ["reportes:*"], decide: () => undefined });
    expect(checks.can("reportes:ver")).toBe(true); // por comodín
    expect(checks.can("otro:ver")).toBe(false);
  });

  it("se pueden mezclar: mapa resuelto para unos, comodines para otros", () => {
    const resuelto: Record<string, boolean> = { "caja:abrir": false };
    const checks = makeChecks({
      permissions: ["reportes:*", "caja:abrir"],
      decide: fromResolvedMap(resuelto)
    });
    expect(checks.can("caja:abrir")).toBe(false); // el backend dijo que no, aunque esté en la lista
    expect(checks.can("reportes:ver")).toBe(true); // el backend no opina: decide el comodín
  });

  it("sigue sirviendo a canAny/canAll/hasRole sin tocarlos", () => {
    const checks = makeChecks({
      permissions: [],
      roles: ["admin"],
      decide: (p) => p === "si" || undefined
    });
    expect(checks.canAny(["no", "si"])).toBe(true);
    expect(checks.canAll(["no", "si"])).toBe(false);
    expect(checks.hasRole("admin")).toBe(true);
  });
});

describe("fromResolvedMap", () => {
  it("responde lo que dice el mapa", () => {
    const decide = fromResolvedMap({ "a:ver": true, "a:editar": false });
    expect(decide("a:ver")).toBe(true);
    expect(decide("a:editar")).toBe(false);
  });

  it("una clave DESCONOCIDA no se niega: devuelve undefined y avisa", () => {
    // Es el modo de fallar de un sistema resuelto en el servidor: la clave falta, se lee como
    // `false` y el control desaparece para todos sin ningún 403 que lo explique.
    const vistas: string[] = [];
    const decide = fromResolvedMap({ "a:ver": true }, { onUnknown: (p) => vistas.push(p) });
    expect(decide("b:ver")).toBeUndefined();
    expect(vistas).toEqual(["b:ver"]);
  });

  it("negar lo desconocido es opt-in explícito", () => {
    const decide = fromResolvedMap({ "a:ver": true }, { closed: true });
    expect(decide("b:ver")).toBe(false);
  });

  it("una clave presente en `false` no es desconocida: no avisa", () => {
    const vistas: string[] = [];
    const decide = fromResolvedMap({ "a:ver": false }, { onUnknown: (p) => vistas.push(p) });
    expect(decide("a:ver")).toBe(false);
    expect(vistas).toEqual([]);
  });

  it("sin mapa todavía (cargando, o la carga falló) no opina", () => {
    expect(fromResolvedMap(null)("a:ver")).toBeUndefined();
    expect(fromResolvedMap(undefined)("a:ver")).toBeUndefined();
    expect(fromResolvedMap(null, { closed: true })("a:ver")).toBe(false);
  });

  it("no confunde lo heredado del prototipo con un permiso", () => {
    // `map["toString"]` existe en cualquier objeto: sin `hasOwnProperty` daría una función, y
    // `=== true` la leería como `false` en vez de «no la conozco».
    const vistas: string[] = [];
    const decide = fromResolvedMap({}, { onUnknown: (p) => vistas.push(p) });
    expect(decide("toString")).toBeUndefined();
    expect(decide("constructor")).toBeUndefined();
    expect(vistas).toEqual(["toString", "constructor"]);
  });
});
