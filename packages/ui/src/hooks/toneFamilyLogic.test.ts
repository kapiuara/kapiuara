import { describe, expect, it } from "vitest";
import { contrastRatio, parseColor, type KapiRgbColor } from "./colorLogic";
import {
  checkToneFamilyContrast,
  defineToneFamilies,
  RESERVED_TONE_NAMES,
  resolveToneFamilies,
  resolveToneLook,
  toneFamilyStyle
} from "./toneFamilyLogic";

const rgb = (hex: string): KapiRgbColor => parseColor(hex) as KapiRgbColor;
const LIGHT_CARD = rgb("#ffffff");
const DARK_CARD = rgb("#1e1b2b");

const ucuBlue = { color: "#1f4e9c" };

describe("resolveToneFamilies", () => {
  it("emite los cuatro tokens de la familia, todos concretos (hex), desde sólo `color`", () => {
    const { tokens, names, problems } = resolveToneFamilies({ ucuBlue }, "light", LIGHT_CARD);
    expect(problems).toEqual([]);
    expect(names).toEqual(["ucuBlue"]);
    expect(Object.keys(tokens).sort()).toEqual([
      "--kapi-family-ucuBlue",
      "--kapi-family-ucuBlue-bg",
      "--kapi-family-ucuBlue-border",
      "--kapi-family-ucuBlue-fg"
    ]);
    for (const value of Object.values(tokens)) expect(parseColor(value), value).not.toBeNull();
    expect(tokens["--kapi-family-ucuBlue"]).toBe("#1f4e9c");
  });

  it("lo que la app fija a mano se respeta tal cual", () => {
    const { tokens } = resolveToneFamilies(
      { ucuBlue: { color: "#1f4e9c", bg: "#e8eefb", border: "#a9bde6", fg: "#ffffff" } },
      "light",
      LIGHT_CARD
    );
    expect(tokens["--kapi-family-ucuBlue-bg"]).toBe("#e8eefb");
    expect(tokens["--kapi-family-ucuBlue-border"]).toBe("#a9bde6");
    expect(tokens["--kapi-family-ucuBlue-fg"]).toBe("#ffffff");
  });

  it("la tinta sobre el color sólido es la más legible de blanco o casi negro", () => {
    const light = resolveToneFamilies({ f: { color: "#1f4e9c" } }, "light", LIGHT_CARD).tokens;
    const pale = resolveToneFamilies({ f: { color: "#f5d76e" } }, "light", LIGHT_CARD).tokens;
    expect(light["--kapi-family-f-fg"]).toBe("#ffffff");
    expect(pale["--kapi-family-f-fg"]).not.toBe("#ffffff");
  });

  it("forma por esquema: cada mitad se usa en su esquema, sin heredar de la otra", () => {
    const families = {
      ucuBlue: { light: { color: "#1f4e9c" }, dark: { color: "#8fb4f5" } }
    };
    expect(resolveToneFamilies(families, "light", LIGHT_CARD).tokens["--kapi-family-ucuBlue"]).toBe(
      "#1f4e9c"
    );
    expect(resolveToneFamilies(families, "dark", DARK_CARD).tokens["--kapi-family-ucuBlue"]).toBe("#8fb4f5");
  });

  it("una familia con un solo color oscuro y definida plana NO queda ilegible en oscuro", () => {
    // La clase de bug que `brandTheme` tuvo: un color pensado para fondo claro sobre una tarjeta
    // oscura. El esquema que la app no definió se adapta y queda sobre 4.5:1.
    const { tokens } = resolveToneFamilies({ ucuBlue }, "dark", DARK_CARD);
    const color = rgb(tokens["--kapi-family-ucuBlue"] as string);
    const bg = rgb(tokens["--kapi-family-ucuBlue-bg"] as string);
    expect(contrastRatio(color, DARK_CARD)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(color, bg)).toBeGreaterThanOrEqual(4.5);
    // Y el original, sin adaptar, no lo cumplía: la adaptación hizo algo.
    expect(contrastRatio(rgb("#1f4e9c"), DARK_CARD)).toBeLessThan(4.5);
  });

  it("al revés: sólo `dark` definido, el claro se oscurece hasta ser legible", () => {
    const { tokens } = resolveToneFamilies({ f: { dark: { color: "#8fb4f5" } } }, "light", LIGHT_CARD);
    const color = rgb(tokens["--kapi-family-f"] as string);
    expect(contrastRatio(color, LIGHT_CARD)).toBeGreaterThanOrEqual(4.5);
  });

  it("un color que ya es legible en el esquema adaptado no se toca", () => {
    const { tokens } = resolveToneFamilies({ f: { color: "#8fb4f5" } }, "dark", DARK_CARD);
    expect(tokens["--kapi-family-f"]).toBe("#8fb4f5");
  });

  it("lo definido explícitamente NUNCA se adapta, aunque sea ilegible (eso lo reporta el chequeo)", () => {
    const { tokens } = resolveToneFamilies(
      { f: { light: { color: "#1f4e9c" }, dark: { color: "#1f4e9c" } } },
      "dark",
      DARK_CARD
    );
    expect(tokens["--kapi-family-f"]).toBe("#1f4e9c");
  });

  it("el tinte sigue a la tarjeta efectiva, no a una constante", () => {
    const sobreBlanco = resolveToneFamilies({ ucuBlue }, "light", LIGHT_CARD).tokens;
    const sobreCrema = resolveToneFamilies({ ucuBlue }, "light", rgb("#f3e9d2")).tokens;
    expect(sobreCrema["--kapi-family-ucuBlue-bg"]).not.toBe(sobreBlanco["--kapi-family-ucuBlue-bg"]);
  });

  it("descarta, y reporta con el motivo, lo que no es una familia válida", () => {
    const { tokens, names, problems } = resolveToneFamilies(
      {
        primary: ucuBlue, // choca con un tono de la librería
        solid: ucuBlue, // choca con una forma (`tone="solid"` es una forma en KapiBadge)
        "ucu-blue": ucuBlue, // guion: podría chocar con el slot `-bg` de otra familia
        "1x": ucuBlue,
        roto: { color: "azulito" },
        vacia: {},
        mezcla: { color: "#1f4e9c", light: { color: "#1f4e9c" } },
        ok: ucuBlue
      } as never,
      "light",
      LIGHT_CARD
    );
    expect(names).toEqual(["ok"]);
    expect(Object.keys(tokens).every((k) => k.startsWith("--kapi-family-ok"))).toBe(true);
    expect(problems.map((p) => [p.name, p.reason])).toEqual([
      ["primary", "reserved-name"],
      ["solid", "reserved-name"],
      ["ucu-blue", "invalid-name"],
      ["1x", "invalid-name"],
      ["roto", "invalid-color"],
      ["vacia", "no-scheme"],
      ["mezcla", "mixed-form"]
    ]);
  });

  it("los nombres reservados incluyen todos los tonos, el alias `error` y las formas", () => {
    for (const name of [
      "neutral",
      "primary",
      "success",
      "info",
      "warning",
      "danger",
      "error",
      "subtle",
      "solid",
      "outline",
      "tonal",
      "ghost",
      "auto"
    ]) {
      expect(RESERVED_TONE_NAMES.has(name), name).toBe(true);
    }
  });

  it("sin familias no emite nada", () => {
    expect(resolveToneFamilies(undefined, "light", LIGHT_CARD)).toEqual({
      tokens: {},
      names: [],
      problems: []
    });
  });
});

describe("toneFamilyStyle", () => {
  it("apunta los cuatro slots locales a los tokens de la familia", () => {
    expect(toneFamilyStyle("ucuBlue")).toEqual({
      "--kapi-tone": "var(--kapi-family-ucuBlue)",
      "--kapi-tone-bg": "var(--kapi-family-ucuBlue-bg)",
      "--kapi-tone-fg": "var(--kapi-family-ucuBlue-fg)",
      "--kapi-tone-border": "var(--kapi-family-ucuBlue-border)"
    });
  });
});

describe("defineToneFamilies", () => {
  it("devuelve lo mismo que recibe (sólo fija los literales para tipar los nombres)", () => {
    const families = { ucuBlue };
    expect(defineToneFamilies(families)).toBe(families);
  });
});

describe("checkToneFamilyContrast", () => {
  it("una familia legible en los dos esquemas no reporta nada", () => {
    expect(checkToneFamilyContrast({ ucuBlue })).toEqual([]);
  });

  it("una familia definida plana pasa en oscuro porque se adapta; no hay falsos positivos", () => {
    expect(checkToneFamilyContrast({ ucuBlue }, { scheme: "dark" })).toEqual([]);
  });

  it("reporta el par ilegible con la familia, el esquema y los slots por su nombre", () => {
    const failures = checkToneFamilyContrast({
      palida: { light: { color: "#bcd0f5" }, dark: { color: "#8fb4f5" } }
    });
    expect(failures.length).toBeGreaterThan(0);
    const onCard = failures.find((f) => f.background === "card");
    expect(onCard).toMatchObject({ family: "palida", scheme: "light", foreground: "color" });
    expect(onCard?.ratio).toBeLessThan(4.5);
    expect(failures.every((f) => f.scheme === "light")).toBe(true);
  });

  it("mide la tinta sobre el color sólido (fg sobre color)", () => {
    const failures = checkToneFamilyContrast({
      f: { color: "#1f4e9c", fg: "#2a5aa8" }
    });
    expect(failures.some((f) => f.foreground === "fg" && f.background === "color")).toBe(true);
  });

  it("`scheme` acota el chequeo a un esquema", () => {
    const families = { f: { light: { color: "#bcd0f5" }, dark: { color: "#8fb4f5" } } };
    expect(checkToneFamilyContrast(families, { scheme: "dark" })).toEqual([]);
    expect(checkToneFamilyContrast(families, { scheme: "light" }).length).toBeGreaterThan(0);
  });

  it("`surfaces` mide contra la tarjeta de una marca propia y `threshold` sube la vara", () => {
    const families = { f: { color: "#1f4e9c" } };
    expect(checkToneFamilyContrast(families, { scheme: "light" })).toEqual([]);
    expect(
      checkToneFamilyContrast(families, {
        scheme: "light",
        surfaces: { light: { card: "#2b3a67", bg: "#1b2548" } }
      }).length
    ).toBeGreaterThan(0);
    expect(checkToneFamilyContrast(families, { scheme: "light", threshold: 12 }).length).toBeGreaterThan(0);
  });

  it("ignora las familias inválidas: de eso se ocupa `resolveToneFamilies`", () => {
    expect(checkToneFamilyContrast({ primary: ucuBlue, roto: { color: "azulito" } } as never)).toEqual([]);
  });
});

describe("resolveToneLook", () => {
  const names: ReadonlySet<string> = new Set(["ucuBlue"]);

  it("deja pasar un tono de la librería sin estilo y sin reclamar", () => {
    expect(resolveToneLook(names, "danger")).toEqual({
      tone: "danger",
      style: undefined,
      unregistered: null
    });
  });

  it("deja pasar `undefined` (el default del componente) sin reclamar", () => {
    expect(resolveToneLook(names, undefined)).toEqual({
      tone: undefined,
      style: undefined,
      unregistered: null
    });
  });

  it("devuelve los cuatro slots locales de una familia registrada", () => {
    const look = resolveToneLook(names, "ucuBlue");
    expect(look.tone).toBe("ucuBlue");
    expect(look.unregistered).toBeNull();
    expect(look.style).toEqual(toneFamilyStyle("ucuBlue"));
  });

  it("una familia SIN registrar cae al default y se nombra, en vez de quedar sin color", () => {
    // `var(--kapi-family-ucuBleu)` no existe: el color se resolvería a nada y el elemento quedaría
    // transparente. Por eso vuelve `undefined` (el default del componente) y nombra al culpable.
    expect(resolveToneLook(names, "ucuBleu")).toEqual({
      tone: undefined,
      style: undefined,
      unregistered: "ucuBleu"
    });
  });

  it("una palabra reservada NUNCA es una familia, ni siquiera si la app registró ese nombre", () => {
    // `tone="solid"` es una FORMA en KapiBadge y `tone="auto"` el color automático de KapiAvatar:
    // leerlos como familia los rompería. Por eso `RESERVED_TONE_NAMES` gana sobre el registro.
    const confundidas: ReadonlySet<string> = new Set(["solid", "auto"]);
    expect(resolveToneLook(confundidas, "solid").style).toBeUndefined();
    expect(resolveToneLook(confundidas, "auto")).toEqual({
      tone: "auto",
      style: undefined,
      unregistered: null
    });
  });
});
