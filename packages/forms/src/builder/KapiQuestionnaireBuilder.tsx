import {
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import type { FocusEvent, FormEvent, KeyboardEvent, ReactElement } from "react";
import {
  KapiAlert,
  KapiBox,
  KapiButton,
  KapiCard,
  KapiCluster,
  KapiEmpty,
  KapiInput,
  KapiOffcanvas,
  KapiSplit,
  KapiStack,
  KapiText,
  KapiTextarea,
  KapiVisuallyHidden,
  useKapiLocale,
  useMediaQuery
} from "@kapiuara/ui";
import { KAPI_FORM_QUESTION_TYPES } from "../model";
import { fieldIdPart } from "../runner/fieldIdLogic";
import {
  bringsNewErrors,
  countToFix,
  withPositions,
  currentErrors,
  errorOwner,
  errorsInOrder,
  firstError,
  isErrorOf,
  NO_ERRORS
} from "./builderErrorsLogic";
import type { KapiQuestionnaireBuilderError } from "./builderErrorsLogic";
import { BuilderApiContext, BuilderDataContext, cardKey, ownerKey, targetKeys } from "./builderContext";
import type {
  ApplyOptions,
  BuilderApi,
  BuilderData,
  BuilderDialog,
  BuilderOperation
} from "./builderContext";
import { BuilderDialogs } from "./BuilderDialogs";
import { BuilderIndex } from "./BuilderIndex";
import { BuilderPreview } from "./BuilderPreview";
import type { KapiQuestionnaireBuilderProps } from "./builderProps";
import { BuilderToolbar, FoldButtons } from "./BuilderToolbar";
import { allQuestions, findOwner, findQuestion, idsOf, sectionsOf } from "./draftLogic";
import { createBuilderIds } from "./idLogic";
import { withBuilderLabels } from "./labels";
import type { PreviewStart } from "./previewLogic";
import { drawnQuestionFields, drawnSectionFields, offersFrom } from "./propertiesLogic";
import { SectionBlock } from "./SectionBlock";
import { addSection, updateQuestionnaire } from "./structureLogic";
import { summarizeQuestionnaire } from "./summaryLogic";
import { readText, writeText } from "./textEditLogic";
import { longTextErrors, nearLimit, samePlace, withLongTexts } from "./textLimitsLogic";
import type { KapiBuilderOwner, KapiBuilderTarget } from "./types";
import { useAnnouncement, useBuilderFocus } from "./useBuilderFocus";
import { useBuilderHistory } from "./useBuilderHistory";

export type { KapiQuestionnaireBuilderProps };

/** Hasta tantas preguntas todas las secciones empiezan desplegadas; con más, sólo la primera. */
const UNFOLDED_UP_TO = 40;
/** Donde los botones de una fila no entran al lado de su texto. */
const NARROW = "(max-width: 575px)";
const NO_LISTS: never[] = [];
const NO_LOCALES: never[] = [];

/** Un campo donde se escribe: ahí Ctrl+Z ya hace algo por su cuenta. */
const isTextField = (element: Element): boolean =>
  element.matches("textarea, input:not([type=checkbox]):not([type=radio]):not([type=button])");

/** La pregunta o la sección de un lugar. */
const ownerOf = (target: KapiBuilderTarget): KapiBuilderOwner | null => {
  if (target.kind === "questionnaire") return null;
  if (target.kind === "condition") return target.owner;
  return target.kind === "option" ? { kind: "question", questionId: target.questionId } : target;
};

/** La parte de la pantalla que es ese lugar: si el foco ya está ahí, no se mueve. */
const partOf = (target: KapiBuilderTarget): string | undefined => {
  switch (target.kind) {
    case "questionnaire":
      return undefined;
    case "option":
      return `card.${target.list}.${target.questionId}.${target.optionId}`;
    case "condition":
      return `card.${ownerKey(target.owner, `visibleIf.${target.index}`)}`;
    default:
      return cardKey(target);
  }
};

/** Dónde se corrige un error, de lo más preciso a lo menos. */
const errorKeys = (error: KapiQuestionnaireBuilderError): string[] => {
  const owner = errorOwner(error);
  if (owner === null) return [`root.${error.field}`, "root.alert", ...targetKeys({ kind: "questionnaire" })];
  const { field, itemId, index, part } = error;
  const entry = itemId ?? index;
  return [
    ...(part === undefined
      ? []
      : [ownerKey(owner, entry === undefined ? `${field}.${part}` : `${field}.${entry}.${part}`)]),
    ...(itemId === undefined ? [] : [ownerKey(owner, `${field}.${itemId}`)]),
    ...(index === undefined ? [] : [ownerKey(owner, `${field}.${index}`)]),
    ownerKey(owner, field),
    ownerKey(owner, "alert"),
    ownerKey(owner)
  ];
};

/**
 * Arma un `KapiQuestionnaire`: secciones y preguntas, las propiedades de cada tipo, las condiciones y
 * una vista previa. Es controlado y no guarda ni publica: la app recibe el cuestionario en cada
 * cambio, incompleto o no, y le devuelve los errores que encuentre.
 */
export const KapiQuestionnaireBuilder = ({
  questionnaire,
  onChange,
  errors = NO_ERRORS,
  createId,
  types = KAPI_FORM_QUESTION_TYPES,
  hiddenProperties,
  locks,
  readOnly = false,
  maxConditions,
  lists = NO_LISTS,
  allowCustomList = false,
  defaultAllowNotApplicable = false,
  readOnlyTitle = false,
  maxLengths,
  locale,
  locales = NO_LOCALES,
  preview: previewOptions,
  surface = "page",
  actions,
  sectionLevel = 2,
  labels,
  onKeyDown,
  onInput,
  onBlur,
  ref,
  ...rest
}: KapiQuestionnaireBuilderProps) => {
  const provided = useKapiLocale();
  const tx = useMemo(() => withBuilderLabels(labels), [labels]);
  const [chosenLocale, setChosenLocale] = useState<string | null>(null);
  const editing = chosenLocale ?? locale ?? locales[0]?.id ?? provided ?? "es";
  const text = useMemo(() => ({ locale: editing, base: locales[0]?.id }), [editing, locales]);

  const baseId = useId();
  const domId = useCallback((key: string) => `${baseId}-${fieldIdPart(key)}`, [baseId]);
  const { announcement, announce } = useAnnouncement();
  const { can, dispatch, current, history, answer } = useBuilderHistory(questionnaire, onChange);
  const { request, forget } = useBuilderFocus(domId, answer);

  const [opened, setOpened] = useState<KapiBuilderOwner | null>(null);
  const [startFolded] = useState<ReadonlySet<string>>(() =>
    allQuestions(questionnaire).length <= UNFOLDED_UP_TO
      ? new Set()
      : new Set(
          sectionsOf(questionnaire)
            .slice(1)
            .map((section) => section.id)
        )
  );
  const [folded, setFolded] = useState(startFolded);
  const [dialog, setDialog] = useState<BuilderDialog | null>(null);
  const [preview, setPreview] = useState<{ start: PreviewStart | null } | null>(null);
  const [indexOpen, setIndexOpen] = useState(false);

  // Lo abierto deja de estarlo si se quitó, o si la app trajo otro cuestionario.
  const open = opened !== null && findOwner(questionnaire, opened) !== undefined ? opened : null;
  const openKey = open === null ? null : ownerKey(open);

  const reveal = useCallback(
    (target: KapiBuilderTarget) => {
      if (target.kind === "questionnaire") return;
      const owner = ownerOf(target);
      if (owner?.kind !== "question") return;
      const section = findQuestion(current.current, owner.questionId)?.section.id;
      if (section === undefined) return;
      setFolded((before) => {
        if (!before.has(section)) return before;
        const next = new Set(before);
        next.delete(section);
        return next;
      });
    },
    [current]
  );

  // Lo que puede cambiar en cada render y `apply` lee al usarse, así no cambia con cada tecla.
  const [defaultCreateId] = useState(() => createBuilderIds());
  const latest = useRef({ createId: createId ?? defaultCreateId, locks, tx, readOnly });
  useLayoutEffect(() => {
    latest.current = { createId: createId ?? defaultCreateId, locks, tx, readOnly };
  });
  /** El campo donde se escribió algo que no llegó a ser un cambio: su Ctrl+Z es del navegador. */
  const typed = useRef<EventTarget | null>(null);

  const apply = useCallback(
    (operation: BuilderOperation, { group, at, say }: ApplyOptions = {}) => {
      const { tx: words, readOnly: fixed, ...options } = latest.current;
      if (fixed) return;
      const change = operation(current.current, options);
      if (change.refused !== null) {
        const { code, reason } = change.refused;
        if (reason !== undefined) announce(reason);
        else if (code === "limit") announce(words.tooManyQuestions);
        return;
      }
      typed.current = null;
      dispatch({
        type: "edit",
        questionnaire: change.questionnaire,
        group,
        focus: at ?? change.focus
      });
      if (say !== undefined) announce(say(change));
      const { focus } = change;
      if (focus === null) {
        forget();
        return;
      }
      reveal(focus);
      const owner = ownerOf(focus);
      const isNew =
        (focus.kind === "question" &&
          change.created.some((made) => made.kind === "question" && made.id === focus.questionId)) ||
        (focus.kind === "section" &&
          change.created.some((made) => made.kind === "section" && made.id === focus.sectionId));
      if (isNew && owner !== null) {
        setOpened(owner);
        request({ keys: [ownerKey(owner, "title"), ownerKey(owner)], edit: true });
      } else request({ stay: partOf(focus), keys: targetKeys(focus), edit: true });
    },
    [announce, current, dispatch, forget, request, reveal]
  );

  const travel = useCallback(
    (type: "undo" | "redo") => {
      const { tx: words, readOnly: fixed } = latest.current;
      const before = history.current.present;
      if (fixed || dispatch({ type }).present === before) return;
      typed.current = null;
      announce(type === "undo" ? words.undone : words.redone);
      const { focus } = history.current;
      const other = type === "undo" ? "root.redo" : "root.undo";
      if (focus === null) {
        request({ keys: [], ifLost: [other, `root.${type}`], edit: true });
        return;
      }
      reveal(focus);
      const owner = ownerOf(focus);
      if (owner !== null && focus.kind !== owner.kind) setOpened(owner);
      request({ stay: partOf(focus), keys: targetKeys(focus), ifLost: [other], edit: true });
    },
    [announce, dispatch, history, request, reveal]
  );

  const openNow = useRef(openKey);
  useLayoutEffect(() => {
    openNow.current = openKey;
  });
  const toggle = useCallback(
    (owner: KapiBuilderOwner) => {
      const key = ownerKey(owner);
      const closes = openNow.current === key;
      setOpened(closes ? null : owner);
      // El título de una pregunta se queda con el foco: es el que la abre y la cierra. El de una
      // sección la pliega, así que «Editar» lleva a su primer campo.
      request({ keys: !closes && owner.kind === "section" ? [ownerKey(owner, "title"), key] : [key] });
    },
    [request]
  );
  const fold = useCallback((sectionId: string) => {
    setFolded((before) => {
      const next = new Set(before);
      if (!next.delete(sectionId)) next.add(sectionId);
      return next;
    });
  }, []);
  const go = useCallback(
    (owner: KapiBuilderOwner) => {
      reveal(owner);
      if (owner.kind === "question") setOpened(owner);
      else setFolded((before) => new Set([...before].filter((id) => id !== owner.sectionId)));
      request({
        keys: owner.kind === "question" ? [ownerKey(owner, "title"), ownerKey(owner)] : [ownerKey(owner)]
      });
    },
    [request, reveal]
  );
  const startPreview = useCallback((start: PreviewStart | null) => setPreview({ start }), []);
  const exitPreview = () => {
    const start = preview?.start;
    setPreview(null);
    const owner: KapiBuilderOwner | null =
      start == null
        ? null
        : start.questionId === undefined
          ? { kind: "section", sectionId: start.sectionId }
          : { kind: "question", questionId: start.questionId };
    request({ keys: owner === null ? ["root.preview"] : [ownerKey(owner), "root.preview"] });
  };

  // Los errores que llegan: se guarda con qué cuestionario, para ocultar cada uno cuando su campo cambia.
  const [arrival, setArrival] = useState({ errors: NO_ERRORS, questionnaire, turn: 0 });
  if (arrival.errors !== errors) {
    const fresh = bringsNewErrors(errors, arrival.errors);
    setArrival({
      errors,
      questionnaire: fresh ? questionnaire : arrival.questionnaire,
      turn: arrival.turn + (fresh ? 1 : 0)
    });
  }
  const offers = useMemo(() => offersFrom(hiddenProperties), [hiddenProperties]);
  const longErrors = useMemo(
    () =>
      longTextErrors(questionnaire, maxLengths, (length, max, written) => {
        const other = locales.length > 1 && written !== undefined && written !== editing;
        return tx.textTooLong(
          length,
          max,
          other ? (locales.find(({ id }) => id === written)?.label ?? written) : null
        );
      }).filter(
        // Lo que no tiene campo tampoco se puede acortar aquí.
        (error) => {
          const owner = errorOwner(error);
          if (owner === null)
            return (
              offers(`questionnaire.${error.field as "title"}`) && !(error.field === "title" && readOnlyTitle)
            );
          if (error.part?.startsWith("image.") === true && !offers("option.image")) return false;
          if (owner.kind === "question") {
            const question = findQuestion(questionnaire, owner.questionId)?.question;
            return question !== undefined && drawnQuestionFields(question, offers).has(error.field);
          }
          const section = sectionsOf(questionnaire).find(({ id }) => id === owner.sectionId);
          return section !== undefined && drawnSectionFields(section, offers, true).has(error.field);
        }
      ),
    [questionnaire, maxLengths, locales, editing, tx, offers, readOnlyTitle]
  );
  // Escribiendo, el error aparece debajo del campo que ya tiene el foco: se dice una vez, al pasarse.
  const longBefore = useRef(longErrors);
  useEffect(() => {
    const before = longBefore.current;
    longBefore.current = longErrors;
    if (longErrors.length <= before.length) return;
    const passed = longErrors.find((error) => !before.some((old) => samePlace(old, error)));
    if (passed !== undefined) announce(passed.message);
  }, [announce, longErrors]);
  const shownErrors = useMemo(
    () =>
      withPositions(
        withLongTexts(currentErrors(errors, arrival.questionnaire, questionnaire), longErrors),
        questionnaire
      ),
    [errors, arrival.questionnaire, questionnaire, longErrors]
  );
  const summary = useMemo(() => {
    const whole = summarizeQuestionnaire(questionnaire);
    // Sin su campo, el título lo pone la app: que falte no se corrige aquí.
    return offers("questionnaire.title")
      ? whole
      : { ...whole, issues: whole.issues.filter(({ path }) => path !== "title") };
  }, [questionnaire, offers]);
  const goTo = useCallback(
    (error: KapiQuestionnaireBuilderError) => {
      const owner = errorOwner(error);
      setPreview(null);
      setDialog(null);
      if (owner !== null) {
        reveal(owner);
        setOpened(owner);
      }
      request({ keys: errorKeys(error) });
    },
    [request, reveal]
  );
  /** El error al que llevó el botón la última vez: el próximo clic va al que sigue. */
  const visited = useRef<KapiQuestionnaireBuilderError | null>(null);
  // Dos mensajes del mismo campo son una sola parada.
  const stops = errorsInOrder(shownErrors, questionnaire).filter(
    (error, i, all) => all.findIndex((other) => samePlace(other, error)) === i
  );
  const goToNextError = () => {
    const last = visited.current;
    const at = last === null ? -1 : stops.findIndex((error) => samePlace(error, last));
    const next = stops[(at + 1) % stops.length];
    if (next === undefined) return;
    visited.current = next;
    goTo(next);
  };
  const placeOf = useCallback(
    (error: KapiQuestionnaireBuilderError): string | null => {
      const owner = errorOwner(error);
      if (owner === null)
        return error.field === "title"
          ? tx.questionnaireTitle
          : error.field === "description"
            ? tx.questionnaireDescription
            : null;
      for (const [i, section] of summary.sections.entries()) {
        if (owner.kind === "section" && section.sectionId === owner.sectionId)
          return tx.sectionName(i + 1, readText(section.title, text) || tx.untitled);
        const question = section.questions.find(
          ({ questionId }) => owner.kind === "question" && questionId === owner.questionId
        );
        if (question !== undefined)
          return tx.questionName(question.number, readText(question.title, text) || tx.untitled);
      }
      return null;
    },
    [summary, text, tx]
  );
  const attended = useRef(0);
  useEffect(() => {
    if (arrival.turn === attended.current) return;
    attended.current = arrival.turn;
    const first = firstError(arrival.errors, current.current);
    if (first === undefined) return;
    // Una validación que tarda llega mientras se escribe en otro lado: mover el foco partiría el texto.
    const active = document.activeElement;
    if (active !== null && isTextField(active)) {
      const place = placeOf(first);
      announce(place === null ? first.message : tx.errorIn(place, first.message));
      return;
    }
    // Con su posición, como los que están a la vista: así el botón lo reconoce y sigue con el próximo.
    visited.current = withPositions([first], current.current)[0] ?? null;
    goTo(first);
  }, [announce, arrival, current, goTo, placeOf, tx]);

  // El índice puede ir un paso atrás mientras se escribe.
  const indexSummary = useDeferredValue(summary);
  const indexErrors = useDeferredValue(shownErrors);
  const errorsOf = (owner: KapiBuilderOwner | null) => shownErrors.filter((error) => isErrorOf(error, owner));
  const toFix = summary.sections.reduce(
    (sum, section) =>
      section.questions.reduce(
        (inside, { issues, questionId }) =>
          inside + countToFix(issues, errorsOf({ kind: "question", questionId })),
        sum + countToFix(section.issues, errorsOf({ kind: "section", sectionId: section.sectionId }))
      ),
    countToFix(summary.issues, errorsOf(null))
  );

  const narrow = useMediaQuery(NARROW);
  const api = useMemo<BuilderApi>(
    () => ({ tx, readOnly, narrow, sectionLevel, domId, apply, toggle, fold, ask: setDialog, startPreview }),
    [tx, readOnly, narrow, sectionLevel, domId, apply, toggle, fold, startPreview]
  );
  const data = useMemo<BuilderData>(
    () => ({
      questionnaire,
      text,
      types,
      offers,
      locks,
      lists,
      customList: allowCustomList,
      defaultAllowNotApplicable,
      maxLengths,
      maxConditions,
      errors: shownErrors
    }),
    [
      questionnaire,
      text,
      types,
      offers,
      locks,
      lists,
      allowCustomList,
      defaultAllowNotApplicable,
      maxLengths,
      maxConditions,
      shownErrors
    ]
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    const { target } = event;
    if (event.defaultPrevented || readOnly || preview !== null || !(target instanceof Element)) return;
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    // Un diálogo tiene lo suyo: ahí el atajo no cambia lo de atrás.
    if (!event.currentTarget.contains(target) || target.closest("dialog, [role=dialog]") !== null) return;
    const key = event.key.toLowerCase();
    const undo = key === "z" && !event.shiftKey;
    const redo = (key === "z" && event.shiftKey) || (key === "y" && event.ctrlKey);
    if (!undo && !redo) return;
    if (isTextField(target) && typed.current === target) return;
    event.preventDefault();
    travel(undo ? "undo" : "redo");
  };
  const handleInput = (event: FormEvent<HTMLElement>) => {
    typed.current = event.target;
  };
  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    onBlur?.(event);
    typed.current = null;
    dispatch({ type: "close_group" });
  };

  const rootErrors = errorsOf(null);
  const looseErrors = rootErrors.filter(
    ({ field }) => !((field === "title" || field === "description") && offers(`questionnaire.${field}`))
  );
  const rootHelp = (field: "title" | "description") => {
    const near = nearLimit(readText(questionnaire[field], text), maxLengths?.[`questionnaire.${field}`]);
    return near === null ? undefined : tx.textLength(near.length, near.max);
  };
  const rootText = (field: "title" | "description") => ({
    id: domId(`root.${field}`),
    value: readText(questionnaire[field], text),
    readOnly: readOnly || (field === "title" && readOnlyTitle),
    help: rootHelp(field),
    error: rootErrors.find((error) => error.field === field)?.message,
    errorAnnounce: false,
    onChange: (event: { target: { value: string } }) => {
      const next = writeText(questionnaire[field], event.target.value, text);
      apply(
        (q) => updateQuestionnaire(q, { [field]: next === "" && field === "description" ? undefined : next }),
        {
          group: `root.${field}`,
          at: { kind: "questionnaire" }
        }
      );
    }
  });
  const sections = summary.sections;
  const ids = idsOf(sectionsOf(questionnaire));
  const index = (onGo: (owner: KapiBuilderOwner) => void) => (
    // La columna le pone alto a lo que recibe y lo desliza por dentro. Una caja común deja al índice
    // con su alto natural; el índice solo, que es flexible, encogía el buscador para que entrara el resto.
    <KapiBox>
      <BuilderIndex
        summary={indexSummary}
        errors={indexErrors}
        text={text}
        tx={tx}
        openKey={openKey}
        startFolded={indexFolded}
        onGo={onGo}
      />
    </KapiBox>
  );
  const [indexFolded] = useState<ReadonlySet<string>>(
    () => new Set([...startFolded].map((sectionId) => ownerKey({ kind: "section", sectionId })))
  );
  const folding = {
    anyOpen: [...ids].some((id) => !folded.has(id)),
    anyFolded: [...ids].some((id) => folded.has(id)),
    onFoldAll: (all: boolean) => setFolded(all ? new Set(ids) : new Set())
  };
  const addLast = () => apply((q, options) => addSection(q, {}, options));

  const inPanel = (part: ReactElement) => (surface === "panels" ? <KapiCard>{part}</KapiCard> : part);
  const content = (
    <KapiStack>
      <BuilderToolbar
        can={can}
        {...folding}
        locales={locales}
        locale={editing}
        actions={actions}
        onUndo={() => travel("undo")}
        onRedo={() => travel("redo")}
        onLocale={setChosenLocale}
        errorCount={stops.length}
        onGoToErrors={goToNextError}
        onIndex={sections.length === 0 ? undefined : () => setIndexOpen(true)}
      />
      {looseErrors.length > 0 && (
        <KapiAlert tone="danger" role="none" id={domId("root.alert")} tabIndex={-1}>
          {looseErrors.map((error, i) => (
            <KapiText key={i}>{error.message}</KapiText>
          ))}
        </KapiAlert>
      )}
      {offers("questionnaire.title") && <KapiInput label={tx.questionnaireTitle} {...rootText("title")} />}
      {offers("questionnaire.description") && (
        <KapiTextarea label={tx.questionnaireDescription} autosize rows={2} {...rootText("description")} />
      )}
      {sections.length === 0 && (
        <KapiEmpty
          title={tx.emptyTitle}
          titleAs={`h${sectionLevel}`}
          description={readOnly ? undefined : tx.emptyDescription}
          action={!readOnly && <KapiButton onClick={addLast}>{tx.addSection}</KapiButton>}
        />
      )}
      {sections.map((section, i) => (
        <SectionBlock
          key={section.sectionId || `#${i}`}
          section={section}
          index={i}
          total={sections.length}
          folded={folded.has(section.sectionId)}
          text={text}
          openKey={openKey}
          errors={shownErrors}
          nested={surface !== "page"}
        />
      ))}
      {!readOnly && sections.length > 0 && (
        <KapiCluster>
          <KapiButton variant="outline" onClick={addLast}>
            {tx.addSection}
          </KapiButton>
        </KapiCluster>
      )}
    </KapiStack>
  );

  return (
    <BuilderApiContext value={api}>
      <BuilderDataContext value={data}>
        <KapiStack
          role="group"
          aria-label={tx.region}
          {...rest}
          ref={ref as never}
          onKeyDown={handleKeyDown}
          onInputCapture={handleInput}
          onInput={onInput}
          onPointerDownCapture={forget}
          onBlur={handleBlur}
        >
          <KapiVisuallyHidden role="status">{announcement}</KapiVisuallyHidden>
          {preview !== null ? (
            <BuilderPreview
              start={preview.start}
              options={previewOptions}
              toFix={toFix}
              onExit={exitPreview}
            />
          ) : (
            <>
              <KapiSplit
                stickySide
                collapse="hide"
                side={sections.length === 0 ? undefined : inPanel(index(go))}
              >
                {inPanel(content)}
              </KapiSplit>
              {indexOpen && (
                <KapiOffcanvas open title={tx.index} onClose={() => setIndexOpen(false)}>
                  <KapiStack>
                    <KapiCluster density="compact">
                      <FoldButtons {...folding} />
                    </KapiCluster>
                    {index((owner) => {
                      setIndexOpen(false);
                      go(owner);
                    })}
                  </KapiStack>
                </KapiOffcanvas>
              )}
            </>
          )}
          <BuilderDialogs dialog={dialog} />
        </KapiStack>
      </BuilderDataContext>
    </BuilderApiContext>
  );
};
