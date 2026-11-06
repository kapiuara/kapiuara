import "./KapiSteps.css";
import type { OlHTMLAttributes, ReactNode, Ref } from "react";
import { Check, X } from "lucide-react";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import {
  resolveSteps,
  stepsClasses,
  type KapiStepStatus,
  type KapiStepsOrientation,
  type KapiStepsSize
} from "./stepsLogic";

export type { KapiStepStatus, KapiStepsOrientation, KapiStepsSize } from "./stepsLogic";

/** Paso de `KapiSteps`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiStep<Id extends string = string> = {
  /** Id único del paso (el que se compara con `current`). */
  id: Id;
  /** Nombre visible del paso. */
  label: ReactNode;
  /** Texto secundario bajo el label (responsable, fecha…). */
  description?: ReactNode | undefined;
  /** Estado explícito; gana sobre el derivado de `current`. */
  status?: KapiStepStatus | undefined;
};

/** Texto oculto que anuncia el estado de cada paso a lectores de pantalla. */
export type KapiStepsLabels = Record<KapiStepStatus, string>;

export const DEFAULT_STEPS_LABELS: KapiStepsLabels = {
  complete: "Completado",
  current: "En curso",
  upcoming: "Pendiente",
  error: "Con error"
};

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `<ol>`. `Id` se infiere de `steps`,
 * sin escribir el argumento de tipo.
 */
export type KapiStepsProps<Id extends string = string> = Omit<
  OlHTMLAttributes<HTMLOListElement>,
  "children"
> & {
  /** Pasos del circuito, en orden. */
  steps: readonly KapiStep<Id>[];
  /** Id del paso actual: los anteriores quedan completos y los siguientes pendientes (salvo `status` explícito). */
  current?: NoInfer<Id> | undefined;
  /** Disposición: columna (default) o fila que se acomoda en varias líneas si no entra. */
  orientation?: KapiStepsOrientation | undefined;
  /** Tamaño del marcador y del texto. */
  size?: KapiStepsSize | undefined;
  /** Textos de estado para lectores de pantalla (clave `steps`). */
  labels?: KapiLabelsOverride<KapiStepsLabels> | undefined;
  /** Ref al `<ol>`. */
  ref?: Ref<HTMLOListElement> | undefined;
};

const ICON = { size: 14, strokeWidth: 3, "aria-hidden": true } as const;

/**
 * Pasos de un circuito, de solo lectura (p. ej. los estados de un trámite). No navega: para un
 * formulario por pasos usar `KapiWizard`. Es un `<ol>` con `aria-current="step"` en el paso actual y
 * el estado de cada paso como texto oculto.
 */
export function KapiSteps<Id extends string = string>({
  steps,
  current,
  orientation = "vertical",
  size = "md",
  labels,
  className,
  ref,
  ...rest
}: KapiStepsProps<Id>) {
  const tx = useLabels("steps", DEFAULT_STEPS_LABELS, labels);
  const { statuses, currentIndex } = resolveSteps(steps, current);

  return (
    <ol {...rest} ref={ref} className={joinClasses(stepsClasses(orientation, size), className)}>
      {steps.map((step, i) => {
        const status = statuses[i] ?? "upcoming";
        return (
          <li
            key={step.id}
            className={`kapi-steps__item is-${status}`}
            aria-current={i === currentIndex ? "step" : undefined}
          >
            <span className="kapi-steps__head">
              <span className="kapi-steps__marker" aria-hidden="true">
                {status === "complete" ? <Check {...ICON} /> : status === "error" ? <X {...ICON} /> : i + 1}
              </span>
            </span>
            <span className="kapi-steps__body">
              <span className="kapi-steps__label">{step.label}</span>
              <span className="kapi-steps__sr"> ({tx[status]})</span>
              {step.description != null && <span className="kapi-steps__desc">{step.description}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
