import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { alertRole, KapiAlert } from "./KapiAlert";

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

describe("KapiAlert (DOM)", () => {
  it("danger se anuncia como alert", () => {
    renderKapi(<KapiAlert variant="danger" title="Error al guardar" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Error al guardar");
  });

  it("info/success/warning son status", () => {
    renderKapi(
      <>
        <KapiAlert variant="info">Info</KapiAlert>
        <KapiAlert variant="success">Ok</KapiAlert>
        <KapiAlert variant="warning">Ojo</KapiAlert>
      </>
    );
    expect(screen.getAllByRole("status")).toHaveLength(3);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("role se puede pisar (incluido 'none' para contenido estático)", () => {
    renderKapi(
      <>
        <KapiAlert variant="warning" role="alert">
          Sesión por vencer
        </KapiAlert>
        <KapiAlert variant="info" role="none">
          Ayuda estática
        </KapiAlert>
      </>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Sesión por vencer");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapi(
      <>
        <KapiAlert variant="danger" title="Error" />
        <KapiAlert variant="info">Info</KapiAlert>
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
