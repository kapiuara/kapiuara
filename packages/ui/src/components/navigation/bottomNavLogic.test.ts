import { describe, expect, it } from "vitest";
import { bottomNavClasses, BOTTOM_NAV_HIDE_FROM_PX } from "./bottomNavLogic";

describe("bottomNavClasses", () => {
  it("por defecto: fija abajo y oculta desde la tablet (`md`)", () => {
    expect(bottomNavClasses()).toBe("kapi-bottomnav kapi-bottomnav--fixed kapi-bottomnav--hide-md");
  });
  it("`hideFrom={false}` no la oculta nunca; `sticky` y la clase del consumidor al final", () => {
    expect(bottomNavClasses({ hideFrom: false, position: "sticky", className: "mia" })).toBe(
      "kapi-bottomnav kapi-bottomnav--sticky mia"
    );
    expect(bottomNavClasses({ hideFrom: "lg" })).toBe(
      "kapi-bottomnav kapi-bottomnav--fixed kapi-bottomnav--hide-lg"
    );
  });
});

describe("BOTTOM_NAV_HIDE_FROM_PX", () => {
  it("usa los mismos cortes que la cáscara (480 / 768 / 1024): se oculta desde el pixel siguiente", () => {
    expect(BOTTOM_NAV_HIDE_FROM_PX).toEqual({ sm: 481, md: 769, lg: 1025 });
  });
});
