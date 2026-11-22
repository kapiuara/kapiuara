import type { CSSProperties, Ref } from "react";
import { badgeClasses } from "../display/KapiBadge";
import type { KapiToneName } from "../tone";
import { useToneLook } from "../../hooks/useToneFamilies";
import { joinClasses } from "../rootProps";
import { navBadgeA11yText, navBadgeView, type KapiNavBadgeValue } from "./navBadgeLogic";
import "./KapiNavBadge.css";

export type KapiNavBadgeProps = {
  /** Contador o `"dot"` (aviso sin número). Sin valor o 0 no dibuja nada. */
  value?: KapiNavBadgeValue | undefined;
  /**
   * Color por rol, igual que `KapiBadge` (`danger` para vencidos, `warning` para por vencer…), o
   * una familia propia de la app (`toneFamilies`). @default "primary"
   */
  tone?: KapiToneName | undefined;
  /** Texto accesible (p. ej. "3 trámites vencidos"); sin él se lee el número. */
  label?: string | undefined;
  /** `inline`: al final de un ítem de lista. `corner`: burbuja sobre la esquina del ícono (rail). @default "inline" */
  placement?: "inline" | "corner" | undefined;
  /** Tope visual del contador (por encima, "N+"). @default 99 */
  max?: number | undefined;
  /** Muestra el 0 en vez de ocultar el badge. */
  showZero?: boolean | undefined;
  /** `false` omite el texto accesible (cuando el contenedor ya lo incluye en su `aria-label`). @default true */
  announce?: boolean | undefined;
  /** Clase extra. */
  className?: string | undefined;
  /** Estilo del `<span>` visible, al lado de `className`. */
  style?: CSSProperties | undefined;
  /** Ref al `<span>` visible del badge (el que lleva `className`). */
  ref?: Ref<HTMLSpanElement> | undefined;
};

/**
 * Badge de atención para navegación (rail, ítems de panel, grupos). Lo visible es `aria-hidden` y el texto
 * accesible va aparte, así el nombre del ítem que lo contiene queda "Trámites 3 trámites vencidos".
 */
export const KapiNavBadge = ({
  value,
  tone = "primary",
  label,
  placement = "inline",
  max,
  showZero,
  announce = true,
  className,
  style,
  ref
}: KapiNavBadgeProps) => {
  // Antes del `return null`: es un hook y no puede quedar detrás de una salida temprana.
  const look = useToneLook("KapiNavBadge", tone);
  const view = navBadgeView(value, { max, showZero });
  if (view === null) return null;
  const a11y = announce ? navBadgeA11yText(value, label, { showZero }) : null;
  const dot = view.kind === "dot";
  return (
    <>
      <span
        ref={ref}
        style={look.style ? { ...look.style, ...style } : style}
        className={joinClasses(
          badgeClasses({
            tone: look.tone,
            variant: placement === "corner" || dot ? "solid" : "subtle",
            size: "sm"
          }),
          "kapi-navbadge",
          `kapi-navbadge--${placement}`,
          dot && "kapi-navbadge--dot",
          className
        )}
        aria-hidden="true"
      >
        {dot ? null : view.text}
      </span>
      {/* Los espacios lo separan del resto del nombre ("Trámites 3 vencidos 0", no "Trámites3 vencidos0"). */}
      {a11y !== null && (
        <>
          {" "}
          <span className="kapi-navbadge__sr">{a11y}</span>{" "}
        </>
      )}
    </>
  );
};
