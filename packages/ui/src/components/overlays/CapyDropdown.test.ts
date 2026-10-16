import { describe, expect, it } from "vitest";
import { dropdownItemClass, dropdownMenuClass } from "./CapyDropdown";

describe("dropdownMenuClass", () => {
  it("abre hacia abajo por defecto", () => {
    expect(dropdownMenuClass()).toContain("capy-dropdown__menu--down");
  });
  it("abre hacia arriba con drop=up", () => {
    expect(dropdownMenuClass("up")).toContain("capy-dropdown__menu--up");
  });
});

describe("dropdownItemClass", () => {
  it("marca la opción seleccionada", () => {
    expect(dropdownItemClass(true)).toBe("capy-menu__item capy-menu__item--on");
    expect(dropdownItemClass(false)).toBe("capy-menu__item");
  });
});
