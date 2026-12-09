import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiPasswordRequirements } from "./KapiPasswordRequirements";
import { passwordDigitRule, passwordMinLengthRule, passwordUppercaseRule } from "./passwordRulesLogic";

const RULES = [passwordMinLengthRule(8), passwordUppercaseRule(), passwordDigitRule()];
const items = () => screen.getAllByRole("listitem");

describe("KapiPasswordRequirements", () => {
  it("es una lista con un ítem por regla y su estado en texto, no sólo en color", async () => {
    const { container } = renderKapi(
      <KapiPasswordRequirements aria-label="Requisitos" value="abc1" rules={RULES} />
    );
    expect(screen.getByRole("list", { name: "Requisitos" })).toBeTruthy();
    expect(items()).toHaveLength(3);
    expect(items()[0]!.textContent).toBe("Al menos 8 caracteres (pendiente)");
    expect(items()[1]!.textContent).toBe("Una mayúscula (pendiente)");
    expect(items()[2]!.textContent).toBe("Un número (cumplido)");
    expect(items()[2]!.getAttribute("data-met")).toBe("true");
    expect(items()[0]!.getAttribute("data-met")).toBe("false");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("se actualiza al tipear y avisa una sola vez cuando se cumple todo", () => {
    const { rerender } = renderKapi(<KapiPasswordRequirements value="abc" rules={RULES} />);
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    rerender(<KapiPasswordRequirements value="Abcdefg1" rules={RULES} />);
    expect(items().every((li) => li.getAttribute("data-met") === "true")).toBe(true);
    expect(status.textContent).toBe("La contraseña cumple todos los requisitos");
  });

  it("acepta reglas propias con texto rico y respeta labels y locale", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ passwordRequirements: { met: "(ok)" } }}>
        <KapiPasswordRequirements
          value="hola"
          rules={[
            { id: "h", label: <b>Empieza con h</b>, test: (v) => v.startsWith("h") },
            passwordDigitRule()
          ]}
          labels={{ digit: "Un dígito" }}
        />
      </KapiLocaleProvider>
    );
    expect(items()[0]!.textContent).toBe("Empieza con h (ok)");
    expect(items()[1]!.textContent).toBe("Un dígito (pendiente)");
  });

  it("pasa atributos nativos a la raíz y suma classNames por parte", () => {
    renderKapi(
      <KapiPasswordRequirements
        id="pw-req"
        className="mia"
        classNames={{ item: "fila" }}
        value=""
        rules={RULES}
      />
    );
    const root = document.getElementById("pw-req")!;
    expect(root.className).toContain("kapi-pwreq");
    expect(root.className).toContain("mia");
    expect(items()[0]!.className).toContain("fila");
    expect(items()[0]!.getAttribute("data-slot")).toBe("passwordRequirements-item");
  });
});
