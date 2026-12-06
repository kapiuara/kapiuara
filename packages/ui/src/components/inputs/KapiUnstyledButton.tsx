import type { ButtonHTMLAttributes, Ref } from "react";
import { joinClasses } from "../rootProps";
import "./KapiUnstyledButton.css";

/** Atributos nativos (`onClick`, `aria-*`, `role`, `data-*`…) van al `<button>`. */
export type KapiUnstyledButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Ocupa todo el ancho de su contenedor (un ítem de una lista para elegir). @default false */
  fullWidth?: boolean | undefined;
  /** Ref al `<button>` nativo. */
  ref?: Ref<HTMLButtonElement> | undefined;
};

/**
 * Un `<button>` sin aspecto propio: sin fondo, borde ni relleno, con la letra, el color y la
 * alineación de donde está. Es la parte accionable de algo que se dibuja con otros componentes
 * adentro (un ítem de una lista maestro-detalle, una tarjeta entera que abre algo). `type="button"`
 * por defecto, y el anillo de foco es el del sistema.
 *
 * ```tsx
 * <KapiUnstyledButton fullWidth aria-current={activa} onClick={() => elegir(n.id)}>
 *   <KapiText weight="semibold">{n.titulo}</KapiText>
 * </KapiUnstyledButton>
 * ```
 */
export function KapiUnstyledButton({
  fullWidth = false,
  type = "button",
  className,
  ref,
  ...rest
}: KapiUnstyledButtonProps) {
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={joinClasses("kapi-unstyled-btn", fullWidth && "kapi-unstyled-btn--full", className)}
    />
  );
}
