import type { HTMLAttributes, Ref } from "react";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { TYPING_INDICATOR_SLOTS } from "./typingIndicatorSlots";
import { typingText } from "./chatLogic";
import "./chat.css";

/** Textos del indicador de escritura. */
export type KapiTypingIndicatorLabels = {
  /** Una persona escribiendo: `{name}` se reemplaza por el nombre. */
  one: string;
  /** Dos o más: `{count}` se reemplaza por la cantidad. */
  many: string;
  /** Sin nombres. */
  someone: string;
};

export const DEFAULT_TYPING_INDICATOR_LABELS: KapiTypingIndicatorLabels = {
  one: "{name} está escribiendo…",
  many: "{count} personas están escribiendo…",
  someone: "Alguien está escribiendo…"
};

/** Partes de `KapiTypingIndicator` que acepta `classNames` (`root`, `dots`, `dot`, `text`). */
export type KapiTypingIndicatorClassNames = KapiClassNames<"typingIndicator">;

/** Los atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<div>` raíz. */
export type KapiTypingIndicatorProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Quiénes están escribiendo; vacío no dibuja nada. */
  names?: readonly string[] | undefined;
  /** Textos (clave `typingIndicator`). */
  labels?: KapiLabelsOverride<KapiTypingIndicatorLabels> | undefined;
  /** Ref al `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `dots`, `dot`, `text`). Se suman a las propias. */
  classNames?: KapiTypingIndicatorClassNames | undefined;
};

/**
 * Aviso de "está escribiendo…": tres puntos que laten y el texto. El `<div>` es una región `aria-live`
 * educada, así que un lector de pantalla lo anuncia sin mover el foco. Sin `names` no dibuja nada.
 */
export const KapiTypingIndicator = ({
  names,
  labels,
  ref,
  className,
  classNames,
  ...rest
}: KapiTypingIndicatorProps) => {
  const tx = useLabels("typingIndicator", DEFAULT_TYPING_INDICATOR_LABELS, labels);
  const text = typingText(names, tx);
  if (text === null) return null;
  return (
    <div
      aria-live="polite"
      {...rest}
      ref={ref}
      {...slot(TYPING_INDICATOR_SLOTS, "root", classNames, className)}
    >
      <span {...slot(TYPING_INDICATOR_SLOTS, "dots", classNames)} aria-hidden="true">
        <span {...slot(TYPING_INDICATOR_SLOTS, "dot", classNames)} />
        <span {...slot(TYPING_INDICATOR_SLOTS, "dot", classNames)} />
        <span {...slot(TYPING_INDICATOR_SLOTS, "dot", classNames)} />
      </span>
      <span {...slot(TYPING_INDICATOR_SLOTS, "text", classNames)}>{text}</span>
    </div>
  );
};
