import { act, useState, type Dispatch, type SetStateAction } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { setMediaMatches } from "../test/matchMedia";
import { DARK_SCHEME_QUERY, useKapiThemeState, type KapiThemeState } from "./useKapiTheme";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Monta un probe que guarda cada valor devuelto por el hook; `bump` fuerza un re-render del dueño. */
const mountProbe = (opciones?: Parameters<typeof useKapiThemeState>[0]) => {
  const seen: KapiThemeState[] = [];
  let bump: Dispatch<SetStateAction<number>> = () => {};
  const Probe = () => {
    const [, setTick] = useState(0);
    bump = setTick;
    seen.push(useKapiThemeState(opciones));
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

describe("useKapiThemeState", () => {
  /*
   * EL TEMA LO PUEDE DECIDIR LA APP, no sólo la persona.
   *
   * Hasta acá el tema salía de `localStorage` y de `prefers-color-scheme`, y no había forma de
   * imponérselo desde afuera. Una app host que ya tiene su propio modo oscuro arranca
   * desincronizada: el host se va a oscuro y la raíz `.kapi` se queda en claro.
   *
   * No es cosmético. Medido en Chromium sobre un front real (`portal`): con el host en oscuro y la
   * librería en claro, el texto quedaba en 2,87:1 sobre el fondo del host, por debajo del 4,5:1 de
   * WCAG AA, mientras la tinta propia del host daba 15,58:1. El puente a mano lo llevaba a 7,00:1,
   * pero había que escribirlo en cada front.
   */
  it("un `theme` de la app gana sobre lo guardado y sobre el sistema", () => {
    localStorage.setItem("kapi:theme", "light");
    const probe = mountProbe({ theme: "dark" });
    expect(probe.seen.at(-1)!.theme).toBe("dark");
    probe.unmount();
  });

  it("sin `theme`, nada cambia: sigue mandando la preferencia guardada", () => {
    localStorage.setItem("kapi:theme", "dark");
    const probe = mountProbe();
    expect(probe.seen.at(-1)!.theme).toBe("dark");
    probe.unmount();
  });

  /*
   * NO SE GUARDA, igual que `density`: es un ajuste de la app, no una preferencia de la persona.
   * Si se guardara, una app que impone el tema le pisaría al usuario la elección que hizo en otra.
   */
  it("el `theme` de la app NUNCA llega al storage: ahí sigue la preferencia de la persona", () => {
    const probe = mountProbe({ theme: "dark" });
    expect(probe.seen.at(-1)!.theme).toBe("dark");
    // Sin una elección explícita de la persona no se guarda nada: ni el tema impuesto ni un default.
    expect(localStorage.getItem("kapi:theme")).toBeNull();
    probe.unmount();
  });

  it("la preferencia que ve el consumidor sigue siendo la suya, no la impuesta", () => {
    localStorage.setItem("kapi:theme", "light");
    const probe = mountProbe({ theme: "dark" });
    const estado = probe.seen.at(-1)!;
    expect(estado.theme).toBe("dark");
    expect(estado.preference).toBe("light");
    probe.unmount();
  });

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

/*
 * SIN ELECCIÓN, MANDA EL SO. Medido en Chromium sobre un front real (un portal) con
 * `prefers-color-scheme: dark` y el storage vacío: se veía claro y el hook dejaba guardado
 * `kapi:theme="light"`, así que la preferencia del sistema no se seguía NUNCA más, ni siquiera
 * después de que la persona cambiara la de su SO. El default era `light` y se persistía al montar.
 */
describe("useKapiThemeState sin preferencia guardada", () => {
  it("sigue al SO: con el sistema en oscuro se ve oscuro y la preferencia es `system`", () => {
    setMediaMatches({ [DARK_SCHEME_QUERY]: true });
    const probe = mountProbe();
    const estado = probe.seen.at(-1)!;
    expect(estado.theme).toBe("dark");
    expect(estado.preference).toBe("system");
    probe.unmount();
  });

  it("no guarda nada al montar: el storage queda vacío hasta que la persona elige", () => {
    setMediaMatches({ [DARK_SCHEME_QUERY]: true });
    const probe = mountProbe();
    expect(localStorage.getItem("kapi:theme")).toBeNull();
    probe.unmount();
  });

  it("si el SO cambia después de montar, el tema lo sigue", () => {
    setMediaMatches({ [DARK_SCHEME_QUERY]: false });
    const probe = mountProbe();
    expect(probe.seen.at(-1)!.theme).toBe("light");
    act(() => setMediaMatches({ [DARK_SCHEME_QUERY]: true }));
    expect(probe.seen.at(-1)!.theme).toBe("dark");
    expect(localStorage.getItem("kapi:theme")).toBeNull();
    probe.unmount();
  });

  it("una elección explícita se guarda como siempre y deja de seguir al SO", () => {
    setMediaMatches({ [DARK_SCHEME_QUERY]: true });
    const probe = mountProbe();
    act(() => probe.seen.at(-1)!.setTheme("light"));
    expect(localStorage.getItem("kapi:theme")).toBe("light");
    expect(probe.seen.at(-1)!.theme).toBe("light");
    act(() => probe.seen.at(-1)!.setPreference("dark"));
    expect(localStorage.getItem("kapi:theme")).toBe("dark");
    probe.unmount();
  });

  it("elegir `system` de forma explícita también se guarda (volver a seguir al SO)", () => {
    localStorage.setItem("kapi:theme", "light");
    setMediaMatches({ [DARK_SCHEME_QUERY]: true });
    const probe = mountProbe();
    expect(probe.seen.at(-1)!.theme).toBe("light");
    act(() => probe.seen.at(-1)!.setPreference("system"));
    expect(probe.seen.at(-1)!.theme).toBe("dark");
    expect(localStorage.getItem("kapi:theme")).toBe("system");
    probe.unmount();
  });
});

describe("useKapiThemeState storage", () => {
  it("guarda en kapi:* por defecto", () => {
    const probe = mountProbe();
    const state = probe.seen[probe.seen.length - 1]!;
    act(() => {
      state.setPreference("dark");
      state.setAccent("#123456");
      state.setFont("roboto");
      state.setMotion("reduced");
    });
    expect(localStorage.getItem("kapi:theme")).toBe("dark");
    expect(localStorage.getItem("kapi:accent")).toBe("#123456");
    expect(localStorage.getItem("kapi:font")).toBe("roboto");
    expect(localStorage.getItem("kapi:motion")).toBe("reduced");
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
    for (const name of ["theme", "accent", "font", "motion", "customTheme"]) {
      expect(localStorage.getItem(`v2_${name}`)).toBeNull();
    }
    expect(localStorage.getItem("kapi:theme")).toBe("dark");
    probe.unmount();
  });

  it("con namespace, dos apps en el mismo origen no se pisan", () => {
    const seenA: KapiThemeState[] = [];
    const seenB: KapiThemeState[] = [];
    const ProbeA = () => {
      seenA.push(useKapiThemeState({ namespace: "gestion" }));
      return null;
    };
    const ProbeB = () => {
      seenB.push(useKapiThemeState({ namespace: "tramites" }));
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
    expect(localStorage.getItem("tramites:theme")).toBeNull(); // nobody chose one: the key is not written
    expect(localStorage.getItem("tramites:font")).toBe("roboto");
    expect(localStorage.getItem("gestion:font")).toBeNull(); // nobody chose one: the key is not written
    expect(localStorage.getItem("kapi:theme")).toBeNull();
    act(() => root.unmount());
  });
});

describe("useKapiThemeState con namespace que cambia", () => {
  it("relee las preferencias del namespace nuevo y no lo pisa con las del viejo", () => {
    localStorage.setItem("a:theme", "dark");
    localStorage.setItem("b:theme", "light");
    let setNs: Dispatch<SetStateAction<string>> = () => {};
    const seen: KapiThemeState[] = [];
    const Probe = () => {
      const [ns, set] = useState("a");
      setNs = set;
      seen.push(useKapiThemeState({ namespace: ns }));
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

describe("useKapiThemeState customTheme", () => {
  it("empieza vacío y es estable entre renders", () => {
    const probe = mountProbe();
    probe.bump();
    expect(probe.seen[probe.seen.length - 1]!.customTheme).toEqual({});
    probe.unmount();
  });

  it("guarda el tema como JSON y lo relee", () => {
    const probe = mountProbe();
    act(() => probe.seen[probe.seen.length - 1]!.setCustomTheme({ primary: "#0f766e", bg: "#101010" }));
    expect(JSON.parse(localStorage.getItem("kapi:customTheme")!)).toEqual({
      primary: "#0f766e",
      bg: "#101010"
    });
    probe.unmount();
    const again = mountProbe();
    expect(again.seen[again.seen.length - 1]!.customTheme).toEqual({ primary: "#0f766e", bg: "#101010" });
    again.unmount();
  });

  it("setCustomTheme(null) lo borra", () => {
    const probe = mountProbe();
    act(() => probe.seen[probe.seen.length - 1]!.setCustomTheme({ primary: "#0f766e" }));
    act(() => probe.seen[probe.seen.length - 1]!.setCustomTheme(null));
    expect(probe.seen[probe.seen.length - 1]!.customTheme).toEqual({});
    expect(localStorage.getItem("kapi:customTheme")).toBe("");
    probe.unmount();
  });

  it.each(["{not json", "null", "[1]", '"x"', "42"])("ignora en silencio el JSON inválido %j", (raw) => {
    localStorage.setItem("kapi:customTheme", raw);
    const probe = mountProbe();
    expect(probe.seen[probe.seen.length - 1]!.customTheme).toEqual({});
    probe.unmount();
  });
});

describe("useKapiThemeState radii", () => {
  it("empieza vacío y no toca la clave de customTheme", () => {
    const probe = mountProbe();
    expect(probe.seen[probe.seen.length - 1]!.radii).toEqual({});
    act(() => probe.seen[probe.seen.length - 1]!.setRadii({ control: "999px", squircle: "50%" }));
    expect(JSON.parse(localStorage.getItem("kapi:radii")!)).toEqual({ control: "999px", squircle: "50%" });
    expect(localStorage.getItem("kapi:customTheme")).toBe("");
    probe.unmount();
    const again = mountProbe();
    expect(again.seen[again.seen.length - 1]!.radii).toEqual({ control: "999px", squircle: "50%" });
    again.unmount();
  });

  it("setRadii descarta lo inválido y null lo borra", () => {
    const probe = mountProbe();
    act(() => probe.seen[probe.seen.length - 1]!.setRadii({ control: "10", surface: "18px" }));
    expect(probe.seen[probe.seen.length - 1]!.radii).toEqual({ surface: "18px" });
    act(() => probe.seen[probe.seen.length - 1]!.setRadii(null));
    expect(probe.seen[probe.seen.length - 1]!.radii).toEqual({});
    expect(localStorage.getItem("kapi:radii")).toBe("");
    probe.unmount();
  });

  it("un kapi:customTheme viejo sigue cargando igual", () => {
    localStorage.setItem("kapi:customTheme", JSON.stringify({ primary: "#0f766e" }));
    const probe = mountProbe();
    expect(probe.seen[probe.seen.length - 1]!.customTheme).toEqual({ primary: "#0f766e" });
    expect(probe.seen[probe.seen.length - 1]!.radii).toEqual({});
    probe.unmount();
  });
});

describe("useKapiThemeState fontChosen", () => {
  it("no escribe kapi:font al montar y fontChosen es false", () => {
    const probe = mountProbe();
    expect(probe.seen[probe.seen.length - 1]!.fontChosen).toBe(false);
    expect(localStorage.getItem("kapi:font")).toBeNull();
    probe.unmount();
  });
  it("setFont marca la elección y la guarda; al remontar sigue elegida", () => {
    const probe = mountProbe();
    act(() => probe.seen[probe.seen.length - 1]!.setFont("roboto"));
    expect(probe.seen[probe.seen.length - 1]!.fontChosen).toBe(true);
    expect(localStorage.getItem("kapi:font")).toBe("roboto");
    probe.unmount();
    const again = mountProbe();
    expect(again.seen[again.seen.length - 1]!.fontChosen).toBe(true);
    again.unmount();
  });
});

describe("useKapiThemeState · el <html> que marcó el script de arranque", () => {
  afterEach(() => document.documentElement.removeAttribute("data-theme"));

  it("sigue al tema cuando la persona lo cambia (el fondo de la página no queda viejo)", () => {
    document.documentElement.setAttribute("data-theme", "light");
    const { seen, unmount } = mountProbe();
    act(() => seen.at(-1)!.setTheme("dark"));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    act(() => seen.at(-1)!.setTheme("light"));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    unmount();
  });

  it("no marca un <html> que nadie marcó (una isla no toca a su host)", () => {
    const { seen, unmount } = mountProbe();
    act(() => seen.at(-1)!.setTheme("dark"));
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    unmount();
  });

  it("un tema impuesto por la app no lo toca (lo dibuja sólo su raíz)", () => {
    document.documentElement.setAttribute("data-theme", "light");
    const { unmount } = mountProbe({ theme: "dark" });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    unmount();
  });
});

describe("useKapiThemeState · defaultPreference (2.29.0)", () => {
  afterEach(() => setMediaMatches({ [DARK_SCHEME_QUERY]: false }));

  it("sin nada guardado aplica el default y NO lo escribe", () => {
    setMediaMatches({ [DARK_SCHEME_QUERY]: true });
    const probe = mountProbe({ defaultPreference: "light" });
    const state = probe.seen.at(-1)!;
    expect(state.theme).toBe("light");
    expect(state.preference).toBe("light");
    expect(state.themeChosen).toBe(false);
    expect(localStorage.getItem("kapi:theme")).toBeNull();
    probe.unmount();
  });

  it("lo guardado le gana al default", () => {
    localStorage.setItem("kapi:theme", "dark");
    const probe = mountProbe({ defaultPreference: "light" });
    expect(probe.seen.at(-1)!.theme).toBe("dark");
    probe.unmount();
  });

  it("una elección de la persona sí se guarda", () => {
    const probe = mountProbe({ defaultPreference: "light" });
    act(() => probe.seen.at(-1)!.setPreference("system"));
    expect(localStorage.getItem("kapi:theme")).toBe("system");
    probe.unmount();
  });
});
