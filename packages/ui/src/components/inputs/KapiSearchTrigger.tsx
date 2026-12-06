import type { ButtonHTMLAttributes, Ref } from "react";
import { Search } from "lucide-react";
import { joinClasses } from "../rootProps";
import "./KapiSearchTrigger.css";

/** Atributos nativos (`onClick`, `aria-*`, `data-*`…) van al `<button>`. */
export type KapiSearchTriggerProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Ref al `<button>`. */
  ref?: Ref<HTMLButtonElement> | undefined;
  /**
   * El texto del disparador («Buscar en la wiki»). Es también su nombre accesible, y sale del texto
   * visible (sin `aria-label`), así el nombre siempre contiene lo que se ve; en el celular el texto
   * queda sólo para lectores de pantalla.
   */
  label: string;
  /**
   * El atajo que abre la búsqueda, como se lee («Ctrl K»): se dibuja con `.kapi-kbd`. Para que lo
   * anuncie el lector de pantalla, pasá también `aria-keyshortcuts="Control+K"`.
   */
  shortcut?: string | undefined;
};

/**
 * El disparador de una búsqueda que se abre aparte (`KapiCommandPalette`, un diálogo): un botón con
 * aspecto de campo, la lupa, el texto y el atajo. No es un `<input>`: no invita a escribir donde no
 * se puede. En el celular (menos de 48rem) queda sólo la lupa, con el mismo nombre accesible.
 *
 * ```tsx
 * <KapiSearchTrigger label="Buscar en la wiki" shortcut="Ctrl K" aria-keyshortcuts="Control+K" onClick={abrir} />
 * ```
 */
export function KapiSearchTrigger({
  label,
  shortcut,
  type = "button",
  className,
  ref,
  ...rest
}: KapiSearchTriggerProps) {
  return (
    <button {...rest} ref={ref} type={type} className={joinClasses("kapi-searchtrigger", className)}>
      <Search size={16} aria-hidden="true" />
      <span className="kapi-searchtrigger__label">{label}</span>
      {shortcut !== undefined && (
        <kbd className="kapi-kbd kapi-searchtrigger__kbd" aria-hidden="true">
          {shortcut}
        </kbd>
      )}
    </button>
  );
}
