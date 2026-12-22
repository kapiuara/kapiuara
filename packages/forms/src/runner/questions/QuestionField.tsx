import type { ReactNode } from "react";
import { ConsentQuestion } from "./ConsentQuestion";
import { ConstantSumQuestion } from "./ConstantSumQuestion";
import { DropdownQuestion, MultipleChoiceQuestion, SingleChoiceQuestion } from "./ChoiceQuestion";
import { DateQuestion } from "./DateQuestion";
import { FileQuestion } from "./FileQuestion";
import { InfoBlock } from "./InfoBlock";
import { MatrixQuestion } from "./MatrixQuestion";
import { NumberQuestion } from "./NumberQuestion";
import { RankingQuestion } from "./RankingQuestion";
import { ScaleQuestion } from "./ScaleQuestion";
import { LongTextQuestion, ShortTextQuestion } from "./TextQuestion";
import { YesNoQuestion } from "./YesNoQuestion";
import type { KapiQuestionRender, QuestionProps } from "./types";

type QuestionFieldProps = QuestionProps & {
  /** El dibujo a medida de la app, si lo hay. */
  renderQuestion: KapiQuestionRender | undefined;
};

/** Elige el dibujo de una pregunta por su tipo. Un tipo que este paquete no conoce no dibuja nada. */
export const QuestionField = ({ renderQuestion, ...props }: QuestionFieldProps): ReactNode => {
  if (renderQuestion !== undefined) {
    const { seed: _seed, labels: _labels, place: _place, onUpload: _onUpload, ...context } = props;
    const custom = renderQuestion(context);
    if (custom !== undefined) return custom;
  }
  const { question } = props;
  switch (question.type) {
    case "short_text":
      return <ShortTextQuestion {...props} question={question} />;
    case "long_text":
      return <LongTextQuestion {...props} question={question} />;
    case "number":
      return <NumberQuestion {...props} question={question} />;
    case "date":
      return <DateQuestion {...props} question={question} />;
    case "yes_no":
      return <YesNoQuestion {...props} question={question} />;
    case "single_choice":
      return question.presentation === "dropdown" ? (
        <DropdownQuestion {...props} question={question} />
      ) : (
        <SingleChoiceQuestion {...props} question={question} />
      );
    case "multiple_choice":
      return <MultipleChoiceQuestion {...props} question={question} />;
    case "scale":
      return <ScaleQuestion {...props} question={question} />;
    case "matrix":
      return <MatrixQuestion {...props} question={question} />;
    case "ranking":
      return <RankingQuestion {...props} question={question} />;
    case "constant_sum":
      return <ConstantSumQuestion {...props} question={question} />;
    case "file":
      return <FileQuestion {...props} question={question} />;
    case "consent":
      return <ConsentQuestion {...props} question={question} />;
    case "info":
      return <InfoBlock {...props} question={question} />;
    default:
      return null;
  }
};
