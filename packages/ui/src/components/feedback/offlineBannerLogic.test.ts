import { describe, expect, it } from "vitest";
import { nextOfflineBannerPhase, offlineBannerClasses } from "./offlineBannerLogic";

describe("nextOfflineBannerPhase", () => {
  it("shows the offline bar whenever the connection is lost", () => {
    expect(nextOfflineBannerPhase("hidden", false, true)).toBe("offline");
    expect(nextOfflineBannerPhase("restored", false, true)).toBe("offline");
  });

  it("goes offline → restored when the connection comes back", () => {
    expect(nextOfflineBannerPhase("offline", true, true)).toBe("restored");
  });

  it("goes offline → hidden when the restored notice is turned off", () => {
    expect(nextOfflineBannerPhase("offline", true, false)).toBe("hidden");
  });

  it("stays as is while online (the restored notice hides by its own timer)", () => {
    expect(nextOfflineBannerPhase("hidden", true, true)).toBe("hidden");
    expect(nextOfflineBannerPhase("restored", true, true)).toBe("restored");
  });
});

describe("offlineBannerClasses", () => {
  it("adds the phase modifier and the extra class", () => {
    expect(offlineBannerClasses("offline")).toBe("kapiuara-offline-banner kapiuara-offline-banner--offline");
    expect(offlineBannerClasses("restored", "mine")).toBe(
      "kapiuara-offline-banner kapiuara-offline-banner--restored mine"
    );
  });
});
