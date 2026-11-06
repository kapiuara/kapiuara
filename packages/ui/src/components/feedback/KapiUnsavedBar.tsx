import type { HTMLAttributes, Ref } from "react";
import { KapiButton } from "../inputs/KapiButton";
import { unsavedCountLabel } from "./unsavedBarLogic";
import "./KapiUnsavedBar.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región; `role` y `aria-label` son propios. */
export type KapiUnsavedBarProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "aria-label"> & {
  /** Ref al `<div>` raíz de la barra. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Cantidad de cambios; sin valor muestra "Cambios sin guardar". */
  count?: number | undefined;
  /** Click en "Descartar". */
  onDiscard: () => void;
  /** Click en "Guardar". */
  onSave: () => void;
  /** Guardando: deshabilita ambos botones y marca Guardar como ocupado. */
  saving?: boolean | undefined;
  /** Gana sobre `labels.discard` ("Descartar"). */
  discardLabel?: string | undefined;
  /** Gana sobre `labels.save` ("Guardar"). */
  saveLabel?: string | undefined;
  /** Texto del conteo. Default `unsavedCountLabel` ("Cambios sin guardar" / "N cambios sin guardar"). */
  countLabel?: ((count?: number) => string) | undefined;
  /** Textos fijos (nombre de la región, botones y "Guardando…"). */
  labels?: KapiLabelsOverride<KapiUnsavedBarLabels> | undefined;
};

export type KapiUnsavedBarLabels = {
  region: string;
  saving: string;
  discard: string;
  save: string;
  /** Conteo sin número. Lo pisa `countLabel`. */
  changes: string;
  /** Conteo con un cambio; `{n}` = cantidad. */
  changesOne: string;
  /** Conteo con 0 o varios cambios; `{n}` = cantidad. */
  changesMany: string;
};

export const DEFAULT_UNSAVED_BAR_LABELS: KapiUnsavedBarLabels = {
  region: "Cambios sin guardar",
  saving: "Guardando…",
  discard: "Descartar",
  save: "Guardar",
  changes: "Cambios sin guardar",
  changesOne: "{n} cambio sin guardar",
  changesMany: "{n} cambios sin guardar"
};

/**
 * Barra sticky de "cambios sin guardar": a la izquierda el conteo, a la derecha
 * Descartar (ghost) y Guardar (primary). Renderizala sólo mientras haya cambios.
 * Combinala con `useUnsavedGuard` para proteger la navegación.
 */
export const KapiUnsavedBar = ({
  count,
  onDiscard,
  onSave,
  saving = false,
  discardLabel,
  saveLabel,
  className,
  countLabel,
  labels,
  ...rest
}: KapiUnsavedBarProps) => {
  const tx = useLabels("unsavedBar", DEFAULT_UNSAVED_BAR_LABELS, labels);
  return (
    <div
      {...rest}
      className={`kapi-unsaved-bar${className ? ` ${className}` : ""}`}
      role="region"
      aria-label={tx.region}
    >
      <span className="kapi-unsaved-bar__label" role="status">
        <span className="kapi-unsaved-bar__dot" aria-hidden="true" />
        {countLabel ? countLabel(count) : unsavedCountLabel(count, tx)}
      </span>
      <div className="kapi-unsaved-bar__actions">
        <KapiButton size="sm" variant="ghost" onClick={onDiscard} disabled={saving}>
          {discardLabel ?? tx.discard}
        </KapiButton>
        <KapiButton
          size="sm"
          tone="primary"
          onClick={onSave}
          disabled={saving}
          aria-busy={saving || undefined}
        >
          {saving ? tx.saving : (saveLabel ?? tx.save)}
        </KapiButton>
      </div>
    </div>
  );
};
