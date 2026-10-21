import { useState, type HTMLAttributes, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { CapyButton } from "../inputs/CapyButton";
import { canJumpTo, clampStep, resolveAdvance } from "./wizardLogic";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/CapyLocaleProvider";
import type { CapyLabelsOverride } from "../labelsLogic";

export type CapyWizardStep = {
  title: string;
  desc?: ReactNode | undefined;
  content: ReactNode;
  /** Si devuelve false, "Siguiente"/"Finalizar" NO avanza (validación por paso). */
  validate?: (() => boolean) | undefined;
};

export type CapyWizardOrientation = "horizontal" | "vertical";

export type CapyWizardLabels = { finish: string; cancel: string; back: string; next: string };

export const DEFAULT_WIZARD_LABELS: CapyWizardLabels = {
  finish: "Finalizar",
  cancel: "Cancelar",
  back: "Atrás",
  next: "Siguiente"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor del wizard. */
export type CapyWizardProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Pasos, en orden; cada uno con título, contenido y `validate` opcional. */
  steps: CapyWizardStep[];
  /** Disposición del indicador de pasos. */
  orientation?: CapyWizardOrientation;
  /** Se dispara con el botón del último paso (si su `validate` lo permite). */
  onFinish?: () => void;
  /** Se dispara con el botón del primer paso. */
  onCancel?: () => void;
  /** Contenido del botón final; gana sobre `labels.finish`. Lo mismo `cancelLabel`, `backLabel` y `nextLabel`. */
  finishLabel?: ReactNode;
  /** Contenido del botón de cancelar (primer paso); gana sobre `labels.cancel`. */
  cancelLabel?: ReactNode;
  /** Contenido del botón de volver; gana sobre `labels.back`. */
  backLabel?: ReactNode;
  /** Contenido del botón de avanzar; gana sobre `labels.next`. */
  nextLabel?: ReactNode;
  /** Textos fijos de los botones (clave `wizard`). */
  labels?: CapyLabelsOverride<CapyWizardLabels> | undefined;
  /** Paso actual (controlado). Si se omite, el wizard maneja su propio estado. */
  step?: number;
  /** Paso inicial no controlado. */
  defaultStep?: number;
  /** Se llama en cada cambio de paso (controlado o no). */
  onStepChange?: (step: number) => void;
};

const ICON = { size: 15, strokeWidth: 2.2 } as const;

// Sólo `undefined` cae al label: un `null` explícito sigue sin renderizar nada.
const orLabel = (prop: ReactNode, fallback: string): ReactNode => (prop === undefined ? fallback : prop);

/**
 * Form por pasos, inline (para modal, metelo dentro de un modal). Sólo se retrocede por click
 * en un paso; "Siguiente" respeta `validate()`; el primer paso muestra "Cancelar".
 */
export const CapyWizard = ({
  steps,
  orientation = "horizontal",
  onFinish,
  onCancel,
  finishLabel,
  cancelLabel,
  backLabel,
  nextLabel,
  labels,
  step,
  defaultStep = 0,
  onStepChange,
  className,
  ...rest
}: CapyWizardProps) => {
  const tx = useLabels("wizard", DEFAULT_WIZARD_LABELS, labels);
  const [inner, setInner] = useState(defaultStep);
  const i = clampStep(step ?? inner, steps.length);
  const current = steps[i];
  if (!current) return null;
  const last = i === steps.length - 1;

  const go = (next: number) => {
    const target = clampStep(next, steps.length);
    if (target === i) return;
    if (step === undefined) setInner(target);
    onStepChange?.(target);
  };

  const jump = (idx: number) => {
    if (canJumpTo(idx, i)) go(idx);
  };

  const advance = () => {
    const outcome = resolveAdvance(steps, i);
    if (outcome === "next") go(i + 1);
    else if (outcome === "finish") onFinish?.();
  };

  const nav = (
    <div className="capy-wz__nav">
      <CapyButton onClick={i === 0 ? onCancel : () => go(i - 1)}>
        {i === 0 ? (
          orLabel(cancelLabel, tx.cancel)
        ) : (
          <>
            <ChevronLeft {...ICON} />
            {orLabel(backLabel, tx.back)}
          </>
        )}
      </CapyButton>
      <CapyButton variant="primary" onClick={advance}>
        {last ? (
          orLabel(finishLabel, tx.finish)
        ) : (
          <>
            {orLabel(nextLabel, tx.next)}
            <ChevronRight {...ICON} />
          </>
        )}
      </CapyButton>
    </div>
  );

  const pane = (
    <div className="capy-wz__pane" key={i}>
      {current.content}
    </div>
  );

  if (orientation === "vertical") {
    return (
      <div {...rest} className={joinClasses("capy-wz capy-wz--v", className)}>
        <div className="capy-wz__rail">
          {steps.map((s, idx) => (
            <button
              key={`${idx}-${s.title}`}
              type="button"
              className={`capy-wz__vstep${idx === i ? " is-on" : ""}`}
              aria-current={idx === i ? "step" : undefined}
              onClick={() => jump(idx)}
            >
              <span
                className={`capy-step__dot${idx < i ? " capy-step__dot--done" : ""}${idx === i ? " capy-step__dot--on" : ""}`}
              >
                {idx < i ? <Check size={13} strokeWidth={3} /> : idx + 1}
              </span>
              <span className="capy-wz__vlabel">
                <b>{s.title}</b>
                {s.desc && <span>{s.desc}</span>}
              </span>
            </button>
          ))}
        </div>
        <div className="capy-wz__main">
          {pane}
          {nav}
        </div>
      </div>
    );
  }

  return (
    <div {...rest} className={joinClasses("capy-wz", className)}>
      <div className="capy-wz__steps">
        {steps.map((s, idx) => (
          <button
            key={`${idx}-${s.title}`}
            type="button"
            className={`capy-wz__step${idx === i ? " is-on" : ""}${idx < i ? " is-done" : ""}`}
            aria-current={idx === i ? "step" : undefined}
            onClick={() => jump(idx)}
          >
            <span className="capy-wz__num">{idx < i ? <Check size={16} strokeWidth={3} /> : idx + 1}</span>
            <span className="capy-wz__st">{s.title}</span>
            {s.desc && <span className="capy-wz__ss">{s.desc}</span>}
          </button>
        ))}
      </div>
      {pane}
      {nav}
    </div>
  );
};
