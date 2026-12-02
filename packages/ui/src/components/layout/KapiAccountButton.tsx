import { useId, useRef, type ButtonHTMLAttributes, type MouseEvent, type Ref } from "react";
import { ChevronDown } from "lucide-react";
import { useControllableState } from "../../hooks/useControllableState";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { KapiAvatar } from "../display/KapiAvatar";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { slot } from "../slotsLogic";
import { accountTriggerParts } from "./accountButtonLogic";
import { ACCOUNT_BUTTON_SLOTS } from "./accountButtonSlots";
import { compactMode, type KapiCompact } from "./appBarLogic";
import { KapiAccountMenu, type KapiAccountMenuProps, type KapiAccountMenuUser } from "./KapiAccountMenu";
import "./KapiAccountButton.css";

/** Partes de `KapiAccountButton` que acepta `classNames`: `root`, `avatar`, `name` y `chevron`. */
export type KapiAccountButtonClassNames = {
  [P in keyof typeof ACCOUNT_BUTTON_SLOTS.parts]?: string | undefined;
};

export type KapiAccountButtonLabels = {
  /** Nombre accesible del botón; `{name}` = nombre del usuario. */
  trigger: string;
};

export const DEFAULT_ACCOUNT_BUTTON_LABELS: KapiAccountButtonLabels = {
  trigger: "Cuenta de {name}"
};

/**
 * Lo que se le pasa al `KapiAccountMenu` que abre el botón: acciones, ítems propios, fijos que se
 * esconden, textos y clases. `open`, `onClose`, `user`, `triggerRef` y `placement` los pone el botón.
 */
export type KapiAccountButtonMenuProps = Omit<
  KapiAccountMenuProps,
  "open" | "onClose" | "user" | "triggerRef" | "placement" | "ref"
>;

type OwnKeys = "children" | "type";

/** Los atributos nativos (`className`, `style`, `id`, `onClick`, `aria-label`…) van al botón. */
export type KapiAccountButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, OwnKeys> & {
  /** Usuario: el nombre va en el botón y el avatar; nombre, email y rol, en la cabecera del menú. */
  user: KapiAccountMenuUser;
  /** Foto del avatar; sin ella, las iniciales. */
  avatarSrc?: string | undefined;
  /** Menú abierto (controlado). */
  open?: boolean | undefined;
  /** Menú abierto al montar (no controlado). */
  defaultOpen?: boolean | undefined;
  /** Cambio de apertura (el botón, Escape, clic afuera o elegir una acción). */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Props del `KapiAccountMenu` que abre: `onLogout`, `items`, `hideBuiltins`, `labels`… */
  menu?: KapiAccountButtonMenuProps | undefined;
  /**
   * Cuándo queda en el avatar solo (sin nombre ni chevron): `"auto"` en el celular (≤ 768px),
   * `true` siempre, `false` nunca. El nombre accesible no cambia.
   * @default "auto"
   */
  compact?: KapiCompact | undefined;
  /** Textos del botón (el nombre accesible). */
  labels?: KapiLabelsOverride<KapiAccountButtonLabels> | undefined;
  /** Clases por parte: `classNames={{ name: "mi-nombre" }}`. Se suman a las propias. */
  classNames?: KapiAccountButtonClassNames | undefined;
  /** Ref al botón. */
  ref?: Ref<HTMLButtonElement> | undefined;
};

/**
 * Disparador de cuenta para una barra superior: avatar, nombre y chevron en una píldora que abre
 * `KapiAccountMenu` anclado a ella (fuera del riel). En el celular queda en el avatar solo. Patrón
 * WAI-ARIA menu button: `aria-haspopup="menu"`, `aria-expanded` y `aria-controls` al menú abierto;
 * Escape o elegir una acción cierran y devuelven el foco al botón.
 */
export function KapiAccountButton({
  user,
  avatarSrc,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  menu,
  compact,
  labels,
  className,
  classNames,
  onClick,
  ref,
  "aria-label": ariaLabel,
  ...rest
}: KapiAccountButtonProps) {
  const tx = useLabels("accountButton", DEFAULT_ACCOUNT_BUTTON_LABELS, labels);
  const nameParts = accountTriggerParts(tx.trigger);
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const refs = useMergedRefs(triggerRef, ref);

  const onTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    setOpen(!open);
  };

  return (
    <>
      <button
        {...rest}
        ref={refs}
        type="button"
        {...slot(ACCOUNT_BUTTON_SLOTS, "root", classNames, className)}
        data-compact={compactMode(compact)}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={onTriggerClick}
      >
        <KapiAvatar
          {...slot(ACCOUNT_BUTTON_SLOTS, "avatar", classNames)}
          name={user.name}
          initials={user.initials}
          src={avatarSrc}
          size="sm"
          aria-hidden="true"
        />
        {/* The accessible name comes from the content, so it always contains the visible name
            (WCAG 2.5.3). The template's text around `{name}` is for screen readers only; the
            spaces stay outside the hidden spans, where the name computation keeps them. */}
        {nameParts.before.trim() !== "" && <span className="kapi-sr-only">{nameParts.before.trim()}</span>}
        {/\s$/.test(nameParts.before) ? " " : null}
        <span {...slot(ACCOUNT_BUTTON_SLOTS, "name", classNames)}>{user.name}</span>
        {/^\s/.test(nameParts.after) ? " " : null}
        {nameParts.after.trim() !== "" && <span className="kapi-sr-only">{nameParts.after.trim()}</span>}
        <ChevronDown
          {...slot(ACCOUNT_BUTTON_SLOTS, "chevron", classNames)}
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </button>
      <KapiAccountMenu
        {...menu}
        id={menuId}
        open={open}
        onClose={() => setOpen(false)}
        user={user}
        triggerRef={triggerRef}
        placement="trigger"
      />
    </>
  );
}
