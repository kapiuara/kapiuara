import { useState } from "react";
import {
  KapiBarChart,
  KapiButton,
  KapiCluster,
  KapiDescriptionList,
  KapiGrid,
  KapiList,
  KapiStack,
  KapiTable,
  KapiText,
  useKapiFormatLocale
} from "@kapiuara/ui";
import type { KapiDescriptionItem, KapiTableColumn } from "@kapiuara/ui";
import type { KapiQuestionnaireResultsLabels } from "./labels";
import {
  INITIAL_VALUES,
  linesBySide,
  matrixShape,
  nextShown,
  pairById,
  sidesOfKind,
  stackedLength,
  type DetailOf,
  type MatrixLine,
  type PresentDetail,
  type RankingLine,
  type Sided
} from "./questionResultLogic";
import type { KapiResultDetail, KapiResultOption, KapiResultTexts } from "./types";

type Shared = {
  /** El título de la pregunta: nombra cada gráfico y cada tabla. */
  title: string;
  tx: KapiQuestionnaireResultsLabels;
  /** Si hay un corte, cada cifra dice de qué lado es. */
  compared: boolean;
};

/** Ancho máximo de la columna de etiquetas: una opción larga sigue en otro renglón, no se corta. */
const LABEL_WIDTH = 220;
/** Con cuatro pasos, en un teléfono los números del eje se pisan. */
const AXIS_STEPS = 3;

const optionText = (option: KapiResultOption | undefined, tx: KapiQuestionnaireResultsLabels): string =>
  option === undefined ? tx.noValue : tx.percentageWithCount(option.percentageText, option.count);

/** Cuántos hay a la vista y el botón que muestra más o vuelve a la lista corta: nunca se va con el foco. */
const ShownCount = ({
  text,
  shown,
  received,
  initial,
  name,
  onChange,
  tx
}: {
  text: string;
  shown: number;
  received: number;
  initial: number;
  name: string;
  onChange: (count: number) => void;
  tx: KapiQuestionnaireResultsLabels;
}) => {
  const action = shown >= received ? tx.showLess : tx.showMore;
  return (
    <KapiCluster justify="between">
      <KapiText size="sm" muted>
        {text}
      </KapiText>
      {received > initial && (
        <KapiButton
          size="sm"
          variant="outline"
          aria-label={tx.textsAction(action, name)}
          onClick={() => onChange(nextShown(shown, received, initial))}
        >
          {action}
        </KapiButton>
      )}
    </KapiCluster>
  );
};

/** Una barra por opción y por lado. El porcentaje es lo que se compara; la cantidad va escrita al lado. */
const OptionsChart = ({
  sides,
  title,
  tx
}: Shared & { sides: readonly Sided<readonly KapiResultOption[]>[] }) => {
  const paired = pairById(sides.map((side) => side.data));
  return (
    <KapiBarChart
      aria-label={title}
      horizontal
      values="all"
      labelWidth={LABEL_WIDTH}
      fitLabels
      max={100}
      tickCount={AXIS_STEPS}
      categories={paired.map((option) => option.label)}
      series={sides.map((side, i) => ({
        id: side.side,
        label: side.label,
        values: paired.map((option) => option.values[i]?.percentage ?? 0)
      }))}
      unit={(value) => `${value} %`}
      formatValue={(_value, { categoryIndex, seriesIndex }) =>
        optionText(paired[categoryIndex]?.values[seriesIndex], tx)
      }
    />
  );
};

/**
 * Las barras de un número o una fecha: hay una por valor distinto, y pueden ser decenas. Se ven las
 * primeras, en el orden en que llegan, y un botón muestra el resto.
 */
const ValuesChart = (props: Shared & { sides: readonly Sided<readonly KapiResultOption[]>[] }) => {
  const { sides, title, tx } = props;
  const [count, setCount] = useState(INITIAL_VALUES);
  const ids = pairById(sides.map((side) => side.data)).map(({ id }) => id);
  if (ids.length <= INITIAL_VALUES) return <OptionsChart {...props} />;
  const shown = Math.min(count, ids.length);
  const visible = new Set(ids.slice(0, shown));
  return (
    <>
      <OptionsChart
        {...props}
        sides={sides.map((side) => ({ ...side, data: side.data.filter(({ id }) => visible.has(id)) }))}
      />
      <ShownCount
        text={tx.valuesShown(shown, ids.length)}
        shown={shown}
        received={ids.length}
        initial={INITIAL_VALUES}
        name={title}
        onChange={setCount}
        tx={tx}
      />
    </>
  );
};

/** El promedio y los extremos, con un lado por columna. */
const Measures = ({
  sides,
  tx,
  compared
}: Shared & { sides: readonly Sided<DetailOf<"scale"> | DetailOf<"number">>[] }) => {
  const locale = useKapiFormatLocale();
  // Sin redondear: por defecto `Intl` corta en tres decimales.
  const exact = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(value);
  const row = (
    label: string,
    valueOf: (detail: DetailOf<"scale"> | DetailOf<"number">) => string | undefined
  ): KapiDescriptionItem[] =>
    sides.flatMap((side) => {
      const value = valueOf(side.data);
      return value === undefined ? [] : [{ label: compared ? tx.sideOf(label, side.label) : label, value }];
    });
  const items = [
    ...row(tx.average, (detail) => detail.averageText),
    ...row(tx.lowest, (detail) => (detail.kind === "number" ? exact(detail.minimum) : undefined)),
    ...row(tx.highest, (detail) => (detail.kind === "number" ? exact(detail.maximum) : undefined))
  ];
  return <KapiDescriptionList columns={sides.length > 1 ? sides.length : items.length} items={items} />;
};

const MatrixBody = ({
  sides,
  title,
  tx,
  compared
}: Shared & { sides: readonly Sided<DetailOf<"matrix">>[] }) => {
  const { columns, lines, stackable, ordered } = matrixShape(sides);
  const lineDetail = ({ side, row }: MatrixLine): string =>
    [
      compared && side,
      row.averageText !== undefined && `${tx.average} ${row.averageText}`,
      tx.answersCount(row.answers)
    ]
      .filter(Boolean)
      .join(" · ");
  const optionOf = (line: MatrixLine | undefined, columnId: string | undefined) =>
    line?.row.options.find((option) => option.id === columnId);

  if (!stackable) {
    return (
      <KapiTable<MatrixLine>
        aria-label={title}
        // En un teléfono, una tarjeta por fila: deslizar de costado dejaba a la vista una columna y media.
        mobileCards
        maxHeight="none"
        rows={lines}
        columns={[
          {
            key: "label",
            label: tx.matrixRow,
            render: ({ label }) => label,
            secondary: lineDetail,
            wrap: true,
            width: 200,
            sticky: true
          },
          ...columns.map((column): KapiTableColumn<MatrixLine> => ({
            key: `option:${column.id}`,
            label: column.label,
            align: "end",
            // La cifra entera en un renglón: si no entran todas, la tabla se desliza con la fila fija.
            shrink: true,
            tight: true,
            render: (line) => optionText(optionOf(line, column.id), tx)
          }))
        ]}
      />
    );
  }
  return (
    <KapiBarChart
      aria-label={title}
      horizontal
      stacked
      palette={ordered ? "ordinal" : "categorical"}
      labelWidth={LABEL_WIDTH}
      fitLabels
      max={100}
      tickCount={AXIS_STEPS}
      categories={lines.map((line) => tx.sideOf(line.label, lineDetail(line)))}
      series={columns.map((column) => ({
        id: column.id,
        label: column.label,
        values: lines.map((line) => {
          const option = optionOf(line, column.id);
          return option === undefined ? 0 : stackedLength(option, line.row);
        })
      }))}
      unit={(value) => `${value} %`}
      formatValue={(_value, { categoryIndex, seriesIndex }) =>
        optionText(optionOf(lines[categoryIndex], columns[seriesIndex]?.id), tx)
      }
    />
  );
};

/**
 * Un orden va en una tabla y no en barras: la mejor posición es la más baja, así que la barra más
 * corta sería la opción preferida. El lado va en la fila: en los encabezados, el nombre de un corte de
 * dos filtros los hacía más anchos que las opciones.
 */
const RankingBody = ({
  sides,
  title,
  tx,
  compared
}: Shared & { sides: readonly Sided<DetailOf<"ranking">>[] }) => {
  const locale = useKapiFormatLocale();
  return (
    <KapiTable<RankingLine>
      aria-label={title}
      mobileCards
      maxHeight="none"
      rows={linesBySide(pairById(sides.map((side) => side.data.items)), sides)}
      columns={[
        {
          key: "label",
          label: tx.rankingOption,
          flex: true,
          render: ({ label }) => label,
          ...(compared && { secondary: ({ side }: RankingLine) => side })
        },
        {
          key: "average",
          label: tx.rankingAverage,
          align: "end",
          render: ({ value }) => value?.averageText ?? tx.noValue
        },
        {
          key: "first",
          label: tx.rankingFirst,
          align: "end",
          render: ({ value }) =>
            value === undefined ? tx.noValue : new Intl.NumberFormat(locale).format(value.first)
        }
      ]}
    />
  );
};

const TextList = ({
  texts,
  name,
  initial,
  tx
}: {
  texts: KapiResultTexts;
  name: string;
  initial: number;
  tx: KapiQuestionnaireResultsLabels;
}) => {
  const [count, setCount] = useState(initial);
  const received = texts.items.length;
  const shown = Math.min(count, received);
  return (
    <KapiStack density="compact">
      <KapiList divided aria-label={name}>
        {texts.items.slice(0, shown).map((text, i) => (
          <li key={i}>
            <KapiText size="md" keepLineBreaks break="word">
              {text}
            </KapiText>
          </li>
        ))}
      </KapiList>
      <ShownCount
        text={tx.textsShown(shown, texts.total)}
        shown={shown}
        received={received}
        initial={initial}
        name={name}
        onChange={setCount}
        tx={tx}
      />
    </KapiStack>
  );
};

const TextsBody = ({
  sides,
  title,
  tx,
  compared,
  initialTexts
}: Shared & { sides: readonly Sided<KapiResultTexts>[]; initialTexts: number }) => (
  <KapiGrid min="md">
    {sides.map((side) => (
      <KapiStack key={side.side} density="compact">
        {compared && (
          <KapiText size="md" weight="bold">
            {side.label}
          </KapiText>
        )}
        <TextList
          texts={side.data}
          name={compared ? tx.sideOf(title, side.label) : title}
          initial={initialTexts}
          tx={tx}
        />
      </KapiStack>
    ))}
  </KapiGrid>
);

/** El detalle de una pregunta para un tipo, con los lados que lo traen. */
export const ResultBody = ({
  kind,
  sides,
  initialTexts,
  ...shared
}: Shared & {
  kind: PresentDetail["kind"];
  sides: readonly Sided<KapiResultDetail>[];
  initialTexts: number;
}) => {
  switch (kind) {
    case "options": {
      const own = sidesOfKind(sides, kind);
      const others = own.flatMap(({ data, ...side }) =>
        data.otherTexts === undefined || data.otherTexts.total === 0
          ? []
          : [{ ...side, data: data.otherTexts }]
      );
      return (
        <>
          <OptionsChart {...shared} sides={own.map((side) => ({ ...side, data: side.data.options }))} />
          {others.length > 0 && (
            <KapiStack density="compact">
              <KapiText size="md" weight="bold">
                {shared.tx.otherTexts}
              </KapiText>
              <TextsBody
                {...shared}
                title={shared.tx.sideOf(shared.title, shared.tx.otherTexts)}
                sides={others}
                initialTexts={initialTexts}
              />
            </KapiStack>
          )}
        </>
      );
    }
    case "scale":
    case "number": {
      const own = sidesOfKind(sides, kind);
      // Una escala trae todos sus puntos, que son pocos; un número, uno por valor distinto.
      const Chart = kind === "number" ? ValuesChart : OptionsChart;
      return (
        <>
          <Measures {...shared} sides={own} />
          <Chart {...shared} sides={own.map((side) => ({ ...side, data: side.data.distribution }))} />
        </>
      );
    }
    case "date":
      return (
        <ValuesChart
          {...shared}
          sides={sidesOfKind(sides, kind).map((side) => ({ ...side, data: side.data.distribution }))}
        />
      );
    case "matrix":
      return <MatrixBody {...shared} sides={sidesOfKind(sides, kind)} />;
    case "ranking":
      return <RankingBody {...shared} sides={sidesOfKind(sides, kind)} />;
    case "text":
      return (
        <TextsBody
          {...shared}
          sides={sidesOfKind(sides, kind).map((side) => ({ ...side, data: side.data.texts }))}
          initialTexts={initialTexts}
        />
      );
  }
};
