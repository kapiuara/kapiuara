import {
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref
} from "react";
import { Check, ChevronDown } from "lucide-react";
import { focusedMenuIndex, initialMenuFocus, menuKeyIntent, nextEnabledIndex } from "./menuKeyboardLogic";
import "./overlays.css";
import { joinClasses } from "../rootProps";
import { useControllableState } from "../../hooks/useControllableState";

export type KapiDropdownOption = string | number;
export type KapiDropdownDrop = "down" | "up";

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor `.kapi-dropdown` (chip + menú). */
export type KapiDropdownProps<T extends KapiDropdownOption = KapiDropdownOption> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "defaultValue"
> & {
  /** Ref al `<div>` raíz del chip. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Opción seleccionada (se muestra en el chip); con ella, el control es controlado. */
  value?: T | undefined;
  /** Valor inicial sin controlar (sin `value`): el control guarda la elección. Sin ninguno de los dos arranca en la primera opción. */
  defaultValue?: T | undefined;
  /** Opciones primitivas; también son la etiqueta visible. */
  options: T[];
  /** Se llama con la opción elegida. */
  onChange?: ((value: T) => void) | undefined;
  /** Ícono (lucide-react) a la izquierda del chip. */
  icon?: ReactNode;
  /** Prefijo del chip ("Estado: Activo"). */
  label?: string;
  /** `up` abre hacia arriba (para footers). */
  drop?: KapiDropdownDrop;
  /** Ancho mínimo del menú en px. */
  minWidth?: number;
  /** Deshabilita el control: el chip queda apagado, fuera del orden de tabulación, y el menú no abre. */
  disabled?: boolean;
};

/** Clases del menú según hacia dónde abre. Pura y exportada para testear. */
export const dropdownMenuClass = (drop: KapiDropdownDrop = "down"): string =>
  `kapi-menu kapi-dropdown__menu kapi-dropdown__menu--${drop}`;

/** Clases de una opción del menú. */
export const dropdownItemClass = (selected: boolean): string =>
  `kapi-menu__item${selected ? " kapi-menu__item--on" : ""}`;

/**
 * Select liviano (menú simple con la cara del rediseño), ideal para filtros compactos tipo chip.
 * Para selects ricos (búsqueda/multi) usa KapiSelect.
 */
export const KapiDropdown = <T extends KapiDropdownOption = KapiDropdownOption>({
  value: valueProp,
  defaultValue,
  options,
  onChange,
  icon,
  label,
  drop = "down",
  minWidth = 170,
  disabled = false,
  className,
  ...rest
}: KapiDropdownProps<T>) => {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useControllableState<T | undefined>(
    valueProp,
    () => defaultValue ?? options[0],
    onChange as ((value: T | undefined) => void) | undefined
  );
  const baseId = useId();
  const btnId = `${baseId}-trigger`;
  const menuId = `${baseId}-menu`;
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const enabled = options.map((_, i) => i);

  /*
   * La única puerta del menú, igual que `showMenu` en KapiSelect (`KapiSelect.tsx:297`). Deshabilitado
   * y abierto no se puede dibujar ni por un pintado: derivarlo del render cierra TODOS los caminos de
   * una vez (click, teclado, un `open` que quedó en `true` de antes) en lugar de poner un
   * `if (disabled) return` en cada handler, que es una lista que se olvida de actualizar.
   */
  const showMenu = open && !disabled;

  const focusItem = (index: number) => {
    menuRef.current?.querySelector<HTMLElement>(`[data-menu-index="${index}"]`)?.focus();
  };

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) btnRef.current?.focus();
  };

  // Al abrir, el foco entra al menú: en la opción elegida (o la primera).
  useEffect(() => {
    if (showMenu) focusItem(initialMenuFocus(enabled, value === undefined ? -1 : options.indexOf(value)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [showMenu]);

  /*
   * `showMenu` ya lo saca del render en el mismo pintado; esto sincroniza el estado. Sin esto el
   * `open` viejo sobrevive al apagón y el menú reaparece solo al rehabilitarlo, sin que nadie lo
   * haya pedido. Mismo arreglo que KapiSelect (`KapiSelect.tsx:430`).
   *
   * El foco no se devuelve al chip porque un `<button disabled>` no es enfocable: si el menú estaba
   * abierto, el foco cae al `<body>`. Es el precio del `disabled` nativo, y no hay destino mejor en
   * el componente: el chip es lo único enfocable que tiene.
   */
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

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
    } else if (event.key === "Escape" && showMenu) {
      event.stopPropagation();
      close(true);
    }
  };

  return (
    <div {...rest} className={joinClasses("kapi-dropdown", className)}>
      {/*
        `disabled` NATIVO, no `aria-disabled`. Es la línea de la casa para un enfocable nativo:
        KapiDatePicker en modo `chip` —el pariente más cercano, mismo `.kapi-filterchip`, mismo trabajo
        de abrir un popup— deshabilita su `<input>` y su `.kapi-dp__toggle` así
        (`KapiDatePicker.tsx:228,246`), y KapiSelect usa `aria-disabled` + `tabIndex={-1}` sólo cuando
        su enfocable es el `div[role=combobox]` de la variante sin búsqueda, que no se puede
        deshabilitar nativo (`KapiSelect.tsx:751,814`). Acá el disparador ES un `<button>`.

        Lo que compra: el navegador no entrega click ni ninguna tecla a un control deshabilitado, así
        que los cuatro caminos de apertura (click, Enter, Espacio, flechas) se cierran de una vez y
        NINGUNO depende de que este componente se acuerde de chequear `disabled` en su handler.

        Lo que cuesta: sale del orden de tabulación, así que quien navega con teclado no lo pisa. Se
        acepta porque el chip sigue con su texto a la vista y en el árbol de accesibilidad —se lee en
        modo exploración de un lector de pantalla, que es por donde se descubre un control que no se
        puede usar— y porque la excepción documentada del repo no aplica: los botones de
        `KapiPaginationFooter` son `aria-disabled` para no perder el foco al llegar al extremo
        ACTIVÁNDOLOS (`KapiPaginationFooter.tsx:37`), y acá el apagón siempre viene de afuera (otro
        filtro que vuelve inaplicable a este), nunca de activar el chip.
      */}
      <button
        ref={btnRef}
        id={btnId}
        type="button"
        className="kapi-filterchip"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onTriggerKeyDown}
        aria-haspopup="listbox"
        aria-expanded={showMenu}
        aria-controls={showMenu ? menuId : undefined}
      >
        {icon}
        {label && <span className="kapi-dropdown__label">{label}:</span>}
        <span className="kapi-strong kapi-dropdown__value">{value}</span>
        <ChevronDown size={14} strokeWidth={2.2} color="var(--kapi-muted-2)" />
      </button>

      {showMenu && (
        <>
          <div className="kapi-dropdown__backdrop" onClick={() => setOpen(false)} />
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
                  setValue(o);
                  close(true);
                }}
              >
                {o}
                {o === value && <Check size={14} strokeWidth={2.6} color="var(--kapi-primary)" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
