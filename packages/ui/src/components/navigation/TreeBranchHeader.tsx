import type { Ref } from "react";
import { ArrowLeft } from "lucide-react";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { TREE_SLOTS } from "./treeSlots";

type TreeBranchHeaderProps = {
  classNames: KapiClassNames<"tree"> | undefined;
  backLabel: string;
  title: string;
  titleId: string;
  titleRef: Ref<HTMLButtonElement>;
  selected: boolean;
  onBack: () => void;
  onTitle: () => void;
};

/** Encabezado de una rama abierta de `KapiTree`: volver, y su nombre, que elige la rama misma. */
export const TreeBranchHeader = ({
  classNames,
  backLabel,
  title,
  titleId,
  titleRef,
  selected,
  onBack,
  onTitle
}: TreeBranchHeaderProps) => (
  <div
    {...slot(TREE_SLOTS, "branch", classNames)}
    onKeyDown={(event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      onBack();
    }}
  >
    <button type="button" {...slot(TREE_SLOTS, "back", classNames)} onClick={onBack}>
      <ArrowLeft className="kapi-flip-rtl" size={14} strokeWidth={2.2} aria-hidden="true" />
      <span className="kapi-tree__back-text">{backLabel}</span>
    </button>
    <button
      type="button"
      id={titleId}
      ref={titleRef}
      {...slot(TREE_SLOTS, "title", classNames, selected && "kapi-tree__title--selected")}
      aria-current={selected || undefined}
      onClick={onTitle}
    >
      {title}
    </button>
  </div>
);
