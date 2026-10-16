import { describe, expect, it } from "vitest";
import { breadcrumbKinds } from "./breadcrumbLogic";

const fn = () => {};

describe("breadcrumbKinds", () => {
  it("lista vacía", () => {
    expect(breadcrumbKinds([])).toEqual([]);
  });
  it("un solo ítem es el actual, aunque tenga onClick", () => {
    expect(breadcrumbKinds([{ onClick: fn }])).toEqual(["current"]);
  });
  it("clickeables son link, el resto text, el último current", () => {
    expect(breadcrumbKinds([{ onClick: fn }, {}, { onClick: fn }])).toEqual(["link", "text", "current"]);
  });
});
