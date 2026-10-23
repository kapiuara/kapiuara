import {
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode
} from "react";
import { Check, ChevronDown } from "lucide-react";
import { focusedMenuIndex, initialMenuFocus, menuKeyIntent, nextEnabledIndex } from "./menuKeyboardLogic";
import "./overlays.css";
import { joinClasses } from "../rootProps";

export type KapiuaraDropdownOption = string | number;
export type KapiuaraDropdownDrop = "down" | "up";

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor `.kapiuara-dropdown` (chip + menú). */
export type KapiuaraDropdownProps<T extends KapiuaraDropdownOption = KapiuaraDropdownOption> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "defaultValue"
> & {
  /** Opción seleccionada (se muestra en el chip). */
  value: T;
  /** Opciones primitivas; también son la etiqueta visible. */
  options: T[];
  /** Se llama con la opción elegida. */
  onChange: (value: T) => void;
  /** Ícono (lucide-react) a la izquierda del chip. */
  icon?: ReactNode;
  /** Prefijo del chip ("Estado: Activo"). */
  label?: string;
  /** `up` abre hacia arriba (para footers). */
  drop?: KapiuaraDropdownDrop;
  /** Ancho mínimo del menú en px. */
  minWidth?: number;
};

/** Clases del menú según hacia dónde abre. Pura y exportada para testear. */
export const dropdownMenuClass = (drop: KapiuaraDropdownDrop = "down"): string =>
  `kapiuara-menu kapiuara-dropdown__menu kapiuara-dropdown__menu--${drop}`;

/** Clases de una opción del menú. */
export const dropdownItemClass = (selected: boolean): string =>
  `kapiuara-menu__item${selected ? " kapiuara-menu__item--on" : ""}`;

/**
 * Select liviano (menú simple con la cara del rediseño), ideal para filtros compactos tipo chip.
 * Para selects ricos (búsqueda/multi) usa KapiuaraSelect.
 */
export const KapiuaraDropdown = <T extends KapiuaraDropdownOption = KapiuaraDropdownOption>({
  value,
  options,
  onChange,
  icon,
  label,
  drop = "down",
  minWidth = 170,
  className,
  ...rest
}: KapiuaraDropdownProps<T>) => {
  const [open, setOpen] = useState(false);
  const baseId = useId();
  const btnId = `${baseId}-trigger`;
  const menuId = `${baseId}-menu`;
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const enabled = options.map((_, i) => i);

  const focusItem = (index: number) => {
    menuRef.current?.querySelector<HTMLElement>(`[data-menu-index="${index}"]`)?.focus();
  };

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) btnRef.current?.focus();
  };

  // Al abrir, el foco entra al menú: en la opción elegida (o la primera).
  useEffect(() => {
    if (open) focusItem(initialMenuFocus(enabled, options.indexOf(value)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [open]);

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const intent = menuKeyIntent(event.key);
    if (intent.kind === "move") {
      event.preventDefault();
      focusItem(nextEnabledIndex(focusedMenuIndex(document.activeElement), intent.dir, enabled));
    } else if (intent.kind === "close") {
      if (intent.returnFocus) {
        event.preventDefault();
        event.stopPropagation();
      }
      close(intent.returnFocus);
    }
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    } else if (event.key === "Escape" && open) {
      event.stopPropagation();
      close(true);
    }
  };

  return (
    <div {...rest} className={joinClasses("kapiuara-dropdown", className)}>
      <button
        ref={btnRef}
        id={btnId}
        type="button"
        className="kapiuara-filterchip"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onTriggerKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
      >
        {icon}
        {label && <span className="kapiuara-dropdown__label">{label}:</span>}
        <span className="kapiuara-strong kapiuara-dropdown__value">{value}</span>
        <ChevronDown size={14} strokeWidth={2.2} color="var(--kapiuara-muted-2)" />
      </button>

      {open && (
        <>
          <div className="kapiuara-dropdown__backdrop" onClick={() => setOpen(false)} />
          {/* minWidth es dinámico (prop): el único inline inevitable */}
          <div
            className={dropdownMenuClass(drop)}
            style={{ minWidth }}
            role="listbox"
            id={menuId}
            aria-labelledby={btnId}
            ref={menuRef}
            onKeyDown={onMenuKeyDown}
          >
            {options.map((o, i) => (
              <button
                key={o}
                type="button"
                role="option"
                aria-selected={o === value}
                tabIndex={-1}
                data-menu-index={i}
                className={dropdownItemClass(o === value)}
                onClick={() => {
                  onChange(o);
                  close(true);
                }}
              >
                {o}
                {o === value && <Check size={14} strokeWidth={2.6} color="var(--kapiuara-primary)" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
