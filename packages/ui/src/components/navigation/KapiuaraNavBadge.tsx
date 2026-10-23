import { badgeClasses, type KapiuaraBadgeVariant } from "../display/KapiuaraBadge";
import { joinClasses } from "../rootProps";
import { navBadgeA11yText, navBadgeView, type KapiuaraNavBadgeValue } from "./navBadgeLogic";
import "./KapiuaraNavBadge.css";

export type KapiuaraNavBadgeProps = {
  /** Contador o `"dot"` (aviso sin número). Sin valor o 0 no dibuja nada. */
  value?: KapiuaraNavBadgeValue | undefined;
  /** Color por rol, igual que `KapiuaraBadge` (`danger` para vencidos, `warning` para por vencer…). @default "primary" */
  tone?: KapiuaraBadgeVariant | undefined;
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
};

/**
 * Badge de atención para navegación (rail, ítems de panel, grupos). Lo visible es `aria-hidden` y el texto
 * accesible va aparte, así el nombre del ítem que lo contiene queda "Trámites 3 trámites vencidos".
 */
export const KapiuaraNavBadge = ({
  value,
  tone = "primary",
  label,
  placement = "inline",
  max,
  showZero,
  announce = true,
  className
}: KapiuaraNavBadgeProps) => {
  const view = navBadgeView(value, { max, showZero });
  if (view === null) return null;
  const a11y = announce ? navBadgeA11yText(value, label, { showZero }) : null;
  const dot = view.kind === "dot";
  return (
    <>
      <span
        className={joinClasses(
          badgeClasses({
            variant: tone,
            tone: placement === "corner" || dot ? "solid" : "subtle",
            size: "sm"
          }),
          "kapiuara-navbadge",
          `kapiuara-navbadge--${placement}`,
          dot && "kapiuara-navbadge--dot",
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
          <span className="kapiuara-navbadge__sr">{a11y}</span>{" "}
        </>
      )}
    </>
  );
};
