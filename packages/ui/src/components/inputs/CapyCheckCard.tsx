import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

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
};

/** Clases de la tarjeta. Pura y exportada para testear. */
export const checkCardClasses = (checked: boolean, className = ""): string =>
  ["capy-checkcard", checked && "capy-checkcard--on", className].filter(Boolean).join(" ");

/** Selección tipo caja (`.capy-checkcard`): checkbox dentro de una tarjeta clickeable. Controlado. */
export const CapyCheckCard = forwardRef<HTMLInputElement, CapyCheckCardProps>(function CapyCheckCard(
  { label, description, checked, className, ...rest },
  ref
) {
  return (
    <label className={checkCardClasses(checked, className)}>
      <input ref={ref} type="checkbox" checked={checked} {...rest} />
      <div>
        <div className="capy-checkcard__t">{label}</div>
        {description != null && <div className="capy-checkcard__s">{description}</div>}
      </div>
    </label>
  );
});

export default CapyCheckCard;
