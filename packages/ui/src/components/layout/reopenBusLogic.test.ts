import { describe, expect, it } from "vitest";
import { pickReopenOwner, REOPEN_PRIORITY } from "./reopenBusLogic";

describe("pickReopenOwner", () => {
  it("sin anfitrionas no hay dueña", () => {
    expect(pickReopenOwner([])).toBeNull();
  });

  it("gana la de mayor prioridad: la barra de la app le gana a la cabecera de la página", () => {
    expect(
      pickReopenOwner([
        { id: "cabecera", priority: REOPEN_PRIORITY.pageHeader },
        { id: "barra", priority: REOPEN_PRIORITY.appBar }
      ])
    ).toBe("barra");
  });

  it("con la misma prioridad gana la primera que se registró", () => {
    expect(
      pickReopenOwner([
        { id: "a", priority: REOPEN_PRIORITY.pageHeader },
        { id: "b", priority: REOPEN_PRIORITY.pageHeader }
      ])
    ).toBe("a");
  });
});
