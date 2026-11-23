import { describe, expect, expectTypeOf, it } from "vitest";
import { bindField, type KapiFieldSource } from "./formBridgeLogic";
import { KapiInput } from "./KapiInput";
import { KapiSelect } from "./KapiSelect";
import { KapiCheckbox } from "./KapiCheckbox";
import { KapiSwitch } from "./KapiSwitch";
import { KapiDatePicker } from "./KapiDatePicker";

// Test de tipos: lo verifica `tsc --noEmit`. No se monta nada.
//
// Esto es lo que justifica que el puente exista. En runtime el `onChange` de la librería ya absorbe
// un evento o un valor, así que el spread pelado anda; lo que NO hay sin esto es alguien que avise
// cuando el campo se ata al control equivocado. Acá se fija que `mode` y control tienen que coincidir.
describe("bindField · tipos", () => {
  const texto: KapiFieldSource<string> = { value: "" };
  const opcion: KapiFieldSource<string | null> = { value: null };
  const fecha: KapiFieldSource<Date | null> = { value: null };
  const marca: KapiFieldSource<boolean> = { checked: false };

  it("cada modo entra en su control", () => {
    const a = <KapiInput label="Correo" {...bindField(texto)} />;
    const b = <KapiSelect label="Área" options={[]} {...bindField<string | null>(opcion, "value")} />;
    const c = <KapiDatePicker label="Fecha" {...bindField<Date | null>(fecha, "value")} />;
    const d = <KapiCheckbox label="Acepto" {...bindField(marca, "checked")} />;
    const e = <KapiSwitch label="Avisos" {...bindField(marca, "checked")} />;
    expect([a, b, c, d, e]).toHaveLength(5);
  });

  it("el modo equivocado NO compila", () => {
    // `KapiInput` avisa con el evento del DOM: un `onChange(valor)` no es su firma.
    // @ts-expect-error modo `value` sobre un control que avisa con el evento.
    const malInput = <KapiInput label="Correo" {...bindField<string>(texto, "value")} />;
    // `KapiCheckbox` lleva `invalid`, no `error`: el modo `event` le manda un `error` que no declara.
    // @ts-expect-error modo `event` sobre una casilla.
    const malCheck = <KapiCheckbox label="Acepto" {...bindField(marca)} />;
    expect([malInput, malCheck]).toHaveLength(2);
  });

  it("el valor del modo `value` se propaga al handler, no se ensancha a `unknown`", () => {
    const props = bindField<Date | null>(fecha, "value");
    expectTypeOf(props.onChange).toEqualTypeOf<((value: Date | null) => void) | undefined>();
    expectTypeOf(props.value).toEqualTypeOf<Date | null | undefined>();
  });

  it("el modo `checked` entrega `invalid` obligatorio y ningún `error`", () => {
    const props = bindField(marca, "checked");
    expectTypeOf(props.invalid).toEqualTypeOf<boolean>();
    // Se fija la superficie ENTERA, no la ausencia de una clave. `expectTypeOf<keyof typeof
    // props>().not.toEqualTypeOf<"error">()` no servía: `keyof props` es una unión de varias
    // claves, así que nunca es igual al literal `"error"` y la aserción no podía fallar — pasaba
    // igual si el modo marcado empezaba a emitir `error`, que es justo lo que decía cuidar.
    expectTypeOf<keyof typeof props>().toEqualTypeOf<
      "name" | "checked" | "defaultChecked" | "onChange" | "onBlur" | "onFocus" | "invalid"
    >();
  });

  it("acepta una fuente cuyo handler recibe el evento, y otra cuyo handler recibe el valor", () => {
    // Las dos formas tienen que entrar en `KapiFieldSource` sin castear en el consumidor: ese es el
    // motivo del `never` en el parámetro del handler, y si se cambiara a `unknown` esto no compila.
    const porEvento: KapiFieldSource<string> = {
      value: "",
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => void e.currentTarget.value
    };
    const porValor: KapiFieldSource<string> = { value: "", onChange: (v: string) => void v };
    expect([porEvento, porValor]).toHaveLength(2);
  });
});
