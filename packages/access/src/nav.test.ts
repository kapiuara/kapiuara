import { describe, expect, expectTypeOf, it } from "vitest";
import { makeChecks } from "./core";
import { filterNav, type NavItem } from "./nav";

const canOf = (...perms: string[]) => makeChecks({ permissions: perms }).can;

describe("filterNav", () => {
  it("oculta ítems con permiso denegado", () => {
    const items: NavItem[] = [{ key: "a", label: "A", perm: "x:read" }];
    expect(filterNav(items, canOf())).toEqual([]);
    expect(filterNav(items, canOf("x:read"))).toHaveLength(1);
  });

  it("mantiene ítems sin requisito", () => {
    const items: NavItem[] = [{ key: "home", label: "Inicio" }];
    expect(filterNav(items, canOf())).toEqual(items);
  });

  it("anyOf pasa si cumple al menos uno", () => {
    const items: NavItem[] = [{ key: "a", label: "A", anyOf: ["x:1", "x:2"] }];
    expect(filterNav(items, canOf("x:2"))).toHaveLength(1);
    expect(filterNav(items, canOf("y:1"))).toHaveLength(0);
  });

  it("quita un contenedor puro con todos los hijos denegados", () => {
    const items: NavItem[] = [{ key: "g", label: "G", children: [{ key: "c", label: "C", perm: "x:read" }] }];
    expect(filterNav(items, canOf())).toEqual([]);
  });

  it("filtra un árbol anidado recursivamente", () => {
    const items: NavItem[] = [
      {
        key: "g",
        label: "G",
        children: [
          {
            key: "h",
            label: "H",
            children: [
              { key: "i", label: "I", perm: "x:1" },
              { key: "j", label: "J", perm: "x:2" }
            ]
          }
        ]
      }
    ];
    const out = filterNav(items, canOf("x:2"));
    expect(out[0]!.children![0]!.children!.map((c) => c.key)).toEqual(["j"]);
  });

  it("conserva `meta` tipado (y en runtime) a través de filterNav", () => {
    type Meta = { icon: string; href: string };
    const items: NavItem<Meta>[] = [
      {
        key: "g",
        label: "G",
        meta: { icon: "folder", href: "/g" },
        children: [{ key: "c", label: "C", perm: "x:1", meta: { icon: "file", href: "/g/c" } }]
      }
    ];
    const out = filterNav(items, canOf("x:1"));
    // El chequeo de tipos lo hace `tsc` (pnpm typecheck): si `meta` se perdiera, no compila.
    expectTypeOf(out).toEqualTypeOf<NavItem<Meta>[]>();
    expectTypeOf(out[0]!.meta).toEqualTypeOf<Meta | undefined>();
    expectTypeOf(out[0]!.children![0]!.meta).toEqualTypeOf<Meta | undefined>();
    expect(out[0]!.meta?.href).toBe("/g");
    expect(out[0]!.children![0]!.meta?.icon).toBe("file");
  });

  it("sin genérico, `meta` es unknown", () => {
    expectTypeOf<NavItem["meta"]>().toEqualTypeOf<unknown>();
  });

  it("no muta la entrada", () => {
    const items: NavItem[] = [
      {
        key: "g",
        label: "G",
        children: [
          { key: "c", label: "C", perm: "x:1" },
          { key: "d", label: "D" }
        ]
      }
    ];
    const snapshot = JSON.parse(JSON.stringify(items));
    filterNav(items, canOf());
    expect(items).toEqual(snapshot);
  });
});
