import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type Ref
} from "react";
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
import { formFieldId } from "./fieldIdLogic";
import { QuestionField, type KapiQuestionSurface } from "./questions/QuestionField";
import type { KapiQuestionRender, KapiQuestionnaireUpload } from "./questions/types";
import { QuestionnaireReview, type ReviewSection } from "./QuestionnaireReview";
import {
  externalErrorMessage,
  externalErrorPlace,
  firstExternalErrorStep,
  isSameOrFewerErrors,
  placeableExternalErrors,
  type KapiQuestionnaireError
} from "./externalErrorsLogic";
import {
  COVER_STEP_KEY,
  KAPI_QUESTIONNAIRE_COVER_STEP,
  REVIEW_STEP_KEY,
  clampFormStep,
  displayNumbers,
  firstStepWithErrors,
  formStepErrors,
  formStepKey,
  locateFormStep,
  orderFormSteps,
  publicStepKey,
  sameFormItem,
  stepPercent
} from "./stepLogic";
import { submitErrorMessage } from "./submitLogic";
import { useControllableAnswers, type UpdateFormAnswers } from "./useControllableAnswers";
import { useFormText } from "./useFormText";

/** El estado del guardado que dibuja el recorrido: sólo el estado, o el estado con su hora y su reintento. */
export type KapiQuestionnaireSaveStatus =
  KapiSaveStatusValue | Pick<KapiSaveStatusProps, "status" | "savedAt" | "now" | "onRetry">;

/**
 * Por qué cambió el paso: la persona tocó un botón (`navigation`), el paso pedido no se podía
 * mostrar y se recortó (`clamp`), los pasos cambiaron y el mismo paso quedó con otro número
 * (`shift`), o había algo que corregir en otro paso (`errors`).
 */
export type KapiQuestionnaireStepReason = "navigation" | "clamp" | "shift" | "errors";

/** Lo que `onStepChange` dice del paso al que se va, además de su número. */
export type KapiQuestionnaireStepChange = {
  /**
   * La clave estable del paso: `seccion`, o `seccion.pregunta` en modo `question`, con `@elemento`
   * al final en una sección repetida. La portada es `@cover` y la revisión `@review`.
   */
  key: string;
  /** El id de la sección, o `null` en la portada y en la revisión. */
  sectionId: string | null;
  /** El id del elemento, o `null` si la sección no se repite. */
  elementId: string | null;
  /** El id de la pregunta en modo `question`, o `null`. */
  questionId: string | null;
  /** Por qué cambió. */
  reason: KapiQuestionnaireStepReason;
};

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
   * aviso y conserva las respuestas. Si falla con un `KapiQuestionnaireSubmitError`, el aviso dice
   * su mensaje.
   */
  onSubmit: (answers: KapiFormAnswers) => void | Promise<void>;
  /** La app está enviando por su cuenta: los botones quedan deshabilitados. */
  submitting?: boolean | undefined;
  /**
   * El paso que se muestra, controlado: `0` es el primero, `-1` la portada
   * (`KAPI_QUESTIONNAIRE_COVER_STEP`) y el que sigue al último, la revisión. Va junto con
   * `onStepChange`. Un paso más allá del primero incompleto se recorta a ese, y `onStepChange`
   * avisa con `reason: "clamp"`. El recorte vale hasta que `step` cambie: si la app no lo aplica,
   * el mismo número no se vuelve a recortar en cada render. La excepción es un borrador que llega
   * después: si `value` cambia desde afuera y `step` sigue siendo el pedido, se resuelve de nuevo.
   * @default undefined (el recorrido lleva el paso por su cuenta)
   */
  step?: number | undefined;
  /**
   * El paso inicial, cuando el recorrido lo lleva por su cuenta (sin `step`). Se recorta igual.
   * @default -1 (la portada), o 0 con `cover={false}`
   */
  defaultStep?: number | undefined;
  /**
   * Recibe el paso al que se va y, en el segundo argumento, su clave y el motivo. Se llama también
   * sin `step`, y cuando el paso pedido se recorta, para que la app corrija el suyo.
   * @default undefined
   */
  onStepChange?: ((step: number, change: KapiQuestionnaireStepChange) => void) | undefined;
  /**
   * Errores que no salen del evaluador, por ejemplo los de una API que respondió 422. Al llegar, el
   * recorrido va al paso del primero, muestra cada texto en su campo y en el resumen, y le da el
   * foco al resumen. Los de una pregunta oculta o que no existe se ignoran, y también una entrada
   * que no es un error (`null`, un número). «Llegar» es traer un error que la lista anterior no
   * tenía, o cualquier lista con errores después de que un envío terminó; mientras se envía, la
   * misma lista en un arreglo nuevo no mueve nada.
   * @default undefined
   */
  errors?: readonly KapiQuestionnaireError[] | undefined;
  /**
   * Recibe los errores que quedan cuando la persona cambia una respuesta que tenía uno. El texto de
   * esa respuesta se oculta igual, aunque la app no actualice `errors`.
   * @default undefined
   */
  onErrorsChange?: ((errors: KapiQuestionnaireError[]) => void) | undefined;
  /**
   * El texto del aviso de envío fallido, que pone la app. Con un valor, el aviso se muestra junto a
   * «Enviar» aunque `onSubmit` no haya rechazado, y le gana al mensaje de un rechazo. `""`,
   * `false`, `null` y `undefined` son «sin valor». Mientras el paso muestra su resumen de errores,
   * el aviso no se dibuja: hay un solo anuncio a la vez.
   * @default undefined (el mensaje del rechazo, o `labels.submitErrorDescription`)
   */
  submitError?: ReactNode | undefined;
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
  /**
   * Dónde se apoya cada pregunta de un paso: `plain` las deja sueltas, una debajo de la otra, y
   * `card` dibuja cada una en su tarjeta, para ver dónde termina una y empieza la siguiente cuando
   * hay varias por paso. El encabezado del paso, el resumen de errores, los bloques informativos
   * (que ya son un recuadro) y los botones quedan fuera de las tarjetas. Con `card`, el recorrido
   * va sobre el fondo de la página, no dentro de otra tarjeta.
   * @default "plain"
   */
  questionSurface?: KapiQuestionSurface | undefined;
  /** Textos propios: cualquier clave de `DEFAULT_QUESTIONNAIRE_LABELS`. */
  labels?: KapiLabelsOverride<KapiQuestionnaireLabels> | undefined;
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
  /** Clase del `<div>` raíz. */
  className?: string | undefined;
  /** `id` del `<div>` raíz. */
  id?: string | undefined;
};

type Position = { key: string; sectionId: string; elementId: string | null };
/**
 * Lo último que se mostró: el paso (`requested`, ya corregido), el número que se había pedido
 * (`asked`), si ese pedido se recortó y sigue sin aplicarse (`clamped`), con qué respuestas, qué
 * paso era y qué pasos había.
 */
type Shown = {
  requested: number;
  asked: number;
  clamped: boolean;
  answers: KapiFormAnswers;
  position: Position | null;
  shownKey: string;
  keys: string[];
};

const NO_ERRORS: readonly KapiQuestionnaireError[] = [];
const NONE_DISMISSED: ReadonlySet<string> = new Set();
const isShown = (node: ReactNode): boolean =>
  node !== undefined && node !== null && node !== false && node !== "";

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
  step: stepProp,
  defaultStep,
  onStepChange,
  errors: errorsProp,
  onErrorsChange,
  submitError,
  cover,
  review = true,
  saveStatus,
  onUpload,
  renderQuestion,
  questionSurface = "plain",
  labels,
  ref,
  className,
  id
}: KapiQuestionnaireRunnerProps) => {
  const tx = withLabels(DEFAULT_QUESTIONNAIRE_LABELS, labels);
  const providerLocale = useKapiLocale();
  const locale = localeProp ?? providerLocale ?? "es";
  const baseId = useId();

  const [answers, writeAnswers] = useControllableAnswers(value, defaultValue ?? EMPTY_FORM_ANSWERS, onChange);
  // Las respuestas que armó el recorrido. Unas que no están acá llegaron de afuera (un borrador).
  const ownAnswers = useRef(new WeakSet<KapiFormAnswers>());
  const updateAnswers = useCallback<UpdateFormAnswers>(
    (change) =>
      writeAnswers((latest) => {
        const next = change(latest);
        if (next !== latest) ownAnswers.current.add(next);
        return next;
      }),
    [writeAnswers]
  );
  const hasCover = cover !== false;
  const [innerStep, setInnerStep] = useState(defaultStep ?? (hasCover ? KAPI_QUESTIONNAIRE_COVER_STEP : 0));
  const controlledStep = stepProp !== undefined;
  const requested = controlledStep ? stepProp : innerStep;
  // La clave del paso cuyos errores se muestran: sólo después de intentar seguir.
  const [attempted, setAttempted] = useState<string | null>(null);
  const [summaryFocus, setSummaryFocus] = useState(0);
  const [sending, setSending] = useState(false);
  // El último envío falló: con su texto propio, o `undefined` para el de siempre.
  const [failure, setFailure] = useState<{ message: string | undefined } | null>(null);
  // Los lugares con un error de afuera cuya respuesta la persona ya cambió.
  const [dismissed, setDismissed] = useState(NONE_DISMISSED);

  const headingRef = useRef<HTMLElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const shown = useRef<Shown | null>(null);
  // Al llegar al paso, el foco va al resumen y no al encabezado.
  const wantsSummary = useRef(false);
  // El paso que pidió el propio recorrido (un botón, un error): al llegar no se recorta.
  const granted = useRef<number | null>(null);
  // Un envío terminó y todavía no se miró la lista de errores que dejó.
  const settled = useRef(false);
  const seenErrors = useRef<readonly KapiQuestionnaireError[]>(NO_ERRORS);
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
  const externalErrors = useMemo(
    () => (errorsProp === undefined ? NO_ERRORS : placeableExternalErrors(errorsProp)),
    [errorsProp]
  );

  /** El paso pedido desde afuera: nunca más allá del primero incompleto. */
  const clamp = (target: number): number =>
    clampFormStep(target, {
      count: steps.length,
      firstIncomplete: firstStepWithErrors(steps, evaluation.errors),
      cover: hasCover,
      review
    });
  /** El paso que pidió el recorrido: sólo dentro del rango. */
  const bound = (target: number): number =>
    clampFormStep(target, { count: steps.length, firstIncomplete: -1, cover: hasCover, review });

  // Dónde está: `-1` la portada, `steps.length` la revisión. Un paso recién pedido desde afuera se
  // recorta; si nadie pidió nada y los pasos cambiaron, sigue al mismo paso (o al anterior más
  // cercano). Un pedido ya respondido que la app todavía no corrigió (`step` sigue con el número
  // viejo) no es un pedido nuevo, salvo que se haya recortado y las respuestas cambien desde
  // afuera: es el borrador que llegó después, y el paso de la URL se resuelve otra vez.
  const last = shown.current;
  const stale = last !== null && last.asked === requested && last.requested !== requested;
  const draftArrived =
    last !== null && last.clamped && answers !== last.answers && !ownAnswers.current.has(answers);
  const followed = last !== null && (last.requested === requested || (stale && !draftArrived));
  let shownAt: number;
  if (!followed) shownAt = granted.current === requested ? bound(requested) : clamp(requested);
  else if (last.shownKey === COVER_STEP_KEY)
    shownAt = hasCover ? KAPI_QUESTIONNAIRE_COVER_STEP : clamp(requested);
  else if (last.shownKey === REVIEW_STEP_KEY)
    shownAt = review && steps.length > 0 ? steps.length : clamp(requested);
  else
    shownAt =
      last.position === null ? clamp(requested) : locateFormStep(steps, mode, last.position, last.keys);

  const onCover = shownAt === KAPI_QUESTIONNAIRE_COVER_STEP;
  const onReview = steps.length > 0 && shownAt >= steps.length;
  const index = onCover || onReview ? -1 : shownAt;
  const step = index === -1 ? undefined : steps[index];
  const stepKey = step === undefined ? null : formStepKey(step, mode);
  const shownKey = onCover ? COVER_STEP_KEY : onReview ? REVIEW_STEP_KEY : (stepKey ?? "");

  const changeOf = (target: number, reason: KapiQuestionnaireStepReason): KapiQuestionnaireStepChange => {
    const to = steps[target];
    if (to === undefined) {
      const key = target < 0 ? COVER_STEP_KEY : REVIEW_STEP_KEY;
      return { key, sectionId: null, elementId: null, questionId: null, reason };
    }
    return {
      key: publicStepKey(to, mode),
      sectionId: to.sectionId,
      elementId: to.elementId,
      questionId: mode === "question" ? (to.questionIds[0] ?? null) : null,
      reason
    };
  };

  /** Pide un paso: lo guarda si el recorrido lleva el paso, y avisa siempre. */
  const requestStep = (target: number, reason: KapiQuestionnaireStepReason) => {
    if (target === requested) return;
    granted.current = target;
    if (!controlledStep) setInnerStep(target);
    onStepChange?.(target, changeOf(target, reason));
  };
  const busy = submitting || sending;
  // Lo que necesitan los efectos, del último render.
  const live = useRef({ shownAt, requested, steps, shownKey, stepKey, followed, requestStep, answers, busy });
  live.current = { shownAt, requested, steps, shownKey, stepKey, followed, requestStep, answers, busy };

  // Lo mostrado no es lo pedido: se recortó, o los pasos cambiaron. El pedido se corrige.
  useEffect(() => {
    const now = live.current;
    if (shownAt !== requested) now.requestStep(shownAt, now.followed ? "shift" : "clamp");
  }, [shownAt, requested]);

  // Recuerda lo que se mostró y, si el paso cambió porque alguien lo pidió, el foco va a su encabezado
  // (o al resumen, si se llegó para corregir) y la página se desplaza hasta ahí.
  useEffect(() => {
    const now = live.current;
    const before = shown.current;
    const current = now.steps[now.shownAt];
    if (granted.current === now.requested) granted.current = null;
    shown.current = {
      requested: now.shownAt,
      asked: now.requested,
      // Recortado y sin aplicar: un pedido nuevo que no se pudo dar, o el mismo que sigue pendiente.
      clamped:
        now.shownAt !== now.requested &&
        (!now.followed || (before !== null && before.clamped && before.asked === now.requested)),
      answers: now.answers,
      position:
        current === undefined || now.stepKey === null
          ? null
          : { key: now.stepKey, sectionId: current.sectionId, elementId: current.elementId },
      shownKey: now.shownKey,
      keys: now.steps.map((item) => formStepKey(item, mode))
    };
    if (before === null || before.shownKey === now.shownKey || before.requested === now.requested) return;
    if (wantsSummary.current && summaryRef.current !== null) {
      wantsSummary.current = false;
      summaryRef.current.focus();
      return;
    }
    wantsSummary.current = false;
    setAttempted(null);
    setFailure(null);
    const heading = headingRef.current;
    if (heading === null) return;
    heading.focus({ preventScroll: true });
    // Donde el elemento no sabe desplazarse (jsdom, en las pruebas de quien usa el recorrido) alcanza con el foco.
    if (typeof heading.scrollIntoView !== "function") return;
    heading.scrollIntoView({ behavior: prefersReducedMotion(heading) ? "auto" : "smooth", block: "start" });
  }, [shownAt, requested, shownKey, steps, mode]);

  useEffect(() => {
    if (summaryFocus === 0 || summaryRef.current === null) return;
    wantsSummary.current = false;
    summaryRef.current.focus();
  }, [summaryFocus]);

  // Llegaron errores de afuera: al paso del primero que se pueda ubicar, con el foco en el resumen.
  // La misma lista (o la misma con alguno menos) no es una llegada, salvo que un envío haya
  // terminado desde la última vez que se miró: el servidor volvió a rechazar. Mientras se envía
  // todavía no respondió nadie, así que un arreglo nuevo con lo mismo no mueve nada.
  useEffect(() => {
    const now = live.current;
    const before = seenErrors.current;
    seenErrors.current = externalErrors;
    const answered = settled.current && !now.busy;
    if (answered) settled.current = false;
    if (externalErrors.length === 0) return;
    if (!answered && isSameOrFewerErrors(externalErrors, before)) return;
    setDismissed(NONE_DISMISSED);
    const target = firstExternalErrorStep(now.steps, externalErrors);
    if (target === -1) return;
    wantsSummary.current = true;
    now.requestStep(target, "errors");
    setSummaryFocus((n) => n + 1);
  }, [externalErrors]);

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

  /** Un botón: va a ese paso, tal cual. El recorte es para lo que se pide desde afuera. */
  const goTo = (target: number) => {
    setAttempted(null);
    setFailure(null);
    requestStep(bound(target), "navigation");
  };

  const showErrors = (target: number) => {
    const wrong = steps[target];
    if (wrong === undefined) return;
    setAttempted(formStepKey(wrong, mode));
    wantsSummary.current = true;
    requestStep(target, "errors");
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
    setFailure(null);
    let result: void | Promise<void>;
    try {
      result = onSubmit(evaluation.cleaned);
    } catch (reason) {
      settled.current = true;
      setFailure({ message: submitErrorMessage(reason) });
      return;
    }
    if (result === undefined || typeof result.then !== "function") {
      // Sin promesa no se sabe cuándo responde el servidor: el envío cuenta como terminado, y con
      // `submitting` recién cuando la app deja de enviar.
      settled.current = true;
      return;
    }
    setSending(true);
    result.then(
      () => {
        if (!mounted.current) return;
        settled.current = true;
        setSending(false);
      },
      (reason: unknown) => {
        if (!mounted.current) return;
        settled.current = true;
        setSending(false);
        setFailure({ message: submitErrorMessage(reason) });
      }
    );
  };

  const next = () => {
    if (busy || step === undefined) return;
    if (formStepErrors(evaluation.errors, step).length > 0) {
      showErrors(index);
      return;
    }
    if (index < steps.length - 1) {
      goTo(index + 1);
      return;
    }
    if (!review) {
      submit();
      return;
    }
    // A la revisión se llega con todo bien: si quedó algo mal en otro paso, se va a ese.
    const wrong = firstStepWithErrors(steps, evaluation.errors);
    if (wrong === -1) goTo(steps.length);
    else showErrors(wrong);
  };

  const status =
    saveStatus === undefined ? null : typeof saveStatus === "string" ? (
      <KapiSaveStatus status={saveStatus} />
    ) : (
      <KapiSaveStatus {...saveStatus} />
    );

  // El aviso de envío fallido: lo que pasa la app, el mensaje del rechazo, o el texto de siempre.
  // Un `submitError` vacío (`""`, `false`, `null`) es «sin valor».
  const failureText: ReactNode = isShown(submitError)
    ? submitError
    : failure === null
      ? null
      : (failure.message ?? tx.submitErrorDescription);

  if (onCover && cover !== false) {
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
        headingRef={headingRef}
        onStart={() => goTo(0)}
      />
    );
  }

  if (onReview) {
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
          failure={failureText}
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
  // El `id` del DOM no es la clave de la respuesta: el id de un elemento puede traer espacios.
  const fieldId = (questionId: string) => formFieldId(baseId, questionId, step.elementId);
  const isLast = index === steps.length - 1;
  const sendsNow = isLast && !review;

  const stepErrors = attempted === stepKey ? formStepErrors(evaluation.errors, step) : [];
  const placeOf = (questionId: string) => ({
    sectionId: step.sectionId,
    elementId: step.elementId,
    questionId
  });
  // El error de afuera se ve sin haber intentado seguir, y le gana al del evaluador: es el que
  // explica por qué la persona está de vuelta en este paso.
  const errorOf = (questionId: string): string | undefined => {
    const external = externalErrorMessage(externalErrors, dismissed, placeOf(questionId));
    if (external !== undefined) return external;
    const error = stepErrors.find((e) => e.questionId === questionId);
    const question = section?.questions.find((q) => q.id === questionId);
    return error === undefined || question === undefined
      ? undefined
      : formErrorMessage(tx, error, locale, question);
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

  const change = (questionId: string, next: KapiFormValue | undefined) => {
    updateAnswers((latest) => writeFormAnswer(latest, placeOf(questionId), next));
    // La respuesta cambió: el error de afuera hablaba de la anterior.
    const place = externalErrorPlace(placeOf(questionId));
    if (dismissed.has(place) || !externalErrors.some((error) => externalErrorPlace(error) === place)) return;
    const hidden = new Set(dismissed).add(place);
    setDismissed(hidden);
    onErrorsChange?.(externalErrors.filter((error) => !hidden.has(externalErrorPlace(error))));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Una fecha escrita que no se aceptó: el evaluador no la ve, porque la respuesta sigue siendo la anterior.
    const rejected = Array.from(event.currentTarget.querySelectorAll("input")).find(
      (input) => input.validity.customError && !input.disabled
    );
    if (rejected) {
      rejected.focus();
      return;
    }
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
              surface={questionSurface}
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
          {/* Un solo anuncio a la vez: con el resumen a la vista, el aviso del envío espera. */}
          {isShown(failureText) && sendsNow && summary.length === 0 && (
            <KapiAlert tone="danger" title={tx.submitErrorTitle}>
              {failureText}
            </KapiAlert>
          )}
        </KapiStack>
      </form>
    </KapiStack>
  );
};
