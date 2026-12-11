import { describe, expect, it } from "vitest";
import { buildRenderOptions, isErrorStatus, reservedHeight, resolveTurnstileTheme } from "./turnstileLogic";

describe("turnstileLogic", () => {
  it("reserves the widget height only when it is always drawn", () => {
    expect(reservedHeight("normal", "always")).toBe(65);
    expect(reservedHeight("flexible", "always")).toBe(65);
    expect(reservedHeight("compact", "always")).toBe(120);
    expect(reservedHeight("normal", "execute")).toBe(0);
    expect(reservedHeight("normal", "interaction-only")).toBe(0);
  });

  it("auto follows the kapi theme and an explicit theme wins", () => {
    expect(resolveTurnstileTheme("auto", "dark")).toBe("dark");
    expect(resolveTurnstileTheme("auto", "light")).toBe("light");
    expect(resolveTurnstileTheme("light", "dark")).toBe("light");
  });

  it("builds the render options, leaving out an absent action", () => {
    const base = {
      siteKey: "k",
      theme: "dark",
      language: "es",
      size: "normal",
      appearance: "always"
    } as const;
    expect(buildRenderOptions({ ...base, action: undefined })).toEqual({
      sitekey: "k",
      theme: "dark",
      language: "es",
      size: "normal",
      appearance: "always",
      "refresh-expired": "manual"
    });
    expect(buildRenderOptions({ ...base, action: "login" })).toMatchObject({ action: "login" });
  });

  it("only the two failures are errors", () => {
    expect(isErrorStatus("load-error")).toBe(true);
    expect(isErrorStatus("widget-error")).toBe(true);
    expect(isErrorStatus("expired")).toBe(false);
    expect(isErrorStatus("ready")).toBe(false);
  });
});
