import { describe, expect, it } from "vitest";
import { accountTriggerParts } from "./accountButtonLogic";

describe("accountTriggerParts", () => {
  it("parte el texto alrededor de {name}", () => {
    expect(accountTriggerParts("Cuenta de {name}")).toEqual({ before: "Cuenta de ", after: "" });
    expect(accountTriggerParts("Mi cuenta ({name})")).toEqual({ before: "Mi cuenta (", after: ")" });
  });

  it("sin {name}, todo el texto va antes del nombre", () => {
    expect(accountTriggerParts("Mi cuenta")).toEqual({ before: "Mi cuenta ", after: "" });
  });
});
