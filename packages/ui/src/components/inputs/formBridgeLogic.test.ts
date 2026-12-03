import { describe, expect, it, vi } from "vitest";
import { bindField } from "./formBridgeLogic";

/**
 * El puente se prueba contra una imitación del `getInputProps` documentado de `@mantine/form`
 * (`value` / `checked` / `onChange` / `onFocus` / `onBlur` / `error`), no contra la librería: el
 * paquete no la tiene instalada ni la va a tener, porque el contrato que importa es el de la FORMA
 * que entrega, y ese es público. Lo que esta imitación SÍ copia con cuidado es que su `onChange`
 * acepta las dos formas —un evento del DOM o un valor pelado—, que es la razón por la que el mismo
 * spread funciona en el `TextInput` y en el `Checkbox` de la propia Mantine.
 */
const fuente = <V>(inicial: V) => {
  const estado = { valor: inicial, tocado: false };
  const onChange = vi.fn((payload: unknown) => {
    const esEvento = typeof payload === "object" && payload !== null && "currentTarget" in payload;
    if (!esEvento) {
      estado.valor = payload as V;
      return;
    }
    const target = (payload as { currentTarget: HTMLInputElement }).currentTarget;
    estado.valor = (target.type === "checkbox" ? target.checked : target.value) as V;
  });
  return { estado, onChange };
};

const eventoDe = (target: Partial<HTMLInputElement>) =>
  ({ currentTarget: target as HTMLInputElement }) as never;

describe("bindField", () => {
  it("modo evento (default): pasa el evento tal cual al handler de la fuente", () => {
    const { estado, onChange } = fuente("");
    const props = bindField({ value: "", onChange, error: "Falta el correo" });

    props.onChange?.(eventoDe({ type: "text", value: "ana@example.com" }));

    expect(estado.valor).toBe("ana@example.com");
    expect(props.value).toBe("");
    // El mensaje viaja: los controles que se envuelven solos lo pintan y marcan `aria-invalid`.
    expect(props.error).toBe("Falta el correo");
  });

  it("modo valor: llama al handler con el valor pelado, sin envolverlo en un evento falso", () => {
    const { estado, onChange } = fuente<string | null>(null);
    const props = bindField<string | null>({ value: null, onChange }, "value");

    props.onChange?.("secretaria");

    expect(estado.valor).toBe("secretaria");
    // Importa que NO se fabrique un evento sintético: el handler de la fuente recibe el valor.
    expect(onChange).toHaveBeenCalledWith("secretaria");
  });

  it("modo valor: `null` llega como `null` y no se confunde con «sin valor»", () => {
    const { estado, onChange } = fuente<string | null>("algo");
    const props = bindField<string | null>({ value: "algo", onChange }, "value");

    props.onChange?.(null);

    expect(estado.valor).toBeNull();
  });

  it("modo valor con una fecha: un `Date` no se convierte ni se serializa", () => {
    const fecha = new Date("2026-03-10T00:00:00.000Z");
    const { estado, onChange } = fuente<Date | null>(null);
    const props = bindField<Date | null>({ value: null, onChange }, "value");

    props.onChange?.(fecha);

    expect(estado.valor).toBe(fecha);
  });

  it("modo marcado: emite `checked` e `invalid`, NUNCA `error`", () => {
    const { estado, onChange } = fuente(false);
    const props = bindField({ checked: false, onChange, error: "Hay que aceptarlo" }, "checked");

    expect(props.checked).toBe(false);
    // `KapiCheckbox` y `KapiSwitch` no dibujan mensaje: sólo el flag. Mandarles `error` sería un
    // error de tipos y, peor, perdería el motivo en silencio.
    expect(props.invalid).toBe(true);
    expect("error" in props).toBe(false);

    props.onChange?.(eventoDe({ type: "checkbox", checked: true }));
    expect(estado.valor).toBe(true);
  });

  it("modo marcado sin error: `invalid` queda en `false`, no en `undefined`", () => {
    const { onChange } = fuente(false);
    const props = bindField({ checked: true, onChange }, "checked");
    expect(props.invalid).toBe(false);
  });

  it("un error que React no pinta no marca el campo", () => {
    const { onChange } = fuente(false);
    for (const vacio of [undefined, null, "", false]) {
      const props = bindField({ checked: false, onChange, error: vacio }, "checked");
      expect(props.invalid).toBe(false);
    }
  });

  it("modo marcado: una fuente no controlada entrega `defaultChecked` y se reenvía", () => {
    // Una librería de formularios en modo no controlado da el estado inicial en `defaultChecked`,
    // no en `checked`. Antes esa clave se caía como cualquier prop desconocida —spreadear una
    // variable no dispara el error de propiedad de más— así que la marca se dibujaba apagada y
    // nada avisaba, aunque el modo valor sí hacía el salto análogo a `defaultValue`.
    const { onChange } = fuente(false);
    const props = bindField({ defaultChecked: true, onChange }, "checked");
    expect(props.defaultChecked).toBe(true);
    expect("checked" in props).toBe(false);
  });

  it("modo marcado: `checked` y `defaultChecked` son excluyentes, igual que value/defaultValue", () => {
    const { onChange } = fuente(false);
    const props = bindField({ checked: false, defaultChecked: true, onChange }, "checked");
    expect(props.checked).toBe(false);
    expect("defaultChecked" in props).toBe(false);
  });

  it("`defaultValue` de la fuente NO se reenvía junto a `value`", () => {
    const { onChange } = fuente("x");
    // El modo no controlado de Mantine devuelve `defaultValue`. Reenviar los dos deja al control
    // controlado y no controlado a la vez, que es el warning clásico de React.
    const props = bindField({ value: "x", defaultValue: "viejo", onChange });
    expect("defaultValue" in props).toBe(false);
    expect(props.value).toBe("x");
  });

  it("sin `value` pero con `defaultValue`, se reenvía el `defaultValue`", () => {
    const { onChange } = fuente("x");
    const props = bindField({ defaultValue: "inicial", onChange });
    expect(props.defaultValue).toBe("inicial");
    expect("value" in props).toBe(false);
  });

  it("reenvía `onBlur`, `onFocus` y `name`, y descarta lo que el control no conoce", () => {
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    const props = bindField({
      value: "",
      name: "correo",
      onBlur,
      onFocus,
      // `enhanceGetInputProps` deja props extra que el control de Kapi no declara: spreadearlas
      // pone `tsc` en rojo, así que el puente las corta.
      ...{ "data-path": "correo", withAsterisk: true }
    });

    expect(props.name).toBe("correo");
    expect(props.onBlur).toBe(onBlur);
    expect(props.onFocus).toBe(onFocus);
    expect("withAsterisk" in props).toBe(false);
    expect("data-path" in props).toBe(false);
  });

  it("una fuente sin handler no rompe al cambiar", () => {
    const props = bindField<string | null>({ value: null }, "value");
    expect(() => props.onChange?.("algo")).not.toThrow();
  });
});
