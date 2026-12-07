import { tokens, tokensDark, type KapiTokenName } from "@kapiuara/tokens";
import { describe, expect, it } from "vitest";
import { contrastRatio, parseColor, relativeLuminance, type KapiRgbColor } from "./colorLogic";
import { deriveTheme, type KapiCustomTheme } from "./themeDeriveLogic";

const c = (input: string | undefined): KapiRgbColor => {
  const color = parseColor(input ?? "");
  if (!color) throw new Error(`unparseable: ${input}`);
  return color;
};

/* The twelve tokens tokens.css already derives from --kapi-primary with color-mix(). */
const DERIVED_BY_CSS: KapiTokenName[] = [
  "--kapi-primary-ink",
  "--kapi-primary-soft",
  "--kapi-primary-bg",
  "--kapi-primary-border",
  "--kapi-shadow-primary",
  "--kapi-shadow-primary-hover",
  "--kapi-shadow-fab",
  "--kapi-shadow-fab-main",
  "--kapi-shadow-shape",
  "--kapi-ring",
  "--kapi-ring-success",
  "--kapi-ring-danger"
];

const RAMP = ["--kapi-ink-2", "--kapi-ink-3", "--kapi-muted", "--kapi-muted-2"] as const;
const SURFACES = ["--kapi-bg", "--kapi-card", "--kapi-surface", "--kapi-soft", "--kapi-tab"] as const;

const BASES = ["light", "dark"] as const;
const resolvedBase = (base: "light" | "dark"): Record<string, string> =>
  base === "dark" ? { ...tokens, ...tokensDark } : { ...tokens };

const full = (base: "light" | "dark"): KapiCustomTheme => ({
  base,
  colors: {
    bg: resolvedBase(base)["--kapi-bg"],
    card: resolvedBase(base)["--kapi-card"],
    line: resolvedBase(base)["--kapi-line"],
    primary: resolvedBase(base)["--kapi-primary"],
    ink: resolvedBase(base)["--kapi-ink"],
    success: resolvedBase(base)["--kapi-success"],
    info: resolvedBase(base)["--kapi-info"],
    warning: resolvedBase(base)["--kapi-warning"],
    danger: resolvedBase(base)["--kapi-danger"]
  }
});

describe("deriveTheme contra tokens.css", () => {
  it("el tuple de los doce derivados por CSS existe de verdad en tokens.css", () => {
    for (const name of DERIVED_BY_CSS) expect(tokens, name).toHaveProperty([name]);
  });

  for (const base of BASES) {
    it(`(${base}) no emite ningún nombre que tokens.css no declare`, () => {
      const names = Object.keys(deriveTheme(full(base)));
      expect(names.filter((n) => !(n in tokens))).toEqual([]);
    });

    it(`(${base}) no emite ninguno de los doce que ya derivan solos en CSS`, () => {
      const names = Object.keys(
        deriveTheme({ ...full(base), colors: { ...full(base).colors, font: "serif" } })
      );
      expect(names.filter((n) => DERIVED_BY_CSS.includes(n as KapiTokenName))).toEqual([]);
    });
  }

  it("los defaults escritos en el módulo coinciden con tokens.css (claro y oscuro)", () => {
    // Setting ONE color to its tokens.css value must give the same derived tokens as spelling out
    // all ten: the other nine come from the module's own defaults, so any drift shows up here.
    for (const base of BASES) {
      const explicit = deriveTheme(full(base));
      for (const [key, value] of Object.entries(full(base).colors)) {
        const single = deriveTheme({ base, colors: { [key]: value } });
        for (const [name, got] of Object.entries(single)) {
          expect(got, `${base} ${key} -> ${name}`).toBe(explicit[name as KapiTokenName]);
        }
      }
      const echoed = Object.keys(full(base).colors).map((key) => `--kapi-${key}`);
      for (const name of echoed)
        expect(explicit[name as KapiTokenName], `${base} ${name}`).toBe(resolvedBase(base)[name]);
    }
  });
});

describe("deriveTheme no reproduce el tema claro del repo (decisión fijada)", () => {
  it("el tema claro del repo está hecho a mano: derivar sus propios diez colores da otra rampa", () => {
    // If this ever fails, someone calibrated the ratios to imitate the hand-tuned theme. Don't:
    // that theme is manual on purpose (see tokens.css and the design notes in odd/tasks).
    const derived = deriveTheme(full("light"));
    const handTuned = RAMP.filter((name) => derived[name] === tokens[name]);
    expect(handTuned).toEqual([]);
    expect(derived["--kapi-surface"]).not.toBe(tokens["--kapi-surface"]);
  });
});

describe("rampa de tinta", () => {
  const lightest = (theme: Partial<Record<KapiTokenName, string>>): KapiRgbColor =>
    SURFACES.map((n) => c(theme[n])).reduce((a, b) => (relativeLuminance(b) > relativeLuminance(a) ? b : a));

  const themes: [string, KapiCustomTheme][] = [
    ["claro por defecto", full("light")],
    ["oscuro por defecto", full("dark")],
    [
      "oscuro con fondo casi negro y tinta tenue",
      { base: "dark", colors: { bg: "#000000", card: "#0b0b0b", ink: "#bdbdbd" } }
    ],
    [
      "claro con tinta gris medio",
      { base: "light", colors: { bg: "#ffffff", card: "#ffffff", ink: "#595959" } }
    ],
    [
      "claro cálido",
      { base: "light", colors: { bg: "#fbf3e4", card: "#fffaf0", line: "#eadfc8", ink: "#3b2f1e" } }
    ]
  ];

  for (const [label, theme] of themes) {
    it(`pasa 4.5:1 sobre la superficie más luminosa: ${label}`, () => {
      const derived = deriveTheme(theme);
      const top = lightest(derived);
      for (const name of RAMP) expect(contrastRatio(c(derived[name]), top), name).toBeGreaterThanOrEqual(4.5);
    });

    it(`pasa 4.5:1 sobre todas las superficies con texto: ${label}`, () => {
      const derived = deriveTheme(theme);
      for (const surface of SURFACES) {
        for (const name of RAMP) {
          expect(
            contrastRatio(c(derived[name]), c(derived[surface])),
            `${name} sobre ${surface}`
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    /*
     * El borde de un CONTROL no es decoración: es el único indicio de que ahí hay algo que se
     * puede tocar. WCAG 1.4.11 le pide 3:1 contra lo que tenga al lado, y `--kapi-border` no sirve
     * para eso: está derivado para separar superficies (tarjetas, divisores), donde 1.2:1 alcanza.
     * Encontrado midiendo una casilla real: rgb(231,227,244) sobre blanco da 1.2:1.
     */
    it(`el borde de control pasa 3:1 sobre las superficies donde se apoya: ${label}`, () => {
      const derived = deriveTheme(theme);
      for (const surface of ["--kapi-card", "--kapi-bg"] as const) {
        expect(
          contrastRatio(c(derived["--kapi-border-control"]), c(derived[surface])),
          `borde de control sobre ${surface}`
        ).toBeGreaterThanOrEqual(3);
      }
    });
  }

  it("cada escalón queda igual o más cerca del fondo que el anterior", () => {
    const derived = deriveTheme(full("light"));
    const bg = c(derived["--kapi-bg"]);
    const ratios = ["--kapi-ink-2", "--kapi-ink-3", "--kapi-muted", "--kapi-muted-2"].map((n) =>
      contrastRatio(c(derived[n as KapiTokenName]), bg)
    );
    for (let i = 1; i < ratios.length; i++) expect(ratios[i]).toBeLessThanOrEqual(ratios[i - 1] as number);
  });

  it("si la tinta ya no llega a 4.5:1, la rampa no inventa nada mejor: queda en la tinta", () => {
    const derived = deriveTheme({
      base: "light",
      colors: { bg: "#ffffff", card: "#ffffff", ink: "#aaaaaa" }
    });
    for (const name of RAMP) expect(derived[name]).toBe("#aaaaaa");
  });
});

describe("pares -fg", () => {
  it("el -fg es el de mayor contraste sobre su color sólido (amarillo no lleva blanco)", () => {
    const derived = deriveTheme({
      base: "light",
      colors: { primary: "#ffeb3b", warning: "#ffc107", danger: "#b02240" }
    });
    expect(derived["--kapi-primary-fg"]).toBe("#0f0d17");
    expect(derived["--kapi-warning-fg"]).toBe("#0f0d17");
    expect(derived["--kapi-danger-fg"]).toBe("#ffffff");
  });

  it("todos los -fg superan 4.5:1 sobre su color sólido en los temas por defecto", () => {
    for (const base of BASES) {
      const theme = full(base);
      const derived = deriveTheme(theme);
      for (const [fg, solid] of [
        ["--kapi-primary-fg", theme.colors.primary],
        ["--kapi-success-fg", theme.colors.success],
        ["--kapi-info-fg", theme.colors.info],
        ["--kapi-warning-fg", theme.colors.warning],
        ["--kapi-danger-fg", theme.colors.danger],
        ["--kapi-neutral-fg", derived["--kapi-neutral"]]
      ] as const) {
        expect(contrastRatio(c(derived[fg]), c(solid)), `${base} ${fg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("entradas", () => {
  it("devuelve en minúscula #rrggbb los colores que el usuario fijó, y sólo esos", () => {
    const derived = deriveTheme({ base: "light", colors: { primary: "#ABC", danger: "rgb(255, 0, 0)" } });
    expect(derived["--kapi-primary"]).toBe("#aabbcc");
    expect(derived["--kapi-danger"]).toBe("#ff0000");
    expect(derived["--kapi-bg"]).toBeUndefined();
    expect(derived["--kapi-ink"]).toBeUndefined();
  });

  it("un color que no se entiende se trata como no fijado, sin tirar", () => {
    const bad = deriveTheme({ base: "light", colors: { bg: "papayawhip", ink: "" } });
    expect(bad).toEqual(deriveTheme({ base: "light", colors: {} }));
    expect(bad["--kapi-bg"]).toBeUndefined();
  });

  it("pasa la fuente tal cual y no la emite si viene vacía", () => {
    expect(deriveTheme({ base: "light", colors: { font: "  Georgia, serif " } })["--kapi-font"]).toBe(
      "Georgia, serif"
    );
    expect(deriveTheme({ base: "light", colors: { font: "  " } })["--kapi-font"]).toBeUndefined();
  });

  it("el tooltip y los scrims salen de la tinta, y los scrims oscuros no se emiten", () => {
    const light = deriveTheme(full("light"));
    const dark = deriveTheme(full("dark"));
    expect(light["--kapi-tip-bg"]).toBe("#342f4a");
    expect(light["--kapi-scrim"]).toMatch(/^rgba\(\d+, \d+, \d+, 0\.42\)$/);
    expect(dark["--kapi-tip-bg"]).toBe("#ece9f7");
    expect(dark["--kapi-scrim"]).toBeUndefined();
  });
});

describe("deriveTheme emite por familia, sólo lo que el usuario fijó", () => {
  const SURFACE_NAMES = [
    "--kapi-surface",
    "--kapi-soft",
    "--kapi-border",
    "--kapi-divider",
    "--kapi-tab",
    "--kapi-sk-base",
    "--kapi-sk-shine"
  ];
  const keys = (colors: KapiCustomTheme["colors"], base: "light" | "dark" = "light"): string[] =>
    Object.keys(deriveTheme({ base, colors })).sort();
  const NEUTRAL = ["--kapi-neutral", "--kapi-neutral-bg", "--kapi-neutral-border", "--kapi-neutral-fg"];

  it("sólo --kapi-primary: exactamente primary y primary-fg (no-regresión del acento)", () => {
    for (const base of BASES) {
      expect(keys({ primary: "#e91e63" }, base)).toEqual(["--kapi-primary", "--kapi-primary-fg"]);
    }
  });

  it("mark: la marca tal cual; el indicador la toma sólo si llega a 3:1, si no queda en el primario", () => {
    // Oro sobre blanco: 1,82:1, no llega a 3:1 (WCAG 1.4.11).
    expect(deriveTheme({ base: "light", colors: { mark: "#f2b705" } })).toEqual({
      "--kapi-mark": "#f2b705",
      "--kapi-indicator": "var(--kapi-primary)"
    });
    // Oro sobre el fondo oscuro: pasa, el indicador es la marca.
    expect(deriveTheme({ base: "dark", colors: { mark: "#f2b705" } })).toEqual({
      "--kapi-mark": "#f2b705",
      "--kapi-indicator": "#f2b705"
    });
    // Medido contra las superficies del tema, no las de base.
    expect(
      deriveTheme({ base: "light", colors: { mark: "#f2b705", bg: "#0b2545", card: "#13315c" } })[
        "--kapi-indicator"
      ]
    ).toBe("#f2b705");
  });

  it("sólo --kapi-ink: rampa, neutro, tooltip y scrims; sin superficies ni estados", () => {
    const names = keys({ ink: "#222222" });
    expect(names).toEqual(
      expect.arrayContaining([
        ...RAMP,
        ...NEUTRAL,
        "--kapi-ink",
        "--kapi-tip-bg",
        "--kapi-tip-fg",
        "--kapi-scrim"
      ])
    );
    expect(names.filter((n) => SURFACE_NAMES.includes(n))).toEqual([]);
    expect(names.filter((n) => /success|info|warning|danger|primary/.test(n))).toEqual([]);
  });

  it("sólo --kapi-bg: superficies y rampa (el tope se movió), sin estados ni tooltip", () => {
    const names = keys({ bg: "#fafafa" });
    expect(names).toEqual(expect.arrayContaining([...SURFACE_NAMES, ...RAMP, "--kapi-bg"]));
    expect(names.filter((n) => /success|info|warning|danger|primary|tip|scrim/.test(n))).toEqual([]);
  });

  it("sólo --kapi-danger: danger y sus tres derivados, ningún otro estado", () => {
    expect(keys({ danger: "#c62828" })).toEqual([
      "--kapi-danger",
      "--kapi-danger-bg",
      "--kapi-danger-border",
      "--kapi-danger-fg"
    ]);
  });

  it("sin colores fijados no emite nada", () => {
    expect(keys({})).toEqual([]);
  });
});

describe("deriveTheme radii", () => {
  const radii = (r: NonNullable<KapiCustomTheme["radii"]>) =>
    deriveTheme({ base: "light", colors: {}, radii: r });

  it("emits nothing without radii, or with every knob unset", () => {
    expect(deriveTheme({ base: "light", colors: {} })).toEqual({});
    expect(radii({})).toEqual({});
    expect(radii({ control: undefined, box: undefined, surface: undefined, squircle: undefined })).toEqual(
      {}
    );
  });

  it("control: 20px scales the control tier to 12/14/16/18/20/22, without the box tier", () => {
    expect(radii({ control: "20px" })).toEqual({
      "--kapi-radius-xs": "12px",
      "--kapi-radius-inner": "14px",
      "--kapi-radius-sm": "16px",
      "--kapi-radius-ctl-sm": "18px",
      "--kapi-radius-md": "20px",
      "--kapi-radius-group": "22px"
    });
  });

  it("control: 10px reproduces the base scale", () => {
    const out = radii({ control: "10px" });
    expect(out["--kapi-radius-md"]).toBe("10px");
    expect(out["--kapi-radius-sm"]).toBe("8px");
    expect(out["--kapi-radius-xs"]).toBe("6px");
    expect(out["--kapi-radius-group"]).toBe("11px");
    expect(out).not.toHaveProperty("--kapi-radius-check");
    expect(out).not.toHaveProperty("--kapi-radius-box");
  });

  it("box: 10px reproduces the base box tier (checkbox 6px, textarea 10px)", () => {
    expect(radii({ box: "10px" })).toEqual({ "--kapi-radius-check": "6px", "--kapi-radius-box": "10px" });
  });

  it("box: 999px makes both the checkbox and the textarea round, and touches nothing else", () => {
    expect(radii({ box: "999px" })).toEqual({
      "--kapi-radius-check": "599.4px",
      "--kapi-radius-box": "999px"
    });
  });

  it("a pill control leaves the box tier at the base theme's values", () => {
    const out = radii({ control: "999px" });
    expect(out).not.toHaveProperty("--kapi-radius-check");
    expect(out).not.toHaveProperty("--kapi-radius-box");
  });

  it("surface: 18px reproduces the base surface tier, and never touches the control tier", () => {
    expect(radii({ surface: "18px" })).toEqual({
      "--kapi-radius-lg": "12px",
      "--kapi-radius-xl": "14px",
      "--kapi-radius": "16px",
      "--kapi-radius-surface": "18px"
    });
  });

  it("a pill control scales each step by its ratio and clamps what would pass 999px", () => {
    const out = radii({ control: "999px" });
    expect(out["--kapi-radius-md"]).toBe("999px");
    expect(out["--kapi-radius-group"]).toBe("999px"); // 1.1 x 999 = 1098.9, clamped
    expect(out["--kapi-radius-xs"]).toBe("599.4px"); // still far above any control height
    expect(out).not.toHaveProperty("--kapi-radius-xl");
    expect(out).not.toHaveProperty("--kapi-radius");
  });

  it("rounds to one decimal without a useless .0", () => {
    const out = radii({ surface: "28px" });
    expect(out["--kapi-radius-lg"]).toBe("18.7px");
    expect(out["--kapi-radius-surface"]).toBe("28px");
    expect(radii({ control: "0px" })["--kapi-radius-md"]).toBe("0px");
  });

  it("tiers combine: control, box and surface each emit only their own steps", () => {
    const out = radii({ control: "999px", box: "10px", surface: "18px" });
    expect(out["--kapi-radius-md"]).toBe("999px");
    expect(out["--kapi-radius-check"]).toBe("6px");
    expect(out["--kapi-radius-box"]).toBe("10px");
    expect(out["--kapi-radius-surface"]).toBe("18px");
  });

  it("passes the squircle through untouched, as a percentage or a length", () => {
    expect(radii({ squircle: "50%" })).toEqual({ "--kapi-radius-squircle": "50%" });
    expect(radii({ squircle: "12px" })).toEqual({ "--kapi-radius-squircle": "12px" });
  });

  it.each(["", "  ", "10", "10em", "10%", "-4px", "abc", "NaNpx", "10px 5px"])(
    "drops the invalid px value %j without emitting a partial tier",
    (bad) => {
      expect(radii({ control: bad, box: bad, surface: bad })).toEqual({});
    }
  );

  it.each(["", "32", "-5%", "1e3%", "circle"])("drops the invalid squircle %j", (bad) => {
    expect(radii({ squircle: bad })).toEqual({});
  });

  it("never derives --kapi-radius-pill", () => {
    expect(radii({ control: "20px", surface: "30px", squircle: "50%" })).not.toHaveProperty(
      "--kapi-radius-pill"
    );
  });

  it("coexists with colors", () => {
    const out = deriveTheme({ base: "light", colors: { primary: "#ff0000" }, radii: { squircle: "50%" } });
    expect(out["--kapi-primary"]).toBe("#ff0000");
    expect(out["--kapi-radius-squircle"]).toBe("50%");
  });
});

describe("deriveTheme · la paleta de datos", () => {
  const series = (values: readonly string[], base: "light" | "dark" = "light") =>
    deriveTheme({ base, colors: {}, series: values });

  it("no emite nada si el tema no la toca: el slot 1 ya sigue a la marca por var()", () => {
    const out = deriveTheme({ base: "light", colors: { primary: "#ff0000" } });
    expect(Object.keys(out).filter((k) => k.startsWith("--kapi-series-"))).toEqual([]);
  });

  it("emite un token por color dado, en orden", () => {
    const out = series(["#112233", "#445566"]);
    expect(out["--kapi-series-1"]).toBe("#112233");
    expect(out["--kapi-series-2"]).toBe("#445566");
    expect(out).not.toHaveProperty("--kapi-series-3");
  });

  it("pisa el slot 1, que si no se quedaría con la marca", () => {
    const out = deriveTheme({ base: "light", colors: { primary: "#ff0000" }, series: ["#00ff00"] });
    expect(out["--kapi-primary"]).toBe("#ff0000");
    expect(out["--kapi-series-1"]).toBe("#00ff00");
  });

  it("ignora un color que no se puede parsear en vez de emitir basura", () => {
    const out = series(["#112233", "no-es-un-color", "#445566"]);
    expect(out["--kapi-series-1"]).toBe("#112233");
    // El slot 2 queda en el del tema base; el tercero mantiene SU posición, no se corre al hueco.
    expect(out).not.toHaveProperty("--kapi-series-2");
    expect(out["--kapi-series-3"]).toBe("#445566");
  });

  it("corta en ocho: no hay slot 9", () => {
    const nueve = [
      "#111111",
      "#222222",
      "#333333",
      "#444444",
      "#555555",
      "#666666",
      "#777777",
      "#888888",
      "#999999"
    ];
    const out = series(nueve);
    expect(out["--kapi-series-8"]).toBe("#888888");
    expect(out).not.toHaveProperty("--kapi-series-9");
  });

  it("normaliza a hex, como el resto de los colores derivados", () => {
    expect(series(["rgb(17, 34, 51)"])["--kapi-series-1"]).toBe("#112233");
  });

  it("funciona igual sobre el tema oscuro", () => {
    expect(series(["#112233"], "dark")["--kapi-series-1"]).toBe("#112233");
  });
});
