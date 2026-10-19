import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { alertRole, CapyAlert } from "./CapyAlert";

describe("alertRole", () => {
  it("danger es alert (asertivo); el resto status (cortés)", () => {
    expect(alertRole("danger")).toBe("alert");
    expect(alertRole("warning")).toBe("status");
    expect(alertRole("info")).toBe("status");
    expect(alertRole("success")).toBe("status");
  });
  it("el override gana", () => {
    expect(alertRole("warning", "alert")).toBe("alert");
    expect(alertRole("danger", "status")).toBe("status");
    expect(alertRole("danger", "none")).toBeUndefined();
  });
});

describe("CapyAlert (DOM)", () => {
  it("danger se anuncia como alert", () => {
    renderSuave(<CapyAlert variant="danger" title="Error al guardar" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Error al guardar");
  });

  it("info/success/warning son status", () => {
    renderSuave(
      <>
        <CapyAlert variant="info">Info</CapyAlert>
        <CapyAlert variant="success">Ok</CapyAlert>
        <CapyAlert variant="warning">Ojo</CapyAlert>
      </>
    );
    expect(screen.getAllByRole("status")).toHaveLength(3);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("role se puede pisar (incluido 'none' para contenido estático)", () => {
    renderSuave(
      <>
        <CapyAlert variant="warning" role="alert">
          Sesión por vencer
        </CapyAlert>
        <CapyAlert variant="info" role="none">
          Ayuda estática
        </CapyAlert>
      </>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Sesión por vencer");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderSuave(
      <>
        <CapyAlert variant="danger" title="Error" />
        <CapyAlert variant="info">Info</CapyAlert>
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
