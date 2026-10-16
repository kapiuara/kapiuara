import { CapyButton } from "../inputs/CapyButton";
import { unsavedCountLabel } from "./unsavedBarLogic";
import "./CapyUnsavedBar.css";

export type CapyUnsavedBarProps = {
  /** Cantidad de cambios; sin valor muestra "Cambios sin guardar". */
  count?: number;
  onDiscard: () => void;
  onSave: () => void;
  /** Guardando: deshabilita ambos botones y marca Guardar como ocupado. */
  saving?: boolean;
  /** Default "Descartar". */
  discardLabel?: string;
  /** Default "Guardar". */
  saveLabel?: string;
  className?: string;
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
  discardLabel = "Descartar",
  saveLabel = "Guardar",
  className
}: CapyUnsavedBarProps) => (
  <div
    className={`capy-unsaved-bar${className ? ` ${className}` : ""}`}
    role="region"
    aria-label="Cambios sin guardar"
  >
    <span className="capy-unsaved-bar__label" role="status">
      <span className="capy-unsaved-bar__dot" aria-hidden="true" />
      {unsavedCountLabel(count)}
    </span>
    <div className="capy-unsaved-bar__actions">
      <CapyButton variant="ghost" onClick={onDiscard} disabled={saving}>
        {discardLabel}
      </CapyButton>
      <CapyButton variant="primary" onClick={onSave} disabled={saving} aria-busy={saving || undefined}>
        {saving ? "Guardando…" : saveLabel}
      </CapyButton>
    </div>
  </div>
);

export default CapyUnsavedBar;
