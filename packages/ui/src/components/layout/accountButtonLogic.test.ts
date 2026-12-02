import { describe, expect, it } from "vitest";
import { accountTriggerLabel } from "./accountButtonLogic";

describe("accountTriggerLabel", () => {
  it("reemplaza {name} por el nombre del usuario", () => {
    expect(accountTriggerLabel("Cuenta de {name}", "Ana Pérez")).toBe("Cuenta de Ana Pérez");
  });

  it("no interpreta patrones de reemplazo dentro del nombre", () => {
    expect(accountTriggerLabel("Cuenta de {name}", "$& y $1")).toBe("Cuenta de $& y $1");
  });

  it("sin {name} en el texto, lo deja tal cual", () => {
    expect(accountTriggerLabel("Mi cuenta", "Ana")).toBe("Mi cuenta");
  });
});
