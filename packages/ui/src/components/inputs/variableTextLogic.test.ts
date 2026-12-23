import { describe, expect, it } from "vitest";
import {
  fillVariables,
  missingVariables,
  splitVariables,
  unknownVariables,
  usedVariables,
  variableGroups,
  variableTrigger
} from "./variableTextLogic";

const VARIABLES = [
  { name: "nombre", label: "Nombre de la persona", group: "Persona", example: "Ana", required: true },
  { name: "pedido", label: "Número de pedido", group: "Pedido", example: "$& 1042" },
  { name: "correo", label: "Dirección", group: "Persona" },
  { name: "hoy", label: "Fecha de hoy" }
];

describe("splitVariables", () => {
  it("separates text, known and unknown variables, and joining the pieces gives back the text", () => {
    const text = "Hola {{nombre}},\ntu {{ pedido }} y {{nombr}} {{}} {{abierta";
    const parts = splitVariables(text, VARIABLES);
    expect(parts.map((p) => p.text).join("")).toBe(text);
    expect(parts.filter((p) => p.kind !== "text")).toEqual([
      { kind: "known", text: "{{nombre}}", start: 5, name: "nombre" },
      { kind: "known", text: "{{ pedido }}", start: 20, name: "pedido" },
      { kind: "unknown", text: "{{nombr}}", start: 35, name: "nombr" },
      { kind: "unknown", text: "{{}}", start: 45, name: "" }
    ]);
  });

  it("does not take braces across lines, nor lose the extra ones", () => {
    expect(splitVariables("{{nom\nbre}}", VARIABLES).map((p) => p.kind)).toEqual(["text"]);
    expect(splitVariables("{{{nombre}}}", VARIABLES).map((p) => p.text)).toEqual(["{", "{{nombre}}", "}"]);
  });
});

describe("what the app asks about a text", () => {
  it("unknown ones, once each and in order", () => {
    expect(unknownVariables("{{b}} {{nombre}} {{a}} {{b}}", VARIABLES)).toEqual(["b", "a"]);
    expect(unknownVariables("{{constructor}}", VARIABLES)).toEqual(["constructor"]);
  });

  it("used ones, once each and in the order of the text", () => {
    expect(usedVariables("{{hoy}} {{nombre}} {{hoy}}", VARIABLES).map((v) => v.name)).toEqual([
      "hoy",
      "nombre"
    ]);
  });

  it("required ones that are not in the text", () => {
    expect(missingVariables("Hola", VARIABLES).map((v) => v.name)).toEqual(["nombre"]);
    expect(missingVariables("Hola {{ nombre }}", VARIABLES)).toEqual([]);
  });

  it("fills with the examples or with own values, literally, and leaves the rest as written", () => {
    const text = "{{nombre}} {{pedido}} {{correo}} {{otra}}";
    expect(fillVariables(text, VARIABLES)).toBe("Ana $& 1042 {{correo}} {{otra}}");
    expect(fillVariables(text, VARIABLES, { nombre: "", correo: "a@b.c", otra: "x" })).toBe(
      " $& 1042 a@b.c {{otra}}"
    );
    expect(fillVariables("{{toString}}", [{ name: "toString", label: "x" }], {})).toBe("{{toString}}");
  });
});

describe("variableTrigger", () => {
  it("is what was typed after `{{`, up to the caret", () => {
    expect(variableTrigger("Hola {{nom", 10)).toEqual({ start: 5, end: 10, query: "nom" });
    expect(variableTrigger("{{", 2)).toEqual({ start: 0, end: 2, query: "" });
    expect(variableTrigger("{{{no", 5)).toEqual({ start: 1, end: 5, query: "no" });
  });

  it("takes the rest of a variable that is being edited, and never other text", () => {
    expect(variableTrigger("{{nombre}} hola", 4)).toEqual({ start: 0, end: 10, query: "no" });
    expect(variableTrigger("{{no hola }} chau", 4)).toEqual({ start: 0, end: 4, query: "no" });
    expect(variableTrigger("{{ hola {{nombre}}", 2)).toEqual({ start: 0, end: 2, query: "" });
  });

  it("is nothing outside: before, after closing, on another line or with one brace", () => {
    expect(variableTrigger("{{nombre}}", 10)).toBeNull();
    expect(variableTrigger("{{nombre}}", 1)).toBeNull();
    expect(variableTrigger("{{no\nmás", 8)).toBeNull();
    expect(variableTrigger("{nombre", 7)).toBeNull();
    expect(variableTrigger("", 0)).toBeNull();
  });
});

describe("variableGroups", () => {
  it("groups in order of appearance, without group first, numbering as it is seen", () => {
    const groups = variableGroups(VARIABLES, "");
    expect(groups.map((g) => [g.label, g.items.map((i) => [i.variable.name, i.index])])).toEqual([
      ["", [["hoy", 0]]],
      [
        "Persona",
        [
          ["nombre", 1],
          ["correo", 2]
        ]
      ],
      ["Pedido", [["pedido", 3]]]
    ]);
  });

  it("searches by label, name and group, ignoring accents and case", () => {
    const names = (q: string) =>
      variableGroups(VARIABLES, q).flatMap((g) => g.items.map((i) => i.variable.name));
    expect(names("NUMERO")).toEqual(["pedido"]);
    expect(names("corr")).toEqual(["correo"]);
    expect(names("persona")).toEqual(["nombre", "correo"]);
    expect(names("zzz")).toEqual([]);
  });
});
