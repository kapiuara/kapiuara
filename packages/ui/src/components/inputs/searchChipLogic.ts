import type { KapiControlSize } from "../scaleLogic";
import { filterChipClasses } from "./filterChipLogic";

// Decisiones puras de KapiSearchChip: el nombre accesible del campo y las clases de la caja.

/**
 * Nombre accesible del campo. Precedencia: `aria-label` del consumidor > el placeholder sin su
 * puntuación de cierre > `fallback` (el texto `search` de los labels).
 *
 * Por qué se deriva del placeholder en vez de pedir siempre un `aria-label`: el marcado a mano que
 * este componente reemplaza escribía las dos cosas, y eran la MISMA frase dos veces
 * (`placeholder="Buscar por mesa, materia o fecha…"` + `aria-label="Buscar por mesa, materia o
 * fecha"`). Dos strings que dicen lo mismo se desincronizan en cuanto alguien edita uno: la frase
 * visible cambia y el nombre que lee el lector de pantalla se queda viejo, sin que nada falle.
 * Derivarlo deja una sola frase para mantener.
 *
 * Y el nombre NO depende de que el placeholder esté a la vista: lo que se deriva es el texto, que
 * queda fijo en el `aria-label`. Cuando el placeholder desaparece porque hay valor tipeado —el
 * motivo real por el que un placeholder no alcanza como etiqueta— el nombre sigue ahí.
 *
 * Se recorta la puntuación de cierre (`…`, `...`, puntos y espacios) porque la elipsis es una pista
 * visual de «sigue escribiendo», no parte del nombre, y un lector de pantalla la pronunciaría.
 */
export const searchChipName = ({
  ariaLabel,
  placeholder,
  fallback
}: {
  ariaLabel?: string | undefined;
  placeholder?: string | undefined;
  fallback: string;
}): string => {
  if (ariaLabel !== undefined && ariaLabel.trim() !== "") return ariaLabel;
  const fromPlaceholder = (placeholder ?? "").replace(/[\s.…]+$/u, "").trim();
  return fromPlaceholder !== "" ? fromPlaceholder : fallback;
};

/**
 * Clases de la caja del chip. `kapi-filterchip` es la caja del disparador de `KapiDropdown` y la
 * trae tal cual: es lo que hace que los dos chips de una misma fila de filtros tengan la misma
 * caja, el mismo alto y el mismo borde sin que nadie los mantenga iguales a mano.
 * `is-disabled` es la misma clase de estado que usa la caja de `KapiInput` (`inputBoxClasses`).
 */
export const searchChipClasses = ({
  size,
  disabled = false,
  className = ""
}: {
  size?: KapiControlSize | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [filterChipClasses(size), "kapi-searchchip", disabled && "is-disabled", className]
    .filter(Boolean)
    .join(" ");
