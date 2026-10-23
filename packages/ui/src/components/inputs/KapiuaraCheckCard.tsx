import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { useKapiuaraField } from "./KapiuaraField";
import { nativeFieldProps } from "./fieldLogic";
import "./inputsExtra.css";

export type KapiuaraCheckCardType = "checkbox" | "radio";

export type KapiuaraCheckCardProps = Omit<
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
  type?: KapiuaraCheckCardType | undefined;
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `KapiuaraField` (`status="err"`). */
  invalid?: boolean | undefined;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

/** Clases de la tarjeta. Pura y exportada para testear. */
export const checkCardClasses = (
  checked: boolean,
  className = "",
  type: KapiuaraCheckCardType = "checkbox"
): string =>
  [
    "kapiuara-checkcard",
    type === "radio" && "kapiuara-checkcard--radio",
    checked && "kapiuara-checkcard--on",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Selección tipo caja (`.kapiuara-checkcard`): checkbox o radio dentro de una tarjeta clickeable. Controlado.
 * Dentro de un `KapiuaraField` toma ayuda (`aria-describedby`), `aria-invalid` y `aria-required`, pero no el id:
 * cada tarjeta se nombra con su propio título y detalle (un grupo comparte el campo).
 */
export const KapiuaraCheckCard = ({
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
}: KapiuaraCheckCardProps) => {
  const a11y = nativeFieldProps(useKapiuaraField(), {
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
        <div className="kapiuara-checkcard__t">{label}</div>
        {description != null && <div className="kapiuara-checkcard__s">{description}</div>}
      </div>
    </label>
  );
};
