import type { KapiClassNames } from "../slotCatalog";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FieldsetHTMLAttributes,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref
} from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useFormReset } from "../../hooks/useFormReset";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { slot } from "../slotsLogic";
import { FIELD_SLOTS } from "./fieldSlots";
import {
  assignRef,
  focusLeaves,
  joinIds,
  resolveFieldMessage,
  type KapiFieldHelpPosition
} from "./fieldLogic";
import { present } from "./inputLogic";
import { KapiButton } from "./KapiButton";
import { KapiDragHandle } from "./KapiDragHandle";
import { fieldMessages } from "./KapiField";
import { KapiFieldset } from "./KapiFieldset";
import { KapiIconButton } from "./KapiIconButton";
import { moveItem, moveTarget, orderedIds, rankDropIndex, rankPosition, rankedIds } from "./rankListLogic";
import { RANK_LIST_SLOTS } from "./rankListSlots";
import "./KapiRankList.css";
import type { KapiSize } from "../scaleLogic";

export { rankedIds };

/** El arrastre empieza al pasar esta distancia (px): antes es un toque sobre el asa. */
const START_DISTANCE = 5;

/** Textos de `KapiRankList` (clave `rankList`). */
export type KapiRankListLabels = {
  /** Nombre del asa de una opción; se lee seguido del rótulo («Reordenar Manzana»). */
  handle: string;
  /** Nombre del botón que sube una opción; se lee seguido del rótulo. */
  moveUp: string;
  /** Nombre del botón que baja una opción; se lee seguido del rótulo. */
  moveDown: string;
  /** Cómo se usa el asa con el teclado (lo leen los lectores de pantalla al enfocarla). */
  instructions: string;
  /** Anuncio de un movimiento: el rótulo, su posición nueva y sobre cuántas. */
  moved: (label: string, position: number, total: number) => string;
  /** Anuncio de una opción que quedó debajo del top-N (`max`). */
  movedUnranked: (label: string) => string;
  /** Rótulo del divisor que separa lo que cuenta de lo que no (`max`). */
  unranked: string;
  /** Botón que confirma el orden inicial sin mover nada. */
  confirm: string;
  /** Anuncio al confirmar el orden inicial. */
  confirmed: string;
};

export const DEFAULT_RANK_LIST_LABELS: KapiRankListLabels = {
  handle: "Reordenar",
  moveUp: "Subir",
  moveDown: "Bajar",
  instructions: "Usa las flechas para mover la opción; Inicio y Fin la llevan a los extremos.",
  moved: (label, position, total) => `${label}, posición ${position} de ${total}`,
  movedUnranked: (label) => `${label}, sin ordenar`,
  unranked: "Sin ordenar",
  confirm: "Confirmar este orden",
  confirmed: "Orden confirmado"
};

/** Partes de `KapiRankList` que acepta `classNames`. */
export type KapiRankListClassNames = KapiClassNames<"rankList">;

/** Una opción de `KapiRankList`. */
export type KapiRankListOption<Id extends string = string> = {
  /** Id de la opción: es lo que viaja en `value`. */
  id: Id;
  /** Rótulo de la opción. Su texto es el que se anuncia al moverla. */
  label: ReactNode;
  /** Detalle bajo el rótulo. */
  description?: ReactNode;
};

/** Props de `KapiRankList`. Atributos nativos (`id`, `style`, `data-*`…) van al `<fieldset>`. */
export type KapiRankListProps<Id extends string = string> = Omit<
  FieldsetHTMLAttributes<HTMLFieldSetElement>,
  "children" | "onChange" | "defaultValue" | "name" | "disabled" | "onBlur"
> & {
  /** Opciones, en el orden en que se muestran antes de ordenar. */
  options: readonly KapiRankListOption<Id>[];
  /**
   * Controlado: los ids en orden de preferencia. `[]` es «sin responder»: las opciones se listan en
   * su orden original y nada cuenta hasta el primer movimiento o hasta confirmar el orden.
   */
  value?: readonly NoInfer<Id>[] | undefined;
  /** No controlado: el orden inicial. Sin él arranca sin responder (`[]`). */
  defaultValue?: readonly NoInfer<Id>[] | undefined;
  /** Recibe el orden completo, con todas las opciones, en cada movimiento y al confirmar. */
  onChange?: ((ids: Id[]) => void) | undefined;
  /**
   * Top-N: sólo cuentan las primeras `max` y el resto queda bajo un divisor. `onChange` sigue
   * recibiendo el orden completo; `rankedIds(value, max)` devuelve las que cuentan.
   */
  max?: number | undefined;
  /** Nombre para formularios nativos: envía los ids de `value` en orden, un campo oculto por id. */
  name?: string | undefined;
  /** Deshabilita el grupo entero: ni el asa ni los botones mueven. */
  disabled?: boolean | undefined;
  /** Marca el grupo inválido (`data-invalid` y borde de error en las filas). */
  invalid?: boolean | undefined;
  /** Pregunta obligatoria: asterisco en la leyenda. Que falte responder lo decide la app (`value` vacío). */
  required?: boolean | undefined;
  /** Leyenda del grupo (`<legend>`). */
  label?: ReactNode | undefined;
  /** Ayuda bajo la lista. */
  help?: ReactNode | undefined;
  /**
   * Dónde va la ayuda: `below` bajo el control, `above` entre la leyenda y el control. El mensaje de
   * `error` queda siempre abajo.
   * @default "below"
   */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /**
   * Tamaño de la leyenda (la pregunta), en la escala compartida (`xs` … `xl`). Con ella escalan juntos su letra,
   * el espacio hasta el control y la letra de la ayuda. `lg` y `xl` son para el título de una
   * pregunta en una encuesta.
   * @default "md"
   */
  labelSize?: KapiSize | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Un error que React no pinta (`true`, `""`, `null`) no marca nada.
   */
  error?: ReactNode | undefined;
  /**
   * Con `false` el mensaje de error no lleva `role="alert"`: sigue atado al grupo por
   * `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /** Se llama cuando el foco sale del grupo entero (moverse entre opciones no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLFieldSetElement>) => void) | undefined;
  /** Textos propios (`moved`, `unranked`, `confirm`…); se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiRankListLabels> | undefined;
  /** Clases por parte: `classNames={{ item: "mi-fila" }}`. Se suman a las propias. */
  classNames?: KapiRankListClassNames | undefined;
  /** Ref al `<fieldset>`. */
  ref?: Ref<HTMLFieldSetElement> | undefined;
};

type Control = "handle" | "up" | "down";
type Drag = { id: string; pointerId: number; startY: number; active: boolean; at: number | null };

/**
 * Ordenar opciones por preferencia. Cada fila tiene su número, un asa para arrastrar (mouse o dedo)
 * y botones de subir y bajar; sobre el asa, las flechas mueven la opción e Inicio / Fin la llevan a
 * los extremos. Cada movimiento se anuncia con el rótulo y la posición nueva.
 *
 * El valor es el orden completo de ids. Arranca sin responder: con `value` vacío (`[]`) las opciones
 * se listan en su orden original y la respuesta sigue vacía hasta el primer movimiento o hasta que la
 * persona toca «Confirmar este orden», que emite ese orden tal cual. Con `max` sólo cuentan las
 * primeras N (`rankedIds`) y un divisor separa el resto.
 */
export const KapiRankList = <Id extends string = string>(props: KapiRankListProps<Id>) => {
  const {
    options,
    value: valueProp,
    defaultValue,
    onChange,
    max,
    name,
    disabled = false,
    invalid,
    required = false,
    label,
    help,
    helpPosition,
    labelSize,
    error,
    errorAnnounce = true,
    onBlur,
    labels,
    className,
    classNames,
    ref,
    "aria-describedby": describedBy,
    ...rest
  } = props;
  const tx = useLabels("rankList", DEFAULT_RANK_LIST_LABELS, labels);
  const baseId = useId();
  const [value, setValue, , resetValue] = useControllableState<readonly string[], string[]>(
    valueProp,
    () => defaultValue ?? [],
    onChange as ((next: string[]) => void) | undefined
  );
  const [announcement, setAnnouncement] = useState("");
  const [dragView, setDragView] = useState<{ id: string; at: number } | null>(null);
  const formResetRef = useFormReset(() => {
    resetValue();
    setAnnouncement("");
  });
  const listsRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const pendingFocus = useRef<{ id: string; control: Control } | null>(null);

  const order = orderedIds<string>(
    options.map((option) => option.id),
    value
  );
  const answered = value.length > 0;
  const counted = rankedIds(order, max).length;

  const itemNodes = (): HTMLElement[] => [
    ...(listsRef.current?.querySelectorAll<HTMLElement>("[data-rank-id]") ?? [])
  ];
  const findItem = (id: string) => itemNodes().find((node) => node.dataset.rankId === id);

  // El foco sigue a la opción movida: al cruzar el divisor cambia de lista y el nodo se vuelve a
  // montar, y un botón que quedó deshabilitado en un extremo no puede recibirlo (va al asa).
  useLayoutEffect(() => {
    const wanted = pendingFocus.current;
    if (!wanted) return;
    pendingFocus.current = null;
    const item = findItem(wanted.id);
    const control = item?.querySelector<HTMLButtonElement>(`[data-rank-control="${wanted.control}"]`);
    const target =
      control && !control.disabled
        ? control
        : item?.querySelector<HTMLButtonElement>('[data-rank-control="handle"]');
    target?.focus();
  });

  const move = (id: string, to: number, control: Control) => {
    const next = moveItem(order, order.indexOf(id), to);
    if (next === order) return;
    const text = findItem(id)?.querySelector("[data-rank-label]")?.textContent ?? "";
    const place = rankPosition(next, id, max);
    if (place) {
      setAnnouncement(place.ranked ? tx.moved(text, place.position, place.total) : tx.movedUnranked(text));
    }
    pendingFocus.current = { id, control };
    setValue([...next]);
  };

  const confirm = () => {
    const first = order[0];
    if (first !== undefined) pendingFocus.current = { id: first, control: "handle" };
    setAnnouncement(tx.confirmed);
    setValue([...order]);
  };

  const endDrag = () => {
    drag.current = null;
    setDragView(null);
  };
  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button !== 0 || disabled || drag.current) return;
    drag.current = { id, pointerId: event.pointerId, startY: event.clientY, active: false, at: null };
    // Con la captura, mover y soltar llegan al asa aunque el puntero salga de ella. No existe en
    // todos los entornos (ni para un puntero sintético): sin ella el arrastre sigue sobre el asa.
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* sin captura */
    }
  };
  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!current.active) {
      if (Math.abs(event.clientY - current.startY) < START_DISTANCE) return;
      current.active = true;
    }
    const boxes = itemNodes()
      .filter((node) => node.dataset.rankId !== current.id)
      .map((node) => node.getBoundingClientRect());
    const at = rankDropIndex(boxes, event.clientY);
    if (at === current.at) return;
    current.at = at;
    setDragView({ id: current.id, at });
  };
  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    endDrag();
    if (current.active && current.at !== null) move(current.id, current.at, "handle");
  };
  const handlePointerCancel = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag.current?.pointerId === event.pointerId) endDrag();
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, id: string, index: number) => {
    if (event.key === "Escape" && drag.current?.active) {
      event.preventDefault();
      endDrag();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const to = moveTarget(event.key, index, order.length);
    if (to === null) return;
    event.preventDefault();
    move(id, to, "handle");
  };

  const {
    message,
    description,
    invalid: resolvedInvalid,
    status
  } = resolveFieldMessage(error, help, invalid, undefined);
  const helpId = present(message) ? `${baseId}-help` : undefined;
  const descriptionId = present(description) ? `${baseId}-desc` : undefined;
  const { above, below } = fieldMessages({
    message,
    description,
    status,
    helpId,
    descriptionId,
    hasError: present(error),
    helpPosition,
    errorAnnounce
  });
  const hintId = `${baseId}-hint`;
  const dividerId = `${baseId}-divider`;

  const optionById = new Map<string, { option: KapiRankListOption<string>; n: number }>(
    options.map((option, n) => [option.id, { option, n }])
  );
  const others = dragView ? order.filter((id) => id !== dragView.id) : [];

  const renderItem = (id: string, index: number) => {
    const entry = optionById.get(id);
    if (!entry) return null;
    const { option, n } = entry;
    const labelId = `${baseId}-label-${n}`;
    const controlId = (control: Control) => `${baseId}-${control}-${n}`;
    const named = (control: Control) => ({
      id: controlId(control),
      "aria-labelledby": `${controlId(control)} ${labelId}`,
      "data-rank-control": control
    });
    const dropIndex = dragView ? others.indexOf(id) : -1;
    return (
      <li
        key={id}
        data-rank-id={id}
        {...slot(
          RANK_LIST_SLOTS,
          "item",
          classNames,
          dragView?.id === id && "is-dragged",
          dragView !== null && dropIndex === dragView.at && "is-drop-before",
          dragView !== null &&
            dropIndex === others.length - 1 &&
            dragView.at === others.length &&
            "is-drop-after"
        )}
      >
        <KapiDragHandle
          {...slot(RANK_LIST_SLOTS, "handle", classNames)}
          {...named("handle")}
          aria-label={tx.handle}
          aria-describedby={hintId}
          disabled={disabled}
          onPointerDown={(event) => handlePointerDown(event, id)}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onKeyDown={(event) => handleKeyDown(event, id, index)}
        />
        <span {...slot(RANK_LIST_SLOTS, "position", classNames)} aria-hidden="true">
          {index < counted ? index + 1 : "–"}
        </span>
        <span {...slot(RANK_LIST_SLOTS, "text", classNames)}>
          <span id={labelId} data-rank-label="" {...slot(RANK_LIST_SLOTS, "label", classNames)}>
            {option.label}
          </span>
          {present(option.description) && (
            <span {...slot(RANK_LIST_SLOTS, "description", classNames)}>{option.description}</span>
          )}
        </span>
        <span {...slot(RANK_LIST_SLOTS, "actions", classNames)}>
          <KapiIconButton
            {...named("up")}
            aria-label={tx.moveUp}
            variant="ghost"
            tone="neutral"
            icon={<ChevronUp size={18} aria-hidden="true" />}
            disabled={disabled || index === 0}
            onClick={() => move(id, index - 1, "up")}
          />
          <KapiIconButton
            {...named("down")}
            aria-label={tx.moveDown}
            variant="ghost"
            tone="neutral"
            icon={<ChevronDown size={18} aria-hidden="true" />}
            disabled={disabled || index === order.length - 1}
            onClick={() => move(id, index + 1, "down")}
          />
        </span>
      </li>
    );
  };

  const handleBlur = (event: FocusEvent<HTMLFieldSetElement>) => {
    if (focusLeaves(event.relatedTarget, event.currentTarget)) onBlur?.(event);
  };

  return (
    <KapiFieldset
      {...rest}
      labelSize={labelSize}
      {...slot(RANK_LIST_SLOTS, "root", classNames, dragView !== null && "is-dragging", className)}
      ref={(node: HTMLFieldSetElement | null) => {
        formResetRef(node);
        assignRef(ref, node);
      }}
      disabled={disabled}
      data-invalid={resolvedInvalid ? "true" : undefined}
      data-unranked={answered ? undefined : ""}
      aria-describedby={joinIds(describedBy, descriptionId, helpId)}
      onBlur={handleBlur}
      legend={
        label == null ? undefined : (
          <>
            {label}
            {required && (
              <span {...slot(FIELD_SLOTS, "required")} aria-hidden="true">
                {"*"}
              </span>
            )}
          </>
        )
      }
    >
      {above}
      <div ref={listsRef} {...slot(RANK_LIST_SLOTS, "lists", classNames)}>
        <ol {...slot(RANK_LIST_SLOTS, "list", classNames)}>
          {order.slice(0, counted).map((id, index) => renderItem(id, index))}
        </ol>
        {counted < order.length && (
          <>
            <div id={dividerId} {...slot(RANK_LIST_SLOTS, "divider", classNames)}>
              {tx.unranked}
            </div>
            <ul aria-labelledby={dividerId} {...slot(RANK_LIST_SLOTS, "list", classNames)}>
              {order.slice(counted).map((id, index) => renderItem(id, counted + index))}
            </ul>
          </>
        )}
      </div>
      {!answered && !disabled && order.length > 0 && (
        <div {...slot(RANK_LIST_SLOTS, "confirm", classNames)}>
          <KapiButton variant="outline" size="sm" onClick={confirm}>
            {tx.confirm}
          </KapiButton>
        </div>
      )}
      <span id={hintId} className="kapi-sr-only">
        {tx.instructions}
      </span>
      <span className="kapi-sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
      {name !== undefined &&
        order
          .filter((id) => value.includes(id))
          .map((id) => <input key={id} type="hidden" name={name} value={id} />)}
      {below}
    </KapiFieldset>
  );
};
