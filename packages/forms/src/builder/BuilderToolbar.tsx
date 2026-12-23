import type { ReactNode } from "react";
import { KapiBadge, KapiButton, KapiCluster, KapiSegmented, KapiSplitFallback } from "@kapiuara/ui";
import { useBuilderApi } from "./builderContext";
import type { KapiBuilderLocale } from "./builderProps";

type FoldProps = {
  /** Si hay alguna sección desplegada, y si hay alguna plegada. */
  anyOpen: boolean;
  anyFolded: boolean;
  onFoldAll: (fold: boolean) => void;
};

/** Pliega o despliega todo. En una pantalla angosta va en el panel del índice. */
export const FoldButtons = ({ anyOpen, anyFolded, onFoldAll }: FoldProps) => {
  const { tx } = useBuilderApi();
  return (
    <>
      {anyOpen && (
        <KapiButton variant="ghost" onClick={() => onFoldAll(true)}>
          {tx.foldAll}
        </KapiButton>
      )}
      {anyFolded && (
        <KapiButton variant="ghost" onClick={() => onFoldAll(false)}>
          {tx.unfoldAll}
        </KapiButton>
      )}
    </>
  );
};

/** Las acciones del cuestionario entero, y las de la app. */
export const BuilderToolbar = ({
  can,
  anyOpen,
  anyFolded,
  locales,
  locale,
  actions,
  errorCount,
  onGoToErrors,
  onUndo,
  onRedo,
  onFoldAll,
  onLocale,
  onIndex
}: FoldProps & {
  can: { undo: boolean; redo: boolean };
  locales: readonly KapiBuilderLocale[];
  locale: string;
  actions: ReactNode;
  errorCount: number;
  onGoToErrors: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onLocale: (locale: string) => void;
  /** Abre el índice donde no entra al lado. Sin valor, no hay índice. */
  onIndex: (() => void) | undefined;
}) => {
  const { tx, readOnly, narrow, domId, startPreview } = useBuilderApi();
  return (
    <KapiCluster justify="between" role="group" aria-label={tx.toolbar}>
      <KapiCluster density="compact">
        {onIndex !== undefined && (
          <KapiSplitFallback>
            <KapiButton variant="ghost" onClick={onIndex}>
              {tx.openIndex}
            </KapiButton>
          </KapiSplitFallback>
        )}
        {readOnly ? (
          <KapiBadge>{tx.readOnly}</KapiBadge>
        ) : (
          <>
            <KapiButton id={domId("root.undo")} variant="ghost" disabled={!can.undo} onClick={onUndo}>
              {tx.undo}
            </KapiButton>
            <KapiButton id={domId("root.redo")} variant="ghost" disabled={!can.redo} onClick={onRedo}>
              {tx.redo}
            </KapiButton>
          </>
        )}
        {!narrow && <FoldButtons anyOpen={anyOpen} anyFolded={anyFolded} onFoldAll={onFoldAll} />}
        {locales.length > 1 && (
          <KapiSegmented
            aria-label={tx.language}
            size="sm"
            items={locales.map(({ id, label }) => ({ id, label }))}
            value={locale}
            onChange={onLocale}
          />
        )}
      </KapiCluster>
      <KapiCluster density="compact">
        {errorCount > 0 && (
          <KapiButton variant="ghost" onClick={onGoToErrors}>
            {tx.goToErrors(errorCount)}
          </KapiButton>
        )}
        <KapiButton id={domId("root.preview")} variant="outline" onClick={() => startPreview(null)}>
          {tx.preview}
        </KapiButton>
        {actions}
      </KapiCluster>
    </KapiCluster>
  );
};
