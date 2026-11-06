import type { HTMLAttributes, Ref } from "react";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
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

/** Los atributos nativos (`className`, `style`, `id`, `data-*`…) van al `<div>` raíz. */
export type KapiTypingIndicatorProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Quiénes están escribiendo; vacío no dibuja nada. */
  names?: readonly string[] | undefined;
  /** Textos (clave `typingIndicator`). */
  labels?: KapiLabelsOverride<KapiTypingIndicatorLabels> | undefined;
  /** Ref al `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Aviso de "está escribiendo…": tres puntos que laten y el texto. El `<div>` es una región `aria-live`
 * educada, así que un lector de pantalla lo anuncia sin mover el foco. Sin `names` no dibuja nada.
 */
export const KapiTypingIndicator = ({ names, labels, ref, className, ...rest }: KapiTypingIndicatorProps) => {
  const tx = useLabels("typingIndicator", DEFAULT_TYPING_INDICATOR_LABELS, labels);
  const text = typingText(names, tx);
  if (text === null) return null;
  return (
    <div aria-live="polite" {...rest} ref={ref} className={joinClasses("kapi-typing", className)}>
      <span className="kapi-typing__dots" aria-hidden="true">
        <span className="kapi-typing__dot" />
        <span className="kapi-typing__dot" />
        <span className="kapi-typing__dot" />
      </span>
      <span className="kapi-typing__text">{text}</span>
    </div>
  );
};
