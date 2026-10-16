import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

export type CapyFieldStatus = "ok" | "err";

export type CapyFieldProps = {
  /** Texto de la etiqueta. */
  label?: ReactNode;
  /** `id` del control que etiqueta (conecta label ↔ input). */
  htmlFor?: string;
  /** Agrega el asterisco de obligatorio a la etiqueta. */
  required?: boolean;
  /** Texto de ayuda / error bajo el control. */
  help?: ReactNode;
  /** `id` del texto de ayuda (para `aria-describedby` del control). */
  helpId?: string;
  /** Estado de validación: pinta la ayuda y le pone ícono. */
  status?: CapyFieldStatus;
  className?: string;
  children: ReactNode;
};

/** Clases del contenedor. Pura y exportada para testear. */
export const fieldClasses = (className = ""): string => ["capy-field", className].filter(Boolean).join(" ");

/** Clases del texto de ayuda según el estado. */
export const helpClasses = (status?: CapyFieldStatus): string =>
  ["capy-help", status && `capy-help--${status}`].filter(Boolean).join(" ");

/** Wrapper de formulario: label + control + ayuda (con ícono si hay estado). */
export const CapyField = ({
  label,
  htmlFor,
  required = false,
  help,
  helpId,
  status,
  className,
  children
}: CapyFieldProps) => (
  <div className={fieldClasses(className)}>
    {label != null && (
      <label htmlFor={htmlFor}>
        {label}
        {required && " *"}
      </label>
    )}
    {children}
    {help ? (
      <span id={helpId} className={helpClasses(status)} role={status === "err" ? "alert" : undefined}>
        {status === "ok" && <CheckCircle2 size={13} strokeWidth={2.2} />}
        {status === "err" && <AlertTriangle size={13} strokeWidth={2.2} />}
        {help}
      </span>
    ) : null}
  </div>
);

export default CapyField;
