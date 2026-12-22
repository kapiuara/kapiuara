import { KapiMatrix } from "@kapiuara/ui";
import type { KapiFormMatrixQuestion } from "../../model";
import {
  matrixMultiToValue,
  matrixSingleToValue,
  scaleValues,
  unansweredMatrixRows,
  valueToMatrixMulti,
  valueToMatrixSingle
} from "../valueLogic";
import type { QuestionProps } from "./types";

/** Una tabla: la misma pregunta para cada fila, con opciones o con una escala en las columnas. */
export const MatrixQuestion = ({
  question,
  id,
  label,
  labelSize,
  help,
  error,
  required,
  value,
  onChange,
  disabled,
  text
}: QuestionProps<KapiFormMatrixQuestion>) => {
  const rows = question.rows.map((row) => ({ id: row.id, label: text(row.label) }));
  // Los textos de los extremos de una escala van en el encabezado de su columna: sumados a la ayuda
  // repetían lo que el autor ya había escrito ahí.
  const ends =
    question.scale === undefined
      ? new Map<number, string>()
      : new Map(
          [
            [question.scale.from, text(question.scale.fromLabel)] as const,
            [question.scale.to, text(question.scale.toLabel)] as const
          ].filter(([, name]) => name !== "")
        );
  const columns =
    question.scale !== undefined
      ? scaleValues(question.scale).map((n) => {
          const end = ends.get(n);
          return { id: String(n), label: String(n), ...(end !== undefined && { description: end }) };
        })
      : (question.options ?? []).map((option) => ({ id: option.id, label: text(option.label) }));
  const shared = {
    id,
    label,
    labelSize,
    help,
    helpPosition: "above" as const,
    error,
    errorAnnounce: false,
    required,
    disabled,
    rows,
    columns,
    // Sólo se marcan filas cuando hay algo que corregir: una matriz recién abierta no está mal.
    invalidRows: error === undefined ? [] : unansweredMatrixRows(question, value)
  };
  return question.multiple === true ? (
    <KapiMatrix
      {...shared}
      multiple
      value={valueToMatrixMulti(question, value)}
      onChange={(chosen) => onChange(matrixMultiToValue(question, chosen))}
    />
  ) : (
    <KapiMatrix
      {...shared}
      value={valueToMatrixSingle(question, value)}
      onChange={(chosen) => onChange(matrixSingleToValue(question, chosen))}
    />
  );
};
