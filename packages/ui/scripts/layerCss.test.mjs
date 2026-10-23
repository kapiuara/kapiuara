import { describe, expect, it } from "vitest";
import { layerCss } from "./layerCss.mjs";

describe("layerCss", () => {
  it("envuelve el CSS plano en @layer kapiuara", () => {
    expect(layerCss(".a{color:red}")).toBe("@layer kapiuara {\n.a{color:red}\n}\n");
  });
  it("sube @charset e @import (con ; dentro de url() y con layer()) fuera de la capa", () => {
    const css = '@charset "utf-8";@import url("a;b.css");@import "x.css" layer(y);.a{color:red}';
    expect(layerCss(css)).toBe(
      '@charset "utf-8";\n@import url("a;b.css");\n@import "x.css" layer(y);\n@layer kapiuara {\n.a{color:red}\n}\n'
    );
  });
  it("solo sube las sentencias iniciales: un @import posterior queda dentro", () => {
    expect(layerCss('.a{}@import "late.css";')).toBe('@layer kapiuara {\n.a{}@import "late.css";\n}\n');
  });
});
