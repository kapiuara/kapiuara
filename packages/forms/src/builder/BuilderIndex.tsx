import { memo, useState } from "react";
import { KapiBadge, KapiCluster, KapiInput, KapiStack, KapiText, KapiTree } from "@kapiuara/ui";
import type { KapiTreeNode } from "@kapiuara/ui";
import { countToFix, isErrorOf, issueField } from "./builderErrorsLogic";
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
  const rootErrors = errors.filter((error) => isErrorOf(error, null));
  // Una sección vacía ya dice que le faltan preguntas: el cuestionario no lo repite ni lo cuenta otra vez.
  const someEmpty = summary.sections.some(({ issues }) => issues.some(({ code }) => code === "no_questions"));
  const rootIssues = summary.issues.filter(({ code }) => !(someEmpty && code === "no_answerable_question"));
  const sum = nodes.reduce((acc, node) => acc + (node.data?.toFix ?? 0), countToFix(rootIssues, rootErrors));
  // Lo del cuestionario entero no es de ninguna sección: sin decirlo, el total no cerraba con el índice.
  const rootTexts = rootIssues.flatMap(({ code, path }) => {
    const { field, index } = issueField(path);
    if (rootErrors.some((error) => error.field === field)) return [];
    const message = tx.issue(code, { field, position: index === null ? null : index + 1 });
    return [field === "title" ? tx.errorIn(tx.questionnaireTitle, message) : message];
  });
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
      {wanted === "" && (
        <KapiText size="sm" muted>
          {sum === 0 ? tx.nothingToFix : tx.toFix(sum)}
        </KapiText>
      )}
      {wanted === "" &&
        [...new Set(rootTexts)].map((message) => (
          <KapiText key={message} size="sm" muted>
            {message}
          </KapiText>
        ))}
    </KapiStack>
  );
});
