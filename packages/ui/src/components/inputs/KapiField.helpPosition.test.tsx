import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiField } from "./KapiField";
import { KapiInput } from "./KapiInput";

const follows = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("KapiField · helpPosition", () => {
  it("by default the help stays below the control", () => {
    renderKapi(
      <KapiField label="CUIT" help="Sin guiones">
        <KapiInput />
      </KapiField>
    );
    const input = screen.getByRole("textbox", { name: "CUIT" });
    expect(follows(input, screen.getByText("Sin guiones"))).toBe(true);
  });

  it("above: the help sits between the label and the control and still describes it", async () => {
    const { container } = renderKapi(
      <KapiField label="CUIT" help="Sin guiones" helpPosition="above">
        <KapiInput />
      </KapiField>
    );
    const input = screen.getByRole("textbox", { name: "CUIT" });
    const help = screen.getByText("Sin guiones");
    expect(follows(screen.getByText("CUIT"), help)).toBe(true);
    expect(follows(help, input)).toBe(true);
    expect(input).toHaveAccessibleDescription("Sin guiones");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("above with an error: the help goes above, the error stays below, both described", () => {
    renderKapi(
      <KapiField label="CUIT" htmlFor="cuit" help="Sin guiones" error="Faltan dígitos" helpPosition="above">
        <KapiInput />
      </KapiField>
    );
    const input = screen.getByRole("textbox", { name: "CUIT" });
    const help = screen.getByText("Sin guiones");
    const error = screen.getByRole("alert");
    expect(follows(help, input)).toBe(true);
    expect(follows(input, error)).toBe(true);
    expect(help.id).toBe("cuit-help-desc");
    expect(error.id).toBe("cuit-help");
    expect(input).toHaveAccessibleDescription("Sin guiones Faltan dígitos");
  });
});

describe("KapiField · errorAnnounce", () => {
  it("by default the error is an alert", () => {
    renderKapi(
      <KapiField label="CUIT" error="Faltan dígitos">
        <KapiInput />
      </KapiField>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Faltan dígitos");
  });

  it("false: no alert and no live region, still painted as an error and linked by id", () => {
    renderKapi(
      <KapiField label="CUIT" error="Faltan dígitos" errorAnnounce={false}>
        <KapiInput />
      </KapiField>
    );
    expect(screen.queryByRole("alert")).toBeNull();
    const error = screen.getByText("Faltan dígitos");
    expect(error).toHaveClass("kapi-help--err");
    expect(error).not.toHaveAttribute("aria-live");
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Faltan dígitos");
  });
});

describe("required asterisk", () => {
  it("is painted with the danger text color, never the on-solid foreground", () => {
    const css = readFileSync(join(import.meta.dirname, "KapiField.css"), "utf8");
    expect(css).toMatch(/\.kapi \.kapi-field__req \{[^}]*color: var\(--kapi-danger\);/);
  });
});
