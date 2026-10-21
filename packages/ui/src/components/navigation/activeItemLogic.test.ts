import { describe, expect, it } from "vitest";
import { activeIdIn } from "./activeItemLogic";

describe("activeIdIn", () => {
  const items = [{ id: "a" }, { id: "b" }];
  it("devuelve el id activo si está en la lista", () => {
    expect(activeIdIn(items, "b")).toBe("b");
  });
  it("null si el activo es de otra lista o no hay activo", () => {
    expect(activeIdIn(items, "z")).toBeNull();
    expect(activeIdIn(items, undefined)).toBeNull();
  });
});
