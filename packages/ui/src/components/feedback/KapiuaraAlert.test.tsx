import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { alertRole, KapiuaraAlert } from "./KapiuaraAlert";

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

describe("KapiuaraAlert (DOM)", () => {
  it("danger se anuncia como alert", () => {
    renderKapiuara(<KapiuaraAlert variant="danger" title="Error al guardar" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Error al guardar");
  });

  it("info/success/warning son status", () => {
    renderKapiuara(
      <>
        <KapiuaraAlert variant="info">Info</KapiuaraAlert>
        <KapiuaraAlert variant="success">Ok</KapiuaraAlert>
        <KapiuaraAlert variant="warning">Ojo</KapiuaraAlert>
      </>
    );
    expect(screen.getAllByRole("status")).toHaveLength(3);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("role se puede pisar (incluido 'none' para contenido estático)", () => {
    renderKapiuara(
      <>
        <KapiuaraAlert variant="warning" role="alert">
          Sesión por vencer
        </KapiuaraAlert>
        <KapiuaraAlert variant="info" role="none">
          Ayuda estática
        </KapiuaraAlert>
      </>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Sesión por vencer");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(
      <>
        <KapiuaraAlert variant="danger" title="Error" />
        <KapiuaraAlert variant="info">Info</KapiuaraAlert>
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
