import { useMemo } from "react";
import type { HTMLAttributes, Ref } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { KapiGrid } from "../layout/KapiGrid";
import { KapiInput } from "./KapiInput";
import { KapiNumberStepper } from "./KapiNumberStepper";
import { KapiSelect } from "./KapiSelect";
import { KapiSwitch } from "./KapiSwitch";
import { KapiTextarea } from "./KapiTextarea";
import {
  missingPropsFormFields,
  reconcilePropsFormValues,
  type KapiPropsFormField,
  type KapiPropsFormValue,
  type KapiPropsFormValues
} from "./propsFormLogic";

export type { KapiPropsFormField, KapiPropsFormValue, KapiPropsFormValues } from "./propsFormLogic";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<div>` raíz. */
export type KapiPropsFormProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** El esquema: qué campos hay y de qué tipo. Puede cambiar en vivo. */
  fields: readonly KapiPropsFormField[];
  /** Valores controlados, por nombre de campo. */
  values?: KapiPropsFormValues | undefined;
  /** Valores iniciales cuando el componente los maneja solo. */
  defaultValues?: KapiPropsFormValues | undefined;
  /** Avisa con TODOS los valores cada vez que uno cambia. */
  onChange?: ((values: KapiPropsFormValues) => void) | undefined;
  /** Marca en rojo los obligatorios vacíos. La app decide cuándo (al intentar guardar). */
  showErrors?: boolean | undefined;
  /** Deshabilita el formulario entero. @default false */
  disabled?: boolean | undefined;
  /** Ancho mínimo de cada campo, en px: debajo de eso la grilla pasa a una columna. @default 220 */
  min?: number | undefined;
};

/**
 * Formulario generado desde un esquema: el diálogo de "insertar bloque" de una wiki, la pantalla
 * de configuración de un plugin, cualquier formulario que no se conoce al compilar.
 *
 * **El esquema puede cambiar en vivo** —viene del servidor, o de un tipo de bloque elegido en un
 * menú— y los valores se acomodan solos: los campos que el esquema nuevo no declara se descartan y
 * los que agrega entran con su inicial. Sin eso, cambiar de bloque manda campos del anterior.
 *
 * **`required` no valida: marca.** Quién decide si se puede guardar es la app, con
 * `missingPropsFormFields`. La librería no tiene motor de validación y esto no lo cambia.
 */
export function KapiPropsForm({
  fields,
  values,
  defaultValues,
  onChange,
  showErrors = false,
  disabled = false,
  min = 220,
  className,
  ...rest
}: KapiPropsFormProps) {
  const [crudos, setValores] = useControllableState<KapiPropsFormValues>(
    values,
    () => reconcilePropsFormValues(fields, defaultValues ?? {}),
    onChange
  );
  // Acomodar en cada render y no en un efecto: un efecto dibujaría un frame con los campos del
  // esquema anterior, que es justo el parpadeo al cambiar de bloque.
  const valores = useMemo(() => reconcilePropsFormValues(fields, crudos), [fields, crudos]);
  const faltan = useMemo(
    () => (showErrors ? new Set(missingPropsFormFields(fields, valores)) : new Set<string>()),
    [showErrors, fields, valores]
  );

  const cambiar = (name: string, valor: KapiPropsFormValue) => setValores({ ...valores, [name]: valor });

  return (
    <div {...rest} className={["kapi-propsform", className].filter(Boolean).join(" ")}>
      <KapiGrid min={min} gap={4}>
        {fields.map((f) => {
          const comun = {
            label: f.label,
            name: f.name,
            disabled: disabled || f.disabled === true,
            required: f.required === true,
            invalid: faltan.has(f.name),
            ...(f.hint === undefined ? {} : { help: f.hint })
          };
          const valor = valores[f.name] ?? null;

          if (f.kind === "boolean") {
            return (
              <KapiSwitch
                key={f.name}
                {...comun}
                checked={valor === true}
                onChange={(e) => cambiar(f.name, e.currentTarget.checked)}
              />
            );
          }
          if (f.kind === "number") {
            return (
              <KapiNumberStepper
                key={f.name}
                {...comun}
                // `KapiNumberStepper` no acepta `null`: su "sin valor" es `undefined`. El `null`
                // del esquema se traduce acá, en el borde, y no se filtra al control.
                {...(typeof valor === "number" ? { value: valor } : {})}
                onChange={(n) => cambiar(f.name, n)}
                {...(f.min === undefined ? {} : { min: f.min })}
                {...(f.max === undefined ? {} : { max: f.max })}
              />
            );
          }
          if (f.kind === "select") {
            return (
              <KapiSelect
                key={f.name}
                {...comun}
                options={(f.options ?? []).map((o) => ({ value: o.value, label: o.label }))}
                value={typeof valor === "string" ? valor : null}
                onChange={(v) => cambiar(f.name, v)}
                clearable
                {...(f.placeholder === undefined ? {} : { placeholder: f.placeholder })}
              />
            );
          }
          const texto = typeof valor === "string" ? valor : "";
          const extra = f.placeholder === undefined ? {} : { placeholder: f.placeholder };
          // Ramas separadas y no un `multiline` condicional: `KapiInput` tiene DOS sobrecargas
          // (input y textarea) y un booleano calculado no deja que TypeScript elija una.
          return f.kind === "textarea" ? (
            <KapiTextarea
              key={f.name}
              {...comun}
              {...extra}
              rows={3}
              value={texto}
              onChange={(e) => cambiar(f.name, e.currentTarget.value)}
            />
          ) : (
            <KapiInput
              key={f.name}
              {...comun}
              {...extra}
              value={texto}
              onChange={(e) => cambiar(f.name, e.currentTarget.value)}
            />
          );
        })}
      </KapiGrid>
    </div>
  );
}
