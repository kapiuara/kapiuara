import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { useKapiField } from "./KapiField";
import { nativeFieldProps } from "./fieldLogic";
import "./inputsExtra.css";

export type KapiCheckCardType = "checkbox" | "radio";

export type KapiCheckCardProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "children" | "title"
> & {
  /** Título de la tarjeta. */
  label: ReactNode;
  /** Subtítulo / detalle. */
  description?: ReactNode;
  /** Estado marcado. Controla también el resaltado de la tarjeta, por eso es obligatorio. */
  checked: boolean;
  /**
   * `checkbox` (por defecto) alterna; `radio` elige una de varias: las tarjetas con el mismo `name`
   * forman un grupo nativo (flechas, un solo tab stop) y cada una lleva su `value`.
   */
  type?: KapiCheckCardType | undefined;
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement> | undefined;
};

/** Clases de la tarjeta. Pura y exportada para testear. */
export const checkCardClasses = (
  checked: boolean,
  className = "",
  type: KapiCheckCardType = "checkbox"
): string =>
  ["kapi-checkcard", type === "radio" && "kapi-checkcard--radio", checked && "kapi-checkcard--on", className]
    .filter(Boolean)
    .join(" ");

/**
 * Selección tipo caja (`.kapi-checkcard`): checkbox o radio dentro de una tarjeta clickeable. Controlado.
 * Dentro de un `KapiField` toma ayuda (`aria-describedby`), `aria-invalid` y `aria-required`, pero no el id:
 * cada tarjeta se nombra con su propio título y detalle (un grupo comparte el campo).
 */
export const KapiCheckCard = ({
  label,
  description,
  checked,
  type = "checkbox",
  invalid,
  className,
  ref,
  id,
  required,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ...rest
}: KapiCheckCardProps) => {
  const a11y = nativeFieldProps(useKapiField(), {
    id,
    describedBy,
    invalid,
    required,
    ariaInvalid,
    ariaRequired,
    takeId: false
  });
  return (
    <label className={checkCardClasses(checked, className, type)}>
      <input ref={ref} type={type} checked={checked} {...rest} {...a11y} required={required} />
      <div>
        <div className="kapi-checkcard__t">{label}</div>
        {description != null && <div className="kapi-checkcard__s">{description}</div>}
      </div>
    </label>
  );
};
