import { describe, expect, it } from "vitest";
import type { PropDoc } from "virtual:kapi-props-doc";
import { controlFor, initialValue, snippetFor } from "./propsDocLogic";

const doc = (over: Partial<PropDoc>): PropDoc => ({
  name: "prop",
  type: "string",
  literals: null,
  required: false,
  default: null,
  description: "",
  deprecated: null,
  ...over
});

describe("controlFor", () => {
  it("usa los literales resueltos aunque el tipo escrito sea un alias", () => {
    const control = controlFor(
      doc({ name: "variant", type: "KapiButtonVariant", literals: ["default", "primary"] })
    );
    expect(control).toEqual({ kind: "choice", options: ["default", "primary"] });
  });

  it("reconoce los tres tipos editables", () => {
    expect(controlFor(doc({ type: "boolean" })).kind).toBe("boolean");
    expect(controlFor(doc({ type: "string" })).kind).toBe("text");
    expect(controlFor(doc({ type: "number" })).kind).toBe("number");
  });

  it("deja escribir el texto de children", () => {
    expect(controlFor(doc({ name: "children", type: "ReactNode" })).kind).toBe("text");
  });

  it("explica por qué una prop no se puede editar, en vez de ofrecer una caja rota", () => {
    expect(controlFor(doc({ name: "onClick", type: "(e: MouseEvent) => void" }))).toEqual({
      kind: "none",
      reason: "es una función"
    });
    expect(controlFor(doc({ name: "items", type: "KapiMenuItem[]" })).kind).toBe("none");
    expect(controlFor(doc({ name: "ref", type: "Ref<HTMLButtonElement>" })).kind).toBe("none");
    // `icon` recibe contenido: no es lo mismo que `children`, que sí se escribe.
    expect(controlFor(doc({ name: "icon", type: "ReactNode" }))).toEqual({
      kind: "none",
      reason: "recibe contenido"
    });
  });
});

describe("initialValue", () => {
  it("lee el default documentado", () => {
    expect(initialValue(doc({ default: '"md"' }))).toBe("md");
    expect(initialValue(doc({ default: "false" }))).toBe(false);
    expect(initialValue(doc({ default: "true" }))).toBe(true);
    expect(initialValue(doc({ default: "3" }))).toBe(3);
  });

  it("no inventa un valor cuando no hay default o no se puede leer", () => {
    expect(initialValue(doc({ default: null }))).toBeUndefined();
    expect(initialValue(doc({ default: "DEFAULT_TABLE_LABELS" }))).toBeUndefined();
  });
});

describe("snippetFor", () => {
  const BUTTON: PropDoc[] = [
    doc({ name: "variant", type: "KapiButtonVariant", literals: ["default"], default: '"default"' }),
    doc({ name: "size", type: "KapiButtonSize", literals: ["sm", "md"], default: '"md"' }),
    doc({ name: "iconOnly", type: "boolean", default: "false" }),
    doc({ name: "children", type: "ReactNode" })
  ];

  it("omite lo que ya es el default: lo que importa es lo que cambiaste", () => {
    const code = snippetFor("KapiButton", { variant: "default", size: "md" }, BUTTON);
    expect(code).toBe("<KapiButton />");
  });

  it("escribe un booleano en true como atributo pelado", () => {
    expect(snippetFor("KapiButton", { iconOnly: true }, BUTTON)).toBe("<KapiButton iconOnly />");
  });

  it("pone children como contenido y el resto como atributos", () => {
    const code = snippetFor("KapiButton", { size: "sm", children: "Guardar" }, BUTTON);
    expect(code).toBe('<KapiButton size="sm">Guardar</KapiButton>');
  });

  it("corta en varias líneas recién cuando no entra en una", () => {
    const largo: PropDoc[] = [
      doc({ name: "a", type: "string" }),
      doc({ name: "b", type: "string" }),
      doc({ name: "c", type: "string" })
    ];
    const valores = { a: "x".repeat(40), b: "y".repeat(40), c: "z".repeat(40) };
    const code = snippetFor("KapiAlgo", valores, largo);
    expect(code.split("\n").length).toBe(5);
    expect(code.startsWith("<KapiAlgo\n")).toBe(true);
    expect(code.endsWith("\n/>")).toBe(true);
  });
});
