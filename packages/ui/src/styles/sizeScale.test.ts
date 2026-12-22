import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * La escala de tamaños compartida (`xs · sm · md · lg · xl`) tiene que existir en el CSS de cada
 * componente con `size`: el tipo acepta los cinco pasos, y una clase `kapi-x--xl` que ninguna hoja
 * define no falla en ningún lado, se dibuja como `md`. jsdom no aplica CSS, así que esto lo mira en
 * el texto de las hojas. `md` es el estilo base de cada componente (no lleva modificador), salvo
 * donde el componente ya emitía una clase `--md` vacía.
 */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return cssFiles(full);
    return name.endsWith(".css") ? [full] : [];
  });

const CSS = cssFiles(SRC)
  .map((file) => readFileSync(file, "utf8"))
  .join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "");

/** El bloque modificador de cada componente, sin el paso: `kapi-btn--` + `xs`. */
const MODIFIERS: Record<string, string> = {
  KapiButton: "kapi-btn--",
  KapiInput: "kapi-input--",
  "KapiInput (con adornos)": "kapi-inputbox--",
  KapiSelect: "kapisel--",
  KapiTagInput: "kapi-taginput--",
  KapiInputGroup: "kapi-inputgroup--",
  KapiNumberStepper: "kapi-stepper--",
  KapiBadge: "kapi-badge--",
  KapiTag: "kapi-tag--",
  KapiTabs: "kapi-tabs--",
  KapiSegmented: "kapi-seg--",
  KapiAvatar: "kapi-avatar--",
  KapiSpinner: "kapi-spinner--",
  KapiProgress: "kapi-progress--",
  KapiRating: "kapi-rating--",
  KapiSteps: "kapi-steps--",
  KapiNav: "kapi-nav--",
  KapiFilterChips: "kapi-filterpill--",
  "KapiField (labelSize)": "kapi-field--label-",
  "KapiFieldset (labelSize)": "kapi-fieldset--label-"
};

const STEPS = ["xs", "sm", "lg", "xl"] as const;

describe("la escala de tamaños existe en el CSS de cada componente", () => {
  it.each(Object.entries(MODIFIERS))("%s define xs, sm, lg y xl", (_name, prefix) => {
    const missing = STEPS.filter((step) => !new RegExp(`\\.${prefix}${step}(?![\\w-])`).test(CSS));
    expect(missing).toEqual([]);
  });
});
