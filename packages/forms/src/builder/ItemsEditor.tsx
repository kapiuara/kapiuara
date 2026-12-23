import type { ClipboardEvent, KeyboardEvent } from "react";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import {
  KapiButton,
  KapiCard,
  KapiCluster,
  KapiBox,
  KapiFieldset,
  KapiInput,
  KapiMenuButton,
  KapiStack
} from "@kapiuara/ui";
import type { KapiMenuItem } from "@kapiuara/ui";
import type { KapiFormOption, KapiFormQuestion, KapiFormText } from "../model";
import { useBuilderApi, useBuilderData } from "./builderContext";
import { listDependents } from "./conditionLogic";
import { itemsOf } from "./dependentsLogic";
import { isRecord } from "./draftLogic";
import { addOption, pasteOptions, removeOption, shiftOption, updateOption } from "./optionsLogic";
import { isBlankText, readText, writeText } from "./textEditLogic";
import type { TextLocale } from "./textEditLogic";
import type { KapiBuilderChange, KapiBuilderList, KapiBuilderOptionTarget } from "./types";
import { useOwnerFields, useTextLimit } from "./useOwnerFields";

/** Un pegado con varias líneas: la primera completa la opción, si está vacía, y el resto va debajo. */
const pasteLines =
  (where: KapiBuilderList, item: KapiFormOption, index: number, text: TextLocale, lines: string) =>
  (...[questionnaire, options]: Parameters<Parameters<ReturnType<typeof useBuilderApi>["apply"]>[0]>) => {
    const write = (line: string) => writeText(undefined, line, text);
    const pasted = pasteOptions(questionnaire, where, lines, { index: index + 1, write }, options);
    if (readText(item.label, text) !== "" || pasted.created.length === 0) return pasted;
    const first = pasted.created[0]!;
    const label = lines.split(/\r\n|\r|\n/).find((line) => line.trim() !== "")!;
    const without = removeOption(pasted.questionnaire, where, first.id).questionnaire;
    const filled = updateOption(without, where, item.id, {
      label: writeText(item.label, label.trim(), text)
    }).questionnaire;
    const focus: KapiBuilderChange["focus"] =
      pasted.created.length === 1 ? { kind: "option", ...where, optionId: item.id } : pasted.focus;
    return { ...pasted, questionnaire: filled, focus, created: pasted.created.slice(1) };
  };

/** Lo que tiene su propio campo en la imagen de una opción. */
const IMAGE_PARTS = new Set(["image.src", "image.alt"]);

type ItemKind = "option" | "row" | "column";

const ItemRow = ({
  item,
  index,
  total,
  where,
  shuffles,
  kind
}: {
  item: KapiFormOption;
  index: number;
  total: number;
  where: KapiBuilderList;
  shuffles: boolean;
  kind: ItemKind;
}) => {
  const { tx, apply, ask, readOnly, narrow, domId } = useBuilderApi();
  const { questionnaire, text, offers, errors } = useBuilderData();
  const name = { row: tx.rowName, column: tx.columnName, option: tx.optionName }[kind](index + 1);
  const target: KapiBuilderOptionTarget = { kind: "option", ...where, optionId: item.id };
  const id = domId(`q.${where.questionId}.${where.list}.${item.id}`);
  const value = readText(item.label, text);
  const limitHelp = useTextLimit();
  const showsImage = isRecord(item.image) && offers("option.image");
  const errorOf = (matches: (part: string | undefined) => boolean) =>
    errors.find(
      (e) =>
        e.questionId === where.questionId &&
        e.field === where.list &&
        e.itemId === item.id &&
        matches(showsImage && IMAGE_PARTS.has(e.part ?? "") ? e.part : undefined)
    )?.message;
  const error = errorOf((part) => part === undefined);

  const patch = (change: Parameters<typeof updateOption>[3], group?: string) =>
    apply((q) => updateOption(q, where, item.id, change), {
      at: target,
      ...(group !== undefined && { group: `${id}.${group}` })
    });
  const remove = () => {
    const shown = value === "" ? name : value;
    if (listDependents(questionnaire, target).length > 0) ask({ kind: "remove", target, name: shown });
    else apply((q) => removeOption(q, where, item.id), { at: target, say: () => tx.removed(shown, 0) });
  };
  const shift = (offset: -1 | 1) => {
    if (index + offset < 0 || index + offset >= total) return;
    apply((q) => shiftOption(q, where, item.id, offset), {
      say: () => tx.itemMoved(index + 1 + offset, total)
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (readOnly || event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      apply((q, options) => addOption(q, where, { index: index + 1 }, options), { at: target });
    } else if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      shift(event.key === "ArrowUp" ? -1 : 1);
    } else if (event.key === "Backspace" && value === "" && total > 1) {
      event.preventDefault();
      // Sostenida no quita: después de vaciar esta opción seguiría con la de arriba. Y vacía en este
      // idioma no es vacía: si dice algo en otro, se quita con su botón.
      if (!event.repeat && isBlankText(item.label)) remove();
    }
  };
  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const lines = event.clipboardData.getData("text");
    if (readOnly || !/[\r\n]/.test(lines.trim())) return;
    event.preventDefault();
    apply(pasteLines(where, item, index, text, lines), { at: target });
  };

  const extra: KapiMenuItem[] = [];
  if (offers("option.image"))
    extra.push({
      label: item.image === undefined ? tx.addImage : tx.removeImage,
      onClick: () => patch({ image: item.image === undefined ? { src: "", alt: "" } : undefined })
    });
  if (offers("option.fixed") && (shuffles || item.fixed === true))
    extra.push({
      label: tx.optionFixed,
      current: item.fixed === true,
      onClick: () => patch({ fixed: item.fixed === true ? undefined : true })
    });
  const basics: KapiMenuItem[] = [
    { label: tx.moveUp, disabled: index === 0, onClick: () => shift(-1) },
    { label: tx.moveDown, disabled: index === total - 1, onClick: () => shift(1) },
    ...extra,
    { label: tx.remove, tone: "danger", onClick: remove }
  ];
  const menu = narrow ? basics : extra;
  const { image } = item;

  return (
    <KapiBox role="listitem" id={domId(`card.${where.list}.${where.questionId}.${item.id}`)}>
      <KapiStack density="compact">
        <KapiCluster wrap={false} density="compact" align="start">
          <KapiBox grow>
            <KapiInput
              id={id}
              aria-label={name}
              placeholder={name}
              value={value}
              readOnly={readOnly}
              help={limitHelp(kind === "row" ? "row.label" : "option.label", value)}
              error={error}
              errorAnnounce={false}
              // Sin etiqueta, el campo se envuelve sólo mientras hay error, y al corregirlo se montaba
              // de nuevo y perdía el foco. Pedir una clase, aunque vacía, lo deja siempre envuelto.
              fieldClassName=""
              onChange={(event) => patch({ label: writeText(item.label, event.target.value, text) }, "label")}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
            />
          </KapiBox>
          {!readOnly && !narrow && (
            <>
              <KapiButton
                iconOnly
                variant="ghost"
                icon={<ArrowUp size={18} />}
                aria-label={tx.actionOn(tx.moveUp, name)}
                disabled={index === 0}
                onClick={() => shift(-1)}
              />
              <KapiButton
                iconOnly
                variant="ghost"
                icon={<ArrowDown size={18} />}
                aria-label={tx.actionOn(tx.moveDown, name)}
                disabled={index === total - 1}
                onClick={() => shift(1)}
              />
              <KapiButton
                iconOnly
                variant="ghost"
                icon={<X size={18} />}
                aria-label={tx.actionOn(tx.remove, name)}
                onClick={remove}
              />
            </>
          )}
          {!readOnly && menu.length > 0 && (
            <KapiMenuButton variant="ghost" aria-label={tx.actionOn(tx.more, name)} items={menu} />
          )}
        </KapiCluster>
        {image !== undefined && image !== null && offers("option.image") && (
          <KapiCard nested>
            <KapiStack density="compact">
              <KapiInput
                id={domId(`q.${where.questionId}.${where.list}.${item.id}.image.src`)}
                label={tx.imageSrc}
                value={image.src ?? ""}
                readOnly={readOnly}
                help={limitHelp("option.imageSrc", image.src ?? "")}
                error={errorOf((part) => part === "image.src")}
                errorAnnounce={false}
                onChange={(event) => patch({ image: { ...image, src: event.target.value } }, "src")}
              />
              <KapiInput
                id={domId(`q.${where.questionId}.${where.list}.${item.id}.image.alt`)}
                label={tx.imageAlt}
                value={readText(image.alt, text)}
                readOnly={readOnly}
                help={limitHelp("option.imageAlt", readText(image.alt, text))}
                error={errorOf((part) => part === "image.alt")}
                errorAnnounce={false}
                onChange={(event) =>
                  patch({ image: { ...image, alt: writeText(image.alt, event.target.value, text) } }, "alt")
                }
              />
            </KapiStack>
          </KapiCard>
        )}
      </KapiStack>
    </KapiBox>
  );
};

/** Las opciones de una pregunta, o las filas de una matriz. */
export const ItemsEditor = ({
  question,
  list,
  kind = list === "rows" ? "row" : "option"
}: {
  question: KapiFormQuestion;
  list: KapiBuilderList["list"];
  /** Qué son para quien arma: las opciones de una matriz son sus columnas. */
  kind?: ItemKind | undefined;
}) => {
  const { tx, apply, readOnly, narrow } = useBuilderApi();
  const { errorAt, idOf } = useOwnerFields({ kind: "question", questionId: question.id }, question);
  const where: KapiBuilderList = { questionId: question.id, list };
  const items = itemsOf(question, list).filter(isRecord) as unknown as KapiFormOption[];
  const add = (text?: KapiFormText) =>
    apply((q, options) => addOption(q, where, text === undefined ? {} : { label: text }, options), {
      at: { kind: "question", questionId: question.id }
    });
  const help = narrow ? tx.itemsHelp : `${tx.itemsHelp} ${tx.itemsKeysHelp}`;
  const legend = { row: tx.rows, column: tx.columns, option: tx.options }[kind];
  return (
    <KapiFieldset
      legend={legend}
      help={readOnly || items.length === 0 || kind === "column" ? undefined : help}
      error={errorAt(list)}
      errorAnnounce={false}
    >
      <KapiStack density="compact">
        {items.length > 0 && (
          <KapiStack role="list" density="compact" aria-label={legend}>
            {items.map((item, index) => (
              <ItemRow
                key={typeof item.id === "string" ? item.id : index}
                item={item}
                index={index}
                total={items.length}
                where={where}
                kind={kind}
                shuffles={"shuffleOptions" in question && question.shuffleOptions === true}
              />
            ))}
          </KapiStack>
        )}
        {!readOnly && (
          <KapiCluster>
            <KapiButton id={idOf(list)} size="sm" variant="outline" onClick={() => add()}>
              {{ row: tx.addRow, column: tx.addColumn, option: tx.addOption }[kind]}
            </KapiButton>
          </KapiCluster>
        )}
      </KapiStack>
    </KapiFieldset>
  );
};
