import { describe, expect, it } from "vitest";
import { comparedPair } from "./versionHistoryLogic";

describe("comparedPair", () => {
  const ids = ["v4", "v3", "v2", "v1"];
  it("goes against the current one, the older first", () => {
    expect(comparedPair(ids, "v1", "v4")).toEqual({ before: "v1", after: "v4" });
    expect(comparedPair(ids, "v4", "v2")).toEqual({ before: "v2", after: "v4" });
  });
  it("the current one, or any without a known current, goes against the previous", () => {
    expect(comparedPair(ids, "v4", "v4")).toEqual({ before: "v3", after: "v4" });
    expect(comparedPair(ids, "v3", undefined)).toEqual({ before: "v2", after: "v3" });
    expect(comparedPair(ids, "v3", "not-loaded")).toEqual({ before: "v2", after: "v3" });
  });
  it("the oldest goes against the next one", () => {
    expect(comparedPair(ids, "v1", "v1")).toEqual({ before: "v1", after: "v2" });
  });
});
