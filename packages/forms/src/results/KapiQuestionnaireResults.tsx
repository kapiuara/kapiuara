import { useRef } from "react";
import type { ReactNode, Ref } from "react";
import {
  KapiAlert,
  KapiBadge,
  KapiCard,
  KapiCluster,
  KapiFilterBar,
  KapiGrid,
  KapiProgress,
  KapiSelect,
  KapiSkeleton,
  KapiStack,
  KapiStat,
  KapiText,
  KapiTitle,
  KapiVisuallyHidden,
  useKapiFormatLocale,
  withLabels
} from "@kapiuara/ui";
import type { KapiLabelsOverride } from "@kapiuara/ui";
import { KapiQuestionResult } from "./KapiQuestionResult";
import { DEFAULT_QUESTIONNAIRE_RESULTS_LABELS, type KapiQuestionnaireResultsLabels } from "./labels";
import {
  canShowCounts,
  chosenOptions,
  cutLabelOf,
  withFilter,
  withoutRepeatedAnswers
} from "./resultsScreenLogic";
import type {
  KapiQuestionnaireResultsData,
  KapiResultFilterValue,
  KapiResultSection,
  KapiResultSectionSide
} from "./types";

export type KapiQuestionnaireResultsProps = {
  /** Los resultados, ya calculados. Mientras se piden otros (`loading`), los últimos que llegaron. */
  results: KapiQuestionnaireResultsData;
  /** El valor elegido en cada filtro. Lo guarda la app. */
  filterValue: KapiResultFilterValue;
  /** Cambió un filtro: recibe el valor entero, para pedir los resultados de ese corte. */
  onFilterChange: (value: KapiResultFilterValue) => void;
  /**
   * Se están pidiendo los resultados de otro filtro. La participación y los filtros quedan en su
   * lugar, con el foco; las preguntas se reemplazan por un esqueleto, porque las cifras del corte
   * anterior ya no son las del filtro elegido. Pásalo en el mismo render en que cambia
   * `filterValue`: sin él, las cifras de antes se verían con el nombre del filtro nuevo.
   * @default false
   */
  loading?: boolean | undefined;
  /**
   * Campos propios de la app en la barra de filtros, como un rango de fechas. Su valor lo guarda la
   * app; `activeFilterFields` y `onClearFilters` los suman a «Limpiar filtros».
   */
  filterFields?: ReactNode;
  /**
   * Cuántos de los campos de `filterFields` tienen un valor.
   * @default 0
   */
  activeFilterFields?: number | undefined;
  /**
   * Tocaron «Limpiar filtros». Reemplaza a `onFilterChange({})`, para vaciar de una vez los filtros
   * y los campos propios.
   */
  onClearFilters?: (() => void) | undefined;
  /** El nombre del corte. Sin esto, los valores elegidos («Norte, Mañana») o `labels.cut`. */
  cutLabel?: string | undefined;
  /** Lo que la app cuenta del corte (cuántas respuestas, desde y hasta cuándo), antes de las secciones. */
  cutSummary?: ReactNode;
  /** Acciones de la app, como sus botones de descarga. Cada una, un botón suelto. */
  actions?: ReactNode;
  /**
   * El nivel de encabezado de las secciones; las preguntas van en el siguiente.
   * @default 2
   */
  sectionLevel?: 2 | 3 | 4 | 5 | undefined;
  /**
   * Cuántos textos libres se ven antes de «Mostrar más».
   * @default 5
   */
  initialTexts?: number | undefined;
  /** Textos propios; pisan a los de `DEFAULT_QUESTIONNAIRE_RESULTS_LABELS`. */
  labels?: KapiLabelsOverride<KapiQuestionnaireResultsLabels> | undefined;
  /** Ref al elemento raíz. */
  ref?: Ref<HTMLElement> | undefined;
  /** Clase del elemento raíz. */
  className?: string | undefined;
  /** `id` del elemento raíz. */
  id?: string | undefined;
};

const QUESTION_HEADING = { 2: "h3", 3: "h4", 4: "h5", 5: "h6" } as const;

const Participation = ({
  results: { participation, included, pending, minimum },
  tx
}: {
  results: KapiQuestionnaireResultsData;
  tx: KapiQuestionnaireResultsLabels;
}) => {
  const { format } = new Intl.NumberFormat(useKapiFormatLocale());
  return (
    <KapiStack as="section" aria-label={tx.participation}>
      <KapiGrid min="sm">
        {/* Sin personas invitadas (una encuesta abierta) no hay participación que medir. */}
        {participation.invited > 0 && (
          <>
            <KapiStat label={tx.invited} value={format(participation.invited)} />
            <KapiStat
              label={tx.responded}
              value={format(participation.responded)}
              note={
                <KapiStack density="compact">
                  {participation.percentageText}
                  {/* Decorativa: el porcentaje ya está escrito, y la barra lo anunciaría redondeado. */}
                  <KapiProgress aria-hidden size="sm" value={participation.percentage} />
                </KapiStack>
              }
            />
          </>
        )}
        <KapiStat
          label={tx.answers}
          value={format(participation.answers)}
          note={
            <KapiStack density="compact">
              {tx.includedAndPending(included, pending)}
              <KapiText size="sm" muted>
                {tx.minimum(minimum)}
              </KapiText>
            </KapiStack>
          }
        />
      </KapiGrid>
    </KapiStack>
  );
};

const Filters = ({
  results: { filters },
  filterValue,
  onFilterChange,
  filterFields,
  activeFilterFields = 0,
  onClearFilters,
  actions,
  tx
}: Pick<
  KapiQuestionnaireResultsProps,
  | "results"
  | "filterValue"
  | "onFilterChange"
  | "filterFields"
  | "activeFilterFields"
  | "onClearFilters"
  | "actions"
> & {
  tx: KapiQuestionnaireResultsLabels;
}) => {
  const first = useRef<HTMLElement>(null);
  if (filters.length === 0 && !filterFields)
    return actions ? <KapiCluster justify="end">{actions}</KapiCluster> : null;
  const firstEnabled = filters.findIndex((filter) => !filter.disabled);
  const clear = () => {
    // El botón de limpiar se va al usarlo: el foco pasa al primer filtro habilitado en vez de perderse.
    first.current?.focus();
    if (onClearFilters) onClearFilters();
    else onFilterChange({});
  };
  return (
    <KapiFilterBar
      actions={actions}
      activeCount={chosenOptions(filters, filterValue).length + activeFilterFields}
      onClear={clear}
      // Un filtro que no entra se guarda: con el mínimo de la barra, el botón de la app bajaba solo a
      // un segundo renglón.
      minOverflow={1}
    >
      {filters.map((filter, i) => (
        <KapiSelect
          key={filter.id}
          ref={i === firstEnabled ? first : undefined}
          label={filter.label}
          disabled={filter.disabled}
          allOption={tx.allValues}
          options={filter.options.map(({ value, label, available }) => ({
            value,
            label,
            disabled: !available
          }))}
          value={filterValue[filter.id] ?? null}
          onChange={(next) => onFilterChange(withFilter(filterValue, filter.id, next))}
        />
      ))}
      {filterFields}
    </KapiFilterBar>
  );
};

const SectionCounts = ({
  section,
  minimum,
  cutLabel,
  tx
}: {
  section: KapiResultSection;
  minimum: number;
  cutLabel: string;
  tx: KapiQuestionnaireResultsLabels;
}) => {
  const line = (counts: KapiResultSectionSide | null, side: string) =>
    canShowCounts(counts, minimum) && (
      <KapiText size="sm" muted>
        {[
          section.cut !== null && side,
          tx.answersCount(counts.answers),
          counts.notApplicable > 0 && tx.notApplicableCount(counts.notApplicable)
        ]
          .filter(Boolean)
          .join(" · ")}
      </KapiText>
    );
  return (
    <KapiCluster density="relaxed">
      {line(section.total, tx.total)}
      {line(section.cut, cutLabel)}
    </KapiCluster>
  );
};

/** El lugar de las preguntas mientras llegan los resultados de otro filtro. */
const LoadingQuestions = () => (
  // Sólo esto está «ocupado»: el aviso de carga queda afuera, o un lector de pantalla lo callaría.
  <KapiStack density="relaxed" aria-busy>
    {[0, 1, 2].map((i) => (
      <KapiCard key={i}>
        <KapiStack>
          <KapiSkeleton width="50%" height={20} />
          <KapiSkeleton height={180} />
        </KapiStack>
      </KapiCard>
    ))}
  </KapiStack>
);

/**
 * La pantalla de resultados de un cuestionario: participación, filtros y una tarjeta por pregunta,
 * por sección. No pide nada ni calcula nada: la app trae los resultados de cada filtro ya hechos, y
 * los porcentajes y promedios se muestran con el texto que llega.
 */
export const KapiQuestionnaireResults = ({
  results,
  filterValue,
  onFilterChange,
  loading = false,
  filterFields,
  activeFilterFields,
  onClearFilters,
  cutLabel: ownCutLabel,
  cutSummary,
  actions,
  sectionLevel = 2,
  initialTexts,
  labels,
  ref,
  className,
  id
}: KapiQuestionnaireResultsProps) => {
  const tx = withLabels(DEFAULT_QUESTIONNAIRE_RESULTS_LABELS, labels);
  const cutLabel = ownCutLabel ?? cutLabelOf(results.filters, filterValue) ?? tx.cut;
  return (
    <KapiStack ref={ref} className={className} id={id} density="relaxed">
      <Participation results={results} tx={tx} />
      {results.notice && (
        <KapiAlert tone="info" role="none">
          {results.notice}
        </KapiAlert>
      )}
      <Filters
        results={results}
        filterValue={filterValue}
        onFilterChange={onFilterChange}
        filterFields={filterFields}
        activeFilterFields={activeFilterFields}
        onClearFilters={onClearFilters}
        actions={actions}
        tx={tx}
      />
      <KapiVisuallyHidden role="status">{loading ? tx.loading : ""}</KapiVisuallyHidden>
      {!loading && cutSummary}
      {loading ? (
        <LoadingQuestions />
      ) : (
        results.sections.map((section) => (
          <KapiStack key={section.id} as="section" density="relaxed" aria-label={section.title}>
            <KapiCard>
              <KapiStack density="compact">
                <KapiCluster>
                  <KapiTitle level={sectionLevel}>{section.title}</KapiTitle>
                  {section.repeated && <KapiBadge>{tx.repeated}</KapiBadge>}
                </KapiCluster>
                <SectionCounts section={section} minimum={results.minimum} cutLabel={cutLabel} tx={tx} />
              </KapiStack>
            </KapiCard>
            {section.questions.map((question) => (
              <KapiQuestionResult
                key={question.id}
                question={withoutRepeatedAnswers(question, section, results.minimum)}
                cutLabel={cutLabel}
                titleAs={QUESTION_HEADING[sectionLevel]}
                initialTexts={initialTexts}
                labels={labels}
              />
            ))}
          </KapiStack>
        ))
      )}
    </KapiStack>
  );
};
