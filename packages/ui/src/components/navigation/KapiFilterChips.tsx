import { Check } from "lucide-react";
import { useRef, type HTMLAttributes, type KeyboardEvent, type Ref } from "react";
import {
  activeChipIndex,
  chipAriaLabel,
  filterChipClasses,
  nextChipIndex,
  type KapiFilterChipItem
} from "./filterChipsLogic";
import "./KapiFilterChips.css";
import { joinClasses } from "../rootProps";
import { useControllableState } from "../../hooks/useControllableState";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { logicalKeyOf } from "../../hooks/directionLogic";
import { slot } from "../slotsLogic";
import { FILTER_PILL_SLOTS } from "./filterChipsSlots";
import type { KapiClassNames } from "../slotCatalog";
import type { KapiSize } from "../scaleLogic";

export type KapiFilterChipsLabels = {
  /** Nombre accesible del grupo. */
  group: string;
};

export const DEFAULT_FILTER_CHIPS_LABELS: KapiFilterChipsLabels = { group: "Filtros" };

/** Partes de `KapiFilterChips` que acepta `classNames`. */
export type KapiFilterChipsClassNames = KapiClassNames<"filterPill">;

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van al `role="group"`; `aria-label` gana sobre `labels.group`.
 * `Id` se infiere de `items` (o del `onChange`).
 */
export type KapiFilterChipsProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "role" | "defaultValue"
> & {
  /** Clases por parte: `classNames={{ root: "mio" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiFilterChipsClassNames | undefined;
  /** Ref al `<div>` raíz de los chips. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Chips, en orden; cada uno con `id`, texto y contador opcional. */
  items: readonly KapiFilterChipItem<Id>[];
  /** Id del chip activo; con él, el control es controlado. */
  value?: NoInfer<Id> | undefined;
  /** Valor inicial sin controlar (sin `value`): el control guarda la elección. Sin ninguno de los dos arranca en el primer chip. */
  defaultValue?: NoInfer<Id> | undefined;
  /** Se llama con el `id` del chip elegido. */
  onChange?: ((id: Id) => void) | undefined;
  /** Tamaño de los chips: `xs` · `sm` · `md` · `lg` · `xl`. @default "md" */
  size?: KapiSize | undefined;
  /** Deshabilita el grupo entero (cada chip también acepta `disabled`). */
  disabled?: boolean | undefined;
  /** Textos fijos (clave `filterChips`). */
  labels?: KapiLabelsOverride<KapiFilterChipsLabels> | undefined;
};

/**
 * Fila de chips-filtro con contador opcional. Cada chip es un toggle (`aria-pressed`);
 * flechas Izq/Der (y Home/End) mueven el foco con roving tabindex.
 */
export function KapiFilterChips<Id extends string = string>({
  items,
  value: valueProp,
  defaultValue,
  onChange,
  size = "md",
  disabled = false,
  labels,
  className,
  classNames,
  "aria-label": ariaLabelAttr,
  ...rest
}: KapiFilterChipsProps<Id>) {
  const tx = useLabels("filterChips", DEFAULT_FILTER_CHIPS_LABELS, labels);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [value, setValue] = useControllableState<Id | undefined>(
    valueProp,
    () => defaultValue ?? items[0]?.id,
    onChange as ((id: Id | undefined) => void) | undefined
  );
  const isDisabled = (index: number) => disabled || items[index]?.disabled === true;
  const tabStop = activeChipIndex(items, value ?? "", isDisabled);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = nextChipIndex(index, items.length, logicalKeyOf(e), isDisabled);
    if (next == null) return;
    e.preventDefault();
    refs.current[next]?.focus();
  };

  return (
    <div
      {...rest}
      role="group"
      aria-label={ariaLabelAttr ?? tx.group}
      aria-disabled={disabled || undefined}
      className={joinClasses("kapi-filterchips", className)}
    >
      {items.map((it, i) => (
        <button
          key={it.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          className={filterChipClasses(it, it.id === value, size)}
          aria-pressed={it.id === value}
          aria-label={chipAriaLabel(it)}
          tabIndex={i === tabStop ? 0 : -1}
          disabled={isDisabled(i) || undefined}
          onClick={() => setValue(it.id)}
          onKeyDown={(e) => onKeyDown(e, i)}
        >
          {it.id === value && <Check {...slot(FILTER_PILL_SLOTS, "check", classNames)} aria-hidden="true" />}
          <span>{it.label}</span>
          {/*
            El espacio es TEXTO, no `gap`. La separación visual la da el `gap: 7px` del botón, pero
            en el DOM los dos textos quedaban pegados ("Aprobados7") y el nombre accesible dice
            "Aprobados 7": el texto visible dejaba de ser una sub-cadena del nombre y axe lo marcaba
            como `label-content-name-mismatch` (serious, WCAG 2.5.3 «Label in Name»).
            No mueve el layout: un nodo de texto de sólo espacios dentro de un contenedor flex no se
            renderiza como ítem. Medido, el ancho del chip no cambia.
          */}
          {it.count != null && " "}
          {it.count != null && (
            <span {...slot(FILTER_PILL_SLOTS, "count", classNames)} aria-hidden>
              {it.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
