import { describe, expect, it } from "vitest";
import { dropdownItemClass, dropdownMenuClass } from "./KapiuaraDropdown";

describe("dropdownMenuClass", () => {
  it("abre hacia abajo por defecto", () => {
    expect(dropdownMenuClass()).toContain("kapiuara-dropdown__menu--down");
  });
  it("abre hacia arriba con drop=up", () => {
    expect(dropdownMenuClass("up")).toContain("kapiuara-dropdown__menu--up");
  });
});

describe("dropdownItemClass", () => {
  it("marca la opción seleccionada", () => {
    expect(dropdownItemClass(true)).toBe("kapiuara-menu__item kapiuara-menu__item--on");
    expect(dropdownItemClass(false)).toBe("kapiuara-menu__item");
  });
});
