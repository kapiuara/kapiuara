import { describe, expect, it } from "vitest";
import { exitWaitMs, nextExitPhase } from "./exitPresenceLogic";

describe("nextExitPhase", () => {
  it("open=false desde open pasa a closing", () => expect(nextExitPhase("open", false)).toBe("closing"));
  it("closing y closed se mantienen con open=false", () => {
    expect(nextExitPhase("closing", false)).toBe("closing");
    expect(nextExitPhase("closed", false)).toBe("closed");
  });
  it("open=true siempre abre, también en pleno closing", () => {
    expect(nextExitPhase("closed", true)).toBe("open");
    expect(nextExitPhase("closing", true)).toBe("open");
  });
});

describe("exitWaitMs", () => {
  const t = (animationDuration: string, transitionDuration = "0s") => ({
    animationDuration,
    animationDelay: "0s",
    transitionDuration,
    transitionDelay: "0s"
  });
  it("toma la mayor entre animación y transición", () => {
    expect(exitWaitMs(t("0.15s", "0.3s"))).toBe(300);
    expect(exitWaitMs(t("0.2s", "0.1s"))).toBe(200);
  });
  it("sin animación ni transición (o valores vacíos) no hay nada que esperar", () => {
    expect(exitWaitMs(t("0s"))).toBe(0);
    expect(
      exitWaitMs({ animationDuration: "", animationDelay: "", transitionDuration: "", transitionDelay: "" })
    ).toBe(0);
  });
});
