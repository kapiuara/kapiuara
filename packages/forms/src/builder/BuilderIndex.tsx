import { memo, useState } from "react";
import { KapiBadge, KapiCluster, KapiInput, KapiStack, KapiText, KapiTree } from "@kapiuara/ui";
import type { KapiTreeNode } from "@kapiuara/ui";
import { countToFix, isErrorOf } from "./builderErrorsLogic";
import type { KapiQuestionnaireBuilderError } from "./builderErrorsLogic";
import { ownerKey } from "./builderContext";
import type { KapiQuestionnaireBuilderLabels } from "./labels";
import type { KapiBuilderSummary } from "./summaryLogic";
import { readText } from "./textEditLogic";
import type { TextLocale } from "./textEditLogic";
import type { KapiBuilderOwner } from "./types";

type Place = { owner: KapiBuilderOwner; toFix: number };

/** Sin mayúsculas ni tildes, para buscar. */
const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Con más preguntas que éstas, el índice trae un buscador. */
const SEARCH_FROM = 10;

type BuilderIndexProps = {
  summary: KapiBuilderSummary;
  errors: readonly KapiQuestionnaireBuilderError[];
  text: TextLocale;
  tx: KapiQuestionnaireBuilderLabels;
  openKey: string | null;
  /** Las secciones que empiezan plegadas en el índice. */
  startFolded: ReadonlySet<string>;
  onGo: (owner: KapiBuilderOwner) => void;
};

/** El índice: secciones y preguntas, con cuánto hay que corregir en cada una. */
export const BuilderIndex = memo(function BuilderIndex({
  summary,
  errors,
  text,
  tx,
  openKey,
  startFolded,
  onGo
}: BuilderIndexProps) {
  const [closed, setClosed] = useState(startFolded);
  const [query, setQuery] = useState("");
  const wanted = plain(query.trim());
  const fixesOf = (issues: Parameters<typeof countToFix>[0], owner: KapiBuilderOwner) =>
    countToFix(
      issues,
      errors.filter((error) => isErrorOf(error, owner))
    );
  let shown = 0;
  let all = 0;
  const seen = new Set<string>();
  // Un borrador puede traer dos ids iguales, y el árbol necesita que cada nodo tenga el suyo.
  const nodeId = (owner: KapiBuilderOwner, position: string) => {
    const key = ownerKey(owner);
    const id = seen.has(key) ? `${key}#${position}` : key;
    seen.add(key);
    return id;
  };
  const nodes = summary.sections.flatMap((section, i): KapiTreeNode<Place>[] => {
    const owner: KapiBuilderOwner = { kind: "section", sectionId: section.sectionId };
    const id = nodeId(owner, `${i}`);
    let toFix = fixesOf(section.issues, owner);
    const children = section.questions.flatMap((question, j): KapiTreeNode<Place>[] => {
      const place: KapiBuilderOwner = { kind: "question", questionId: question.questionId };
      const fixes = fixesOf(question.issues, place);
      const label = tx.questionName(question.number, readText(question.title, text) || tx.untitled);
      toFix += fixes;
      all += 1;
      if (wanted !== "" && !plain(label).includes(wanted)) return [];
      shown += 1;
      return [{ id: nodeId(place, `${i}.${j}`), label, data: { owner: place, toFix: fixes } }];
    });
    if (wanted !== "" && children.length === 0) return [];
    const label = tx.sectionName(i + 1, readText(section.title, text) || tx.untitled);
    return [{ id, label, children, data: { owner, toFix } }];
  });
  const sectionIds = nodes.map(({ id }) => id);
  return (
    <KapiStack density="compact">
      {all > SEARCH_FROM && (
        <KapiInput
          type="search"
          size="sm"
          aria-label={tx.searchIndex}
          placeholder={tx.searchIndex}
          value={query}
          clearable
          onClear={() => setQuery("")}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      {wanted !== "" && shown === 0 ? (
        <KapiText size="sm" muted>
          {tx.noMatches}
        </KapiText>
      ) : (
        <KapiTree
          aria-label={tx.index}
          nodes={nodes}
          wrap
          strongRoots
          expandedIds={wanted === "" ? sectionIds.filter((id) => !closed.has(id)) : sectionIds}
          onExpandedIdsChange={(expanded) =>
            setClosed(new Set(sectionIds.filter((id) => !expanded.includes(id))))
          }
          selectedIds={openKey === null ? [] : [openKey]}
          onSelectedIdsChange={(_ids, node) => node.data !== undefined && onGo(node.data.owner)}
          renderLabel={(node) =>
            node.data !== undefined && node.data.toFix > 0 ? (
              <KapiCluster density="compact" wrap={false} align="center">
                <span>{node.label}</span>
                <KapiBadge tone="warning" size="sm" aria-label={tx.toFix(node.data.toFix)}>
                  {node.data.toFix}
                </KapiBadge>
              </KapiCluster>
            ) : (
              node.label
            )
          }
        />
      )}
      <KapiText size="sm" muted>
        {(() => {
          const total = countToFix(
            summary.issues,
            errors.filter((error) => isErrorOf(error, null))
          );
          const sum = nodes.reduce((acc, node) => acc + (node.data?.toFix ?? 0), total);
          return wanted !== "" ? null : sum === 0 ? tx.nothingToFix : tx.toFix(sum);
        })()}
      </KapiText>
    </KapiStack>
  );
});
