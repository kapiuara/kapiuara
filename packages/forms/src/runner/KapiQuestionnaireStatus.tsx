import type { ReactNode, Ref } from "react";
import { KapiEmpty, withLabels } from "@kapiuara/ui";
import type { KapiEmptyTitleElement, KapiLabelsOverride } from "@kapiuara/ui";
import { DEFAULT_QUESTIONNAIRE_LABELS, type KapiQuestionnaireLabels } from "./labels";

/** Los estados en los que un cuestionario no se responde. */
export type KapiQuestionnaireStatusValue =
  "submitted" | "closed" | "not_open" | "already_answered" | "not_found" | "expired";

/** Todos los estados terminales, para recorrerlos. */
export const KAPI_QUESTIONNAIRE_STATUSES: readonly KapiQuestionnaireStatusValue[] = [
  "submitted",
  "closed",
  "not_open",
  "already_answered",
  "not_found",
  "expired"
];

export type KapiQuestionnaireStatusProps = {
  /** Qué pasó con el cuestionario. */
  status: KapiQuestionnaireStatusValue;
  /** Una salida: un botón o un enlace («Volver al inicio»). */
  action?: ReactNode;
  /** Un ícono o una ilustración sobre el título. */
  icon?: ReactNode;
  /**
   * El elemento del título, para que entre en el esquema de la página.
   * @default "h2"
   */
  titleAs?: KapiEmptyTitleElement | undefined;
  /** Textos propios: `statusSubmittedTitle`, `statusSubmittedDescription` y los de cada estado. */
  labels?: KapiLabelsOverride<KapiQuestionnaireLabels> | undefined;
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clase del `<div>` raíz. */
  className?: string | undefined;
  /** `id` del `<div>` raíz. */
  id?: string | undefined;
};

const statusTexts = (
  status: KapiQuestionnaireStatusValue,
  tx: KapiQuestionnaireLabels
): { title: string; description: string } => {
  switch (status) {
    case "submitted":
      return { title: tx.statusSubmittedTitle, description: tx.statusSubmittedDescription };
    case "closed":
      return { title: tx.statusClosedTitle, description: tx.statusClosedDescription };
    case "not_open":
      return { title: tx.statusNotOpenTitle, description: tx.statusNotOpenDescription };
    case "already_answered":
      return { title: tx.statusAlreadyAnsweredTitle, description: tx.statusAlreadyAnsweredDescription };
    case "not_found":
      return { title: tx.statusNotFoundTitle, description: tx.statusNotFoundDescription };
    case "expired":
      return { title: tx.statusExpiredTitle, description: tx.statusExpiredDescription };
  }
};

/**
 * Un estado terminal de un cuestionario: ya se envió, cerró, todavía no abrió, ya se respondió, no
 * existe o el enlace venció. Es un `KapiEmpty` con los textos de cada caso.
 */
export const KapiQuestionnaireStatus = ({
  status,
  action,
  icon,
  titleAs = "h2",
  labels,
  ref,
  className,
  id
}: KapiQuestionnaireStatusProps) => {
  const tx = withLabels(DEFAULT_QUESTIONNAIRE_LABELS, labels);
  const { title, description } = statusTexts(status, tx);
  return (
    <KapiEmpty
      ref={ref}
      className={className}
      id={id}
      icon={icon}
      title={title}
      titleAs={titleAs}
      description={description}
      action={action}
    />
  );
};
