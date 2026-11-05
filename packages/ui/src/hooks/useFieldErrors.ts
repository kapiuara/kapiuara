import { useCallback, useState, type FocusEvent, type ReactNode } from "react";
import {
  blurLeavesField,
  fieldErrorProps,
  hasFieldErrors,
  touchField,
  visibleFieldError,
  type KapiFieldErrors,
  type KapiTouchedFields
} from "./fieldErrorsLogic";

/** Props de validación que `fieldProps` reparte sobre un control Kapi o un `KapiField`. */
export type UseFieldErrorsFieldProps = {
  /** `true` con el error a la vista. */
  invalid: boolean;
  /** El error a la vista, o la ayuda propia que se pasó a `fieldProps`. */
  help: ReactNode | undefined;
  /** Marca el campo tocado cuando el foco sale de él. */
  onBlur: (event: FocusEvent<Element>) => void;
};

export type UseFieldErrorsResult<Name extends string = string> = {
  /** El error del campo si ya se tocó o se intentó enviar; si no, `undefined`. */
  errorFor: (name: Name) => ReactNode | undefined;
  /**
   * `invalid`, `help` (el error o `help`) y `onBlur` para esparcir en el control (`<KapiInput label …>`,
   * `<KapiSelect label …>`) o en el `KapiField` que lo envuelve. Si el control necesita su propio
   * `onBlur`, llama a `touch(name)` desde ahí.
   */
  fieldProps: (name: Name, help?: ReactNode) => UseFieldErrorsFieldProps;
  /** Marca el campo tocado a mano. */
  touch: (name: Name) => void;
  /** El campo ya perdió el foco al menos una vez. */
  isTouched: (name: Name) => boolean;
  /** Se intentó enviar (desde el último `reset`). */
  submitted: boolean;
  /** Algún campo tiene error, se vea o no. */
  hasErrors: boolean;
  /** Marca el intento de envío (muestra todos los errores) y devuelve `true` si no hay ninguno. */
  submit: () => boolean;
  /** Vuelve a cero: sin campos tocados ni intento de envío (al cerrar o vaciar el formulario). */
  reset: () => void;
};

/**
 * Errores de formulario que no gritan antes de tiempo: cada error se muestra recién cuando su campo
 * perdió el foco o cuando se intentó enviar. La validación sigue siendo del consumidor: `errors` se
 * calcula en cada render (`{ convenio: !convenio && "Elige el convenio" }`).
 */
export const useFieldErrors = <Name extends string>(
  errors: KapiFieldErrors<Name>
): UseFieldErrorsResult<Name> => {
  const [touched, setTouched] = useState<KapiTouchedFields<Name>>({});
  const [submitted, setSubmitted] = useState(false);

  const touch = useCallback((name: Name) => setTouched((prev) => touchField(prev, name)), []);
  const isTouched = (name: Name) => touched[name] === true;
  const errorFor = (name: Name) => visibleFieldError(errors[name], { touched: isTouched(name), submitted });
  const hasErrors = hasFieldErrors(errors);

  return {
    errorFor,
    fieldProps: (name, help) => ({
      ...fieldErrorProps(errorFor(name), help),
      onBlur: (event) => {
        if (blurLeavesField(event.currentTarget, event.relatedTarget)) touch(name);
      }
    }),
    touch,
    isTouched,
    submitted,
    hasErrors,
    submit: () => {
      setSubmitted(true);
      return !hasErrors;
    },
    reset: () => {
      setTouched({});
      setSubmitted(false);
    }
  };
};
