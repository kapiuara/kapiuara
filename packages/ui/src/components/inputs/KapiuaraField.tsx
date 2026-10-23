import { createContext, useContext, useId, useMemo, type HTMLAttributes, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { fieldIds, type KapiuaraFieldContextValue } from "./fieldLogic";

export type KapiuaraFieldStatus = "ok" | "err";
export type { KapiuaraFieldContextValue };

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor; el `id` del control es `htmlFor`. */
export type KapiuaraFieldProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Texto de la etiqueta. */
  label?: ReactNode | undefined;
  /** `id` del control que etiqueta. Opcional: sin él se genera uno y el control lo toma del contexto. */
  htmlFor?: string | undefined;
  /** Agrega el asterisco de obligatorio a la etiqueta y `aria-required` al control. */
  required?: boolean | undefined;
  /** Texto de ayuda / error bajo el control. */
  help?: ReactNode | undefined;
  /** `id` del texto de ayuda. Opcional: sin él se deriva del id del control. */
  helpId?: string | undefined;
  /** Estado de validación: pinta la ayuda y le pone ícono; con `err` el control queda `aria-invalid`. */
  status?: KapiuaraFieldStatus | undefined;
  /** El control del campo (input, select…); recibe `id`, `aria-describedby` y estado del contexto. */
  children: ReactNode;
};

const FieldContext = createContext<KapiuaraFieldContextValue | null>(null);

/** Lo que el `KapiuaraField` que envuelve al control le pasa (ids, required, invalid); `null` fuera de un campo. */
export const useKapiuaraField = (): KapiuaraFieldContextValue | null => useContext(FieldContext);

/** Clases del contenedor. Pura y exportada para testear. */
export const fieldClasses = (className = ""): string =>
  ["kapiuara-field", className].filter(Boolean).join(" ");

/** Clases del texto de ayuda según el estado. */
export const helpClasses = (status?: KapiuaraFieldStatus): string =>
  ["kapiuara-help", status && `kapiuara-help--${status}`].filter(Boolean).join(" ");

/**
 * Wrapper de formulario: label + control + ayuda (con ícono si hay estado).
 * Los controles del design system que van adentro toman del contexto su id, la ayuda (`aria-describedby`),
 * `aria-invalid` y `aria-required`; no hace falta cablear ids a mano.
 */
export const KapiuaraField = ({
  label,
  htmlFor,
  required = false,
  help,
  helpId: helpIdProp,
  status,
  className,
  children,
  ...rest
}: KapiuaraFieldProps) => {
  const autoId = useId();
  const hasHelp = Boolean(help);
  const { controlId, labelId, helpId } = fieldIds({ htmlFor, autoId, helpId: helpIdProp, hasHelp });
  const ctx = useMemo<KapiuaraFieldContextValue>(
    () => ({
      controlId,
      labelId: label != null ? labelId : undefined,
      helpId,
      required,
      invalid: status === "err"
    }),
    [controlId, labelId, label, helpId, required, status]
  );

  return (
    <FieldContext.Provider value={ctx}>
      <div {...rest} className={fieldClasses(className)}>
        {label != null && (
          <label id={labelId} htmlFor={controlId}>
            {label}
            {required && " *"}
          </label>
        )}
        {children}
        {hasHelp ? (
          <span id={helpId} className={helpClasses(status)} role={status === "err" ? "alert" : undefined}>
            {status === "ok" && <CheckCircle2 size={13} strokeWidth={2.2} />}
            {status === "err" && <AlertTriangle size={13} strokeWidth={2.2} />}
            {help}
          </span>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
};
