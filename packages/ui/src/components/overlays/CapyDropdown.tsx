import { useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import "./overlays.css";

export type CapyDropdownOption = string | number;
export type CapyDropdownDrop = "down" | "up";

export type CapyDropdownProps<T extends CapyDropdownOption = CapyDropdownOption> = {
  /** Opción seleccionada (se muestra en el chip). */
  value: T;
  /** Opciones primitivas; también son la etiqueta visible. */
  options: T[];
  onChange: (value: T) => void;
  /** Ícono (lucide-react) a la izquierda del chip. */
  icon?: ReactNode;
  /** Prefijo del chip ("Estado: Activo"). */
  label?: string;
  /** `up` abre hacia arriba (para footers). */
  drop?: CapyDropdownDrop;
  /** Ancho mínimo del menú en px. */
  minWidth?: number;
};

/** Clases del menú según hacia dónde abre. Pura y exportada para testear. */
export const dropdownMenuClass = (drop: CapyDropdownDrop = "down"): string =>
  `capy-menu capy-dropdown__menu capy-dropdown__menu--${drop}`;

/** Clases de una opción del menú. */
export const dropdownItemClass = (selected: boolean): string =>
  `capy-menu__item${selected ? " capy-menu__item--on" : ""}`;

/**
 * Select liviano (menú simple con la cara del rediseño), ideal para filtros compactos tipo chip.
 * Para selects ricos (búsqueda/multi) usá CapySelect.
 */
export const CapyDropdown = <T extends CapyDropdownOption = CapyDropdownOption>({
  value,
  options,
  onChange,
  icon,
  label,
  drop = "down",
  minWidth = 170
}: CapyDropdownProps<T>) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="capy-dropdown">
      <button
        type="button"
        className="capy-filterchip"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {icon}
        {label && <span className="capy-dropdown__label">{label}:</span>}
        <span className="capy-strong capy-dropdown__value">{value}</span>
        <ChevronDown size={14} strokeWidth={2.2} color="var(--capy-muted-2)" />
      </button>

      {open && (
        <>
          <div className="capy-dropdown__backdrop" onClick={() => setOpen(false)} />
          {/* minWidth es dinámico (prop): el único inline inevitable */}
          <div className={dropdownMenuClass(drop)} style={{ minWidth }} role="listbox">
            {options.map((o) => (
              <button
                key={o}
                type="button"
                role="option"
                aria-selected={o === value}
                className={dropdownItemClass(o === value)}
                onClick={() => {
                  onChange(o);
                  setOpen(false);
                }}
              >
                {o}
                {o === value && <Check size={14} strokeWidth={2.6} color="var(--capy-primary)" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default CapyDropdown;
