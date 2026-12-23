import { Braces, Search, TriangleAlert } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type SyntheticEvent
} from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useFormReset } from "../../hooks/useFormReset";
import { activeElementOf, computedStyleOf, docOf, winOf } from "../../hooks/ownerDocument";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { KapiPopover } from "../overlays/KapiPopover";
import type { KapiSize } from "../scaleLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import {
  assignRef,
  fieldControlProps,
  joinIds,
  resolveFieldMessage,
  resolveReadOnly,
  type KapiFieldHelpPosition,
  type KapiFieldStatus
} from "./fieldLogic";
import { KapiButton } from "./KapiButton";
import { KapiInput } from "./KapiInput";
import { useOwnField } from "./ownField";
import { VariableList, variableListMove, variableOptionId } from "./variableTextList";
import {
  splitVariables,
  unknownVariables,
  usedVariables,
  variableGroups,
  variableTrigger,
  type KapiVariable,
  type VariableTrigger
} from "./variableTextLogic";
import { VARIABLE_TEXT_SLOTS } from "./variableTextSlots";
import "./KapiVariableText.css";

export type { KapiVariable } from "./variableTextLogic";

/** Textos de `KapiVariableText` (clave `variableText`). */
export type KapiVariableTextLabels = {
  /** Botón que abre la lista. */
  insert: string;
  /** Buscador de la lista. */
  search: string;
  /** Nombre accesible de la lista. */
  list: string;
  noResults: string;
  /** Marca de una variable obligatoria en la lista. */
  required: string;
  /** `{example}` es el ejemplo de la variable. */
  example: string;
  /** Variables en uso, bajo el campo; `{list}` son sus rótulos. */
  used: string;
  /** Una variable que no está en la lista; `{list}` es su nombre entre llaves. */
  unknownOne: string;
  /** Varias que no están en la lista. */
  unknownMany: string;
  /** La variable elegida no entra en `maxLength`. */
  noRoom: string;
  /** Aviso (solo lectores de pantalla) al abrirse la lista escribiendo `{{`; `{n}` es la cantidad. */
  matchesOne: string;
  matchesMany: string;
};

export const DEFAULT_VARIABLE_TEXT_LABELS: KapiVariableTextLabels = {
  insert: "Insertar variable",
  search: "Buscar variable",
  list: "Variables",
  noResults: "Sin resultados",
  required: "Obligatoria",
  example: "Ej.: {example}",
  used: "En el texto: {list}",
  unknownOne: "Variable desconocida: {list}",
  unknownMany: "Variables desconocidas: {list}",
  noRoom: "No hay lugar para insertar esa variable",
  matchesOne: "{n} variable. Enter la inserta.",
  matchesMany: "{n} variables. Elige con las flechas y Enter."
};

/** Partes de `KapiVariableText` que acepta `classNames` (ver `variableTextSlots.ts`). */
export type KapiVariableTextClassNames = KapiClassNames<"variableText">;

type Control = HTMLInputElement | HTMLTextAreaElement;

/** Los atributos nativos (`id`, `aria-*`, `spellCheck`…) van al campo; `className`, a la raíz. */
export type KapiVariableTextProps = Omit<
  HTMLAttributes<Control>,
  "children" | "defaultValue" | "onChange" | "role"
> & {
  /** Variables que se pueden insertar. Una que esté en el texto y no acá se marca como desconocida. */
  variables: readonly KapiVariable[];
  /** El texto, con cada variable escrita `{{nombre}}` (controlado). */
  value?: string | undefined;
  /** Texto inicial sin controlar. @default "" */
  defaultValue?: string | undefined;
  /** Cada cambio, con el texto plano completo. */
  onChange?: ((text: string) => void) | undefined;
  /** Varios renglones: crece con el contenido. Sin esto es de un renglón, como un asunto. */
  multiline?: boolean | undefined;
  /** Con `multiline`: renglones a la vista como mínimo. @default 4 */
  rows?: number | undefined;
  /** Nombre para formularios nativos. */
  name?: string | undefined;
  /** Texto de ejemplo del campo vacío. */
  placeholder?: string | undefined;
  /** Largo máximo del texto, con las llaves. Una variable que no entra completa no se inserta. */
  maxLength?: number | undefined;
  /** Deshabilita el campo y el botón de insertar. */
  disabled?: boolean | undefined;
  /** Se lee, se enfoca y se copia, pero no se edita ni se inserta. Sin la prop, lo toma del `KapiField`. */
  readOnly?: boolean | undefined;
  /** Marca el campo obligatorio (el texto, no sus variables: para eso está `missingVariables`). */
  required?: boolean | undefined;
  /** Marca el campo inválido: borde rojo, `aria-invalid` y la ayuda en color de error. Gana sobre `status`. */
  invalid?: boolean | undefined;
  /** Validación que no es un error: `ok` o `pending`. */
  status?: KapiFieldStatus | undefined;
  /** Etiqueta; con ella (o `help`) el campo se envuelve en un `KapiField`. */
  label?: ReactNode;
  /** Ayuda bajo el campo. */
  help?: ReactNode;
  /** Por qué el campo está mal: se suma a `help` y lo marca inválido. */
  error?: ReactNode | undefined;
  /** Clase del `KapiField` propio. */
  fieldClassName?: string | undefined;
  /** Dónde va la ayuda del campo propio. @default "below" */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /** Tamaño de la etiqueta. @default "md" */
  labelSize?: KapiSize | undefined;
  /** Con `false` el mensaje de `error` no lleva `role="alert"`. @default true */
  errorAnnounce?: boolean | undefined;
  /** Textos propios; se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiVariableTextLabels> | undefined;
  /** Clases por parte (`box`, `chip`, `control`, `option`…). Se suman a las propias. */
  classNames?: KapiVariableTextClassNames | undefined;
  /** Ref al campo nativo: un `<input>`, o un `<textarea>` con `multiline`. */
  ref?: Ref<Control> | undefined;
};

/** Espera antes de anunciar una desconocida: mientras se escribe el nombre, casi siempre lo es. */
const ANNOUNCE_DELAY = 900;

type NativeInsert = { execCommand?: (command: string, ui: boolean, text: string) => boolean };

/** Reemplaza un tramo como si se hubiera escrito: con `insertText` queda en el deshacer del navegador. */
const typeInto = (el: Control, text: string, start: number, end: number) => {
  el.focus();
  el.setSelectionRange(start, end);
  const doc = docOf(el) as NativeInsert | null;
  if (doc?.execCommand?.("insertText", false, text)) return;
  el.setRangeText(text, start, end, "end");
  const view = winOf(el);
  if (view) el.dispatchEvent(new view.Event("input", { bubbles: true }));
};

const braces = (names: readonly string[]) => names.map((name) => `{{${name}}}`).join(", ");

/**
 * Campo de texto con variables `{{nombre}}` dibujadas como fichas. Es un `<input>` o `<textarea>` nativo,
 * así que deshacer, acentos, pegar y selección son los del navegador; las fichas son un fondo pintado
 * detrás, sobre los mismos caracteres. Se insertan desde el botón o escribiendo `{{`.
 */
export const KapiVariableText = ({
  variables,
  value: valueProp,
  defaultValue,
  onChange,
  multiline = false,
  rows = 4,
  name,
  placeholder,
  maxLength,
  disabled = false,
  readOnly: readOnlyProp,
  required,
  invalid: invalidProp,
  status: statusProp,
  label,
  help,
  error,
  fieldClassName,
  helpPosition,
  labelSize,
  errorAnnounce,
  labels,
  className,
  classNames,
  ref,
  id,
  dir,
  onFocus,
  onBlur,
  onKeyDown,
  onSelect,
  "aria-describedby": describedBy,
  ...rest
}: KapiVariableTextProps) => {
  const tx = useLabels("variableText", DEFAULT_VARIABLE_TEXT_LABELS, labels);
  const [text, setValue, , resetValue] = useControllableState(valueProp, defaultValue ?? "", onChange);
  // Un `<input>` descarta los saltos de línea: las fichas se miden sobre lo mismo que muestra.
  const value = multiline ? text : text.replace(/[\r\n]/g, "");
  const { invalid: ownInvalid, status } = resolveFieldMessage(error, help, invalidProp, statusProp);
  const own = useOwnField({
    id,
    label,
    help,
    error,
    required,
    invalid: invalidProp,
    status: statusProp,
    readOnly: readOnlyProp,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce
  });
  const readOnly = resolveReadOnly(readOnlyProp, own.field);
  const invalid = ownInvalid ?? own.field?.invalid ?? false;
  const editable = !readOnly && !disabled;

  const uid = useId();
  const unknownId = `${uid}-unknown`;
  const listId = `${uid}-list`;
  const controlRef = useRef<Control | null>(null);
  const setControl = useCallback(
    (node: Control | null) => {
      controlRef.current = node;
      assignRef(ref, node);
    },
    [ref]
  );
  const rootRef = useFormReset(resetValue);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  /** Lo insertado al final de un renglón largo queda a la vista, con el cursor. */
  const toEnd = useRef(false);
  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (toEnd.current && field)
      field.scrollLeft = (computedStyleOf(field)?.direction === "rtl" ? -1 : 1) * field.scrollWidth;
    toEnd.current = false;
  }, [value]);
  /** El cursor de un campo que nunca tuvo foco no dice nada: ahí se inserta al final. */
  const touched = useRef(false);

  // Una sola lista: abierta desde el botón (`picker`) o por lo que se escribe (`typing`).
  const [picker, setPicker] = useState<{ query: string } | null>(null);
  const [typing, setTyping] = useState<VariableTrigger | null>(null);
  /** El `{{` cuya lista se cerró con Escape. */
  const dismissed = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [noRoom, setNoRoom] = useState(false);

  const query = picker?.query ?? typing?.query ?? "";
  const groups = useMemo(() => variableGroups(variables, query), [variables, query]);
  const visible = groups.flatMap((group) => group.items);
  // Sin coincidencias y con espacios ya es prosa, no una búsqueda.
  const suggesting = typing !== null && (visible.length > 0 || !/\S\s/.test(typing.query));

  const segments = useMemo(() => splitVariables(value, variables), [value, variables]);
  const unknown = useMemo(() => unknownVariables(value, variables), [value, variables]);
  const used = useMemo(() => usedVariables(value, variables), [value, variables]);
  const unknownText =
    unknown.length === 0
      ? ""
      : (unknown.length === 1 ? tx.unknownOne : tx.unknownMany).replace("{list}", () => braces(unknown));

  const [announced, setAnnounced] = useState("");
  useEffect(() => {
    if (unknownText === "") {
      setAnnounced("");
      return undefined;
    }
    const timer = setTimeout(() => setAnnounced(unknownText), ANNOUNCE_DELAY);
    return () => clearTimeout(timer);
  }, [unknownText]);

  // Al dejar de ser editable se cierra la lista, y el foco que estaba en ella o en su botón vuelve al campo.
  const focusInButton = useRef(false);
  useLayoutEffect(() => {
    if (editable) return;
    const control = controlRef.current;
    const focused = activeElementOf(control);
    const lost = !focused || focused === docOf(control)?.body;
    if (pickerRef.current?.contains(focused) || (lost && focusInButton.current)) control?.focus();
    focusInButton.current = false;
    setPicker(null);
    setTyping(null);
  }, [editable]);

  const follow = (next: VariableTrigger | null) => {
    setTyping(next);
    setActive(0);
  };

  const handleChange = (event: ChangeEvent<Control>) => {
    const { value: text, selectionStart } = event.target;
    setValue(text);
    setNoRoom(false);
    const trigger = variables.length > 0 ? variableTrigger(text, selectionStart ?? text.length) : null;
    if (trigger === null) dismissed.current = null;
    follow(trigger !== null && trigger.start === dismissed.current ? null : trigger);
  };

  /** El cursor se movió sin escribir: la lista sigue sólo si no salió de lo que se estaba buscando. */
  const handleSelect = (event: SyntheticEvent<Control>) => {
    onSelect?.(event);
    if (typing === null) return;
    const { value: text, selectionStart, selectionEnd } = event.currentTarget;
    const trigger =
      selectionStart !== null && selectionStart === selectionEnd
        ? variableTrigger(text, selectionStart)
        : null;
    if (trigger === null || trigger.start !== typing.start) setTyping(null);
    else if (trigger.query !== typing.query || trigger.end !== typing.end) follow(trigger);
  };

  const insert = (variable: KapiVariable) => {
    const el = controlRef.current;
    if (!el) return;
    const caret = touched.current ? (el.selectionStart ?? value.length) : value.length;
    const start = typing?.start ?? caret;
    const end = typing?.end ?? (touched.current ? (el.selectionEnd ?? caret) : caret);
    const token = `{{${variable.name}}}`;
    setPicker(null);
    setTyping(null);
    if (maxLength !== undefined && el.value.length - (end - start) + token.length > maxLength) {
      el.focus();
      setNoRoom(true);
      return;
    }
    toEnd.current = !multiline && end === el.value.length;
    typeInto(el, token, start, end);
  };

  /** Teclas de la lista; `true` si la tecla era de ella. */
  const handleListKey = (event: KeyboardEvent<HTMLElement>): boolean => {
    // En una composición (IME), Enter y las flechas son del texto.
    if (event.nativeEvent.isComposing) return false;
    const next = variableListMove(event.key, active, visible.length);
    if (next !== null && visible.length > 0) {
      event.preventDefault();
      setActive(next);
      return true;
    }
    const picked = event.key === "Enter" ? visible[active] : undefined;
    if (!picked) return false;
    event.preventDefault();
    insert(picked.variable);
    return true;
  };

  const part = (key: keyof typeof VARIABLE_TEXT_SLOTS.parts, ...extra: (string | false | undefined)[]) =>
    slot(VARIABLE_TEXT_SLOTS, key, classNames, ...extra);
  const list = (
    <VariableList
      id={listId}
      groups={groups}
      active={active}
      onActive={setActive}
      onPick={insert}
      labels={tx}
      classNames={classNames}
    />
  );
  const activeId = visible.length > 0 ? variableOptionId(listId, active) : undefined;
  const showSuggestions = suggesting && picker === null;

  const marker = <span key="trigger" ref={triggerRef} />;
  const marks = segments.flatMap((segment): ReactNode[] => {
    const at = typing === null ? -1 : typing.start - segment.start;
    const here = at >= 0 && at < segment.text.length;
    if (segment.kind === "text")
      return here ? [segment.text.slice(0, at), marker, segment.text.slice(at)] : [segment.text];
    const chip = (
      <span
        key={segment.start}
        {...part("chip", segment.kind === "unknown" && "kapi-vartext__chip--unknown")}
      >
        {segment.text}
      </span>
    );
    return here ? [marker, chip] : [chip];
  });

  const controlProps = {
    ...rest,
    ...fieldControlProps(own.outer, {
      id: own.controlId,
      describedBy: joinIds(own.helpId, describedBy, unknown.length > 0 && unknownId),
      invalid: ownInvalid,
      busy: status === "pending" || undefined
    }),
    ...part("control"),
    name,
    placeholder,
    maxLength,
    disabled,
    readOnly: readOnly || undefined,
    required,
    value,
    "aria-autocomplete": "list" as const,
    "aria-controls": showSuggestions ? listId : undefined,
    "aria-activedescendant": showSuggestions ? activeId : undefined,
    onChange: handleChange,
    onSelect: handleSelect,
    onFocus: (event: FocusEvent<Control>) => {
      touched.current = true;
      onFocus?.(event);
    },
    onBlur: (event: FocusEvent<Control>) => {
      setTyping(null);
      onBlur?.(event);
    },
    onKeyDown: (event: KeyboardEvent<Control>) => {
      onKeyDown?.(event);
      if (!event.defaultPrevented && showSuggestions) handleListKey(event);
    }
  };

  return own.wrap(
    <div ref={rootRef} {...part("root", className)}>
      <div
        {...part(
          "box",
          multiline && "kapi-vartext__box--multi",
          invalid ? "kapi-vartext__box--err" : status === "ok" && "kapi-vartext__box--ok",
          disabled && "is-disabled",
          readOnly && "is-readonly"
        )}
      >
        <div {...part("field")} ref={fieldRef} dir={dir}>
          {/* El carácter de ancho cero le da alto al último renglón vacío, como en el campo. */}
          <div {...part("marks")} aria-hidden="true">
            <span>
              {marks}
              {"\u200b"}
            </span>
          </div>
          {multiline ? (
            <textarea {...controlProps} ref={setControl} rows={rows} />
          ) : (
            <input {...controlProps} ref={setControl} type="text" />
          )}
        </div>
        {!readOnly && (
          <div {...part("bar")}>
            <KapiButton
              ref={buttonRef}
              size="sm"
              variant="ghost"
              tone="primary"
              iconOnly={!multiline}
              icon={<Braces size={16} strokeWidth={2} aria-hidden="true" />}
              aria-label={multiline ? undefined : tx.insert}
              title={multiline ? undefined : tx.insert}
              aria-haspopup="dialog"
              aria-expanded={picker !== null}
              disabled={disabled}
              onFocus={() => (focusInButton.current = true)}
              onBlur={() => (focusInButton.current = false)}
              onClick={() => {
                setPicker(picker === null ? { query: "" } : null);
                setActive(0);
                setNoRoom(false);
              }}
            >
              {multiline ? tx.insert : undefined}
            </KapiButton>
          </div>
        )}
      </div>
      {used.length > 0 && (
        <div {...part("used")}>{tx.used.replace("{list}", () => used.map((v) => v.label).join(", "))}</div>
      )}
      {unknownText !== "" && (
        <div id={unknownId} {...part("unknown")}>
          <TriangleAlert size={14} strokeWidth={2} aria-hidden="true" />
          <span>{unknownText}</span>
        </div>
      )}
      {noRoom && (
        <div role="alert" {...part("unknown")}>
          <TriangleAlert size={14} strokeWidth={2} aria-hidden="true" />
          <span>{tx.noRoom}</span>
        </div>
      )}
      <span className="kapi-sr-only" role="status" data-announce="">
        {showSuggestions && visible.length > 0
          ? (visible.length === 1 ? tx.matchesOne : tx.matchesMany).replace("{n}", String(visible.length))
          : announced}
      </span>
      <KapiPopover
        open={showSuggestions}
        anchorRef={triggerRef}
        onClose={(reason) => {
          if (reason === "escape") dismissed.current = typing?.start ?? null;
          setTyping(null);
        }}
        role="group"
        aria-label={tx.insert}
      >
        <div {...part("menu")}>{list}</div>
      </KapiPopover>
      <KapiPopover
        ref={pickerRef}
        open={picker !== null && editable}
        anchorRef={buttonRef}
        onClose={() => setPicker(null)}
        align={multiline ? "start" : "end"}
        aria-label={tx.insert}
      >
        <div {...part("menu")}>
          <VariableSearch
            query={picker?.query ?? ""}
            label={tx.search}
            listId={listId}
            activeId={activeId}
            box={part("search")}
            onQuery={(next) => {
              setPicker({ query: next });
              setActive(0);
            }}
            onKeyDown={(event) => {
              // Un Enter sin nada elegido no envía el formulario.
              if (!handleListKey(event) && event.key === "Enter") event.preventDefault();
            }}
          />
          {list}
        </div>
      </KapiPopover>
    </div>
  );
};

type VariableSearchProps = {
  query: string;
  label: string;
  listId: string;
  activeId: string | undefined;
  box: HTMLAttributes<HTMLDivElement>;
  onQuery: (query: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
};

/** El buscador de la lista del botón: toma el foco al abrirse. */
const VariableSearch = ({ query, label, listId, activeId, box, onQuery, onKeyDown }: VariableSearchProps) => {
  const ref = useRef<HTMLInputElement>(null);
  // En el cuadro siguiente: hasta que el popover se ubica está oculto y no recibe foco.
  useEffect(() => {
    const frame = requestAnimationFrame(() => ref.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div {...box}>
      <KapiInput
        ref={ref}
        role="combobox"
        aria-label={label}
        aria-expanded={activeId !== undefined}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        autoComplete="off"
        placeholder={label}
        startIcon={<Search />}
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={onKeyDown}
      />
    </div>
  );
};
