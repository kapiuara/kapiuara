import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KapiRoot } from "./KapiRoot";

const KAPI_CSS = readFileSync(join(import.meta.dirname, "../../styles/kapi.css"), "utf8");

describe("KapiRoot: tamaño de texto base desde el tema", () => {
  it("brandTheme textSize y lineHeight se publican en la raíz", () => {
    const { container } = render(
      <KapiRoot brandTheme={{ textSize: "0.9375rem", lineHeight: "1.6" }}>
        <p>Texto</p>
      </KapiRoot>
    );
    const raiz = container.querySelector<HTMLElement>(".kapi");
    expect(raiz?.style.getPropertyValue("--kapi-text-size")).toBe("0.9375rem");
    expect(raiz?.style.getPropertyValue("--kapi-text-lh")).toBe("1.6");
  });

  it("sin declararlos no se publica nada y la raíz hereda el tamaño de la página", () => {
    const { container } = render(
      <KapiRoot>
        <p>Texto</p>
      </KapiRoot>
    );
    const raiz = container.querySelector<HTMLElement>(".kapi");
    expect(raiz?.style.getPropertyValue("--kapi-text-size")).toBe("");
    const regla = KAPI_CSS.slice(
      KAPI_CSS.indexOf("\n.kapi {"),
      KAPI_CSS.indexOf("}", KAPI_CSS.indexOf("\n.kapi {"))
    );
    expect(regla).toMatch(/font-size: var\(--kapi-text-size, inherit\);/);
    expect(regla).toMatch(/line-height: var\(--kapi-text-lh, inherit\);/);
  });
});
