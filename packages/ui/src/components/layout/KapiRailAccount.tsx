import { useContext, type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import { initialsFrom } from "../display/avatarLogic";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import { DEFAULT_RAIL_LABELS, type KapiRailLabels } from "./KapiRail";
import type { KapiAccountMenuUser } from "./KapiAccountMenu";
import { RailVariantContext } from "./railContext";
import "./KapiRail.css";

/** Atributos nativos (`onClick`, `aria-controls`, `id`, `data-*`…) van al `<button>`. */
export type KapiRailAccountProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "type" | "aria-expanded" | "aria-haspopup"
> & {
  /** Usuario de la sesión: de `name` salen las iniciales del avatar (`initials` las pisa). */
  user: Pick<KapiAccountMenuUser, "name" | "initials">;
  /** Texto bajo el avatar. Gana sobre `labels.account` ("Cuenta"). En un rail `compact` va al tooltip. */
  label?: string | undefined;
  /** Contenido propio del círculo (p. ej. una foto) en lugar de las iniciales. */
  avatar?: ReactNode;
  /** El menú de cuenta que abre está abierto: se anuncia con `aria-expanded`. @default false */
  open?: boolean | undefined;
  /** Textos fijos; usa la clave `rail` (`account`). */
  labels?: KapiLabelsOverride<Pick<KapiRailLabels, "account">> | undefined;
  /** Ref al `<button>` (sirve de `triggerRef` de `KapiAccountMenu`). */
  ref?: Ref<HTMLButtonElement> | undefined;
};

/**
 * Disparador de la cuenta en el `footer` de `KapiRail`: avatar con iniciales + «Cuenta», con el estilo de
 * los ítems del rail. Solo dibuja el botón: el menú lo pone la app (normalmente `KapiAccountMenu` con
 * `open`/`onClose`, al lado en el mismo `footer`). En un rail `compact` el texto pasa a `aria-label` y a un
 * tooltip, como los demás ítems.
 */
export const KapiRailAccount = ({
  user,
  label: labelProp,
  avatar,
  open = false,
  labels,
  className,
  ref,
  ...rest
}: KapiRailAccountProps) => {
  const tx = useLabels("rail", DEFAULT_RAIL_LABELS, labels);
  const compact = useContext(RailVariantContext) === "compact";
  const label = labelProp ?? tx.account;
  const button = (
    <button
      {...rest}
      ref={ref}
      type="button"
      className={joinClasses("kapi-rail__item kapi-rail__item--account", className)}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-label={compact ? (rest["aria-label"] ?? label) : rest["aria-label"]}
    >
      <span className="kapi-rail__avatar" aria-hidden="true">
        {avatar ?? user.initials ?? initialsFrom(user.name)}
      </span>
      {!compact && <span className="kapi-rail__label">{label}</span>}
    </button>
  );
  return compact ? <KapiTooltip label={label}>{button}</KapiTooltip> : button;
};
