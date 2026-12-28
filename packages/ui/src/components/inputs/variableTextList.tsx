import { useEffect, useRef } from "react";
import { enabledIndexes, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import type { KapiVariable, VariableGroup } from "./variableTextLogic";
import { VARIABLE_TEXT_SLOTS } from "./variableTextSlots";

export type VariableListProps = {
  id: string;
  /** Los grupos ya filtrados, con cada variable numerada en el orden en que se ve. */
  groups: readonly VariableGroup[];
  active: number;
  onActive: (index: number) => void;
  onPick: (variable: KapiVariable) => void;
  labels: { list: string; noResults: string; required: string; example: string };
  classNames: KapiClassNames<"variableText"> | undefined;
};

export const variableOptionId = (listId: string, index: number): string => `${listId}-${index}`;

/** Flechas: el índice siguiente, con vuelta; `null` si la tecla no mueve. */
export const variableListMove = (key: string, active: number, count: number): number | null =>
  key === "ArrowDown" || key === "ArrowUp"
    ? nextEnabledIndex(active, key === "ArrowDown" ? "next" : "prev", enabledIndexes(count))
    : null;

/** Interno: la lista de variables, la misma para el botón y para `{{`. El foco queda en quien la maneja. */
export const VariableList = ({
  id,
  groups,
  active,
  onActive,
  onPick,
  labels,
  classNames
}: VariableListProps) => {
  const listRef = useRef<HTMLDivElement>(null);
  const part = (name: keyof typeof VARIABLE_TEXT_SLOTS.parts, extra?: string | false) =>
    slot(VARIABLE_TEXT_SLOTS, name, classNames, extra);

  useEffect(() => {
    const option = listRef.current?.querySelector<HTMLElement>("[aria-selected='true']");
    option?.scrollIntoView?.({ block: "nearest" });
  }, [active, groups]);

  const options = (group: VariableGroup) =>
    group.items.map(({ variable, index }) => (
      <div
        key={variable.name}
        id={variableOptionId(id, index)}
        role="option"
        aria-selected={index === active}
        {...part("option", index === active && "is-active")}
        onMouseMove={() => {
          if (index !== active) onActive(index);
        }}
        onClick={() => onPick(variable)}
      >
        <span {...part("optionLabel")}>{variable.label}</span>{" "}
        {variable.required && <span {...part("optionRequired")}>{labels.required}</span>}{" "}
        <span {...part("optionName")}>{`{{${variable.name}}}`}</span>{" "}
        {variable.example !== undefined && (
          <span {...part("optionExample")}>
            {labels.example.replace("{example}", () => variable.example!)}
          </span>
        )}
      </div>
    ));

  return (
    // mousedown prevenido: elegir no le saca el foco al campo.
    <div onMouseDown={(event) => event.preventDefault()}>
      <div
        ref={listRef}
        id={id}
        role="listbox"
        aria-label={labels.list}
        hidden={groups.length === 0}
        {...part("list")}
      >
        {groups.map((group) =>
          group.label === "" ? (
            options(group)
          ) : (
            <div key={group.label} role="group" aria-label={group.label}>
              <div {...part("groupLabel")} aria-hidden="true">
                {group.label}
              </div>
              {options(group)}
            </div>
          )
        )}
      </div>
      {/* Montado siempre: se anuncia el texto que cambia, no una región que aparece ya escrita. */}
      <div {...part("empty")} role="status">
        {groups.length === 0 ? labels.noResults : null}
      </div>
    </div>
  );
};
