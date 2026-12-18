import { useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from "react";
import "./KapiWizard.css";
import type { KapiCloseReason } from "../closeReason";
import { useControllableState } from "../../hooks/useControllableState";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { KapiButton } from "../inputs/KapiButton";
import {
  canJumpTo,
  clampStep,
  isThenable,
  resolveAdvance,
  wizardProgress,
  wizardStepCount
} from "./wizardLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { WIZARD_SLOTS } from "./wizardSlots";
import type { KapiClassNames } from "../slotCatalog";

export type KapiWizardStep = {
  title: string;
  desc?: ReactNode | undefined;
  content: ReactNode;
  /**
   * Si devuelve `false`, "Siguiente"/"Finalizar" NO avanza. Puede devolver una promesa: mientras
   * resuelve, el wizard marca los botones como ocupados y no deja volver a apretar. Cada paso
   * decide por su cuenta, así que un wizard puede mezclar pasos sincrónicos con otros que
   * consultan al servidor. Una promesa rechazada se trata como `false`: no avanza.
   */
  validate?: (() => boolean | Promise<boolean>) | undefined;
  /** Esconde «Atrás» en este paso (p. ej. después de un paso que ya guardó y no se deshace). */
  hideBack?: boolean | undefined;
  /**
   * Deshabilita «Siguiente»/«Finalizar» en este paso mientras sea `true` (p. ej. hasta que el
   * formulario del paso esté completo). A diferencia de `validate`, el botón se ve apagado.
   */
  nextDisabled?: boolean | undefined;
};

export type KapiWizardOrientation = "horizontal" | "vertical";

/**
 * Forma de la barra de botones cuando el wizard es `sticky`: `bar` es la franja de siempre (alineada
 * con el contenido, pensada para ir dentro de una card) y `floating` una card flotante.
 */
export type KapiWizardNavVariant = "bar" | "floating";

export type KapiWizardLabels = {
  finish: string;
  cancel: string;
  back: string;
  next: string;
  /** Reemplaza al texto de avanzar mientras un `validate` asíncrono está resolviendo. */
  validating: string;
  /**
   * Cabecera compacta de un contenedor angosto, antes del título del paso: `{current}` = paso actual
   * (desde 1), `{total}` = cantidad de pasos.
   */
  stepOf: string;
};

export const DEFAULT_WIZARD_LABELS: KapiWizardLabels = {
  finish: "Finalizar",
  cancel: "Cancelar",
  back: "Atrás",
  next: "Siguiente",
  validating: "Validando…",
  stepOf: "Paso {current} de {total}"
};

/** Partes de `KapiWizard` que acepta `classNames`. */
export type KapiWizardClassNames = KapiClassNames<"wizard">;

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor del wizard. */
export type KapiWizardProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Clases por parte: `classNames={{ root: "mio" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiWizardClassNames | undefined;
  /** Ref al `<div>` raíz del asistente. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Pasos, en orden; cada uno con título, contenido y `validate` opcional. */
  steps: readonly KapiWizardStep[];
  /** Disposición del indicador de pasos. */
  orientation?: KapiWizardOrientation | undefined;
  /** Se dispara con el botón del último paso (si su `validate` lo permite). */
  onFinish?: (() => void) | undefined;
  /**
   * Se dispara con «Cancelar» (el botón del primer paso): el consumidor cierra el flujo (p. ej. el modal
   * que lo contiene), igual que el `onClose` de los overlays.
   */
  onClose?: ((reason: KapiCloseReason) => void) | undefined;
  /** Contenido del botón final; gana sobre `labels.finish`. Lo mismo `cancelLabel`, `backLabel` y `nextLabel`. */
  finishLabel?: ReactNode;
  /** Contenido del botón de cancelar (primer paso); gana sobre `labels.cancel`. */
  cancelLabel?: ReactNode;
  /** Contenido del botón de volver; gana sobre `labels.back`. */
  backLabel?: ReactNode;
  /** Contenido del botón de avanzar; gana sobre `labels.next`. */
  nextLabel?: ReactNode;
  /** Esconde «Cancelar» del primer paso (p. ej. un flujo que no se puede abandonar). */
  hideCancel?: boolean | undefined;
  /** Esconde «Atrás» en todos los pasos; para un solo paso, `hideBack` en el paso. */
  hideBack?: boolean | undefined;
  /**
   * Deshabilita «Siguiente»/«Finalizar» en todos los pasos; para un solo paso, `nextDisabled` en el
   * paso. Deshabilitado no llama a `validate`.
   */
  nextDisabled?: boolean | undefined;
  /**
   * Pega la barra de botones al borde inferior del contenedor que scrollea (`position: sticky`), para
   * que «Atrás»/«Siguiente» no queden abajo de un paso largo y fuera de la pantalla.
   * @default false
   */
  sticky?: boolean | undefined;
  /**
   * Forma de la barra de botones con `sticky`: `bar` (la franja de siempre, alineada con los campos
   * de arriba; es la que va dentro de una card) o `floating` (una card con radio y sombra, despegada
   * del borde, para un wizard que ocupa la pantalla sobre el fondo del sistema). Sin `sticky` no hace nada.
   * @default "bar"
   */
  navVariant?: KapiWizardNavVariant | undefined;
  /** Textos fijos de los botones (clave `wizard`). */
  labels?: KapiLabelsOverride<KapiWizardLabels> | undefined;
  /** Paso actual (controlado). Si se omite, el wizard maneja su propio estado. */
  step?: number | undefined;
  /** Paso inicial no controlado. */
  defaultStep?: number | undefined;
  /** Se llama en cada cambio de paso (controlado o no). */
  onStepChange?: ((step: number) => void) | undefined;
};

const ICON = { size: 15, strokeWidth: 2.2 } as const;

// Sólo `undefined` cae al label: un `null` explícito sigue sin renderizar nada.
const orLabel = (prop: ReactNode, fallback: string): ReactNode => (prop === undefined ? fallback : prop);

/**
 * Form por pasos, inline (para modal, metelo dentro de un modal). Sólo se retrocede por click
 * en un paso; "Siguiente" respeta `validate()`; el primer paso muestra "Cancelar". `hideCancel`,
 * `hideBack` y `nextDisabled` (también por paso) esconden o apagan los botones de la barra.
 *
 * En un contenedor angosto (menos de 560px en horizontal; el celular en vertical) la lista de pasos
 * no entra —seis títulos en 390px se pegan entre sí y el último se corta—, así que se reemplaza por
 * una cabecera compacta: «Paso 2 de 6 · Datos personales» y una barra de avance. En ancho se ve la
 * lista completa, igual que siempre.
 */
export const KapiWizard = ({
  steps,
  orientation = "horizontal",
  onFinish,
  onClose,
  finishLabel,
  cancelLabel,
  backLabel,
  nextLabel,
  hideCancel = false,
  hideBack = false,
  nextDisabled = false,
  sticky = false,
  navVariant = "bar",
  labels,
  step,
  defaultStep = 0,
  onStepChange,
  className,
  classNames,
  ...rest
}: KapiWizardProps) => {
  const tx = useLabels("wizard", DEFAULT_WIZARD_LABELS, labels);
  const [rawStep, setStep] = useControllableState(step, defaultStep, onStepChange);
  const [pending, setPending] = useState(false);
  /* El índice en vivo y un contador de corridas: una validación asíncrona puede resolver cuando el
     usuario ya se movió de paso, y ese resultado no tiene que empujar el wizard a ningún lado. */
  const runId = useRef(0);
  const liveStep = useRef(0);
  const i = clampStep(rawStep, steps.length);
  liveStep.current = i;
  const current = steps[i];
  if (!current) return null;
  const last = i === steps.length - 1;

  const go = (next: number) => {
    const target = clampStep(next, steps.length);
    if (target === i) return;
    setStep(target);
  };

  const jump = (idx: number) => {
    if (canJumpTo(idx, i)) go(idx);
  };

  const apply = (from: number, valid: boolean) => {
    const outcome = resolveAdvance(steps, from, valid);
    if (outcome === "next") go(from + 1);
    else if (outcome === "finish") onFinish?.();
  };

  const settle = (token: number, from: number, valid: boolean) => {
    if (token !== runId.current) return; // la reemplazó otra corrida
    setPending(false);
    if (from !== liveStep.current) return; // el usuario ya se fue de ese paso
    apply(from, valid);
  };

  // A la izquierda va «Cancelar» en el primer paso y «Atrás» en los demás; cada uno se puede esconder.
  const showLeft = i === 0 ? !hideCancel : !(hideBack || current.hideBack);
  const blocked = nextDisabled || Boolean(current.nextDisabled);

  const advance = () => {
    if (pending || blocked) return; // un segundo click no dispara otra validación
    const result = current.validate ? current.validate() : true;
    if (!isThenable(result)) {
      apply(i, Boolean(result));
      return;
    }
    const token = (runId.current += 1);
    const from = i;
    setPending(true);
    result.then(
      (ok) => settle(token, from, Boolean(ok)),
      () => settle(token, from, false) // una promesa rechazada no avanza
    );
  };

  const nav = (
    <div {...slot(WIZARD_SLOTS, "nav", classNames)}>
      {showLeft && (
        <KapiButton onClick={i === 0 ? () => onClose?.("cancel") : () => go(i - 1)} disabled={pending}>
          {i === 0 ? (
            orLabel(cancelLabel, tx.cancel)
          ) : (
            <>
              <ChevronLeft className="kapi-flip-rtl" {...ICON} />
              {orLabel(backLabel, tx.back)}
            </>
          )}
        </KapiButton>
      )}
      <KapiButton
        tone="primary"
        onClick={advance}
        disabled={pending || blocked}
        aria-busy={pending || undefined}
      >
        {pending ? (
          tx.validating
        ) : last ? (
          orLabel(finishLabel, tx.finish)
        ) : (
          <>
            {orLabel(nextLabel, tx.next)}
            <ChevronRight className="kapi-flip-rtl" {...ICON} />
          </>
        )}
      </KapiButton>
    </div>
  );

  // Cabecera compacta: la muestra el CSS sólo en angosto. La barra es decorativa (el texto ya lo dice).
  const progressStyle = { "--kapi-wz-progress": `${wizardProgress(i, steps.length)}%` } as CSSProperties;
  const compactHeader = (
    <div {...slot(WIZARD_SLOTS, "compact", classNames)}>
      <p {...slot(WIZARD_SLOTS, "count", classNames)}>
        {wizardStepCount(tx.stepOf, i, steps.length)} · <b>{current.title}</b>
      </p>
      <span {...slot(WIZARD_SLOTS, "progress", classNames)} style={progressStyle} aria-hidden="true" />
    </div>
  );

  const pane = (
    <div {...slot(WIZARD_SLOTS, "pane", classNames)} key={i}>
      {current.content}
    </div>
  );

  const floating = sticky && navVariant === "floating" && "kapi-wz--nav-floating";
  if (orientation === "vertical") {
    return (
      <div
        {...rest}
        {...slot(
          WIZARD_SLOTS,
          "root",
          classNames,
          "kapi-wz--v",
          sticky && "kapi-wz--sticky",
          floating,
          className
        )}
      >
        <div {...slot(WIZARD_SLOTS, "rail", classNames)}>
          {steps.map((s, idx) => (
            <button
              key={`${idx}-${s.title}`}
              type="button"
              {...slot(WIZARD_SLOTS, "verticalStep", classNames, idx === i && "is-on")}
              aria-current={idx === i ? "step" : undefined}
              onClick={() => jump(idx)}
            >
              <span
                {...slot(
                  WIZARD_SLOTS,
                  "dot",
                  classNames,
                  idx < i && "kapi-step__dot--done",
                  idx === i && "kapi-step__dot--on"
                )}
              >
                {idx < i ? <Check size={13} strokeWidth={3} /> : idx + 1}
              </span>
              <span {...slot(WIZARD_SLOTS, "verticalLabel", classNames)}>
                <b>{s.title}</b>
                {s.desc && <span>{s.desc}</span>}
              </span>
            </button>
          ))}
        </div>
        <div {...slot(WIZARD_SLOTS, "main", classNames)}>
          {compactHeader}
          {pane}
          {nav}
        </div>
      </div>
    );
  }

  return (
    <div
      {...rest}
      {...slot(WIZARD_SLOTS, "root", classNames, sticky && "kapi-wz--sticky", floating, className)}
    >
      {/* El contenedor de la container query: la lista y la cabecera compacta miden el ancho del asistente. */}
      <div {...slot(WIZARD_SLOTS, "header", classNames)}>
        <div {...slot(WIZARD_SLOTS, "steps", classNames)}>
          {steps.map((s, idx) => (
            <button
              key={`${idx}-${s.title}`}
              type="button"
              {...slot(WIZARD_SLOTS, "step", classNames, idx === i && "is-on", idx < i && "is-done")}
              aria-current={idx === i ? "step" : undefined}
              onClick={() => jump(idx)}
            >
              <span {...slot(WIZARD_SLOTS, "number", classNames)}>
                {idx < i ? <Check size={16} strokeWidth={3} /> : idx + 1}
              </span>
              <span {...slot(WIZARD_SLOTS, "stepTitle", classNames)}>{s.title}</span>
              {s.desc && <span {...slot(WIZARD_SLOTS, "stepSubtitle", classNames)}>{s.desc}</span>}
            </button>
          ))}
        </div>
        {compactHeader}
      </div>
      {pane}
      {nav}
    </div>
  );
};
