import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { CHECK_SLOTS } from "./checkSlots";

/** Partes de un control de marcar que acepta `classNames` (sólo la forma con `help`). */
export type KapiCheckClassNames = KapiClassNames<"check">;
import { useKapiField } from "./KapiField";
import { nativeFieldProps } from "./fieldLogic";
import "./checkControl.css";

export type KapiCheckControlProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "children"
> & {
  /** Texto al lado del control. Sin `label`, pasa `aria-label`. */
  label?: ReactNode;
  /**
   * Una línea que explica qué hace marcar esto. Patrón corriente de los formularios de permisos:
   * casilla, etiqueta corta y la aclaración debajo. Se ata al control con `aria-describedby`, así
   * que un lector de pantalla la lee junto con la etiqueta y no como un texto suelto aparte.
   */
  help?: ReactNode;
  /** Clases por parte de la forma con descripción: `classNames={{ help: "mi-ayuda" }}`. */
  classNames?: KapiCheckClassNames | undefined;
  /** Marca el control como inválido (`aria-invalid`). Sin la prop, lo toma del `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /** Ref al `<input>`. */
  ref?: Ref<HTMLInputElement> | undefined;
};

/** Clases del `<label>` `.kapi-check`. Pura y exportada para testear. */
export const checkClasses = (className = "", hasHelp = false): string =>
  ["kapi-check", hasHelp && "kapi-check--desc", className].filter(Boolean).join(" ");

/**
 * Base interna de KapiCheckbox y KapiRadio: `<label class="kapi-check"><input/>texto</label>`. `className` va a la etiqueta.
 * Dentro de un `KapiField` toma ayuda (`aria-describedby`), `aria-invalid` y `aria-required`; el checkbox también el id
 * (lo nombra el label del campo). El radio no: los de un grupo comparten el campo y se nombran con su `label`.
 */
export const createCheckControl = (type: "checkbox" | "radio", displayName: string) => {
  const Control = ({
    label,
    help,
    classNames,
    className,
    ref,
    invalid,
    id,
    required,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    "aria-required": ariaRequired,
    ...rest
  }: KapiCheckControlProps) => {
    const helpId = useId();
    const labelId = useId();
    const hasHelp = help != null;
    const a11y = nativeFieldProps(useKapiField(), {
      id,
      describedBy: [describedBy, hasHelp ? helpId : undefined].filter(Boolean).join(" ") || undefined,
      invalid,
      required,
      ariaInvalid,
      ariaRequired,
      takeId: type !== "radio"
    });
    /*
     * Con ayuda, el `<label>` envuelve etiqueta Y ayuda, así que el nombre accesible saldría
     * «Superadmin Control total.» — y como `aria-describedby` apunta a la ayuda, el lector la diría
     * DOS veces, una como nombre y otra como descripción. Nombrar la etiqueta a mano corta eso: el
     * nombre es lo que NOMBRA al control y la ayuda es lo que lo explica. Sin ayuda no se escribe:
     * el `<label>` ya nombra bien y un atributo de más es ruido.
     */
    const nombre = hasHelp ? { "aria-labelledby": labelId } : {};
    return (
      <label className={checkClasses(className, hasHelp)}>
        <input ref={ref} type={type} {...rest} {...a11y} {...nombre} required={required} />
        {hasHelp ? (
          <span {...slot(CHECK_SLOTS, "text", classNames)}>
            <span id={labelId}>{label}</span>
            <span {...slot(CHECK_SLOTS, "help", classNames)} id={helpId}>
              {help}
            </span>
          </span>
        ) : (
          label
        )}
      </label>
    );
  };
  Control.displayName = displayName;
  return Control;
};
