import { act, useState, type Dispatch, type SetStateAction } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { useKapiuaraThemeState, type KapiuaraThemeState } from "./useKapiuaraTheme";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Monta un probe que guarda cada valor devuelto por el hook; `bump` fuerza un re-render del dueño. */
const mountProbe = () => {
  const seen: KapiuaraThemeState[] = [];
  let bump: Dispatch<SetStateAction<number>> = () => {};
  const Probe = () => {
    const [, setTick] = useState(0);
    bump = setTick;
    seen.push(useKapiuaraThemeState());
    return null;
  };
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(<Probe />));
  return { seen, bump: () => act(() => bump((n) => n + 1)), unmount: () => act(() => root.unmount()) };
};

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
});

describe("useKapiuaraThemeState", () => {
  it("returns the same object across re-renders when nothing changed (stable context value)", () => {
    const probe = mountProbe();
    probe.bump();
    const [first, last] = [probe.seen[0], probe.seen[probe.seen.length - 1]];
    expect(probe.seen.length).toBeGreaterThan(1);
    expect(last).toBe(first);
    probe.unmount();
  });

  it("returns a new object when a value changes", () => {
    const probe = mountProbe();
    const first = probe.seen[probe.seen.length - 1]!;
    act(() => first.setAccent("#ff0000"));
    const last = probe.seen[probe.seen.length - 1]!;
    expect(last).not.toBe(first);
    expect(last.accent).toBe("#ff0000");
    probe.unmount();
  });
});

describe("useKapiuaraThemeState storage", () => {
  it("guarda en kapiuara:* por defecto", () => {
    const probe = mountProbe();
    const state = probe.seen[probe.seen.length - 1]!;
    act(() => {
      state.setPreference("dark");
      state.setAccent("#123456");
      state.setFont("roboto");
      state.setMotion("reduced");
    });
    expect(localStorage.getItem("kapiuara:theme")).toBe("dark");
    expect(localStorage.getItem("kapiuara:accent")).toBe("#123456");
    expect(localStorage.getItem("kapiuara:font")).toBe("roboto");
    expect(localStorage.getItem("kapiuara:motion")).toBe("reduced");
    expect(localStorage.getItem("v2_theme")).toBeNull();
    probe.unmount();
  });

  it("migra las cuatro preferencias v2_* al montar y borra las viejas", () => {
    localStorage.setItem("v2_theme", "dark");
    localStorage.setItem("v2_accent", "#ff0000");
    localStorage.setItem("v2_font", "system");
    localStorage.setItem("v2_motion", "reduced");
    const probe = mountProbe();
    const state = probe.seen[probe.seen.length - 1]!;
    expect([state.preference, state.accent, state.font, state.motion]).toEqual([
      "dark",
      "#ff0000",
      "system",
      "reduced"
    ]);
    for (const name of ["theme", "accent", "font", "motion"]) {
      expect(localStorage.getItem(`v2_${name}`)).toBeNull();
    }
    expect(localStorage.getItem("kapiuara:theme")).toBe("dark");
    probe.unmount();
  });

  it("con namespace, dos apps en el mismo origen no se pisan", () => {
    const seenA: KapiuaraThemeState[] = [];
    const seenB: KapiuaraThemeState[] = [];
    const ProbeA = () => {
      seenA.push(useKapiuaraThemeState({ namespace: "gestion" }));
      return null;
    };
    const ProbeB = () => {
      seenB.push(useKapiuaraThemeState({ namespace: "tramites" }));
      return null;
    };
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    act(() =>
      root.render(
        <>
          <ProbeA />
          <ProbeB />
        </>
      )
    );
    act(() => seenA[seenA.length - 1]!.setPreference("dark"));
    act(() => seenB[seenB.length - 1]!.setFont("roboto"));
    expect(localStorage.getItem("gestion:theme")).toBe("dark");
    expect(localStorage.getItem("tramites:theme")).toBe("light");
    expect(localStorage.getItem("tramites:font")).toBe("roboto");
    expect(localStorage.getItem("gestion:font")).toBe("nunito");
    expect(localStorage.getItem("kapiuara:theme")).toBeNull();
    act(() => root.unmount());
  });
});

describe("useKapiuaraThemeState con namespace que cambia", () => {
  it("relee las preferencias del namespace nuevo y no lo pisa con las del viejo", () => {
    localStorage.setItem("a:theme", "dark");
    localStorage.setItem("b:theme", "light");
    let setNs: Dispatch<SetStateAction<string>> = () => {};
    const seen: KapiuaraThemeState[] = [];
    const Probe = () => {
      const [ns, set] = useState("a");
      setNs = set;
      seen.push(useKapiuaraThemeState({ namespace: ns }));
      return null;
    };
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<Probe />));
    expect(seen.at(-1)?.preference).toBe("dark");

    act(() => setNs("b"));
    expect(seen.at(-1)?.preference).toBe("light");
    expect(localStorage.getItem("b:theme")).toBe("light");
    expect(localStorage.getItem("a:theme")).toBe("dark");
    act(() => root.unmount());
  });
});
