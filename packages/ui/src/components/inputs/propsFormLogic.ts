/** Lo que vale un campo del formulario. `null` es "sin elegir" en un select que se puede limpiar. */
export type KapiPropsFormValue = string | number | boolean | null;

/** Un campo del esquema. `kind` decide qué control se dibuja. */
export type KapiPropsFormField = {
  /** Clave en el objeto de valores. Única en el esquema. */
  name: string;
  /** Rótulo visible del campo. */
  label: string;
  /** Qué control se dibuja. */
  kind: "text" | "textarea" | "number" | "boolean" | "select";
  /** Ayuda bajo el campo. */
  hint?: string | undefined;
  /** Valor inicial. Sin esto se usa el vacío del tipo: `""`, `null`, `false`. */
  defaultValue?: KapiPropsFormValue | undefined;
  /** Opciones del `select`. Se ignora en los demás tipos. */
  options?: readonly { value: string; label: string }[] | undefined;
  /** Texto de ejemplo dentro del control. */
  placeholder?: string | undefined;
  /** El campo no puede quedar vacío. */
  required?: boolean | undefined;
  /** El campo se ve pero no se edita. */
  disabled?: boolean | undefined;
  /** Mínimo del `number`. */
  min?: number | undefined;
  /** Máximo del `number`. */
  max?: number | undefined;
};

/** Los valores de todos los campos, por nombre. */
export type KapiPropsFormValues = Record<string, KapiPropsFormValue>;

/** El vacío de cada tipo: lo que vale un campo que nadie tocó y no declaró `defaultValue`. */
const vacio = (kind: KapiPropsFormField["kind"]): KapiPropsFormValue => {
  switch (kind) {
    case "boolean":
      return false;
    case "number":
    case "select":
      // `null` y no `0` ni `""`: "sin elegir" y "eligió el cero" son cosas distintas, y un
      // formulario que las confunde manda un 0 que nadie escribió.
      return null;
    default:
      return "";
  }
};

/** Los valores iniciales de un esquema: su `defaultValue`, o el vacío de su tipo. */
export const initialPropsFormValues = (fields: readonly KapiPropsFormField[]): KapiPropsFormValues =>
  Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? vacio(f.kind)]));

/**
 * `true` si ese campo cuenta como vacío para `required`.
 *
 * Un `false` de una casilla NO es vacío: la casilla tiene un valor y es «no». Exigir que una
 * casilla obligatoria esté tildada es otra cosa (un consentimiento), y se declara con el campo
 * aparte, no colando `false` acá.
 */
export const isPropsFormFieldEmpty = (value: KapiPropsFormValue): boolean => value === null || value === "";

/** Los nombres de los campos obligatorios que quedaron vacíos, en el orden del esquema. */
export const missingPropsFormFields = (
  fields: readonly KapiPropsFormField[],
  values: KapiPropsFormValues
): string[] =>
  fields
    .filter((f) => f.required && !f.disabled && isPropsFormFieldEmpty(values[f.name] ?? null))
    .map((f) => f.name);

/**
 * Acomoda los valores al esquema: agrega los campos que faltan con su inicial y descarta los que
 * el esquema ya no declara.
 *
 * Hace falta porque el esquema es DINÁMICO —viene del servidor, de un tipo de bloque elegido en un
 * menú— y cambia debajo de los valores. Sin esto, cambiar de bloque deja pegados los valores del
 * anterior y el formulario manda campos que ese bloque no tiene.
 */
export const reconcilePropsFormValues = (
  fields: readonly KapiPropsFormField[],
  values: KapiPropsFormValues
): KapiPropsFormValues =>
  Object.fromEntries(
    fields.map((f) => [
      f.name,
      f.name in values ? (values[f.name] as KapiPropsFormValue) : (f.defaultValue ?? vacio(f.kind))
    ])
  );
