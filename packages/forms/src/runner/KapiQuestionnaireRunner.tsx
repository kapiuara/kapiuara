import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type Ref } from "react";
import {
  KapiAlert,
  KapiButton,
  KapiCheckbox,
  KapiCluster,
  KapiErrorSummary,
  KapiProgress,
  KapiSaveStatus,
  KapiStack,
  KapiText,
  KapiTitle,
  KapiVisuallyHidden,
  prefersReducedMotion,
  useKapiLocale,
  withLabels
} from "@kapiuara/ui";
import type { KapiLabelsOverride, KapiSaveStatusProps, KapiSaveStatusValue } from "@kapiuara/ui";
import { evaluateQuestionnaire, formItemKey, getFormProgress, listFormSteps } from "../evaluateLogic";
import { readOwn } from "../own";
import { KAPI_FORM_ELEMENT_TOKEN, listPipeTokens, resolveText } from "../textLogic";
import type {
  KapiFormAnswers,
  KapiFormListElement,
  KapiFormLists,
  KapiFormMode,
  KapiFormQuestion,
  KapiFormSection,
  KapiFormStep,
  KapiFormValue,
  KapiQuestionnaire
} from "../model";
import {
  EMPTY_FORM_ANSWERS,
  hasFormAnswers,
  readFormAnswer,
  writeFormAnswer,
  writeNotApplicable
} from "./answersLogic";
import { formErrorMessage, formatFormAnswer } from "./displayLogic";
import { KapiQuestionnaireCover, type KapiQuestionnaireCoverOptions } from "./KapiQuestionnaireCover";
import { DEFAULT_QUESTIONNAIRE_LABELS, type KapiQuestionnaireLabels } from "./labels";
import { QuestionField } from "./questions/QuestionField";
import type { KapiQuestionRender, KapiQuestionnaireUpload } from "./questions/types";
import { QuestionnaireReview, type ReviewSection } from "./QuestionnaireReview";
import {
  displayNumbers,
  firstStepWithErrors,
  formStepErrors,
  formStepKey,
  locateFormStep,
  orderFormSteps,
  sameFormItem,
  stepPercent
} from "./stepLogic";
import { useControllableAnswers } from "./useControllableAnswers";
import { useFormText } from "./useFormText";

/** El estado del guardado que dibuja el recorrido: sólo el estado, o el estado con su hora y su reintento. */
export type KapiQuestionnaireSaveStatus =
  KapiSaveStatusValue | Pick<KapiSaveStatusProps, "status" | "savedAt" | "now" | "onRetry">;

export type KapiQuestionnaireRunnerProps = {
  /** El cuestionario a recorrer. Tiene que ser válido (`validateQuestionnaire`). */
  questionnaire: KapiQuestionnaire;
  /** Las listas de la app, por nombre: una sección repetida da un paso por elemento de la suya. */
  lists?: KapiFormLists | undefined;
  /** Las respuestas, controladas. Va junto con `onChange`. */
  value?: KapiFormAnswers | undefined;
  /** Las respuestas iniciales, cuando el recorrido las guarda por su cuenta (sin `value`). */
  defaultValue?: KapiFormAnswers | undefined;
  /** Recibe todas las respuestas en cada cambio, tal como las escribió la persona (sin limpiar). */
  onChange?: ((answers: KapiFormAnswers) => void) | undefined;
  /**
   * Cómo se recorre: una sección por paso, o una pregunta por paso.
   * @default "section"
   */
  mode?: KapiFormMode | undefined;
  /** El idioma de los textos del cuestionario. Sin valor, el del `KapiLocaleProvider`, y sin él, `es`. */
  locale?: string | undefined;
  /**
   * La semilla de las mezclas (`shuffleOptions`, `shuffleQuestions`): algo estable de la persona,
   * para que vea lo mismo cada vez que vuelve. Sin semilla no se mezcla nada.
   */
  seed?: string | undefined;
  /**
   * Recibe las respuestas LIMPIAS (sólo lo visible y válido) cuando la persona envía. Si devuelve
   * una promesa, el recorrido queda ocupado hasta que termine; si la promesa falla, muestra un
   * aviso y conserva las respuestas.
   */
  onSubmit: (answers: KapiFormAnswers) => void | Promise<void>;
  /** La app está enviando por su cuenta: los botones quedan deshabilitados. */
  submitting?: boolean | undefined;
  /**
   * La portada que se muestra antes del primer paso, con lo que el cuestionario no sabe de sí mismo
   * (`anonymous`, `estimatedMinutes`). Con `false` se saltea.
   */
  cover?: false | KapiQuestionnaireCoverOptions | undefined;
  /**
   * Agrega un paso de revisión antes de enviar.
   * @default true
   */
  review?: boolean | undefined;
  /** El estado del guardado del borrador, que lleva la app: se dibuja junto a los botones. */
  saveStatus?: KapiQuestionnaireSaveStatus | undefined;
  /** Sube un archivo y devuelve sus datos. Sin ella, las preguntas de archivo se ven deshabilitadas. */
  onUpload?: KapiQuestionnaireUpload | undefined;
  /** Dibuja una pregunta a medida. Si devuelve `undefined`, la pregunta se dibuja como siempre. */
  renderQuestion?: KapiQuestionRender | undefined;
  /** Textos propios: cualquier clave de `DEFAULT_QUESTIONNAIRE_LABELS`. */
  labels?: KapiLabelsOverride<KapiQuestionnaireLabels> | undefined;
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
  /** Clase del `<div>` raíz. */
  className?: string | undefined;
  /** `id` del `<div>` raíz. */
  id?: string | undefined;
};

type Phase = "cover" | "steps" | "review";
type Position = { key: string; sectionId: string; elementId: string | null };

const positionOf = (step: KapiFormStep, mode: KapiFormMode): Position => ({
  key: formStepKey(step, mode),
  sectionId: step.sectionId,
  elementId: step.elementId
});

/**
 * Recorre y dibuja un cuestionario con los controles de `@kapiuara/ui`: portada, un paso por
 * sección o por pregunta, revisión y envío. Va dentro de la raíz `.kapi` de la app y empieza en
 * `<h2>`: el `<h1>` es de la página.
 *
 * No decide nada por su cuenta: qué se muestra, qué está mal y qué se envía sale de
 * `evaluateQuestionnaire`, la misma función que usa quien valida del otro lado. Tampoco guarda:
 * para un borrador, la app conecta `useQuestionnaireDraft` con `value` y `onChange`.
 */
export const KapiQuestionnaireRunner = ({
  questionnaire,
  lists,
  value,
  defaultValue,
  onChange,
  mode = "section",
  locale: localeProp,
  seed,
  onSubmit,
  submitting = false,
  cover,
  review = true,
  saveStatus,
  onUpload,
  renderQuestion,
  labels,
  ref,
  className,
  id
}: KapiQuestionnaireRunnerProps) => {
  const tx = withLabels(DEFAULT_QUESTIONNAIRE_LABELS, labels);
  const providerLocale = useKapiLocale();
  const locale = localeProp ?? providerLocale ?? "es";
  const baseId = useId();

  const [answers, updateAnswers] = useControllableAnswers(
    value,
    defaultValue ?? EMPTY_FORM_ANSWERS,
    onChange
  );
  const [phase, setPhase] = useState<Phase>(cover === false ? "steps" : "cover");
  const [current, setCurrent] = useState<Position | null>(null);
  // La clave del paso cuyos errores se muestran: sólo después de intentar seguir.
  const [attempted, setAttempted] = useState<string | null>(null);
  const [summaryFocus, setSummaryFocus] = useState(0);
  const [headingFocus, setHeadingFocus] = useState(0);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const headingRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const previousKeys = useRef<string[]>([]);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const evaluation = useMemo(
    () => evaluateQuestionnaire(questionnaire, answers, lists),
    [questionnaire, answers, lists]
  );
  const steps = useMemo(
    () => orderFormSteps(listFormSteps(evaluation, mode), questionnaire, seed, mode),
    [evaluation, questionnaire, seed, mode]
  );
  const progress = useMemo(() => getFormProgress(evaluation), [evaluation]);
  const text = useFormText(questionnaire, evaluation.cleaned, locale, tx);

  const index = locateFormStep(steps, mode, current, previousKeys.current);
  const step = steps[index];
  const stepKey = step === undefined ? null : formStepKey(step, mode);

  // Si el paso cambió sin que nadie navegara (desapareció, o es el primer render), el estado lo sigue.
  useEffect(() => {
    previousKeys.current = steps.map((s) => formStepKey(s, mode));
    if (step !== undefined && stepKey !== current?.key) setCurrent(positionOf(step, mode));
  }, [steps, mode, step, stepKey, current]);

  useEffect(() => {
    if (headingFocus === 0) return;
    const heading = headingRef.current;
    if (heading === null) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: prefersReducedMotion(heading) ? "auto" : "smooth", block: "start" });
  }, [headingFocus]);

  useEffect(() => {
    if (summaryFocus > 0) summaryRef.current?.focus();
  }, [summaryFocus]);

  const busy = submitting || sending;
  const sections = questionnaire.sections ?? [];
  const sectionOf = (sectionId: string): KapiFormSection | undefined =>
    sections.find((section) => section.id === sectionId);
  const elementOf = (section: KapiFormSection | undefined, elementId: string | null) =>
    elementId === null || section?.repeatFor === undefined
      ? undefined
      : (readOwn(lists, section.repeatFor.list) ?? []).find((element) => element.id === elementId);

  const sectionTitle = (section: KapiFormSection, element: KapiFormListElement | undefined): string => {
    const title = text(section.title, { sectionId: section.id, element });
    const names = listPipeTokens(resolveText(section.title, locale)).includes(KAPI_FORM_ELEMENT_TOKEN);
    return element === undefined || names ? title : tx.repeatedHeading(title, element.label);
  };

  /** El número que se ve junto a cada pregunta de una sección (o elemento), en el orden en que se dibujan. */
  const numbersOf = (item: Pick<KapiFormStep, "sectionId" | "elementId">, list: readonly KapiFormStep[]) =>
    displayNumbers(
      list.filter((other) => sameFormItem(other, item)).flatMap((other) => other.questionIds),
      (questionId) => readOwn(evaluation.numbering, formItemKey(questionId, item.elementId))
    );

  const questionLabel = (
    question: KapiFormQuestion,
    number: number | undefined,
    at: { sectionId: string; element: KapiFormListElement | undefined }
  ): string => {
    const title = text(question.title, at);
    return number === undefined ? title : tx.numberedTitle(number, title);
  };

  const goTo = (target: number) => {
    const next = steps[target];
    if (next === undefined) return;
    setCurrent(positionOf(next, mode));
    setPhase("steps");
    setAttempted(null);
    setFailed(false);
    setHeadingFocus((n) => n + 1);
  };

  const showErrors = (target: number) => {
    const wrong = steps[target];
    if (wrong === undefined) return;
    setCurrent(positionOf(wrong, mode));
    setPhase("steps");
    setAttempted(formStepKey(wrong, mode));
    setSummaryFocus((n) => n + 1);
  };

  const submit = () => {
    if (busy) return;
    // No debería quedar nada mal a esta altura, pero las respuestas pueden cambiar desde afuera.
    const wrong = firstStepWithErrors(steps, evaluation.errors);
    if (wrong !== -1) {
      showErrors(wrong);
      return;
    }
    setFailed(false);
    let result: void | Promise<void>;
    try {
      result = onSubmit(evaluation.cleaned);
    } catch {
      setFailed(true);
      return;
    }
    if (result === undefined || typeof result.then !== "function") return;
    setSending(true);
    result.then(
      () => mounted.current && setSending(false),
      () => {
        if (!mounted.current) return;
        setSending(false);
        setFailed(true);
      }
    );
  };

  const next = () => {
    if (busy || step === undefined) return;
    if (formStepErrors(evaluation.errors, step).length > 0) {
      showErrors(index);
      return;
    }
    if (index < steps.length - 1) goTo(index + 1);
    else if (review) {
      setPhase("review");
      setAttempted(null);
      setHeadingFocus((n) => n + 1);
    } else submit();
  };

  const status =
    saveStatus === undefined ? null : typeof saveStatus === "string" ? (
      <KapiSaveStatus status={saveStatus} />
    ) : (
      <KapiSaveStatus {...saveStatus} />
    );

  if (phase === "cover" && cover !== false) {
    return (
      <KapiQuestionnaireCover
        ref={ref}
        className={className}
        id={id}
        questionnaire={questionnaire}
        lists={lists}
        locale={locale}
        anonymous={cover?.anonymous}
        estimatedMinutes={cover?.estimatedMinutes}
        resume={hasFormAnswers(answers)}
        labels={labels}
        onStart={() => {
          setPhase("steps");
          setHeadingFocus((n) => n + 1);
        }}
      />
    );
  }

  if (phase === "review") {
    // La revisión es siempre por sección, también cuando se recorrió pregunta por pregunta.
    const bySection = orderFormSteps(listFormSteps(evaluation, "section"), questionnaire, seed, "section");
    const reviewSections: ReviewSection[] = bySection.flatMap((item) => {
      const section = sectionOf(item.sectionId);
      if (section === undefined) return [];
      const element = elementOf(section, item.elementId);
      const at = { sectionId: section.id, element };
      const numbers = numbersOf(item, bySection);
      const rows = item.questionIds.flatMap((questionId) => {
        const question = section.questions.find((q) => q.id === questionId);
        if (question === undefined || question.type === "info") return [];
        const place = { sectionId: section.id, elementId: item.elementId, questionId };
        return [
          {
            key: questionId,
            label: questionLabel(question, numbers.get(questionId), at),
            lines: formatFormAnswer(question, readFormAnswer(evaluation.cleaned, place), {
              text: (option) => text(option.label, at),
              locale,
              labels: tx
            })
          }
        ];
      });
      return [
        {
          key: formStepKey(item, "section"),
          title: sectionTitle(section, element),
          notApplicable: item.notApplicable,
          notApplicableLabel: text(section.repeatFor?.notApplicableLabel) || tx.notApplicable,
          rows,
          onEdit: () =>
            goTo(
              Math.max(
                0,
                steps.findIndex((other) => sameFormItem(other, item))
              )
            )
        }
      ];
    });
    return (
      <KapiStack ref={ref} className={className} id={id}>
        <QuestionnaireReview
          sections={reviewSections}
          tx={tx}
          busy={busy}
          failed={failed}
          headingRef={headingRef}
          onPrevious={() => goTo(steps.length - 1)}
          onSubmit={submit}
          saveStatus={status}
        />
      </KapiStack>
    );
  }

  if (step === undefined || stepKey === null) return <KapiStack ref={ref} className={className} id={id} />;

  const section = sectionOf(step.sectionId);
  const element = elementOf(section, step.elementId);
  const at = { sectionId: step.sectionId, element };
  const numbers = numbersOf(step, steps);
  const fieldId = (questionId: string) => `${baseId}-${formItemKey(questionId, step.elementId)}`;
  const isLast = index === steps.length - 1;
  const sendsNow = isLast && !review;

  const stepErrors = attempted === stepKey ? formStepErrors(evaluation.errors, step) : [];
  const errorOf = (questionId: string): string | undefined => {
    const error = stepErrors.find((e) => e.questionId === questionId);
    return error === undefined ? undefined : formErrorMessage(tx, error, locale);
  };
  const questions = step.questionIds.flatMap((questionId) => {
    const question = section?.questions.find((q) => q.id === questionId);
    return question === undefined ? [] : [question];
  });
  const summary = questions.flatMap((question) => {
    const message = errorOf(question.id);
    return message === undefined
      ? []
      : [{ id: fieldId(question.id), label: questionLabel(question, numbers.get(question.id), at), message }];
  });

  // «No corresponde» se ofrece al entrar al elemento: en su primer paso, o en el paso que deja al saltearlo.
  const firstOfItem = steps.findIndex((other) => sameFormItem(other, step)) === index;
  const skippable =
    section?.repeatFor?.allowNotApplicable === true &&
    step.elementId !== null &&
    (firstOfItem || step.notApplicable);
  const description = section === undefined ? "" : text(section.description, at);

  const change = (questionId: string, next: KapiFormValue | undefined) =>
    updateAnswers((latest) =>
      writeFormAnswer(latest, { sectionId: step.sectionId, elementId: step.elementId, questionId }, next)
    );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    next();
  };

  return (
    <KapiStack ref={ref} className={className} id={id}>
      <KapiProgress
        value={stepPercent(index, steps.length)}
        label={
          mode === "question"
            ? tx.questionProgress(index + 1, steps.length)
            : tx.stepProgress(index + 1, steps.length)
        }
      />
      <KapiVisuallyHidden>{tx.answeredProgress(progress.answered, progress.answerable)}</KapiVisuallyHidden>
      {/* Un formulario de verdad: Enter en un campo avanza. `noValidate`, porque la validación es la del evaluador. */}
      <form noValidate onSubmit={handleSubmit}>
        <KapiStack density="relaxed">
          <KapiTitle level={2} ref={headingRef} tabIndex={-1}>
            {section === undefined ? "" : sectionTitle(section, element)}
          </KapiTitle>
          {description !== "" && firstOfItem && <KapiText muted>{description}</KapiText>}
          <KapiErrorSummary
            ref={summaryRef}
            // El foco lo mueve el recorrido al intentar seguir: si lo moviera el resumen cada vez que
            // la lista cambia, corregir un campo le sacaría el foco a quien está escribiendo.
            focusOnMount={false}
            title={tx.errorSummaryTitle}
            errors={summary}
          />
          {skippable && (
            <KapiCheckbox
              label={text(section?.repeatFor?.notApplicableLabel) || tx.notApplicable}
              disabled={busy}
              checked={step.notApplicable}
              onChange={(event) => {
                const { sectionId, elementId } = step;
                const skipped = event.target.checked;
                if (elementId === null) return;
                setAttempted(null);
                updateAnswers((latest) => writeNotApplicable(latest, sectionId, elementId, skipped));
              }}
            />
          )}
          {step.notApplicable && <KapiText muted>{tx.notApplicableNote}</KapiText>}
          {questions.map((question) => (
            <QuestionField
              key={fieldId(question.id)}
              renderQuestion={renderQuestion}
              question={question}
              id={fieldId(question.id)}
              label={questionLabel(question, numbers.get(question.id), at)}
              number={numbers.get(question.id)}
              help={text(question.help, at) || undefined}
              error={errorOf(question.id)}
              required={question.required === true}
              value={readFormAnswer(answers, {
                sectionId: step.sectionId,
                elementId: step.elementId,
                questionId: question.id
              })}
              onChange={(next) => change(question.id, next)}
              disabled={busy}
              element={element}
              text={(value) => text(value, at)}
              seed={seed}
              labels={tx}
              place={{ sectionId: step.sectionId, elementId: step.elementId, questionId: question.id }}
              onUpload={onUpload}
            />
          ))}
          <KapiCluster justify={index > 0 ? "between" : "end"}>
            {index > 0 && (
              <KapiButton disabled={busy} onClick={() => goTo(index - 1)}>
                {tx.previous}
              </KapiButton>
            )}
            <KapiCluster>
              {status}
              <KapiButton
                type="submit"
                tone="primary"
                loading={busy && sendsNow}
                disabled={busy && !sendsNow}
              >
                {!isLast ? tx.next : review ? tx.review : tx.submit}
              </KapiButton>
            </KapiCluster>
          </KapiCluster>
          {failed && sendsNow && (
            <KapiAlert tone="danger" title={tx.submitErrorTitle}>
              {tx.submitErrorDescription}
            </KapiAlert>
          )}
        </KapiStack>
      </form>
    </KapiStack>
  );
};
