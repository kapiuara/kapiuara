import type { HTMLAttributes, Ref } from "react";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import type { KapiSize } from "../scaleLogic";

/** Textos de `KapiSpinner`. */
export type KapiSpinnerLabels = {
  /** Nombre accesible (y texto visible con `labelVisible`). */
  loading: string;
};

export const DEFAULT_SPINNER_LABELS: KapiSpinnerLabels = { loading: "Cargando" };

/** Tamaños de `KapiSpinner`: un paso de la escala compartida. */
export type KapiSpinnerSize = KapiSize;

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor. */
export type KapiSpinnerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * `sm` mide 20px y entra al lado de un texto; `md` mide 46px y es el de una zona que carga entera.
   * Los extremos: `xs` 14px (dentro de un control chico), `lg` 64px y `xl` 88px (una pantalla entera).
   * @default "md"
   */
  size?: KapiSpinnerSize | undefined;
  /** Nombre accesible propio. Sin él, el del locale (`Cargando`). */
  label?: string | undefined;
  /** Además de nombrarlo, muestra el texto debajo del disco. */
  labelVisible?: boolean | undefined;
  /**
   * Lo saca del árbol de accesibilidad. Para cuando el estado de carga **ya lo anuncia otra cosa**
   * (un `KapiButton loading`, una tabla con `aria-busy`): dos anuncios del mismo hecho son ruido
   * para quien usa un lector de pantalla.
   */
  decorative?: boolean | undefined;
  /** Textos fijos (el nombre accesible). */
  labels?: KapiLabelsOverride<KapiSpinnerLabels> | undefined;
};

/**
 * Indicador de carga en línea.
 *
 * Existe porque hasta ahora había dos extremos y nada en el medio: `.kapi-spinner` es **sólo una
 * clase** —cada pantalla escribía el `<span>` a mano y casi siempre sin anunciar nada— y
 * `KapiLoading` es un **overlay** que tapa la pantalla entera. Esto es el disco solo, con el
 * anuncio hecho bien: `role="status"` y un nombre accesible, o nada en absoluto con `decorative`.
 * **No lleva `aria-busy`**, y es a propósito: sobre una región viva le diría al lector que espere y
 * se perdería el anuncio, que es justo lo que este componente existe para hacer. El motivo completo
 * está en el comentario de la raíz, al lado del `role`.
 *
 * No trae CSS propio: usa las clases que la hoja base ya dibuja, así que el gate de movimiento lo
 * sigue tratando como loop de carga (gira lento en vez de congelarse con `data-motion="reduced"`,
 * porque un spinner congelado parece colgado).
 */
export const KapiSpinner = ({
  size = "md",
  label,
  labelVisible,
  decorative,
  labels,
  className,
  ...rest
}: KapiSpinnerProps) => {
  const tx = useLabels("spinner", DEFAULT_SPINNER_LABELS, labels);
  const texto = label ?? tx.loading;
  // El disco va en un `div`, no en un `span`: `.kapi-spinner` fija `width`/`height` y no declara
  // `display`, así que como inline los ignora. Donde hoy se escribe a mano (el toast) funciona
  // porque el padre es flex y lo blockifica; un componente suelto no puede depender de eso.
  const disco = <div className={joinClasses("kapi-spinner", `kapi-spinner--${size}`)} aria-hidden="true" />;

  if (decorative) {
    return (
      <div {...rest} className={className} aria-hidden="true">
        {disco}
      </div>
    );
  }

  // `role="status"` es una región viva: lo que se anuncia es su CONTENIDO cuando aparece, no su
  // nombre (`status` no es un rol que tome el nombre del contenido). Por eso el texto va adentro.
  //
  // Y NO lleva `aria-busy`: sobre una región viva, `aria-busy="true"` le dice al lector que espere
  // a que termine de cambiar antes de anunciar, o sea que suprimiría justo el anuncio que este
  // componente existe para hacer. `aria-busy` va en la zona que está cargando (la tabla, el panel),
  // no en el indicador.
  return (
    <div {...rest} className={className} role="status">
      {disco}
      <span className={labelVisible ? undefined : "kapi-sr-only"}>{texto}</span>
    </div>
  );
};
