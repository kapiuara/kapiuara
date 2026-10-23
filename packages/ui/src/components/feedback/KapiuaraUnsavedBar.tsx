import type { HTMLAttributes } from "react";
import { KapiuaraButton } from "../inputs/KapiuaraButton";
import { unsavedCountLabel } from "./unsavedBarLogic";
import "./KapiuaraUnsavedBar.css";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región; `role` y `aria-label` son propios. */
export type KapiuaraUnsavedBarProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "role" | "aria-label"
> & {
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
  labels?: KapiuaraLabelsOverride<KapiuaraUnsavedBarLabels> | undefined;
};

export type KapiuaraUnsavedBarLabels = { region: string; saving: string; discard: string; save: string };

export const DEFAULT_UNSAVED_BAR_LABELS: KapiuaraUnsavedBarLabels = {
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
export const KapiuaraUnsavedBar = ({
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
}: KapiuaraUnsavedBarProps) => {
  const tx = useLabels("unsavedBar", DEFAULT_UNSAVED_BAR_LABELS, labels);
  return (
    <div
      {...rest}
      className={`kapiuara-unsaved-bar${className ? ` ${className}` : ""}`}
      role="region"
      aria-label={tx.region}
    >
      <span className="kapiuara-unsaved-bar__label" role="status">
        <span className="kapiuara-unsaved-bar__dot" aria-hidden="true" />
        {countLabel(count)}
      </span>
      <div className="kapiuara-unsaved-bar__actions">
        <KapiuaraButton size="sm" variant="ghost" onClick={onDiscard} disabled={saving}>
          {discardLabel ?? tx.discard}
        </KapiuaraButton>
        <KapiuaraButton
          size="sm"
          variant="primary"
          onClick={onSave}
          disabled={saving}
          aria-busy={saving || undefined}
        >
          {saving ? tx.saving : (saveLabel ?? tx.save)}
        </KapiuaraButton>
      </div>
    </div>
  );
};
