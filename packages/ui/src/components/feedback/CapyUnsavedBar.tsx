import type { HTMLAttributes } from "react";
import { CapyButton } from "../inputs/CapyButton";
import { unsavedCountLabel } from "./unsavedBarLogic";
import "./CapyUnsavedBar.css";
import { useLabels } from "../locale/CapyLocaleProvider";
import type { CapyLabelsOverride } from "../labelsLogic";

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región; `role` y `aria-label` son propios. */
export type CapyUnsavedBarProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "aria-label"> & {
  /** Cantidad de cambios; sin valor muestra "Cambios sin guardar". */
  count?: number;
  /** Click en "Descartar". */
  onDiscard: () => void;
  /** Click en "Guardar". */
  onSave: () => void;
  /** Guardando: deshabilita ambos botones y marca Guardar como ocupado. */
  saving?: boolean;
  /** Gana sobre `labels.discard` ("Descartar"). */
  discardLabel?: string;
  /** Gana sobre `labels.save` ("Guardar"). */
  saveLabel?: string;
  /** Texto del conteo. Default `unsavedCountLabel` ("Cambios sin guardar" / "N cambios sin guardar"). */
  countLabel?: (count?: number) => string;
  /** Textos fijos (nombre de la región, botones y "Guardando…"). */
  labels?: CapyLabelsOverride<CapyUnsavedBarLabels> | undefined;
};

export type CapyUnsavedBarLabels = { region: string; saving: string; discard: string; save: string };

export const DEFAULT_UNSAVED_BAR_LABELS: CapyUnsavedBarLabels = {
  region: "Cambios sin guardar",
  saving: "Guardando…",
  discard: "Descartar",
  save: "Guardar"
};

/**
 * Barra sticky de "cambios sin guardar": a la izquierda el conteo, a la derecha
 * Descartar (ghost) y Guardar (primary). Renderizala sólo mientras haya cambios.
 * Combinala con `useUnsavedGuard` para proteger la navegación.
 */
export const CapyUnsavedBar = ({
  count,
  onDiscard,
  onSave,
  saving = false,
  discardLabel,
  saveLabel,
  className,
  countLabel = unsavedCountLabel,
  labels,
  ...rest
}: CapyUnsavedBarProps) => {
  const tx = useLabels("unsavedBar", DEFAULT_UNSAVED_BAR_LABELS, labels);
  return (
    <div
      {...rest}
      className={`capy-unsaved-bar${className ? ` ${className}` : ""}`}
      role="region"
      aria-label={tx.region}
    >
      <span className="capy-unsaved-bar__label" role="status">
        <span className="capy-unsaved-bar__dot" aria-hidden="true" />
        {countLabel(count)}
      </span>
      <div className="capy-unsaved-bar__actions">
        <CapyButton size="sm" variant="ghost" onClick={onDiscard} disabled={saving}>
          {discardLabel ?? tx.discard}
        </CapyButton>
        <CapyButton
          size="sm"
          variant="primary"
          onClick={onSave}
          disabled={saving}
          aria-busy={saving || undefined}
        >
          {saving ? tx.saving : (saveLabel ?? tx.save)}
        </CapyButton>
      </div>
    </div>
  );
};
