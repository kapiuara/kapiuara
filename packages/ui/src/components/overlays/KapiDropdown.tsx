/* eslint-disable @typescript-eslint/no-deprecated -- el componente entero es el alias deprecado (hasta 1.0) */
import type { FocusEvent, HTMLAttributes, ReactNode, Ref } from "react";
import "./overlays.css";
import { joinClasses } from "../rootProps";
import { KapiSelect } from "../inputs/KapiSelect";

export type KapiDropdownOption = string | number;
export type KapiDropdownDrop = "down" | "up";

/**
 * Atributos nativos (`style`, `data-*`…) van al contenedor `.kapi-dropdown`; `id` y `ref` van al
 * combobox enfocable (contrato de campo).
 * @deprecated Usa `<KapiSelect variant="chip">` con opciones `{ value, label }`. Se mantiene hasta 1.0.
 */
export type KapiDropdownProps<T extends KapiDropdownOption = KapiDropdownOption> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "defaultValue" | "onBlur"
> & {
  /** Ref al combobox enfocable (`<div role="combobox">`). */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Opción seleccionada (se muestra en el chip); con ella, el control es controlado. */
  value?: T | undefined;
  /** Valor inicial sin controlar (sin `value`): el control guarda la elección. Sin ninguno de los dos arranca en la primera opción. */
  defaultValue?: T | undefined;
  /** Opciones primitivas; también son la etiqueta visible. */
  options: readonly T[];
  /** Se llama con la opción elegida (con su tipo original: un número sigue siendo número). */
  onChange?: ((value: T) => void) | undefined;
  /** Ícono (lucide-react) a la izquierda del chip. */
  icon?: ReactNode;
  /** Prefijo del chip ("Estado: Activo"); también nombra al control si no hay `aria-label` ni `KapiField`. */
  label?: string | undefined;
  /** Hacia dónde abría el menú. Sin efecto: se da vuelta solo si abajo no entra. @deprecated Lo decide el motor de `KapiSelect`. */
  drop?: KapiDropdownDrop | undefined;
  /** Ancho mínimo del menú en px. Sin efecto: el menú crece al ancho de sus opciones. @deprecated Ya no hace falta. */
  minWidth?: number | undefined;
  /** Deshabilita el control: el chip queda apagado, fuera del orden de tabulación, y el menú no abre. */
  disabled?: boolean | undefined;
  /** Nombre del campo: el valor viaja en el `<form>` en un input oculto. */
  name?: string | undefined;
  /** Marca el control inválido (`aria-invalid`). Sin la prop, lo toma del `KapiField`. */
  invalid?: boolean | undefined;
  /** Marca el control obligatorio (`aria-required`). Sin la prop, lo toma del `KapiField`. */
  required?: boolean | undefined;
  /** Se dispara cuando el foco sale del control. */
  onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
};

/**
 * Clases del menú según hacia dónde abre. Pura y exportada para testear.
 * @deprecated KapiDropdown ya no dibuja su propio menú (usa el de `KapiSelect`).
 */
export const dropdownMenuClass = (drop: KapiDropdownDrop = "down"): string =>
  `kapi-menu kapi-dropdown__menu kapi-dropdown__menu--${drop}`;

/**
 * Clases de una opción del menú.
 * @deprecated KapiDropdown ya no dibuja su propio menú (usa el de `KapiSelect`).
 */
export const dropdownItemClass = (selected: boolean): string =>
  `kapi-menu__item${selected ? " kapi-menu__item--on" : ""}`;

/**
 * Select liviano tipo chip para filtros, con opciones primitivas.
 * @deprecated Usa `<KapiSelect variant="chip">`: es un envoltorio que convierte las opciones a
 * `{ value, label }` y devuelve en `onChange` la opción con su tipo original. Se mantiene hasta 1.0.
 */
export const KapiDropdown = <T extends KapiDropdownOption = KapiDropdownOption>({
  value,
  defaultValue,
  options,
  onChange,
  icon,
  label,
  drop: _drop,
  minWidth: _minWidth,
  disabled = false,
  name,
  invalid,
  required,
  onBlur,
  id,
  ref,
  className,
  "aria-label": ariaLabel,
  ...rest
}: KapiDropdownProps<T>) => {
  const selectOptions = options.map((o) => ({ value: String(o), label: String(o) }));
  const initial = defaultValue ?? options[0];
  return (
    <div {...rest} className={joinClasses("kapi-dropdown", className)}>
      <KapiSelect
        variant="chip"
        options={selectOptions}
        {...(value !== undefined
          ? { value: String(value) }
          : { defaultValue: initial === undefined ? null : String(initial) })}
        onChange={(next) => {
          const picked = options.find((o) => String(o) === next);
          if (picked !== undefined) onChange?.(picked);
        }}
        icon={icon}
        chipLabel={label}
        disabled={disabled}
        {...(name !== undefined ? { name } : {})}
        invalid={invalid}
        required={required}
        {...(onBlur ? { onBlur } : {})}
        {...(id !== undefined ? { id } : {})}
        {...(ariaLabel !== undefined ? { "aria-label": ariaLabel } : {})}
        // Un ref de `<div>` sirve: sin búsqueda, el enfocable del chip es el `<div role="combobox">`.
        {...(ref ? { ref: ref as Ref<HTMLElement> } : {})}
      />
    </div>
  );
};
