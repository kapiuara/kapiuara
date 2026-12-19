import "./KapiSteps.css";
import { useId } from "react";
import type { OlHTMLAttributes, ReactNode, Ref } from "react";
import { Check, X } from "lucide-react";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import {
  resolveSteps,
  stepsClasses,
  type KapiStepStatus,
  type KapiStepsOrientation,
  type KapiStepsSize
} from "./stepsLogic";
import { slot } from "../slotsLogic";
import { STEPS_SLOTS } from "./stepsSlots";
import type { KapiClassNames } from "../slotCatalog";

export type { KapiStepStatus, KapiStepsOrientation, KapiStepsSize } from "./stepsLogic";

/** Paso de `KapiSteps`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiStep<Id extends string = string> = {
  /** Id único del paso (el que se compara con `current`). */
  id: Id;
  /** Nombre visible del paso. */
  label: ReactNode;
  /** Texto secundario bajo el label (responsable, fecha…). */
  description?: ReactNode | undefined;
  /** Estado explícito; gana sobre el derivado de `current`. */
  status?: KapiStepStatus | undefined;
  /**
   * Con `onSelect`, deja el paso sin apretar: es un `<button disabled>`, así que el teclado lo
   * saltea solo. Sin `onSelect` no hace nada. Sirve para un paso al que todavía no se puede saltar.
   * @default false
   */
  disabled?: boolean | undefined;
};

/** Texto oculto que anuncia el estado de cada paso a lectores de pantalla. */
export type KapiStepsLabels = Record<KapiStepStatus, string>;

export const DEFAULT_STEPS_LABELS: KapiStepsLabels = {
  complete: "Completado",
  current: "En curso",
  upcoming: "Pendiente",
  error: "Con error"
};

/** Partes de `KapiSteps` que acepta `classNames`. */
export type KapiStepsClassNames = KapiClassNames<"steps">;

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `<ol>`. `Id` se infiere de `steps`,
 * sin escribir el argumento de tipo.
 *
 * `onSelect` se omite del tipo nativo porque choca: React ya declara un `onSelect` para el evento
 * `select` del DOM, y sin omitirlo el parámetro de nuestro handler llega como
 * `string | SyntheticEvent` y el consumidor no puede usar el id sin castear. Un evento `select`
 * sobre un `<ol>` no significa nada, así que no se pierde nada.
 */
export type KapiStepsProps<Id extends string = string> = Omit<
  OlHTMLAttributes<HTMLOListElement>,
  "children" | "onSelect"
> & {
  /** Clases por parte: `classNames={{ root: "mio" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiStepsClassNames | undefined;
  /** Pasos del circuito, en orden. */
  steps: readonly KapiStep<Id>[];
  /** Id del paso actual: los anteriores quedan completos y los siguientes pendientes (salvo `status` explícito). */
  current?: NoInfer<Id> | undefined;
  /** Disposición: columna (default) o fila centrada que se acomoda en varias líneas si no entra. */
  orientation?: KapiStepsOrientation | undefined;
  /** Tamaño del marcador y del texto: `xs` · `sm` · `md` · `lg` · `xl`. @default "md" */
  size?: KapiStepsSize | undefined;
  /** Textos de estado para lectores de pantalla (clave `steps`). */
  labels?: KapiLabelsOverride<KapiStepsLabels> | undefined;
  /**
   * Avisa con el id del paso apretado. **Pasarla vuelve cada paso un `<button>`**; sin ella el
   * componente queda de solo lectura y su markup no cambia. `NoInfer` para que un literal suelto
   * acá no ancle `Id`: los ids salen de `steps`.
   */
  onSelect?: ((id: NoInfer<Id>) => void) | undefined;
  /** Ref al `<ol>`. */
  ref?: Ref<HTMLOListElement> | undefined;
};

const ICON = { size: 14, strokeWidth: 3, "aria-hidden": true } as const;

/**
 * Pasos de un circuito (p. ej. los estados de un trámite). Es un `<ol>` con `aria-current="step"`
 * en el paso actual y el estado de cada paso como texto oculto.
 *
 * **De solo lectura por defecto, e interactivo sólo con `onSelect`**, que envuelve cada paso en un
 * `<button>`. Es el indicador, no el flujo: un formulario por pasos —que dibuja el contenido de
 * cada uno y controla el avance— sigue siendo `KapiWizard`. Acá los pasos se muestran y, si el
 * consumidor quiere, se saltan.
 */
export function KapiSteps<Id extends string = string>({
  steps,
  current,
  orientation = "vertical",
  size = "md",
  labels,
  onSelect,
  className,
  classNames,
  ref,
  ...rest
}: KapiStepsProps<Id>) {
  const tx = useLabels("steps", DEFAULT_STEPS_LABELS, labels);
  const uid = useId();
  const { statuses, currentIndex } = resolveSteps(steps, current);

  return (
    <ol {...rest} ref={ref} className={joinClasses(stepsClasses(orientation, size), className)}>
      {steps.map((step, i) => {
        const status = statuses[i] ?? "upcoming";
        const markerId = `${uid}-${i}-m`;
        const labelId = `${uid}-${i}-l`;
        const srId = `${uid}-${i}-s`;
        const descId = `${uid}-${i}-d`;
        // El contenido es el MISMO en los dos caminos: el botón lo envuelve, no lo reemplaza.
        // Así el nombre accesible del botón sale del label, del estado oculto y de la descripción,
        // y el marcador queda afuera porque es `aria-hidden`.
        const contenido = (
          <>
            <span {...slot(STEPS_SLOTS, "head", classNames)}>
              <span id={markerId} {...slot(STEPS_SLOTS, "marker", classNames)} aria-hidden="true">
                {status === "complete" ? <Check {...ICON} /> : status === "error" ? <X {...ICON} /> : i + 1}
              </span>
            </span>
            {/* Espacio de TEXTO entre el número y la etiqueta: axe compara el texto del DOM, no el
                layout, y "3A la firma" no era sub-cadena del nombre. No se renderiza (flex). */}{" "}
            <span {...slot(STEPS_SLOTS, "body", classNames)}>
              <span id={labelId} {...slot(STEPS_SLOTS, "label", classNames)}>
                {step.label}
              </span>
              <span id={srId} className="kapi-steps__sr">
                {" "}
                ({tx[status]})
              </span>
              {/* Mismo motivo que el espacio del chip de filtro: la separación la da el layout, pero
                  axe compara TEXTO del DOM, y "Iniciado" pegado a su descripción dejaba de ser una
                  sub-cadena del nombre accesible. Un nodo de sólo espacios no se renderiza acá. */}
              {step.description != null && " "}
              {step.description != null && (
                <span id={descId} {...slot(STEPS_SLOTS, "description", classNames)}>
                  {step.description}
                </span>
              )}
            </span>
          </>
        );
        return (
          <li
            key={step.id}
            {...slot(STEPS_SLOTS, "item", classNames, `is-${status}`)}
            // Va en el `<li>` y no en el botón: el paso actual lo es dentro de la lista, y moverlo
            // al botón lo ataría a que el paso sea apretable.
            aria-current={i === currentIndex ? "step" : undefined}
          >
            {onSelect ? (
              <button
                type="button"
                {...slot(STEPS_SLOTS, "button", classNames)}
                disabled={step.disabled}
                /*
                 * El nombre se compone con `aria-labelledby`, NO dejando que el botón lo derive de
                 * su contenido. Medido: derivándolo, el algoritmo recorta cada nodo y los concatena
                 * SIN separador, y el botón se llama «Iniciado(Completado)Mesa de entradas» —un
                 * espacio agregado adentro del span no arregla nada, porque es justo lo que se
                 * recorta. Con una lista de ids, en cambio, el algoritmo une los nombres de los
                 * elementos referenciados con un espacio. El marcador sigue afuera por su
                 * `aria-hidden`, y así además queda fuera por no estar referenciado.
                 */
                aria-labelledby={`${markerId} ${labelId}${step.description != null ? ` ${descId}` : ""} ${srId}`}
                onClick={() => onSelect(step.id)}
              >
                {contenido}
              </button>
            ) : (
              contenido
            )}
          </li>
        );
      })}
    </ol>
  );
}
