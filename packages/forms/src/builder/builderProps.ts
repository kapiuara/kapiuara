import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { KapiFormListElement, KapiFormQuestionType, KapiQuestionnaire } from "../model";
import type { KapiQuestionnaireRunnerProps } from "../runner/KapiQuestionnaireRunner";
import type { KapiQuestionnaireBuilderError } from "./builderErrorsLogic";
import type { KapiQuestionnaireBuilderLabelsOverride } from "./labels";
import type { KapiBuilderProperty } from "./propertiesLogic";
import type { KapiBuilderMaxLengths } from "./textLimitsLogic";
import type { KapiBuilderCreateId, KapiBuilderLocks } from "./types";

/** Una lista de la app por la que se puede repetir una sección. */
export type KapiBuilderListOption = {
  /** El nombre con que la app la pasa al recorrido: es lo que se guarda en `repeatFor.list`. */
  name: string;
  /** Cómo la ve quien arma el cuestionario. */
  label: string;
  /** Elementos para la vista previa. Sin ellos se usan dos de ejemplo. */
  elements?: readonly KapiFormListElement[] | undefined;
  /**
   * De qué otra lista depende: `{ list: "materias", key: "materia" }` dice que cada elemento trae en
   * `context.materia` el id del suyo. Con esto se ofrece preguntar esta lista dentro de aquella.
   */
  within?: { list: string; key: string } | undefined;
};

/** Un idioma en que se escriben los textos. */
export type KapiBuilderLocale = {
  /** El locale: la clave del texto en el cuestionario. */
  id: string;
  /** Su nombre para la persona. */
  label: string;
};

/** Cómo se ve la vista previa: lo mismo que la app le pasa a su recorrido. */
export type KapiBuilderPreviewOptions = Pick<
  KapiQuestionnaireRunnerProps,
  "cover" | "mode" | "questionSurface" | "renderQuestion" | "review" | "seed"
> & {
  /** Textos propios del recorrido. */
  labels?: KapiQuestionnaireRunnerProps["labels"];
};

export type KapiQuestionnaireBuilderProps = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onChange" | "defaultValue"
> & {
  /** El cuestionario, controlado. Puede estar incompleto. */
  questionnaire: KapiQuestionnaire;
  /**
   * Recibe el cuestionario entero en cada cambio, también al deshacer. Hay que aplicarlo en el
   * momento: si `questionnaire` no cambia, se entiende rechazado. Si la app trae otro por su
   * cuenta (lo recargó), lo que se podía deshacer se olvida.
   */
  onChange: (questionnaire: KapiQuestionnaire) => void;
  /**
   * Errores de la app, por id y campo. Al llegar uno que no estaba, se abre la primera pregunta con
   * error y su campo toma el foco. Cada uno se oculta cuando ese campo cambia. Para volver a mostrar
   * los mismos después de otro intento, pasa antes una lista vacía.
   */
  errors?: readonly KapiQuestionnaireBuilderError[] | undefined;
  /** Cómo se crean los ids. Sin valor, `createBuilderIds()`. */
  createId?: KapiBuilderCreateId | undefined;
  /** Los tipos que se ofrecen, en orden. Uno que no está se sigue viendo en las preguntas que ya lo tienen. Sin valor, todos. */
  types?: readonly KapiFormQuestionType[] | undefined;
  /** Las propiedades que no se ofrecen. Si el cuestionario ya trae una, se conserva como está. */
  hiddenProperties?: readonly KapiBuilderProperty[] | undefined;
  /** Lo que no se puede cambiar de cada pregunta, por id, con su motivo a la vista. */
  locks?: KapiBuilderLocks | undefined;
  /**
   * Se puede recorrer y probar, y no cambiar.
   * @default false
   */
  readOnly?: boolean | undefined;
  /** Cuántas condiciones puede tener una regla. Sin valor, no hay máximo. */
  maxConditions?: number | undefined;
  /** Las listas por las que se puede repetir una sección. Sin ninguna, no se ofrece repetir (salvo con `allowCustomList`). */
  lists?: readonly KapiBuilderListOption[] | undefined;
  /**
   * Además de las de `lists`, se puede escribir el nombre de otra: una que sólo conoce el sistema que
   * carga los datos.
   * @default false
   */
  allowCustomList?: boolean | undefined;
  /**
   * Cómo empieza «Se puede saltear un elemento» al activar la repetición de una sección. Se puede
   * cambiar después, y no toca lo que ya trae el cuestionario.
   * @default false
   */
  defaultAllowNotApplicable?: boolean | undefined;
  /**
   * El título del cuestionario se ve y no se cambia. Para no mostrarlo, `"questionnaire.title"` en
   * `hiddenProperties`.
   * @default false
   */
  readOnlyTitle?: boolean | undefined;
  /**
   * El largo máximo de cada clase de texto. No corta: lo que se pasa se conserva, su campo muestra
   * el error y cuenta entre lo que hay que corregir.
   */
  maxLengths?: KapiBuilderMaxLengths | undefined;
  /** El idioma que se edita en los textos que tienen varios. Sin valor, el del `KapiLocaleProvider`, y sin él, `es`. */
  locale?: string | undefined;
  /** Con dos o más, el armador deja elegir en qué idioma se escribe. El primero es el de los textos simples. */
  locales?: readonly KapiBuilderLocale[] | undefined;
  /** Cómo se ve la vista previa. */
  preview?: KapiBuilderPreviewOptions | undefined;
  /**
   * Sobre qué se apoya. `"page"`: las secciones son tarjetas sobre el fondo de la página. `"panels"`:
   * el índice va en una tarjeta y el contenido en otra. `"nested"`: el armador va dentro de una
   * tarjeta de la app, así que las suyas no llevan sombra.
   * @default "page"
   */
  surface?: "page" | "panels" | "nested" | undefined;
  /** Acciones de la app (guardar, publicar), al final de la barra. */
  actions?: ReactNode;
  /**
   * El nivel de encabezado de las secciones; las preguntas van en el siguiente.
   * @default 2
   */
  sectionLevel?: 2 | 3 | 4 | 5 | undefined;
  /** Textos propios, por clave. En los que son una tabla (`types`, `operators`) alcanza con lo que cambia. */
  labels?: KapiQuestionnaireBuilderLabelsOverride | undefined;
  /** Ref al elemento raíz. */
  ref?: Ref<HTMLElement> | undefined;
};
