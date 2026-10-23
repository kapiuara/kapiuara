import { describe, expect, it } from "vitest";
import { dropdownItemClass, dropdownMenuClass } from "./KapiDropdown";

describe("dropdownMenuClass", () => {
  it("abre hacia abajo por defecto", () => {
    expect(dropdownMenuClass()).toContain("kapi-dropdown__menu--down");
  });
  it("abre hacia arriba con drop=up", () => {
    expect(dropdownMenuClass("up")).toContain("kapi-dropdown__menu--up");
  });
});

describe("dropdownItemClass", () => {
  it("marca la opción seleccionada", () => {
    expect(dropdownItemClass(true)).toBe("kapi-menu__item kapi-menu__item--on");
    expect(dropdownItemClass(false)).toBe("kapi-menu__item");
  });
});
