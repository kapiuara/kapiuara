import { KapiRankList } from "@kapiuara/ui";
import type { KapiFormRankingQuestion } from "../../model";
import { rankingToValue, valueToRanking } from "../valueLogic";
import type { QuestionProps } from "./types";

/** Ordenar opciones por preferencia. Con `max`, cuentan sólo las primeras. */
export const RankingQuestion = ({
  question,
  id,
  title,
  help,
  error,
  required,
  value,
  onChange,
  disabled,
  text
}: QuestionProps<KapiFormRankingQuestion>) => (
  <KapiRankList
    id={id}
    label={title}
    help={help}
    helpPosition="above"
    error={error}
    errorAnnounce={false}
    required={required}
    disabled={disabled}
    options={question.options.map((option) => ({ id: option.id, label: text(option.label) }))}
    {...(question.max !== undefined && { max: question.max })}
    value={valueToRanking(
      question.options.map((option) => option.id),
      value
    )}
    onChange={(ids) => onChange(rankingToValue(question, ids))}
  />
);
