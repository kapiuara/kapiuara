import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type SyntheticEvent
} from "react";
import "./KapiWizard.css";
import type { KapiCloseReason } from "../closeReason";
import { useControllableState } from "../../hooks/useControllableState";
import { winOf } from "../../hooks/ownerDocument";
import { scrollerOf, useStickyEdge } from "../layout/useStickyEdge";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { KapiButton } from "../inputs/KapiButton";
import {
  canJumpTo,
  clampStep,
  isThenable,
  relocateStep,
  resolveAdvance,
  wizardProgress,
  wizardStepCount
} from "./wizardLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { WIZARD_SLOTS } from "./wizardSlots";
import type { KapiClassNames } from "../slotCatalog";

export type KapiWizardStep<Id extends string = string> = {
  /**
   * Identidad estable del paso. Hace falta cuando la lista de pasos cambia entre renders (un paso
   * aparece o desaparece por una respuesta anterior): con `id` el wizard sigue al paso actual
   * aunque cambie de posición, y es lo que usan `stepId`/`onStepIdChange`. Sin `id`, el paso es su
   * índice, como siempre.
   */
  id?: Id | undefined;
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
export type KapiWizardProps<Id extends string = string> = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Clases por parte: `classNames={{ root: "mio" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiWizardClassNames | undefined;
  /** Ref al `<div>` raíz del asistente. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Pasos, en orden; cada uno con título, contenido y `validate` opcional. Con una fecha escrita que su campo
   * no aceptó, el paso no avanza y el foco va a ella.
   */
  steps: readonly KapiWizardStep<Id>[];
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
  /**
   * Paso actual por `id` (controlado); gana sobre `step`. Para pasos que cambian por lógica: el
   * índice de un paso se mueve cuando aparece o desaparece otro, el `id` no. Si el `id` deja de
   * estar en `steps`, se muestra el paso anterior más cercano y se avisa por `onStepIdChange`.
   */
  stepId?: NoInfer<Id> | undefined;
  /** Paso inicial no controlado, por `id`; gana sobre `defaultStep`. */
  defaultStepId?: NoInfer<Id> | undefined;
  /** Se llama cuando cambia el paso actual, con su `id` (sólo para pasos que lo tienen). */
  onStepIdChange?: ((id: Id) => void) | undefined;
  /**
   * El contenido del paso se dibuja dentro de un `<form>` y el botón de avanzar es su `submit`: Enter
   * en un campo avanza (o finaliza en el último paso) pasando por `validate`, igual que el click.
   * Enter en un `<textarea>` sigue siendo un salto de línea. El form lleva `noValidate`: quien decide
   * es `validate`. Es opt-in porque un `<form>` propio dentro de un paso quedaría anidado (HTML
   * inválido): con `asForm`, el contenido del paso no lleva otro `<form>` y sus botones son
   * `type="button"` (los `KapiButton` ya lo son).
   * @default false
   */
  asForm?: boolean | undefined;
  /**
   * Pone el botón de avanzar («Siguiente»/«Finalizar») en estado de carga mientras la app guarda o
   * envía: no se puede volver a apretar (tampoco con Enter) y «Atrás»/«Cancelar» quedan apagados.
   * @default false
   */
  loading?: boolean | undefined;
  /**
   * Dibuja el título del paso actual como encabezado (`"h1"` … `"h6"`) arriba de su contenido, y es
   * quien recibe el foco al cambiar de paso. Sin esto no se dibuja título: el paso es un grupo con
   * nombre («Paso 2 de 6 · Título») y el foco va a él.
   */
  titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | undefined;
  /**
   * En cada cambio de paso mueve el foco al título del paso (o al paso, sin `titleAs`) y lo trae a
   * la vista, para que un lector de pantalla anuncie el paso nuevo. `false` si el foco lo maneja la app.
   * @default true
   */
  focusOnStepChange?: boolean | undefined;
};

const ICON = { size: 15, strokeWidth: 2.2 } as const;

// Sólo `undefined` cae al label: un `null` explícito sigue sin renderizar nada.
const orLabel = (prop: ReactNode, fallback: string): ReactNode => (prop === undefined ? fallback : prop);

/** ¿Se ve el comienzo de `el`, y entra lo que sigue sin que haga falta su final? */
const startsInView = (el: Element): boolean => {
  const { top, bottom } = el.getBoundingClientRect();
  const box = scrollerOf(el)?.getBoundingClientRect();
  return top >= (box?.top ?? 0) && bottom <= (box?.bottom ?? winOf(el)?.innerHeight ?? Infinity);
};

/**
 * Form por pasos, inline (para modal, metelo dentro de un modal). Sólo se retrocede por click
 * en un paso; "Siguiente" respeta `validate()`; el primer paso muestra "Cancelar". `hideCancel`,
 * `hideBack` y `nextDisabled` (también por paso) esconden o apagan los botones de la barra.
 *
 * Los pasos pueden cambiar entre renders: con `id` en cada paso el wizard sigue al actual aunque se
 * mueva, y si desaparece va al anterior más cercano. `asForm` vuelve el paso un `<form>` (Enter
 * avanza), `loading` ocupa el botón de avanzar y `titleAs` dibuja el título del paso, que recibe el
 * foco en cada cambio de paso.
 *
 * En un contenedor angosto (menos de 560px en horizontal; el celular en vertical) la lista de pasos
 * no entra —seis títulos en 390px se pegan entre sí y el último se corta—, así que se reemplaza por
 * una cabecera compacta: «Paso 2 de 6 · Datos personales» y una barra de avance. En ancho se ve la
 * lista completa, igual que siempre.
 */
export const KapiWizard = <Id extends string = string>({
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
  stepId,
  defaultStepId,
  onStepIdChange,
  asForm = false,
  loading = false,
  titleAs,
  focusOnStepChange = true,
  className,
  classNames,
  ...rest
}: KapiWizardProps<Id>) => {
  const tx = useLabels("wizard", DEFAULT_WIZARD_LABELS, labels);
  const ids = steps.map((s) => s.id);
  // What the last committed render showed: the ids, the index on screen and the raw state behind it.
  const seen = useRef<{ ids: readonly (Id | undefined)[]; index: number; raw: number } | null>(null);
  const shownId = useRef<Id | undefined>(undefined);
  // `stepId` wins over `step`; an id that is not in the list travels as -1 and is resolved below.
  const idIndex = stepId === undefined ? -1 : ids.indexOf(stepId);
  const [rawStep, setStep] = useControllableState(
    stepId === undefined ? step : idIndex,
    () => {
      const fromId = defaultStepId === undefined ? -1 : ids.indexOf(defaultStepId);
      return fromId >= 0 ? fromId : defaultStep;
    },
    (next: number) => {
      onStepChange?.(next);
      const id = steps[next]?.id;
      // Same step at another position (an earlier one came or went): the id did not change.
      if (id !== undefined && id !== shownId.current) onStepIdChange?.(id);
    }
  );
  const [pending, setPending] = useState(false);
  const formId = useId();
  const titleId = useId();
  const paneRef = useRef<HTMLElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const navRef = useRef<HTMLDivElement | null>(null);
  /* El índice en vivo y un contador de corridas: una validación asíncrona puede resolver cuando el
     usuario ya se movió de paso, y ese resultado no tiene que empujar el wizard a ningún lado. */
  const runId = useRef(0);
  const liveStep = useRef(0);
  const base = clampStep(rawStep, steps.length);
  /* The step is followed by id, not by index. When nobody moved the wizard but the list changed (or
     the controlled id left it), the step on screen is looked up again: same step at its new index,
     or the nearest previous one if it is gone. Steps without id fall back to the index. */
  const prev = seen.current;
  const lost = stepId !== undefined && idIndex < 0;
  const follows = stepId === undefined ? prev?.raw === rawStep : lost;
  const i = prev && follows ? relocateStep(prev.ids, prev.index, ids, base) : base;
  liveStep.current = i;
  const current = steps[i];
  const stepKey = current?.id ?? i;
  // Sin pasos (todavía cargan) no hay barra que medir: se mide cuando aparece.
  useStickyEdge(navRef, sticky && current !== undefined);

  // The state behind the screen is brought in line (and the consumer told) once per relocation.
  useLayoutEffect(() => {
    const before = seen.current;
    seen.current = { ids, index: i, raw: rawStep };
    if ((lost || i !== base) && before?.index !== i) setStep(i);
    shownId.current = steps[i]?.id;
  });

  /* Focus follows the step: a screen reader announces the new step and a keyboard user starts at
     its top. Not on mount, and not when the same step only changed position. */
  const focusedKey = useRef(stepKey);
  useLayoutEffect(() => {
    if (focusedKey.current === stepKey) return;
    focusedKey.current = stepKey;
    if (!focusOnStepChange) return;
    const target = titleRef.current ?? paneRef.current;
    if (!target) return;
    target.focus({ preventScroll: true });
    // El comienzo del paso, no lo más cercano: con un paso más alto que la pantalla, eso era su final.
    target.scrollIntoView?.({
      block: startsInView(target) ? "nearest" : "start",
      behavior: prefersReducedMotion(target) ? "auto" : "smooth"
    });
  }, [stepKey, focusOnStepChange]);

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
    if (pending || blocked || loading) return; // un segundo click no dispara otra validación
    // Una fecha escrita que no se aceptó: `validate` no la ve, porque el valor sigue siendo el anterior.
    const rejected = paneRef.current?.querySelector<HTMLElement>("input[data-rejected]:not(:disabled)");
    if (rejected) {
      rejected.focus();
      return;
    }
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

  const submit = (event: SyntheticEvent<HTMLFormElement>) => {
    // A consumer form portaled out of the step still bubbles here through React: it is not ours.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    advance();
  };

  const nav = (
    <div ref={navRef} {...slot(WIZARD_SLOTS, "nav", classNames)}>
      {showLeft && (
        <KapiButton
          onClick={i === 0 ? () => onClose?.("cancel") : () => go(i - 1)}
          disabled={pending || loading}
        >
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
        {...(asForm ? { type: "submit" as const, form: formId } : { onClick: advance })}
        loading={loading}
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
  const stepCount = wizardStepCount(tx.stepOf, i, steps.length);
  const compactHeader = (
    <div {...slot(WIZARD_SLOTS, "compact", classNames)}>
      <p {...slot(WIZARD_SLOTS, "count", classNames)}>
        {stepCount} · <b>{current.title}</b>
      </p>
      <span {...slot(WIZARD_SLOTS, "progress", classNames)} style={progressStyle} aria-hidden="true" />
    </div>
  );

  const Title = titleAs;
  const paneContent = (
    <>
      {Title && (
        <Title
          ref={titleRef}
          id={titleId}
          {...slot(WIZARD_SLOTS, "title", classNames)}
          {...(focusOnStepChange ? { tabIndex: -1 } : {})}
        >
          {current.title}
        </Title>
      )}
      {current.content}
    </>
  );
  // The step is a named region: its heading if there is one, «Paso 2 de 6 · Título» otherwise.
  const paneProps = {
    ...slot(WIZARD_SLOTS, "pane", classNames),
    ...(Title ? { "aria-labelledby": titleId } : { "aria-label": `${stepCount} · ${current.title}` }),
    ...(focusOnStepChange && !Title ? { tabIndex: -1 } : {}),
    ref: (el: HTMLElement | null) => {
      paneRef.current = el;
    }
  };
  const pane = asForm ? (
    <form {...paneProps} key={stepKey} id={formId} noValidate onSubmit={submit}>
      {paneContent}
    </form>
  ) : (
    <div {...paneProps} key={stepKey} role="group">
      {paneContent}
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
