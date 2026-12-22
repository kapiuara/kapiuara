import { useEffect, useRef, type ReactNode } from "react";
import { KapiButton, KapiCard, KapiCluster, KapiStack, KapiVisuallyHidden } from "@kapiuara/ui";
import type { KapiFormQuestion } from "../../model";
import { offersClearAnswer } from "../valueLogic";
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

/** Cómo se dibuja cada pregunta de un paso: suelta en la página, o en su propia tarjeta. */
export type KapiQuestionSurface = "plain" | "card";

type QuestionFieldProps = Omit<QuestionProps, "labelSize"> & {
  /** El dibujo a medida de la app, si lo hay. */
  renderQuestion: KapiQuestionRender | undefined;
  /** Dónde se apoya la pregunta. */
  surface: KapiQuestionSurface;
};

/** El control de una pregunta por su tipo. Un tipo que este paquete no conoce no dibuja nada. */
const builtInQuestion = (props: QuestionProps): ReactNode => {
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

const FOCUSABLE = [
  "input:not([disabled]):not([type='hidden'])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  "button:not([disabled])",
  "[tabindex]"
].join(", ");

/** El foco al control de la pregunta: el que está en el orden del teclado, o el primero que lo acepte. */
const focusControl = (block: HTMLElement | null) => {
  if (block === null) return;
  const controls = Array.from(block.querySelectorAll<HTMLElement>(FOCUSABLE));
  (controls.find((control) => control.tabIndex >= 0) ?? controls[0])?.focus();
};

type QuestionFrameProps = {
  surface: KapiQuestionSurface;
  /** Con valor, la pregunta ofrece «Borrar mi respuesta» cuando está respondida. */
  clear:
    { answered: boolean; text: string; question: string; disabled: boolean; onClear: () => void } | undefined;
  children: ReactNode;
};

/**
 * Lo que rodea al control de una pregunta: su tarjeta, si el recorrido las pide, y el botón que la
 * deja sin responder. La pila del botón está siempre, también sin responder: si apareciera con la
 * respuesta, el control se montaría de nuevo y perdería el foco de quien lo está usando.
 */
const QuestionFrame = ({ surface, clear, children }: QuestionFrameProps) => {
  const blockRef = useRef<HTMLElement>(null);
  const cleared = useRef(false);
  const answered = clear?.answered === true;
  // El botón desaparece con la respuesta: el foco, que estaba en él, pasa al control de la pregunta.
  // La marca vale sólo para el render que sigue al clic: si la app no aplicó el borrado, se descarta,
  // así un vaciado posterior que no vino del botón (un borrador recargado) no mueve el foco.
  useEffect(() => {
    if (!cleared.current) return;
    cleared.current = false;
    if (!answered) focusControl(blockRef.current);
  });

  const body =
    clear === undefined ? (
      children
    ) : (
      <KapiStack density="compact" ref={blockRef}>
        {children}
        {clear.answered && (
          <KapiCluster>
            <KapiButton
              // Sin caja: el texto empieza donde empieza el control, que es con lo que se alinea.
              variant="link"
              disabled={clear.disabled}
              onClick={() => {
                cleared.current = true;
                clear.onClear();
              }}
            >
              {clear.text}
              <KapiVisuallyHidden>: {clear.question}</KapiVisuallyHidden>
            </KapiButton>
          </KapiCluster>
        )}
      </KapiStack>
    );
  return surface === "card" ? <KapiCard>{body}</KapiCard> : body;
};

const isBlock = (question: KapiFormQuestion): boolean => question.type === "info";

/**
 * Dibuja una pregunta: el control de su tipo (o el que arma la app con `renderQuestion`), con el
 * título al tamaño de una pregunta, en su tarjeta si el recorrido las pide y con «Borrar mi
 * respuesta» donde corresponde. Un bloque informativo va como está: ya es un recuadro.
 */
export const QuestionField = ({ renderQuestion, surface, ...props }: QuestionFieldProps): ReactNode => {
  const { question, label, value, onChange, disabled, required, labels } = props;
  let content: ReactNode;
  let custom = false;
  if (renderQuestion !== undefined) {
    const { seed: _seed, labels: _labels, place: _place, onUpload: _onUpload, ...context } = props;
    const drawn = renderQuestion(context);
    if (drawn !== undefined) {
      content = drawn;
      custom = true;
    }
  }
  if (!custom) {
    // El título es lo principal de la pregunta: va más grande que sus opciones, y el espacio hasta
    // el control y la ayuda acompañan ese tamaño.
    content = builtInQuestion({ ...props, labelSize: "xl" });
  }
  if (content === null || content === false || isBlock(question)) return content;
  // Lo que dibuja la app lo vacía la app (`onChange(undefined)`): el botón es de los controles propios.
  const offered = !custom && !required && offersClearAnswer(question);
  if (surface === "plain" && !offered) return content;
  return (
    <QuestionFrame
      surface={surface}
      clear={
        offered
          ? {
              answered: value !== undefined,
              text: labels.clearAnswer,
              question: label,
              disabled,
              onClear: () => onChange(undefined)
            }
          : undefined
      }
    >
      {content}
    </QuestionFrame>
  );
};
