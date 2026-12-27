import {
  Fragment,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import { ArrowDown, ArrowUp, ChevronDown, MoreHorizontal, Plus, Undo2 } from "lucide-react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { activeElementOf } from "../../hooks/ownerDocument";
import { useControllableState } from "../../hooks/useControllableState";
import { KapiEmpty } from "../feedback/KapiEmpty";
import type { KapiLabelsOverride } from "../labelsLogic";
import { KapiCard } from "../layout/KapiCard";
import { useRemovedFocus } from "../layout/notificationFocus";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import { KapiMenuButton } from "../overlays/KapiMenuButton";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import {
  firstNewError,
  insertBlock,
  lastRemoved,
  moveBlock,
  newBlockId,
  type KapiBlock,
  type KapiBlockError,
  type RemovedBlock
} from "./blockEditorLogic";
import { BLOCK_EDITOR_SLOTS } from "./blockEditorSlots";
import { KapiButton } from "./KapiButton";
import { KapiUnstyledButton } from "./KapiUnstyledButton";
import { useBlockFocus } from "./useBlockFocus";
import "./KapiBlockEditor.css";

export type { KapiBlock, KapiBlockError };

/** Lo propio de un bloque: todo menos su `id` y su `type`. */
export type KapiBlockFields<B extends KapiBlock> = Omit<B, "id" | "type">;

/** Lo que recibe `render` además del bloque. */
export type KapiBlockContext<B extends KapiBlock> = {
  /** Cambia los campos que se le pasan; `id` y `type` no cambian. */
  update: (change: Partial<KapiBlockFields<B>>) => void;
  /** El editor es de sólo lectura. */
  readOnly: boolean;
  /** El editor está deshabilitado. Los controles nativos ya lo quedan solos. */
  disabled: boolean;
};

/** Un tipo de bloque. */
export type KapiBlockType<B extends KapiBlock = KapiBlock> = {
  /** Su nombre, en la lista y al agregar. */
  label: string;
  /** Su ícono (lucide-react). */
  icon?: ReactNode;
  /** Los campos de uno nuevo; el `id` y el `type` los pone el editor. Sin esto no se ofrece al agregar. */
  create?: (() => KapiBlockFields<B>) | undefined;
  /** Un texto corto que lo distingue de otros del mismo tipo. */
  summary?: ((block: B) => string) | undefined;
  /** Dibuja sus campos. Sin esto el bloque no se abre (un separador). */
  render?: ((block: B, context: KapiBlockContext<B>) => ReactNode) | undefined;
};

type BlockOf<B extends KapiBlock, T extends B["type"]> = [Extract<B, { type: T }>] extends [never]
  ? B & { type: T }
  : Extract<B, { type: T }>;

/** Los tipos de bloque, por su `type`. El orden es el del menú de agregar. */
export type KapiBlockTypes<B extends KapiBlock = KapiBlock> = {
  readonly [T in B["type"]]: KapiBlockType<BlockOf<B, T>>;
};

/** Textos de `KapiBlockEditor` (clave `blockEditor` del provider). */
export type KapiBlockEditorLabels = {
  /** Nombre accesible del editor. */
  region: string;
  add: string;
  /** Un bloque en los nombres accesibles y los avisos: su tipo y su lugar, desde 1. */
  block: (type: string, place: number) => string;
  /** Nombre de un bloque cuyo tipo no está en `types`. */
  unknown: (type: string) => string;
  /** Una acción sobre un bloque: nombre accesible de sus botones. */
  actionOn: (action: string, block: string) => string;
  addBelow: string;
  moveUp: string;
  moveDown: string;
  more: string;
  duplicate: string;
  remove: string;
  undo: string;
  /** Anuncios; `block` ya es el nombre del bloque. */
  added: (block: string) => string;
  duplicated: (block: string) => string;
  moved: (type: string, place: number, total: number) => string;
  /** También el texto a la vista junto a «Deshacer». */
  removed: (block: string) => string;
  restored: (block: string) => string;
  /** Un error que llegó mientras se escribía en otro lado: dice en qué bloque está. */
  errorIn: (block: string, message: string) => string;
  /** Por qué no se puede agregar. */
  limit: (max: number) => string;
  empty: string;
  emptyHint: string;
};

export const DEFAULT_BLOCK_EDITOR_LABELS: KapiBlockEditorLabels = {
  region: "Bloques",
  add: "Agregar bloque",
  block: (type, place) => `${type}, bloque ${place}`,
  unknown: (type) => `Bloque desconocido (${type})`,
  actionOn: (action, block) => `${action}: ${block}`,
  addBelow: "Agregar debajo",
  moveUp: "Mover arriba",
  moveDown: "Mover abajo",
  more: "Más",
  duplicate: "Duplicar",
  remove: "Quitar",
  undo: "Deshacer",
  added: (block) => `Se agregó ${block}`,
  duplicated: (block) => `Se duplicó ${block}`,
  moved: (type, place, total) => `${type}: lugar ${place} de ${total}`,
  removed: (block) => `Se quitó ${block}`,
  restored: (block) => `Se recuperó ${block}`,
  errorIn: (block, message) => `${block}: ${message}`,
  limit: (max) => `Llegaste al máximo de ${max} bloques`,
  empty: "Todavía no hay bloques",
  emptyHint: "Agrega el primero para empezar."
};

/** Partes de `KapiBlockEditor` que acepta `classNames` (ver `blockEditorSlots.ts`). */
export type KapiBlockEditorClassNames = KapiClassNames<"blockEditor">;

/** Los atributos nativos (`id`, `aria-*`, `data-*`…) van a la raíz. */
export type KapiBlockEditorProps<B extends KapiBlock> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange"
> & {
  /** Los bloques, en orden. Cada `id` es único. */
  value: readonly B[];
  /** Recibe la lista entera después de cada cambio. Los bloques que no cambiaron son los mismos objetos. */
  onChange: (value: NoInfer<B>[]) => void;
  /** Los tipos de bloque. Uno de `value` que no esté se conserva y se muestra, sin campos. */
  types: NoInfer<KapiBlockTypes<B>>;
  /**
   * Los errores, cada uno con el `id` de su bloque. Al llegar uno que no estaba, se abre su bloque y el
   * foco va a su campo inválido (`aria-invalid`) o al primero.
   */
  errors?: readonly KapiBlockError[] | undefined;
  /** El bloque abierto (controlado); `null`, ninguno. */
  openId?: string | null | undefined;
  /** El bloque abierto al empezar, sin controlar. @default null */
  defaultOpenId?: string | null | undefined;
  /** Se abrió un bloque, o se cerró el que estaba abierto (`null`). */
  onOpenIdChange?: ((id: string | null) => void) | undefined;
  /** Máximo de bloques: al llegar no se puede agregar ni duplicar. */
  max?: number | undefined;
  /** El `id` de un bloque nuevo. Por defecto, uno al azar que no está en la lista. */
  createId?: (() => string) | undefined;
  /** Se abren y se leen, sin cambiar nada. */
  readOnly?: boolean | undefined;
  /** Deshabilita las acciones y los campos nativos. */
  disabled?: boolean | undefined;
  /** Textos propios; se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiBlockEditorLabels> | undefined;
  /** Clases por parte (`item`, `title`, `body`…). Se suman a las propias. */
  classNames?: KapiBlockEditorClassNames | undefined;
  /** Ref a la raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
};

const TEXT_FIELD =
  "textarea, input:not([type=checkbox], [type=radio], [type=button], [type=submit]), [contenteditable]:not([contenteditable=false])";
const NO_ERRORS: readonly KapiBlockError[] = [];

/**
 * Editor de una lista de bloques: agregar, editar, reordenar, duplicar y quitar. La app define los tipos
 * y dibuja los campos de cada uno; el editor es dueño de la lista, el foco y los anuncios. Es
 * controlado y no guarda nada.
 *
 * ```tsx
 * <KapiBlockEditor
 *   value={bloques}
 *   onChange={setBloques}
 *   types={{
 *     parrafo: {
 *       label: "Párrafo",
 *       create: () => ({ texto: "" }),
 *       summary: ({ texto }) => texto,
 *       render: ({ texto }, { update }) => (
 *         <KapiTextarea label="Texto" value={texto} onChange={(e) => update({ texto: e.target.value })} />
 *       )
 *     },
 *     separador: { label: "Separador", create: () => ({}) }
 *   }}
 * />
 * ```
 */
export function KapiBlockEditor<B extends KapiBlock>({
  value,
  onChange,
  types,
  errors = NO_ERRORS,
  openId: openIdProp,
  defaultOpenId = null,
  onOpenIdChange,
  max,
  createId,
  readOnly = false,
  disabled = false,
  labels,
  className,
  classNames,
  ref,
  onFocus,
  onBlur,
  onKeyDownCapture,
  ...rest
}: KapiBlockEditorProps<B>) {
  const tx = useLabels("blockEditor", DEFAULT_BLOCK_EDITOR_LABELS, labels);
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const [openId, setOpenId] = useControllableState<string | null>(openIdProp, defaultOpenId, onOpenIdChange);

  // La relación entre un bloque y su tipo la garantiza `KapiBlockTypes`; acá se pierde, y el `type` puede
  // no estar o llamarse como una propiedad de cualquier objeto.
  const typeOf = (type: string): KapiBlockType<B> | undefined =>
    Object.hasOwn(types, type) ? (types as Record<string, KapiBlockType<B>>)[type] : undefined;
  const labelOf = (block: B): string => typeOf(block.type)?.label ?? tx.unknown(block.type);
  const nameIn = (blocks: readonly B[], block: B): string =>
    tx.block(labelOf(block), blocks.findIndex(({ id }) => id === block.id) + 1);

  const { current, send, request, itemOf, waitsFor, say, announcement } = useBlockFocus({
    rootRef,
    value,
    onChange,
    openId,
    setOpenId
  });
  // Después del anterior: si la app sacó lo que tenía el foco, pasa al bloque que ocupa su lugar.
  const keepFocus = useRemovedFocus(rootRef);

  const seenErrors = useRef(errors);
  useLayoutEffect(() => {
    if (seenErrors.current === errors) return;
    const id = firstNewError(errors, seenErrors.current, value);
    seenErrors.current = errors;
    const block = value.find((candidate) => candidate.id === id);
    if (!block) return;
    // Un bloque recién agregado ya va a recibir el foco, y a quien lo está editando no se lo mueve.
    if (waitsFor(block.id)) return;
    const item = itemOf(block.id);
    const active = activeElementOf(rootRef.current);
    if (openId === block.id && item?.contains(active)) return;
    const { message } = errors.find(({ blockId }) => blockId === id)!;
    // Una validación que tarda llega mientras se escribe en otro lado: mover el foco partiría el texto.
    if (active?.matches(TEXT_FIELD)) {
      say(tx.errorIn(tx.block(labelOf(block), value.indexOf(block) + 1), message));
      return;
    }
    request({
      block: block.id,
      open: typeOf(block.type)?.render !== undefined,
      parts: ["field", "title", "menu"],
      say: message
    });
  });

  const [removed, setRemoved] = useState<readonly RemovedBlock<B>[]>([]);
  const editable = !readOnly;
  const full = max !== undefined && value.length >= max;
  const undoable = editable && !disabled ? lastRemoved(removed, value) : undefined;

  const makeId = (): string => (createId ? createId() : newBlockId(current.current));
  /** Un cambio de la lista que no es quitar: lo quitado antes ya no se ofrece. */
  const change = (blocks: readonly B[], wish: Parameters<typeof send>[1]) => {
    if (blocks !== current.current) setRemoved([]);
    send(blocks, wish);
  };
  const add = (block: B, after: string | undefined, copyOf?: string) => {
    const blocks = insertBlock(current.current, block, after);
    change(blocks, {
      block: block.id,
      open: typeOf(block.type)?.render !== undefined,
      parts: ["field", "title", "menu"],
      say: copyOf === undefined ? tx.added(nameIn(blocks, block)) : tx.duplicated(copyOf)
    });
  };
  const move = (block: B, offset: -1 | 1, parts: readonly ("up" | "down" | "menu")[]) => {
    const blocks = moveBlock(current.current, block.id, offset);
    const place = blocks.findIndex(({ id }) => id === block.id) + 1;
    change(blocks, { block: block.id, parts, say: tx.moved(labelOf(block), place, blocks.length) });
  };
  const remove = (block: B) => {
    const blocks = current.current;
    const at = blocks.findIndex(({ id }) => id === block.id);
    const found = blocks[at];
    if (!found) return;
    const left = blocks.filter((other) => other !== found);
    const entry = {
      block: found,
      after: blocks[at - 1]?.id ?? null,
      rest: new Set(left.map(({ id }) => id))
    };
    setRemoved((before) => [...before.filter((old) => old.block.id !== block.id), entry]);
    send(left, { say: tx.removed(nameIn(blocks, block)) });
  };
  const undo = ({ block, after }: RemovedBlock<B>) => {
    const blocks = insertBlock(current.current, block, after);
    send(blocks, { block: block.id, parts: ["title", "menu"], say: tx.restored(nameIn(blocks, block)) });
  };
  const update = (id: string, fields: Partial<KapiBlockFields<B>>) =>
    send(
      current.current.map((block) =>
        block.id === id ? { ...block, ...fields, id: block.id, type: block.type } : block
      )
    );

  const part = (name: keyof typeof BLOCK_EDITOR_SLOTS.parts, extra?: string) =>
    slot(BLOCK_EDITOR_SLOTS, name, classNames, extra);

  const creatable = Object.keys(types).filter((type) => typeOf(type)?.create !== undefined);
  const addItems = (after: string | undefined): KapiMenuItem[] =>
    creatable.map((type) => ({
      id: type,
      label: typeOf(type)!.label,
      icon: typeOf(type)!.icon,
      onClick: () => add({ ...typeOf(type)!.create!(), id: makeId(), type } as B, after)
    }));
  const addButton = editable && creatable.length > 0 && (
    <KapiMenuButton
      variant="outline"
      icon={<Plus size={16} aria-hidden="true" />}
      label={tx.add}
      disabled={disabled || full}
      items={addItems(undefined)}
    />
  );

  const removedRow = undoable && (
    <li key="removed" {...part("removed")}>
      <span>{tx.removed(labelOf(undoable.block))}</span>
      <KapiButton
        size="sm"
        variant="ghost"
        icon={<Undo2 size={16} aria-hidden="true" />}
        onClick={() => undo(undoable)}
      >
        {tx.undo}
      </KapiButton>
    </li>
  );
  const removedAfter =
    undoable && undoable.after !== null
      ? (value.find(({ id }) => id === undoable.after) ?? value.at(-1))?.id
      : undefined;

  const row = (block: B, index: number) => {
    const type = typeOf(block.type);
    const label = labelOf(block);
    const name = tx.block(label, index + 1);
    const summary = type?.summary?.(block);
    const messages = errors.filter(({ blockId }) => blockId === block.id);
    const errorId = messages.length > 0 ? `${baseId}-error-${index}` : undefined;
    const open = openId === block.id && type?.render !== undefined;
    const title = (
      <>
        {type?.icon != null && (
          <span {...part("icon")} aria-hidden="true">
            {type.icon}
          </span>
        )}
        <span {...part("label")}>{label}</span>
        {summary !== undefined && summary !== "" && <span {...part("summary")}> {summary}</span>}
      </>
    );
    const first = index === 0;
    const last = index === value.length - 1;
    const items: KapiMenuItem[] = [
      { label: tx.moveUp, disabled: first, onClick: () => move(block, -1, ["menu"]) },
      { label: tx.moveDown, disabled: last, onClick: () => move(block, 1, ["menu"]) },
      {
        label: tx.duplicate,
        disabled: full,
        onClick: () => add({ ...block, id: makeId() }, block.id, name)
      },
      { sep: true },
      { label: tx.remove, tone: "danger", onClick: () => remove(block) }
    ];
    return (
      <li key={block.id} data-block={block.id} tabIndex={-1} {...part("item")}>
        {/* Sin `selected` al abrirlo: sobre ese fondo, en oscuro, un texto de error no llega a 4,5:1. */}
        <KapiCard flush nested {...(errorId && { tone: "danger", toneMark: "outline" })}>
          <div {...part("header")}>
            {type?.render ? (
              <KapiUnstyledButton
                {...part("title")}
                data-menu-index={index}
                aria-expanded={open}
                aria-describedby={errorId}
                onClick={() => setOpenId(open ? null : block.id)}
              >
                {title}
                <ChevronDown {...part("chevron")} size={16} aria-hidden="true" />
              </KapiUnstyledButton>
            ) : (
              <div {...part("title")} data-menu-index={index}>
                {title}
              </div>
            )}
            {editable && (
              <div {...part("actions")}>
                <span {...part("moves")}>
                  <KapiButton
                    size="sm"
                    variant="ghost"
                    iconOnly
                    icon={<ArrowUp size={16} />}
                    aria-label={tx.actionOn(tx.moveUp, name)}
                    disabled={disabled || first}
                    onClick={() => move(block, -1, ["up", "down", "menu"])}
                  />
                  <KapiButton
                    size="sm"
                    variant="ghost"
                    iconOnly
                    icon={<ArrowDown size={16} />}
                    aria-label={tx.actionOn(tx.moveDown, name)}
                    disabled={disabled || last}
                    onClick={() => move(block, 1, ["down", "up", "menu"])}
                  />
                </span>
                {creatable.length > 0 && (
                  <KapiMenuButton
                    size="sm"
                    variant="ghost"
                    icon={<Plus size={16} />}
                    aria-label={tx.actionOn(tx.addBelow, name)}
                    disabled={disabled || full}
                    items={addItems(block.id)}
                  />
                )}
                <KapiMenuButton
                  size="sm"
                  variant="ghost"
                  icon={<MoreHorizontal size={16} />}
                  aria-label={tx.actionOn(tx.more, name)}
                  disabled={disabled}
                  items={items}
                />
              </div>
            )}
          </div>
          {errorId && (
            <div id={errorId} {...part("error")}>
              {messages.map(({ message }, i) => (
                <div key={i}>{message}</div>
              ))}
            </div>
          )}
          {open && (
            <fieldset {...part("body")} aria-label={name} aria-describedby={errorId} disabled={disabled}>
              {type!.render!(block, { update: (fields) => update(block.id, fields), readOnly, disabled })}
            </fieldset>
          )}
        </KapiCard>
      </li>
    );
  };

  return (
    <div
      role="group"
      aria-label={tx.region}
      tabIndex={-1}
      {...rest}
      ref={rootRefs}
      {...part("root", className)}
      onFocus={(event) => {
        onFocus?.(event);
        keepFocus.onFocus(event);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        keepFocus.onBlur();
      }}
      onKeyDownCapture={(event) => {
        onKeyDownCapture?.(event);
        // Con la tecla sostenida, el foco ya pasó a otro botón: «Bajar» desharía a «Subir», y «Deshacer» a «Quitar».
        const pressed = event.repeat && (event.key === "Enter" || event.key === " ");
        if (pressed && (event.target as Element).closest("button")) event.preventDefault();
      }}
    >
      {(value.length > 0 || undoable) && (
        <ol {...part("list")} role="list">
          {undoable?.after === null && removedRow}
          {value.map((block, index) => (
            <Fragment key={block.id}>
              {row(block, index)}
              {block.id === removedAfter && removedRow}
            </Fragment>
          ))}
        </ol>
      )}
      {value.length === 0 ? (
        <KapiEmpty
          title={tx.empty}
          description={addButton ? tx.emptyHint : undefined}
          action={addButton || undefined}
        />
      ) : (
        editable && (
          <div {...part("footer")}>
            {addButton}
            {full && <span {...part("limit")}>{tx.limit(max)}</span>}
          </div>
        )
      )}
      <span className="kapi-sr-only" role="status">
        {announcement}
      </span>
    </div>
  );
}
