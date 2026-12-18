import {
  useRef,
  type ChangeEvent,
  type CSSProperties,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type Ref
} from "react";
import { Search, X } from "lucide-react";
import { assignRef } from "./fieldLogic";
import { searchChipClasses, searchChipName } from "./searchChipLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useControllableState } from "../../hooks/useControllableState";
import "./filterChip.css";
import "./KapiSearchChip.css";
import { withControlSize, type KapiControlSize } from "../scaleLogic";
import { slot } from "../slotsLogic";
import { SEARCH_CHIP_SLOTS } from "./searchChipSlots";
import { useDelayedBusy } from "./useDelayedBusy";
import { KapiSpinner } from "../feedback/KapiSpinner";
import type { KapiClassNames } from "../slotCatalog";

export type KapiSearchChipLabels = {
  /** Placeholder por defecto, cuando el consumidor no pasa el suyo. */
  placeholder: string;
  /** Nombre accesible del campo cuando no hay `aria-label` ni placeholder del que derivarlo. */
  search: string;
  /** Nombre accesible del botón que vacía el campo. */
  clear: string;
  /** Aviso para lectores mientras `loading`. */
  searching: string;
};

/*
 * Ninguna clave puede llamarse como una de `Object.prototype` (`valueOf`, `toString`, `constructor`,
 * `hasOwnProperty`…), y no es cosmético: `KapiFacetedSearchLabels` tiene una clave `valueOf` y por
 * eso un override parcial de esa clave NO tipea. `KapiLabelsOverride<L>` es un mapped type con
 * todas las claves opcionales, así que `{ valueOf: "…" }` se compara contra el `valueOf` heredado
 * de `Object` —una función— y choca. Las claves de acá son nombres propios del dominio.
 */
export const DEFAULT_SEARCH_CHIP_LABELS: KapiSearchChipLabels = {
  placeholder: "Buscar…",
  search: "Buscar",
  clear: "Limpiar la búsqueda",
  searching: "Buscando…"
};

/** Partes de `KapiSearchChip` que acepta `classNames`. */
export type KapiSearchChipClassNames = KapiClassNames<"searchChip">;

/**
 * `type`, `value`, `defaultValue` y `onChange` los redeclara el componente (controlado o sin controlar).
 * `className` y `style` se redeclaran porque van a la caja, no al `<input>`.
 */
export type KapiSearchChipProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  | "aria-label"
  | "className"
  | "defaultValue"
  | "disabled"
  | "onChange"
  | "onSubmit"
  | "placeholder"
  | "size"
  | "style"
  | "type"
  | "value"
> & {
  /** Texto del campo; con él, el campo es controlado. */
  value?: string | undefined;
  /** Valor inicial sin controlar (sin `value`): el campo guarda el texto tipeado. @default "" */
  defaultValue?: string | undefined;
  /** Recibe el evento del `<input>`, como `KapiInput`; el botón de limpiar dispara uno real con `""`. */
  onChange?: ((event: ChangeEvent<HTMLInputElement>) => void) | undefined;
  /** Pista dentro del campo. De aquí sale el nombre accesible si no se pasa `aria-label`. @default "Buscar…" */
  placeholder?: string | undefined;
  /**
   * Escala de control compartida: `xs` · `sm` · `md` · `lg` · `xl`, o el alto en px. Como los demás chips de la fila.
   * @default "md"
   */
  size?: KapiControlSize | undefined;
  /** Nombre accesible del campo. Sin él se deriva del `placeholder` sin su elipsis. */
  "aria-label"?: string | undefined;
  /** Enter llama a esto con el texto actual y frena el envío del `<form>` que lo contenga. Sin la prop, Enter no se toca. */
  onSubmit?: ((value: string) => void) | undefined;
  /** Apaga el campo y esconde el botón de limpiar; la caja se pinta como un chip de `KapiDropdown` deshabilitado. @default false */
  disabled?: boolean | undefined;
  /**
   * Hay una búsqueda en curso en el servidor: un spinner chico reemplaza a la lupa, el `<input>` toma
   * `aria-busy` y un aviso para lectores dice `labels.searching`. Mismos tiempos que `KapiInput`: se
   * muestra a los 150 ms y dura al menos 300 ms, así una respuesta rápida no parpadea.
   */
  loading?: boolean | undefined;
  /** Textos fijos (clave `searchChip`). */
  labels?: KapiLabelsOverride<KapiSearchChipLabels> | undefined;
  /** Clase de la caja visible (la que ocupa el lugar en la fila de filtros), no del `<input>`. */
  className?: string | undefined;
  /** Estilos en línea de la caja visible. */
  style?: CSSProperties | undefined;
  /** Ref al `<input>` (React 19 pasa `ref` como prop). */
  ref?: Ref<HTMLInputElement> | undefined;
  /** Clases por parte: `classNames={{ input: "mi-input" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiSearchChipClassNames | undefined;
};

/**
 * Vacía un input nativo de forma que React lo vea como un tipeo, para que el `onChange` del dueño
 * reciba un evento de verdad. Misma receta que `clearNativeInput` en `KapiInput.tsx`: sin el setter
 * del prototipo, React considera que el valor no cambió y se come el evento.
 */
const clearNativeInput = (el: HTMLInputElement) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el, "");
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

/**
 * Campo de búsqueda de una fila de filtros, con la MISMA caja que el chip de `KapiDropdown`.
 *
 * POR QUÉ EXISTE. Entre `KapiFacetedSearch` —potente, pensado para muchos filtros combinables— y un
 * `<input>` pelado no había nada, así que el caso más común de todos, «un campo de texto al lado de
 * dos o tres desplegables», se escribía a mano. En una sola app consumidora eso son 31 pantallas
 * repitiendo el mismo marcado: un `<label class="kapi-filterchip">`, una lupa de `lucide-react` con
 * su tamaño y su color puestos a dedo, y un `<input>` con el placeholder y el `aria-label` copiados
 * uno del otro. Nada de eso es decisión de una pantalla: es la caja, el ícono y el nombre accesible
 * del design system, puestos 31 veces, que es lo mismo que decir 31 oportunidades de que queden
 * distintos. Y se desincronizan en silencio: el ícono y la caja los pone el consumidor, así que un
 * cambio de tokens o de tamaño del chip del dropdown no los alcanza y la fila queda despareja sin
 * que falle nada.
 *
 * CÓMO EMPATA CON EL DROPDOWN. La caja no es propia: es la misma clase `.kapi-filterchip` que usa el
 * `<button>` disparador de `KapiDropdown` (y el modo `chip` de `KapiDatePicker`). De ahí salen el
 * fondo, el borde, el radio, el padding y el alto —incluido el alto táctil de 44px que `touch.css`
 * le sube a esa clase—, así que empatan por construcción y no porque alguien los igualó una vez.
 * Lo propio es sólo lo que la caja no da: la lupa en `var(--kapi-primary)` por CSS (no por una prop
 * `color` en cada pantalla), el input plano de adentro y el botón de limpiar.
 *
 * LA LUPA NO ES CONFIGURABLE, a diferencia del `icon` de `KapiDropdown`, y es a propósito: el ícono
 * puesto por el consumidor es justo el que se desincronizaba. Un chip de filtro con otro ícono ya
 * existe y es `KapiDropdown`.
 *
 * ESCAPE NO LIMPIA EL CAMPO, aunque sea el reflejo de un buscador nativo: una fila de filtros vive
 * dentro de modales, paneles y offcanvas, y ahí Escape es «cerrar». Robárselo —o peor, hacerle
 * `stopPropagation`— rompe el cierre del overlay que lo contiene, que es un daño mayor que el atajo
 * que se gana. Para vaciar está el botón, que además es alcanzable con el teclado.
 *
 * NO LLEVA `KapiField` NI `status`. Es un control de filtro, no un campo de formulario: no hay nada
 * que validar y no tiene etiqueta ni ayuda arriba o abajo, porque cualquiera de las dos lo
 * desalinearía del dropdown de al lado, que es el único requisito que tiene. El contrato de campo
 * igual se respeta por donde importa: `name`, `onBlur`, `required`, `aria-invalid` y el resto de los
 * atributos nativos pasan al `<input>`, y `ref` apunta a él.
 *
 * PASSTHROUGH. Los atributos nativos van al `<input>`, que es el control; `className` y `style` van
 * a la caja, que es la superficie visible y la que ocupa el lugar en la fila (es donde el marcado a
 * mano ponía su clase de layout). Mismo criterio que `KapiInput` con adornos.
 */
export const KapiSearchChip = ({
  value: valueProp,
  defaultValue,
  onChange,
  onSubmit,
  disabled = false,
  loading,
  size,
  placeholder,
  "aria-label": ariaLabel,
  labels,
  className,
  classNames,
  style,
  ref,
  onKeyDown,
  ...inputRest
}: KapiSearchChipProps) => {
  const tx = useLabels("searchChip", DEFAULT_SEARCH_CHIP_LABELS, labels);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const busy = useDelayedBusy(loading === true);
  // El aviso lleva el evento, así que el hook sólo guarda el texto (sin su `onChange`).
  const [value, setValue] = useControllableState(valueProp, defaultValue ?? "");

  const placeholderText = placeholder ?? tx.placeholder;
  const accessibleName = searchChipName({
    ariaLabel,
    placeholder: placeholderText,
    fallback: tx.search
  });
  // Sólo con texto: un × permanente en una fila de filtros es ruido, y no tiene nada que hacer.
  // Deshabilitado o de sólo lectura tampoco, porque ahí el valor no se puede cambiar.
  const showClear = value !== "" && !disabled && !inputRest.readOnly;

  const setRefs = (el: HTMLInputElement | null) => {
    inputRef.current = el;
    assignRef(ref, el);
  };

  const clear = () => {
    const el = inputRef.current;
    if (!el) return;
    clearNativeInput(el);
    el.focus();
  };

  // Un clic en la caja (la lupa, el padding) enfoca el input, como el marcado a mano con `<label>`.
  // El `preventDefault` también evita que el botón de limpiar le robe el foco al input al clickearlo;
  // con el teclado sí se alcanza con Tab. Misma receta que `focusFromBox` en `KapiInput.tsx`.
  const focusFromBox = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === inputRef.current || disabled) return;
    event.preventDefault();
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key !== "Enter" || !onSubmit) return;
    // Sin esto, el Enter de un filtro envía el `<form>` que lo contenga, que casi nunca es lo que
    // se pidió. Sólo se frena cuando hay `onSubmit`: sin la prop, Enter queda como lo deja el navegador.
    event.preventDefault();
    onSubmit(event.currentTarget.value);
  };

  return (
    <div
      className={searchChipClasses({ size, disabled, className })}
      style={withControlSize(size, style)}
      onMouseDown={focusFromBox}
    >
      {busy ? (
        <span {...slot(SEARCH_CHIP_SLOTS, "icon", classNames)} aria-hidden="true">
          <KapiSpinner size="xs" decorative />
        </span>
      ) : (
        <Search
          {...slot(SEARCH_CHIP_SLOTS, "icon", classNames)}
          size={15}
          strokeWidth={1.9}
          aria-hidden="true"
        />
      )}
      <input
        {...inputRest}
        ref={setRefs}
        type="search"
        {...slot(SEARCH_CHIP_SLOTS, "input", classNames)}
        autoComplete={inputRest.autoComplete ?? "off"}
        aria-label={accessibleName}
        placeholder={placeholderText}
        disabled={disabled}
        aria-busy={busy || inputRest["aria-busy"]}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          onChange?.(event);
        }}
        onKeyDown={handleKeyDown}
      />
      {showClear && (
        <button
          type="button"
          {...slot(SEARCH_CHIP_SLOTS, "clear", classNames)}
          aria-label={tx.clear}
          onClick={clear}
        >
          <X size={14} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}
      {loading !== undefined && (
        <span role="status" aria-live="polite" className="kapi-sr-only">
          {busy ? tx.searching : ""}
        </span>
      )}
    </div>
  );
};
