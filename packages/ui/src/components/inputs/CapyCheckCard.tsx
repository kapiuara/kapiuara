import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { useCapyField } from "./CapyField";
import { nativeFieldProps } from "./fieldLogic";
import "./inputsExtra.css";

export type CapyCheckCardType = "checkbox" | "radio";

export type CapyCheckCardProps = Omit<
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
  type?: CapyCheckCardType | undefined;
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `CapyField` (`status="err"`). */
  invalid?: boolean | undefined;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

/** Clases de la tarjeta. Pura y exportada para testear. */
export const checkCardClasses = (
  checked: boolean,
  className = "",
  type: CapyCheckCardType = "checkbox"
): string =>
  ["capy-checkcard", type === "radio" && "capy-checkcard--radio", checked && "capy-checkcard--on", className]
    .filter(Boolean)
    .join(" ");

/**
 * Selección tipo caja (`.capy-checkcard`): checkbox o radio dentro de una tarjeta clickeable. Controlado.
 * Dentro de un `CapyField` toma ayuda (`aria-describedby`), `aria-invalid` y `aria-required`, pero no el id:
 * cada tarjeta se nombra con su propio título y detalle (un grupo comparte el campo).
 */
export const CapyCheckCard = ({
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
}: CapyCheckCardProps) => {
  const a11y = nativeFieldProps(useCapyField(), {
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
        <div className="capy-checkcard__t">{label}</div>
        {description != null && <div className="capy-checkcard__s">{description}</div>}
      </div>
    </label>
  );
};
