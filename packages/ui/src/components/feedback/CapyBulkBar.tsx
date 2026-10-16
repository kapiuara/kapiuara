import type { ReactNode } from "react";
import { CapyButton } from "../inputs/CapyButton";
import { selectedCountLabel } from "./bulkBarLogic";
import "./CapyBulkBar.css";

export type CapyBulkBarProps = {
  /** Cantidad de filas seleccionadas. */
  count: number;
  /** Vacía la selección. */
  onClear: () => void;
  /** Botones de acción masiva. */
  children?: ReactNode;
  /** Default "Limpiar". */
  clearLabel?: string;
  /** Default `selectedCountLabel` ("N seleccionadas"). */
  countLabel?: (n: number) => string;
  className?: string;
  /** Borde donde se clava la barra: arriba (estilo Gmail) o abajo. Default `"bottom"`. */
  placement?: "top" | "bottom";
};

/**
 * Barra sticky de acciones masivas: a la izquierda el conteo, después las acciones
 * que pase el consumidor y un botón "Limpiar" (ghost). Renderizala sólo con selección.
 */
export const CapyBulkBar = ({
  count,
  onClear,
  children,
  clearLabel = "Limpiar",
  countLabel = selectedCountLabel,
  className,
  placement = "bottom"
}: CapyBulkBarProps) => (
  <div
    className={`capy-bulk-bar${placement === "top" ? " capy-bulk-bar--top" : ""}${className ? ` ${className}` : ""}`}
    role="region"
    aria-label="Acciones de selección"
  >
    <span className="capy-bulk-bar__label" aria-live="polite">
      {countLabel(count)}
    </span>
    <div className="capy-bulk-bar__actions">
      {children}
      <CapyButton variant="ghost" onClick={onClear}>
        {clearLabel}
      </CapyButton>
    </div>
  </div>
);

export default CapyBulkBar;
