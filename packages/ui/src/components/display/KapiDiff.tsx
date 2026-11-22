import { useMemo } from "react";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { KapiSegmented } from "../inputs/KapiSegmented";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { DIFF_SLOTS } from "./diffSlots";
import { diffHunks, diffLines, diffRows, type KapiDiffLine } from "./diffLogic";
import "./KapiDiff.css";

export type { KapiDiffKind, KapiDiffLine, KapiDiffHunk, KapiDiffRow } from "./diffLogic";

/** Cómo se muestran los cambios: en dos columnas o en una. */
export type KapiDiffView = "split" | "unified";

/** Textos de `KapiDiff`; se pisan con `labels` o el `KapiLocaleProvider`. */
export type KapiDiffLabels = {
  /** Nombre accesible de la región. */
  region: string;
  /** Opción de la vista en dos columnas. */
  split: string;
  /** Opción de la vista en una columna. */
  unified: string;
  /** Nombre accesible del selector de vista. */
  viewLabel: string;
  /** Aviso de líneas ocultas; `{n}` = cuántas. */
  skipped: string;
  /** Lo que se lee cuando no hay ningún cambio. */
  empty: string;
  /** Prefijo que un lector de pantalla anuncia en una línea agregada. */
  added: string;
  /** Prefijo que un lector de pantalla anuncia en una línea quitada. */
  removed: string;
};

export const DEFAULT_DIFF_LABELS: KapiDiffLabels = {
  region: "Diferencias",
  split: "Lado a lado",
  unified: "Unificado",
  viewLabel: "Vista de las diferencias",
  skipped: "{n} líneas sin cambios",
  empty: "No hay diferencias.",
  added: "Agregada:",
  removed: "Quitada:"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<div>` raíz. */
export type KapiDiffProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** El texto de antes. */
  before: string;
  /** El texto de después. */
  after: string;
  /** Vista controlada. Con esto manda la app. */
  view?: KapiDiffView | undefined;
  /** Vista inicial cuando el componente la maneja solo. @default "split" */
  defaultView?: KapiDiffView | undefined;
  /** Avisa cuándo cambia la vista. */
  onViewChange?: ((view: KapiDiffView) => void) | undefined;
  /** Líneas iguales que se muestran alrededor de cada cambio. `Infinity` muestra todo. @default 3 */
  context?: number | undefined;
  /** Oculta el selector de vista (útil si la app ya lo pone en su barra). @default false */
  noToolbar?: boolean | undefined;
  /** Contenido extra en la barra, a la izquierda del selector. */
  toolbar?: ReactNode;
  /** Textos propios; pisan los del `KapiLocaleProvider` y los defaults. */
  labels?: KapiLabelsOverride<KapiDiffLabels> | undefined;
  /** Clases por parte (`root`, `bar`, `body`, `hunk`, `skip`, `row`, `cell`, `number`, `sign`, `text`, `empty`). */
  classNames?: KapiClassNames<"diff"> | undefined;
};

/**
 * Una celda con su número de línea. `null` dibuja el hueco del lado que no tiene línea.
 *
 * `lado` NO es decorativo: en la vista lado a lado una línea igual es el MISMO objeto en las dos
 * columnas (`diffRows` la comparte a propósito), así que sin esto las dos mostrarían el número de
 * `before` y la columna derecha mentiría en cuanto hay un agregado más arriba.
 */
const Celda = ({
  line,
  lado,
  tx,
  classNames
}: {
  line: KapiDiffLine | null;
  lado: "antes" | "despues";
  tx: KapiDiffLabels;
  classNames: KapiClassNames<"diff"> | undefined;
}) => {
  if (line === null)
    return <div {...slot(DIFF_SLOTS, "cell", classNames, "kapi-diff__cell--none")} aria-hidden />;
  return (
    <div {...slot(DIFF_SLOTS, "cell", classNames, `kapi-diff__cell--${line.kind}`)}>
      <span {...slot(DIFF_SLOTS, "number", classNames)} aria-hidden>
        {lado === "despues" ? (line.after ?? line.before) : (line.before ?? line.after)}
      </span>
      {/* El signo es visual; lo que un lector anuncia es la palabra, porque «más» y «menos»
          sueltos no dicen nada. */}
      <span {...slot(DIFF_SLOTS, "sign", classNames)} aria-hidden>
        {line.kind === "add" ? "+" : line.kind === "remove" ? "-" : " "}
      </span>
      {line.kind !== "equal" && (
        <span className="kapi-sr-only">{line.kind === "add" ? tx.added : tx.removed}</span>
      )}
      <code {...slot(DIFF_SLOTS, "text", classNames)}>{line.text}</code>
    </div>
  );
};

/**
 * Diferencias entre dos textos, lado a lado o unificadas.
 *
 * El motor es un Myers propio (`diffLogic.ts`), sin dependencias y testeado contra el invariante
 * que importa: del resultado se reconstruyen los dos textos originales, carácter por carácter.
 *
 * Por defecto muestra **3 líneas de contexto** alrededor de cada cambio y resume el resto, porque
 * comparar dos versiones de un documento largo sin eso es mirar el documento entero con tres
 * líneas en rojo en el medio. `context={Infinity}` lo muestra completo.
 */
export function KapiDiff({
  before,
  after,
  view,
  defaultView = "split",
  onViewChange,
  context = 3,
  noToolbar = false,
  toolbar,
  labels,
  classNames,
  className,
  ...rest
}: KapiDiffProps) {
  const tx = useLabels("diff", DEFAULT_DIFF_LABELS, labels);
  const [vista, setVista] = useControllableState<KapiDiffView>(view, defaultView, onViewChange);
  // El diff es caro y no depende de la vista: se calcula una vez por par de textos.
  const hunks = useMemo(() => diffHunks(diffLines(before, after), context), [before, after, context]);

  return (
    <div {...rest} {...slot(DIFF_SLOTS, "root", classNames, className)} role="region" aria-label={tx.region}>
      {!noToolbar && (
        <div {...slot(DIFF_SLOTS, "bar", classNames)}>
          {toolbar}
          <KapiSegmented
            aria-label={tx.viewLabel}
            size="sm"
            value={vista}
            onChange={(v) => setVista(v as KapiDiffView)}
            items={[
              { id: "split", label: tx.split },
              { id: "unified", label: tx.unified }
            ]}
          />
        </div>
      )}
      {hunks.length === 0 ? (
        <p {...slot(DIFF_SLOTS, "empty", classNames, "kapi-muted")}>{tx.empty}</p>
      ) : (
        <div {...slot(DIFF_SLOTS, "body", classNames, `kapi-diff__body--${vista}`)}>
          {hunks.map((hunk, h) => (
            <div key={h} {...slot(DIFF_SLOTS, "hunk", classNames)}>
              {hunk.skipped > 0 && (
                <p {...slot(DIFF_SLOTS, "skip", classNames)}>
                  {tx.skipped.replace("{n}", String(hunk.skipped))}
                </p>
              )}
              {vista === "unified"
                ? hunk.lines.map((line, i) => (
                    <div key={i} {...slot(DIFF_SLOTS, "row", classNames)}>
                      <Celda line={line} lado="antes" tx={tx} classNames={classNames} />
                    </div>
                  ))
                : diffRows(hunk.lines).map((row, i) => (
                    <div key={i} {...slot(DIFF_SLOTS, "row", classNames)}>
                      <Celda line={row.left} lado="antes" tx={tx} classNames={classNames} />
                      <Celda line={row.right} lado="despues" tx={tx} classNames={classNames} />
                    </div>
                  ))}
              {hunk.skippedAfter > 0 && (
                <p {...slot(DIFF_SLOTS, "skip", classNames)}>
                  {tx.skipped.replace("{n}", String(hunk.skippedAfter))}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
