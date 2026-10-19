import type { InputHTMLAttributes, ReactNode, Ref } from "react";

export type CapyCheckControlProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "children"
> & {
  /** Texto al lado del control. Sin `label`, pasá `aria-label`. */
  label?: ReactNode;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

/** Clases del `<label>` `.capy-check`. Pura y exportada para testear. */
export const checkClasses = (className = ""): string => ["capy-check", className].filter(Boolean).join(" ");

/** Base interna de CapyCheckbox y CapyRadio: `<label class="capy-check"><input/>texto</label>`. `className` va a la etiqueta. */
export const createCheckControl = (type: "checkbox" | "radio", displayName: string) => {
  const Control = ({ label, className, ref, ...rest }: CapyCheckControlProps) => {
    return (
      <label className={checkClasses(className)}>
        <input ref={ref} type={type} {...rest} />
        {label}
      </label>
    );
  };
  Control.displayName = displayName;
  return Control;
};
