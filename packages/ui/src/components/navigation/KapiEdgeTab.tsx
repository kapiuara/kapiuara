import type { ButtonHTMLAttributes, CSSProperties, ReactNode, Ref } from "react";

import "./KapiEdgeTab.css";
import { EDGE_TAB_DEFAULT_OFFSET, edgeTabVars, type EdgeTabSide } from "./edgeTabLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { EDGE_TAB_SLOTS } from "./edgeTabSlots";

/** Partes de `KapiEdgeTab` que acepta `classNames` (`root`, `icon`, `label`). */
export type KapiEdgeTabClassNames = KapiClassNames<"edgetab">;

/** Lado de la ventana al que se pega el marcador. Es lógico: en RTL, `start` es la derecha. */
export type KapiEdgeTabSide = EdgeTabSide;

export type KapiEdgeTabProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "className" | "style" | "children"
> & {
  /** Texto del marcador. Es su nombre accesible, así que describe a dónde lleva. */
  label: ReactNode;
  /** Ícono opcional, antes del texto. */
  icon?: ReactNode;
  /** Lado de la ventana. @default "start" */
  side?: KapiEdgeTabSide | undefined;
  /** Distancia desde el borde superior: número en px, o un largo CSS. @default "50%" */
  offset?: number | string | undefined;
  /** Clases por parte. */
  classNames?: KapiEdgeTabClassNames | undefined;
  /** Clase extra de la raíz; se une a la del componente, no la reemplaza. */
  className?: string | undefined;
  /** Estilo en línea de la raíz; se aplica después de la variable de posición. */
  style?: CSSProperties | undefined;
  /** Ref al `button`. */
  ref?: Ref<HTMLButtonElement> | undefined;
};

/**
 * Marcador anclado al borde de la ventana: siempre visible, con la esquina de afuera cuadrada
 * contra el borde, como la pestaña de un señalador.
 *
 * **No se desplaza al apuntarlo, y es una decisión de la librería, no una omisión.** La idea
 * original era que descansara medio escondido y se asomara con el hover; `styles/motionLifts.test.ts`
 * lo prohíbe con un invariante ("ningún :hover desplaza") que ya reemplazó a tres opt-out por
 * componente. El hover cambia la sombra, igual que `.kapi-btn--primary`.
 *
 * Dos cosas que no se deducen del código:
 *
 * 1. **El teclado ve lo mismo que el mouse**, pero ya NO por compartir la regla: el `:hover` vive
 *    dentro de `@media (hover: hover)` (pauta 11, para que un tap no deje la sombra pegada) y el
 *    `:focus-visible` queda afuera, porque en una pantalla táctil existe con un teclado externo.
 *    Son dos reglas con el mismo efecto, y `KapiEdgeTab.test.tsx` fija que sigan siendo las dos.
 * 2. **`side` viaja lógico al DOM** y lo resuelve el CSS con `inset-inline-*`, así en RTL se da
 *    vuelta solo. No hay resolución en JS: sería un segundo lugar donde la dirección puede quedar
 *    mal, y obligaría a propiedades físicas que `styles/rtlCss.test.ts` prohíbe.
 */
export const KapiEdgeTab = ({
  label,
  icon,
  side = "start",
  offset = EDGE_TAB_DEFAULT_OFFSET,
  classNames,
  className,
  style,
  ref,
  ...rest
}: KapiEdgeTabProps) => {
  return (
    <button
      type="button"
      {...rest}
      {...slot(EDGE_TAB_SLOTS, "root", classNames, className)}
      data-side={side}
      style={{ ...edgeTabVars(offset), ...style }}
      ref={ref}
    >
      {icon !== undefined && (
        <span {...slot(EDGE_TAB_SLOTS, "icon", classNames)} aria-hidden="true">
          {icon}
        </span>
      )}
      <span {...slot(EDGE_TAB_SLOTS, "label", classNames)}>{label}</span>
    </button>
  );
};
