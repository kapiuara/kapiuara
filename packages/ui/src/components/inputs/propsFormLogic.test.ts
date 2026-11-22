import { describe, expect, it } from "vitest";
import {
  initialPropsFormValues,
  isPropsFormFieldEmpty,
  missingPropsFormFields,
  reconcilePropsFormValues,
  type KapiPropsFormField
} from "./propsFormLogic";

const esquema: KapiPropsFormField[] = [
  { name: "titulo", label: "Título", kind: "text", required: true },
  { name: "ancho", label: "Ancho", kind: "number" },
  { name: "visible", label: "Visible", kind: "boolean", defaultValue: true },
  { name: "tipo", label: "Tipo", kind: "select", options: [{ value: "a", label: "A" }] }
];

describe("initialPropsFormValues", () => {
  it("usa el `defaultValue` cuando está, y el vacío del tipo cuando no", () => {
    expect(initialPropsFormValues(esquema)).toEqual({
      titulo: "",
      ancho: null,
      visible: true,
      tipo: null
    });
  });

  it("un número sin elegir es `null`, NO `0`", () => {
    /* `0` es un ancho válido que alguien pudo escribir. Si el vacío fuera `0`, el formulario
       mandaría un cero que nadie puso y no habría forma de distinguirlo. */
    expect(initialPropsFormValues([{ name: "n", label: "N", kind: "number" }])).toEqual({ n: null });
  });

  it("un `defaultValue` de `false` o `0` se respeta, no se toma por ausente", () => {
    const campos: KapiPropsFormField[] = [
      { name: "b", label: "B", kind: "boolean", defaultValue: false },
      { name: "n", label: "N", kind: "number", defaultValue: 0 }
    ];
    expect(initialPropsFormValues(campos)).toEqual({ b: false, n: 0 });
  });
});

describe("isPropsFormFieldEmpty", () => {
  it("vacío es `null` y la cadena vacía", () => {
    expect(isPropsFormFieldEmpty(null)).toBe(true);
    expect(isPropsFormFieldEmpty("")).toBe(true);
  });

  it("`false` y `0` NO son vacíos: son respuestas", () => {
    expect(isPropsFormFieldEmpty(false)).toBe(false);
    expect(isPropsFormFieldEmpty(0)).toBe(false);
  });
});

describe("missingPropsFormFields", () => {
  it("nombra los obligatorios vacíos, en el orden del esquema", () => {
    const campos: KapiPropsFormField[] = [
      { name: "a", label: "A", kind: "text", required: true },
      { name: "b", label: "B", kind: "select", required: true },
      { name: "c", label: "C", kind: "text" }
    ];
    expect(missingPropsFormFields(campos, { a: "", b: null, c: "" })).toEqual(["a", "b"]);
  });

  it("una casilla obligatoria en `false` NO falta: tiene valor y es «no»", () => {
    const campos: KapiPropsFormField[] = [{ name: "ok", label: "OK", kind: "boolean", required: true }];
    expect(missingPropsFormFields(campos, { ok: false })).toEqual([]);
  });

  it("un campo deshabilitado no se exige: no se puede completar", () => {
    const campos: KapiPropsFormField[] = [
      { name: "a", label: "A", kind: "text", required: true, disabled: true }
    ];
    expect(missingPropsFormFields(campos, { a: "" })).toEqual([]);
  });

  it("un campo que falta en los valores cuenta como vacío", () => {
    const campos: KapiPropsFormField[] = [{ name: "a", label: "A", kind: "text", required: true }];
    expect(missingPropsFormFields(campos, {})).toEqual(["a"]);
  });
});

describe("reconcilePropsFormValues", () => {
  it("descarta lo que el esquema nuevo no declara", () => {
    // Es lo que pasa al cambiar de tipo de bloque: sin esto se mandan campos del bloque anterior.
    const nuevo: KapiPropsFormField[] = [{ name: "a", label: "A", kind: "text" }];
    expect(reconcilePropsFormValues(nuevo, { a: "hola", viejo: "basura" })).toEqual({ a: "hola" });
  });

  it("agrega con su inicial los campos nuevos y conserva los que ya estaban", () => {
    const nuevo: KapiPropsFormField[] = [
      { name: "a", label: "A", kind: "text" },
      { name: "b", label: "B", kind: "boolean", defaultValue: true }
    ];
    expect(reconcilePropsFormValues(nuevo, { a: "hola" })).toEqual({ a: "hola", b: true });
  });

  it("conserva un valor existente aunque sea el vacío, en vez de reponer el default", () => {
    /* Si repusiera el default, borrar un campo con default sería imposible: se volvería a llenar
       solo en el siguiente render. */
    const campos: KapiPropsFormField[] = [{ name: "a", label: "A", kind: "text", defaultValue: "puesto" }];
    expect(reconcilePropsFormValues(campos, { a: "" })).toEqual({ a: "" });
  });
});
