import "./KapiuaraSteps.css";
import type { OlHTMLAttributes, ReactNode, Ref } from "react";
import { Check, X } from "lucide-react";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";
import {
  resolveSteps,
  stepsClasses,
  type KapiuaraStepStatus,
  type KapiuaraStepsOrientation,
  type KapiuaraStepsSize
} from "./stepsLogic";

export type { KapiuaraStepStatus, KapiuaraStepsOrientation, KapiuaraStepsSize } from "./stepsLogic";

/** Paso de `KapiuaraSteps`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiuaraStep<Id extends string = string> = {
  /** Id único del paso (el que se compara con `current`). */
  id: Id;
  /** Nombre visible del paso. */
  label: ReactNode;
  /** Texto secundario bajo el label (responsable, fecha…). */
  description?: ReactNode | undefined;
  /** Estado explícito; gana sobre el derivado de `current`. */
  status?: KapiuaraStepStatus | undefined;
};

/** Texto oculto que anuncia el estado de cada paso a lectores de pantalla. */
export type KapiuaraStepsLabels = Record<KapiuaraStepStatus, string>;

export const DEFAULT_STEPS_LABELS: KapiuaraStepsLabels = {
  complete: "Completado",
  current: "En curso",
  upcoming: "Pendiente",
  error: "Con error"
};

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `<ol>`. `Id` se infiere de `steps`,
 * sin escribir el argumento de tipo.
 */
export type KapiuaraStepsProps<Id extends string = string> = Omit<
  OlHTMLAttributes<HTMLOListElement>,
  "children"
> & {
  /** Pasos del circuito, en orden. */
  steps: KapiuaraStep<Id>[];
  /** Id del paso actual: los anteriores quedan completos y los siguientes pendientes (salvo `status` explícito). */
  current?: NoInfer<Id> | undefined;
  /** Disposición: columna (default) o fila que se acomoda en varias líneas si no entra. */
  orientation?: KapiuaraStepsOrientation | undefined;
  /** Tamaño del marcador y del texto. */
  size?: KapiuaraStepsSize | undefined;
  /** Textos de estado para lectores de pantalla (clave `steps`). */
  labels?: KapiuaraLabelsOverride<KapiuaraStepsLabels> | undefined;
  /** Ref al `<ol>`. */
  ref?: Ref<HTMLOListElement> | undefined;
};

const ICON = { size: 14, strokeWidth: 3, "aria-hidden": true } as const;

/**
 * Pasos de un circuito, de solo lectura (p. ej. los estados de un trámite). No navega: para un
 * formulario por pasos usar `KapiuaraWizard`. Es un `<ol>` con `aria-current="step"` en el paso actual y
 * el estado de cada paso como texto oculto.
 */
export function KapiuaraSteps<Id extends string = string>({
  steps,
  current,
  orientation = "vertical",
  size = "md",
  labels,
  className,
  ref,
  ...rest
}: KapiuaraStepsProps<Id>) {
  const tx = useLabels("steps", DEFAULT_STEPS_LABELS, labels);
  const { statuses, currentIndex } = resolveSteps(steps, current);

  return (
    <ol {...rest} ref={ref} className={joinClasses(stepsClasses(orientation, size), className)}>
      {steps.map((step, i) => {
        const status = statuses[i] ?? "upcoming";
        return (
          <li
            key={step.id}
            className={`kapiuara-steps__item is-${status}`}
            aria-current={i === currentIndex ? "step" : undefined}
          >
            <span className="kapiuara-steps__head">
              <span className="kapiuara-steps__marker" aria-hidden="true">
                {status === "complete" ? <Check {...ICON} /> : status === "error" ? <X {...ICON} /> : i + 1}
              </span>
            </span>
            <span className="kapiuara-steps__body">
              <span className="kapiuara-steps__label">{step.label}</span>
              <span className="kapiuara-steps__sr"> ({tx[status]})</span>
              {step.description != null && <span className="kapiuara-steps__desc">{step.description}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
