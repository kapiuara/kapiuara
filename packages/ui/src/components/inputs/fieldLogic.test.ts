import { describe, expect, it, vi } from "vitest";
import {
  assignRef,
  fieldControlProps,
  fieldIds,
  fieldMessagePlacement,
  fieldMessageRole,
  resolveFieldMessage,
  focusLeaves,
  joinIds,
  nativeFieldProps,
  resolveValidation
} from "./fieldLogic";

describe("joinIds", () => {
  it("suma ids sin vacíos ni repetidos, en orden", () => {
    expect(joinIds("a-help", undefined, "", null, false, "b a-help")).toBe("a-help b");
  });
  it("sin ids es undefined (no pone el atributo)", () => {
    expect(joinIds(undefined, "")).toBeUndefined();
  });
});

describe("fieldIds", () => {
  it("usa htmlFor si viene y el id automático si no", () => {
    expect(fieldIds({ htmlFor: "dni", autoId: "r1", hasHelp: true })).toEqual({
      controlId: "dni",
      labelId: "dni-label",
      helpId: "dni-help"
    });
    expect(fieldIds({ autoId: "r1", hasHelp: false })).toEqual({ controlId: "r1", labelId: "r1-label" });
  });
  it("respeta un helpId explícito", () => {
    expect(fieldIds({ autoId: "r1", helpId: "ayuda", hasHelp: true }).helpId).toBe("ayuda");
  });
});

describe("fieldControlProps", () => {
  const ctx = {
    controlId: "f1",
    labelId: "f1-label",
    helpId: "f1-help",
    required: true,
    invalid: true,
    busy: false
  };

  it("dentro de un KapiField toma id, ayuda, invalid y required del campo", () => {
    expect(fieldControlProps(ctx, {})).toEqual({
      id: "f1",
      "aria-describedby": "f1-help",
      "aria-invalid": true,
      "aria-required": true,
      "aria-busy": undefined,
      "aria-labelledby": undefined
    });
  });

  it("lo propio del control gana y la descripción se suma", () => {
    expect(
      fieldControlProps(ctx, { id: "x", describedBy: "x-value", invalid: false, required: false })
    ).toEqual({
      id: "x",
      "aria-describedby": "f1-help x-value",
      "aria-invalid": undefined,
      "aria-required": undefined,
      "aria-busy": undefined,
      "aria-labelledby": undefined
    });
  });

  it("un control que no es <input> se nombra por aria-labelledby (el for del label no le llega)", () => {
    expect(fieldControlProps(ctx, { labelable: false })["aria-labelledby"]).toBe("f1-label");
    expect(
      fieldControlProps(ctx, { labelable: false, ariaLabel: "Sede" })["aria-labelledby"]
    ).toBeUndefined();
  });

  it("fuera de un KapiField solo usa lo propio", () => {
    expect(fieldControlProps(null, { id: "y", describedBy: "y-d", invalid: true })).toEqual({
      id: "y",
      "aria-describedby": "y-d",
      "aria-invalid": true,
      "aria-required": undefined,
      "aria-busy": undefined,
      "aria-labelledby": undefined
    });
  });
});

describe("nativeFieldProps", () => {
  const ctx = {
    controlId: "f1",
    labelId: "f1-label",
    helpId: "f1-help",
    required: true,
    invalid: true,
    busy: false
  };

  it("toma id, ayuda, invalid y required del campo", () => {
    expect(nativeFieldProps(ctx, {})).toEqual({
      id: "f1",
      "aria-describedby": "f1-help",
      "aria-invalid": true,
      "aria-required": true
    });
  });

  it("los aria-* propios ganan sobre invalid/required, y éstos sobre el campo", () => {
    expect(nativeFieldProps(ctx, { invalid: false, required: false })).toMatchObject({
      "aria-invalid": undefined,
      "aria-required": undefined
    });
    expect(
      nativeFieldProps(ctx, { invalid: true, ariaInvalid: "grammar", ariaRequired: "false" })
    ).toMatchObject({ "aria-invalid": "grammar", "aria-required": "false" });
  });

  it("con takeId: false no toma el id del campo (radios de un grupo)", () => {
    expect(nativeFieldProps(ctx, { takeId: false }).id).toBeUndefined();
    expect(nativeFieldProps(ctx, { takeId: false, id: "r1" }).id).toBe("r1");
  });
});

describe("focusLeaves", () => {
  it("no sale si el destino está dentro de alguna parte del control", () => {
    const root = document.createElement("div");
    const menu = document.createElement("div");
    const inner = menu.appendChild(document.createElement("button"));
    expect(focusLeaves(inner, root, menu)).toBe(false);
    expect(focusLeaves(document.createElement("input"), root, menu)).toBe(true);
    expect(focusLeaves(null, root, null)).toBe(true);
  });
});

describe("assignRef", () => {
  it("llama a una ref función y llena una ref objeto", () => {
    const fn = vi.fn();
    const obj = { current: null as HTMLElement | null };
    const node = {} as HTMLElement;
    assignRef(fn, node);
    assignRef(obj, node);
    assignRef(undefined, node);
    expect(fn).toHaveBeenCalledWith(node);
    expect(obj.current).toBe(node);
  });
});

describe("resolveValidation", () => {
  it("invalid es el flag canónico: con true el estado visual es err", () => {
    expect(resolveValidation(true, undefined)).toEqual({ invalid: true, status: "err" });
    expect(resolveValidation(true, "ok")).toEqual({ invalid: true, status: "err" });
    expect(resolveValidation(true, "pending")).toEqual({ invalid: true, status: "err" });
  });
  it("ok y pending no son errores: quedan en status y anulan el invalid del campo", () => {
    expect(resolveValidation(undefined, "ok")).toEqual({ invalid: false, status: "ok" });
    expect(resolveValidation(undefined, "pending")).toEqual({ invalid: false, status: "pending" });
  });
  it("invalid={false} conserva ok/pending", () => {
    expect(resolveValidation(false, "ok")).toEqual({ invalid: false, status: "ok" });
  });
  it("sin nada, lo decide el KapiField (undefined)", () => {
    expect(resolveValidation(undefined, undefined)).toEqual({ invalid: undefined, status: undefined });
  });
});

/*
 * UN SOLO LUGAR DECIDE QUÉ MENSAJE SE MUESTRA Y SI EL CAMPO ES INVÁLIDO.
 *
 * Antes el consumidor escribía dos props que tenían que coincidir:
 * `invalid={Boolean(e)} help={e ?? "pista"}`. Si se desincronizaban quedaba un campo rojo SIN
 * motivo visible (un `aria-invalid` sin mensaje), y nada fallaba. Toda librería de formularios
 * —react-hook-form, @mantine/form— entrega un MENSAJE, no un booleano, así que esa traducción
 * caía en cada campo de cada pantalla.
 */
describe("resolveFieldMessage", () => {
  it("sin error, se comporta igual que antes: muestra la ayuda", () => {
    expect(resolveFieldMessage(undefined, "Hasta 50", undefined, undefined)).toEqual({
      message: "Hasta 50",
      invalid: undefined,
      status: undefined
    });
  });

  it("con error, el mensaje es el error y el campo queda inválido", () => {
    expect(resolveFieldMessage("Falta el nombre", "Hasta 50", undefined, undefined)).toEqual({
      message: "Falta el nombre",
      description: "Hasta 50",
      invalid: true,
      status: "err"
    });
  });

  /*
   * Antes este test exigía lo contrario —que el error reemplazara a la pista— y se cambió a
   * propósito: "Hasta 50" no deja de ser cierto porque el campo esté mal, es exactamente lo que
   * hay que volver a leer para corregirlo. El error manda el estado, el color y el `role="alert"`;
   * la pista se sigue dibujando arriba, en gris.
   */
  it("el error no se come la pista: viaja como `description`", () => {
    const r = resolveFieldMessage("Falta", "Hasta 50", undefined, undefined);
    expect(r.message).toBe("Falta");
    expect(r.description).toBe("Hasta 50");
  });

  it("sin error no hay `description`, así la pista no se dibuja dos veces", () => {
    expect(resolveFieldMessage(undefined, "Hasta 50", undefined, undefined)).toEqual({
      message: "Hasta 50",
      description: undefined,
      invalid: undefined,
      status: undefined
    });
  });

  /*
   * `invalid={false}` NO apaga un error que SÍ se está mostrando: dejaría el mensaje en gris, sin
   * `role="alert"` ni ícono. Es exactamente el agujero de accesibilidad que esta prop viene a cerrar.
   */
  it("un error mostrado no se puede apagar con `invalid={false}`", () => {
    expect(resolveFieldMessage("Falta", undefined, false, undefined)).toEqual({
      message: "Falta",
      invalid: true,
      status: "err"
    });
  });

  it("y le gana a `status='ok'`: un error nunca está bien", () => {
    expect(resolveFieldMessage("Falta", undefined, undefined, "ok").status).toBe("err");
  });

  /* `present()` ya decide esto, y por eso no se reimplementa acá. */
  it("un error que React no pinta no marca nada: `true`, `''` y `null`", () => {
    for (const vacio of [true, "", null, undefined]) {
      expect(resolveFieldMessage(vacio, "Hasta 50", undefined, undefined)).toEqual({
        message: "Hasta 50",
        invalid: undefined,
        status: undefined
      });
    }
  });

  it("sin error y con `invalid`, sigue mandando `invalid` sobre la ayuda", () => {
    expect(resolveFieldMessage(undefined, "Hasta 50", true, undefined)).toEqual({
      message: "Hasta 50",
      invalid: true,
      status: "err"
    });
  });
});

describe("fieldMessagePlacement", () => {
  it("keeps both lines below by default", () => {
    expect(fieldMessagePlacement(false, undefined)).toEqual({ description: "below", message: "below" });
    expect(fieldMessagePlacement(true, "below")).toEqual({ description: "below", message: "below" });
  });

  it("above moves the help; the error message stays below", () => {
    expect(fieldMessagePlacement(false, "above")).toEqual({ description: "above", message: "above" });
    expect(fieldMessagePlacement(true, "above")).toEqual({ description: "above", message: "below" });
  });
});

describe("fieldMessageRole", () => {
  it("an error is an alert unless the announcement is turned off", () => {
    expect(fieldMessageRole("err", undefined)).toBe("alert");
    expect(fieldMessageRole("err", true)).toBe("alert");
    expect(fieldMessageRole("err", false)).toBeUndefined();
  });

  it("anything else is never an alert", () => {
    expect(fieldMessageRole("ok", true)).toBeUndefined();
    expect(fieldMessageRole("pending", true)).toBeUndefined();
    expect(fieldMessageRole(undefined, true)).toBeUndefined();
  });
});
