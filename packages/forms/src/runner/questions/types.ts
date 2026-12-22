import type { ReactNode } from "react";
import type { KapiSize } from "@kapiuara/ui";
import type {
  KapiFormFile,
  KapiFormListElement,
  KapiFormQuestion,
  KapiFormText,
  KapiFormValue
} from "../../model";
import type { FormAnswerPlace } from "../answersLogic";
import type { KapiQuestionnaireLabels } from "../labels";

/** Dónde está la pregunta para la que se sube un archivo. */
export type KapiQuestionnaireUploadContext = {
  /** El id de la pregunta de archivo. */
  questionId: string;
  /** El id de su sección. */
  sectionId: string;
  /** El id del elemento, o `null` si la sección no se repite. */
  elementId: string | null;
};

/** Sube un archivo y devuelve sus datos. La hace la app: el paquete no conoce ningún servidor. */
export type KapiQuestionnaireUpload = (
  file: File,
  context: KapiQuestionnaireUploadContext
) => Promise<KapiFormFile>;

/** Lo que recibe `renderQuestion` para dibujar una pregunta a su manera. */
export type KapiQuestionRenderContext = {
  /** La pregunta, tal como está en el cuestionario. */
  question: KapiFormQuestion;
  /** El `id` que tiene que llevar el control (o su grupo): el resumen de errores enfoca ese elemento. */
  id: string;
  /** El título ya resuelto, con las plantillas completas y su número. */
  label: string;
  /** El número de la pregunta, o `undefined` en un bloque informativo. */
  number: number | undefined;
  /** La aclaración ya resuelta, si la pregunta trae una. */
  help: string | undefined;
  /** El texto del error a mostrar, o `undefined` si no hay nada que corregir a la vista. */
  error: string | undefined;
  /** Si la pregunta exige respuesta. */
  required: boolean;
  /** La respuesta actual. */
  value: KapiFormValue | undefined;
  /** Cambia la respuesta. Con `undefined` se borra. */
  onChange: (value: KapiFormValue | undefined) => void;
  /** El recorrido está enviando: el control no debería aceptar cambios. */
  disabled: boolean;
  /** El elemento actual, dentro de una sección repetida. */
  element: KapiFormListElement | undefined;
  /** Resuelve un texto del cuestionario: idioma y plantillas. */
  text: (text: KapiFormText | undefined) => string;
};

/** Dibuja una pregunta a medida. Si devuelve `undefined`, la pregunta se dibuja como siempre. */
export type KapiQuestionRender = (context: KapiQuestionRenderContext) => ReactNode | undefined;

/** Lo que recibe cada pregunta del recorrido. Interno. */
export type QuestionProps<Q extends KapiFormQuestion = KapiFormQuestion> = Omit<
  KapiQuestionRenderContext,
  "question"
> & {
  question: Q;
  /**
   * El tamaño del título de la pregunta: va a `labelSize` del control, que escala con él el espacio
   * hasta el control y la letra de la ayuda.
   */
  labelSize: KapiSize;
  /** La semilla de la mezcla de esta persona, si la hay. */
  seed: string | undefined;
  /** Los textos del recorrido. */
  labels: KapiQuestionnaireLabels;
  /** Dónde vive la respuesta. */
  place: FormAnswerPlace;
  /** La subida de archivos de la app. */
  onUpload: KapiQuestionnaireUpload | undefined;
};
