import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseColor, type KapiRgbColor } from "./colorLogic";
import {
  PALETTE_CVD_FLOOR,
  checkSequentialRamp,
  checkSeriesPalette,
  enforcedCvdDeltaE,
  tritanFloor,
  type KapiPaletteTheme
} from "./seriesPaletteLogic";

// Doble propósito: prueba las reglas con paletas inventadas, y las corre sobre los tokens que se
// PUBLICAN, leídos de disco (el espejo tipado sólo tiene los nombres). Cambiar un hex a mano en
// tokens.css sin pasar por acá pone pnpm check en rojo.
const tokensCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../../../tokens/tokens.css"),
  "utf8"
);

/**
 * El cuerpo de un bloque, contando llaves desde la que lo abre. Buscar el primer `\n}` alcanzaba
 * hoy sólo porque estos dos bloques son planos; una regla anidada cerrando en la columna 0 cortaría
 * el bloque antes de tiempo y el gate leería una paleta incompleta sin decir nada, que es el peor
 * fallo posible en un gate: pasar en verde por no haber mirado.
 */
const block = (theme: KapiPaletteTheme): string => {
  const open =
    theme === "light" ? /^\.kapi \{/m.exec(tokensCss) : /^\.kapi\[data-theme="dark"\] \{/m.exec(tokensCss);
  expect(open, `tokens.css perdió el bloque ${theme}`).not.toBeNull();
  const start = (open as RegExpExecArray).index;
  let depth = 0;
  for (let i = tokensCss.indexOf("{", start); i < tokensCss.length; i += 1) {
    if (tokensCss[i] === "{") depth += 1;
    else if (tokensCss[i] === "}") {
      depth -= 1;
      if (depth === 0) return tokensCss.slice(start, i);
    }
  }
  throw new Error(`tokens.css dejó sin cerrar el bloque ${theme}`);
};

const raw = (theme: KapiPaletteTheme, name: string): string | null => {
  const found = new RegExp(`^\\s*--kapi-${name}:\\s*([^;]+);`, "m").exec(block(theme));
  return found ? found[1]!.trim() : null;
};

/**
 * El valor de un token, resolviendo UN nivel de `var(--kapi-x)`. Hace falta porque el slot 1 de
 * la paleta es `var(--kapi-primary)` a propósito: así un acento custom lo arrastra solo. Un
 * token que en oscuro no se redefine se busca en el bloque claro, que es como resuelve el CSS.
 */
const token = (theme: KapiPaletteTheme, name: string): string => {
  const own = raw(theme, name) ?? (theme === "dark" ? raw("light", name) : null);
  expect(own, `falta --kapi-${name} en el tema ${theme}`).not.toBeNull();
  const value = own as string;
  const ref = /^var\(--kapi-([a-z0-9-]+)\)$/.exec(value);
  return ref ? token(theme, ref[1]!) : value;
};

const color = (theme: KapiPaletteTheme, name: string): KapiRgbColor => {
  const parsed = parseColor(token(theme, name));
  expect(parsed, `--kapi-${name} (${theme}) no se pudo parsear`).not.toBeNull();
  return parsed as KapiRgbColor;
};

const hex = (value: string): KapiRgbColor => parseColor(value) as KapiRgbColor;

describe("checkSeriesPalette", () => {
  it("no encuentra nada en una paleta que cumple", () => {
    const ok = ["#6c4fdf", "#eb6834", "#1baf7a", "#eda100"].map(hex);
    expect(checkSeriesPalette(ok, "light")).toEqual([]);
  });

  it("marca dos slots que se juntan con daltonismo, nombrando el par", () => {
    // Rojo y verde del mismo valor: separados a ojo, casi iguales con protanopía.
    const issues = checkSeriesPalette([hex("#d03b3b"), hex("#5e8c28")], "light");
    expect(issues.map((i) => i.check)).toContain("cvd");
    expect(issues.find((i) => i.check === "cvd")?.detail).toContain("slots 1–2");
  });

  it("marca un gris como croma insuficiente y no como color válido", () => {
    const issues = checkSeriesPalette([hex("#8a8a8a")], "light");
    expect(issues.map((i) => i.check)).toContain("chroma");
  });

  it("marca un slot fuera de la banda de luminosidad, con banda distinta por tema", () => {
    const casiNegro = [hex("#101010")];
    expect(checkSeriesPalette(casiNegro, "light").map((i) => i.check)).toContain("band");
    // El mismo color, en oscuro, también sale de banda: las bandas son distintas, no opuestas.
    expect(checkSeriesPalette(casiNegro, "dark").map((i) => i.check)).toContain("band");
  });

  it("marca un color repetido apuntando al slot original", () => {
    const issues = checkSeriesPalette([hex("#5457e0"), hex("#eb6834"), hex("#5457e0")], "light");
    expect(issues.find((i) => i.check === "duplicate")?.detail).toBe("slot 3 repite el color del slot 1");
  });

  it("mide la separación sobre la PEOR de protanopía y deutanopía, no sobre el promedio", () => {
    const a = hex("#eda100");
    const b = hex("#1baf7a");
    expect(enforcedCvdDeltaE(a, b)).toBeCloseTo(9.1, 1);
  });
});

describe("checkSequentialRamp", () => {
  it("no encuentra nada en una rampa que cumple", () => {
    expect(checkSequentialRamp(["#adaef0", "#8083e8", "#5457e0", "#4143ac"].map(hex))).toEqual([]);
  });

  it("marca una rampa que vuelve atrás", () => {
    const issues = checkSequentialRamp([hex("#5457e0"), hex("#adaef0")]);
    expect(issues.map((i) => i.check)).toContain("monotone");
  });

  it("marca dos pasos casi iguales, que se ven como uno", () => {
    const issues = checkSequentialRamp([hex("#5457e0"), hex("#5156da")]);
    expect(issues.map((i) => i.check)).toContain("step");
  });

  it("no confunde con un arcoíris una rampa que cruza ±180° de matiz", () => {
    // El matiz es un círculo: #1baf7a está en 162° y #0d9488 en -175°, o sea a 23° de distancia.
    // Restar máximo menos mínimo daba 337° y marcaba como arcoíris una rampa de un solo matiz.
    const issues = checkSequentialRamp([hex("#1baf7a"), hex("#0d9488")]);
    expect(issues.map((i) => i.check)).not.toContain("hue");
  });

  it("marca un arcoíris disfrazado de escala", () => {
    const issues = checkSequentialRamp([hex("#adaef0"), hex("#1baf7a"), hex("#2d2f79")]);
    expect(issues.map((i) => i.check)).toContain("hue");
  });
});

describe.each(["light", "dark"] as const)("los tokens publicados (%s)", (theme) => {
  const serie = () => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => color(theme, `series-${n}`));
  const rampa = () => [1, 2, 3, 4, 5].map((n) => color(theme, `seq-${n}`));

  it("tiene los ocho slots categóricos y los cinco pasos secuenciales", () => {
    expect(serie()).toHaveLength(8);
    expect(rampa()).toHaveLength(5);
  });

  it("pasa todas las reglas de la paleta categórica", () => {
    expect(checkSeriesPalette(serie(), theme).map((i) => i.detail)).toEqual([]);
  });

  it("pasa todas las reglas de la rampa secuencial", () => {
    expect(checkSequentialRamp(rampa()).map((i) => i.detail)).toEqual([]);
  });

  it("arranca la paleta con la marca POR REFERENCIA, así un acento custom la arrastra", () => {
    // Lo que importa no es que el valor coincida, sino que el slot 1 no sea una copia: si fuera
    // un hex suelto, cambiar --kapi-primary inline dejaría la serie 1 con el violeta viejo.
    expect(raw("light", "series-1")).toBe("var(--kapi-primary)");
    expect(token(theme, "series-1")).toBe(token(theme, "primary"));
  });

  it("no redefine el slot 1 en oscuro: var(--kapi-primary) ya cambia con el tema", () => {
    expect(raw("dark", "series-1")).toBeNull();
  });

  it("mide la tritanopía y fija cuál de los dos temas la pasa", () => {
    // La tritanopía se reporta y no se exige POR LA PALETA CLARA, que queda en 5,8 contra el piso
    // de 8. La oscura lo pasa (8,7), así que no es que sea imposible con ocho matices: es que el
    // claro no llega. Fijar los dos números acá evita que la razón se cuente mal, y si alguno se
    // mueve el test avisa para revisar la decisión en vez de dejarla escrita por inercia.
    const tritan = tritanFloor(serie());
    if (theme === "light") expect(tritan).toBeLessThan(PALETTE_CVD_FLOOR);
    else expect(tritan).toBeGreaterThanOrEqual(PALETTE_CVD_FLOOR);
  });
});

describe("la superficie del gráfico", () => {
  it("apunta a la card, que es donde vive un gráfico", () => {
    expect(raw("light", "chart-surface")).toBe("var(--kapi-card)");
  });

  it("no lleva override oscuro: la card ya cambia con el tema", () => {
    expect(raw("dark", "chart-surface")).toBeNull();
  });
});
