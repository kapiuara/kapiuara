import { useId, type FieldsetHTMLAttributes, type ReactNode, type Ref } from "react";
import { joinClasses } from "../rootProps";
import { slot } from "../slotsLogic";
import type { KapiSize } from "../scaleLogic";
import { fieldLabelSizeClass, joinIds, resolveFieldMessage, type KapiFieldHelpPosition } from "./fieldLogic";
import { FIELD_SLOTS } from "./fieldSlots";
import { present } from "./inputLogic";
import { fieldMessages } from "./KapiField";
import "./KapiFieldset.css";

/** Atributos nativos (`disabled`, `name`, `aria-*`, `data-*`…) van al `<fieldset>`. */
export type KapiFieldsetProps = FieldsetHTMLAttributes<HTMLFieldSetElement> & {
  /** Ref al `<fieldset>`. */
  ref?: Ref<HTMLFieldSetElement> | undefined;
  /**
   * Nombre del grupo (`<legend>`), con el peso de un rótulo de campo. Sin `legend` el grupo no se
   * nombra: si agrupa preguntas, nombralo con `legend` o `aria-label`.
   */
  legend?: ReactNode;
  /** Agrega el asterisco de obligatorio a la leyenda (decorativo: cada control avisa por su cuenta). */
  required?: boolean | undefined;
  /** Texto de ayuda del grupo, atado a él por `aria-describedby`. */
  help?: ReactNode | undefined;
  /**
   * Dónde va la ayuda: `below` bajo los controles, `above` entre la leyenda y los controles. El
   * mensaje de `error` queda siempre abajo.
   * @default "below"
   */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /**
   * Tamaño de la leyenda, en la escala compartida (`xs` … `xl`). Con ella escalan juntos su letra,
   * el espacio hasta los controles y la letra de la ayuda. `lg` y `xl` son para el título de una
   * pregunta en una encuesta.
   * @default "md"
   */
  labelSize?: KapiSize | undefined;
  /**
   * El motivo por el que el grupo está mal. Reemplaza a `help` como mensaje (la ayuda se sigue
   * dibujando, en gris) y marca el grupo inválido: rojo, con ícono y `role="alert"`. Un error que
   * React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid`.
   */
  error?: ReactNode | undefined;
  /** Marca el grupo inválido (`aria-invalid`) y pinta la ayuda como error. */
  invalid?: boolean | undefined;
  /**
   * Con `false` el mensaje de error no lleva `role="alert"` ni región viva: sigue atado al grupo por
   * `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
};

/**
 * Un `<fieldset>` sin aspecto propio: sin borde, relleno ni margen, y sin el ancho mínimo que el
 * navegador le pone a su contenido. Agrupa controles para nombrarlos juntos (`legend`) o para
 * apagarlos de una vez con `disabled`: un `fieldset disabled` deshabilita todos los controles
 * nativos de adentro sin tocar cada formulario. Con `required`, `help` y `error` se comporta como un
 * `KapiField` de grupo: asterisco en la leyenda, ayuda y error atados al grupo.
 *
 * ```tsx
 * <KapiFieldset disabled={soloLectura}>{formulario}</KapiFieldset>
 * ```
 */
export function KapiFieldset({
  legend,
  required = false,
  help,
  helpPosition,
  labelSize,
  error,
  invalid,
  errorAnnounce,
  className,
  children,
  ref,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: KapiFieldsetProps) {
  const baseId = useId();
  const { message, description, status } = resolveFieldMessage(error, help, invalid, undefined);
  const helpId = present(message) ? `${baseId}-help` : undefined;
  const descriptionId = present(description) ? `${baseId}-desc` : undefined;
  const { above, below } = fieldMessages({
    message,
    description,
    status,
    helpId,
    descriptionId,
    hasError: present(error),
    helpPosition,
    errorAnnounce
  });
  return (
    <fieldset
      {...rest}
      ref={ref}
      className={joinClasses(
        "kapi-fieldset",
        (helpId ?? descriptionId) !== undefined && "kapi-fieldset--help",
        fieldLabelSizeClass("kapi-fieldset", labelSize),
        className
      )}
      aria-describedby={joinIds(describedBy, descriptionId, helpId)}
      aria-invalid={ariaInvalid ?? (status === "err" ? true : undefined)}
    >
      {legend != null && (
        <legend className="kapi-fieldset__legend">
          {legend}
          {/* Decoration, as in `KapiField`: the controls inside announce their own `required`. */}
          {required && (
            <span {...slot(FIELD_SLOTS, "required")} aria-hidden="true">
              {"*"}
            </span>
          )}
        </legend>
      )}
      {above}
      {children}
      {below}
    </fieldset>
  );
}
