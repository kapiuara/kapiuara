import type { ChangeEvent, FocusEvent, ReactNode } from "react";
import { present } from "./inputLogic";

/**
 * Lo que entrega el `getInputProps(path)` de una librería de formularios (`@mantine/form`,
 * `react-hook-form` vía `register`, Formik…). Se describe por su FORMA, no importando la librería:
 * el paquete no tiene dependencias de runtime y el contrato que importa es público.
 *
 * El `onChange` se escribe `(payload: never) => void` **a propósito, y es lo único raro del tipo**.
 * Es el único tipo de parámetro que acepta un handler de cualquier aridad de un argumento: por
 * contravarianza, el parámetro del destino tiene que ser asignable al del origen, y `never` lo es a
 * todo. Con `unknown` no compilaría un `(e: ChangeEvent) => void`, y con `any` se apagaría el
 * chequeo en vez de resolverlo.
 */
export type KapiFieldSource<V = unknown> = {
  /** Valor actual del campo (modo controlado). */
  value?: V | undefined;
  /** Valor inicial (modo no controlado de la librería). Se reenvía sólo si no vino `value`. */
  defaultValue?: V | undefined;
  /** Estado del campo cuando la librería lo pidió con `type: "checkbox"`. */
  checked?: boolean | undefined;
  /** Estado inicial de la marca (modo no controlado de la librería). Se reenvía sólo si no vino `checked`. */
  defaultChecked?: boolean | undefined;
  /** Handler de la librería; acepta un evento del DOM o un valor pelado. */
  onChange?: ((payload: never) => void) | undefined;
  /** Handler de salida de foco, para marcar el campo como tocado. */
  onBlur?: ((event: never) => void) | undefined;
  /** Handler de entrada de foco, para marcar el campo como tocado. */
  onFocus?: ((event: never) => void) | undefined;
  /** Motivo por el que el campo está mal, tal como lo entrega la librería. */
  error?: ReactNode;
  /** Nombre del campo, si la librería lo entrega. */
  name?: string | undefined;
};

/**
 * Qué clase de control recibe el resultado, porque de eso depende la firma de su `onChange`:
 * `event` para los wrappers de un control nativo (`KapiInput`, `KapiTextarea`), `value` para los
 * que eligen un valor (`KapiSelect`, `KapiDatePicker`, `KapiRating`…) y `checked` para los que son
 * una casilla (`KapiCheckbox`, `KapiSwitch`).
 */
export type KapiFieldMode = "event" | "value" | "checked";

/** Props para un control que avisa con el evento del DOM (`KapiInput`, `KapiTextarea`). */
export type KapiEventFieldProps<V = string> = {
  name?: string | undefined;
  value?: V | undefined;
  defaultValue?: V | undefined;
  onChange?: ((event: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => void) | undefined;
  onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  onFocus?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  error?: ReactNode;
};

/** Props para un control que avisa con el valor ya tipado (`KapiSelect`, `KapiDatePicker`). */
export type KapiValueFieldProps<V> = {
  name?: string | undefined;
  value?: V | undefined;
  defaultValue?: V | undefined;
  onChange?: ((value: V) => void) | undefined;
  onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  onFocus?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  error?: ReactNode;
};

/**
 * Props para una casilla (`KapiCheckbox`, `KapiSwitch`). Lleva `invalid` y **no** `error`: esos dos
 * controles no dibujan mensaje, así que mandarles el texto lo perdería en silencio. El mensaje va
 * al `KapiField` que los envuelve.
 */
export type KapiCheckedFieldProps = {
  name?: string | undefined;
  checked?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  onChange?: ((event: ChangeEvent<HTMLInputElement>) => void) | undefined;
  onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  onFocus?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  invalid: boolean;
};

/** Agrega una clave sólo si el valor no es `undefined` (`exactOptionalPropertyTypes`). */
const si = <K extends string, T>(clave: K, valor: T | undefined): { [P in K]?: T } =>
  (valor === undefined ? {} : { [clave]: valor }) as { [P in K]?: T };

/**
 * Ata un campo de una librería de formularios a un control de Kapi.
 *
 * **Para la mayoría de los campos no hace falta**, y conviene decirlo antes que venderlo: el
 * `onChange` que devuelve `getInputProps` ya absorbe tanto un evento del DOM como un valor pelado
 * —por eso el mismo spread anda en el `TextInput` y en el `Select` de la propia Mantine—, así que
 * un `{...form.getInputProps("x")}` sobre un `KapiInput` funciona en runtime. Lo que esta función
 * resuelve son las tres cosas que ese spread sí rompe:
 *
 * 1. **Los tipos.** El `onChange` de la librería no tiene la firma del control de destino, y el
 *    `mode` obliga a declarar qué clase de control lo recibe, así que `tsc` caza el cruce (un
 *    `"value"` spreadeado sobre un `KapiInput` no compila).
 * 2. **`value` + `defaultValue` juntos.** El modo no controlado devuelve los dos y React avisa que
 *    el control pasó de no controlado a controlado. Acá se reenvía uno solo.
 * 3. **Las props de más.** `enhanceGetInputProps` deja claves que el control de Kapi no declara y
 *    que ponen `tsc` en rojo al spreadearlas; se descartan.
 *
 * Más `error` → `invalid` en las casillas, que no dibujan mensaje.
 *
 * @example
 * ```tsx
 * <KapiInput label="Correo" {...bindField(form.getInputProps("correo"))} />
 * <KapiSelect label="Área" options={areas} {...bindField<string | null>(form.getInputProps("area"), "value")} />
 * <KapiField label="Términos" error={form.errors.ok}>
 *   <KapiCheckbox {...bindField(form.getInputProps("ok", { type: "checkbox" }), "checked")} />
 * </KapiField>
 * ```
 */
export function bindField<V = string>(source: KapiFieldSource<V>, mode?: "event"): KapiEventFieldProps<V>;
export function bindField<V>(source: KapiFieldSource<V>, mode: "value"): KapiValueFieldProps<V>;
export function bindField<V = unknown>(source: KapiFieldSource<V>, mode: "checked"): KapiCheckedFieldProps;
export function bindField<V>(
  source: KapiFieldSource<V>,
  mode: KapiFieldMode = "event"
): KapiEventFieldProps<V> | KapiValueFieldProps<V> | KapiCheckedFieldProps {
  // Un solo casteo, en el borde: adentro el handler se llama con lo que el control entrega, y el
  // tipo `never` del origen existe para poder ACEPTARLO, no para poder llamarlo.
  const emit = source.onChange as ((payload: unknown) => void) | undefined;
  const foco = {
    ...si("onBlur", source.onBlur as ((event: FocusEvent<HTMLElement>) => void) | undefined),
    ...si("onFocus", source.onFocus as ((event: FocusEvent<HTMLElement>) => void) | undefined),
    ...si("name", source.name)
  };

  if (mode === "checked") {
    return {
      ...foco,
      // Igual que `value`/`defaultValue` abajo, y por el mismo motivo: una librería en modo no
      // controlado entrega el estado inicial en `defaultChecked`, y antes esa clave se caía como
      // cualquier prop desconocida, así que la marca se dibujaba apagada sin que nada avisara.
      ...(source.checked !== undefined
        ? si("checked", source.checked)
        : si("defaultChecked", source.defaultChecked)),
      ...si("onChange", emit),
      // `present` es el mismo criterio que usa `resolveFieldMessage`: un error que React no pinta
      // (`true`, `""`, `null`) no marca nada. Una regla, un solo lugar.
      invalid: present(source.error)
    };
  }

  // `value` y `defaultValue` son excluyentes: con los dos, React avisa que el control pasó de no
  // controlado a controlado y el aviso aparece en la app, no acá.
  const valor =
    source.value !== undefined ? si("value", source.value) : si("defaultValue", source.defaultValue);

  return {
    ...foco,
    ...valor,
    ...si("onChange", emit),
    ...si("error", source.error)
  } as KapiEventFieldProps<V> | KapiValueFieldProps<V>;
}
