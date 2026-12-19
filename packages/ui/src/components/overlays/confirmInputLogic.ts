import type { ReactNode } from "react";

/** Campo de texto dentro de una confirmación ("¿Por qué lo rechaza?"). */
export type KapiConfirmInput = {
  /** Etiqueta del campo. */
  label: ReactNode;
  /** No deja confirmar con el campo vacío (o sólo con espacios). @default false */
  required?: boolean | undefined;
  /** Varias líneas (`<textarea>`). Con una sola línea, Enter confirma. @default false */
  multiline?: boolean | undefined;
  /** Tope de caracteres. */
  maxLength?: number | undefined;
};

/** Acción alternativa de una confirmación, entre Cancelar y Confirmar ("Devolver para corregir"). */
export type KapiConfirmSecondaryAction = {
  /** Texto del botón. */
  label: string;
  /** Recibe el texto del campo `input` (`""` sin campo), con las mismas reglas que `onConfirm`. */
  onClick: (value: string) => unknown;
};

/** El texto que se entrega: sin los espacios de los extremos. */
export const confirmInputValue = (raw: string): string => raw.trim();

/** Si falta completar el campo para poder seguir. */
export const isConfirmInputMissing = (input: KapiConfirmInput | undefined, raw: string): boolean =>
  input?.required === true && confirmInputValue(raw) === "";
