import type { CSSProperties, HTMLAttributes, Ref } from "react";
import { KapiAvatar, type KapiAvatarSize, type KapiAvatarTone } from "./KapiAvatar";
import { avatarOverlapPx, overflowLabel, splitAvatarGroup } from "./avatarGroupLogic";
import "./display.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { AVATAR_GROUP_SLOTS } from "./avatarGroupSlots";

/** Partes de `KapiAvatarGroup` que acepta `classNames` (`root`, `item`, `more`). */
export type KapiAvatarGroupClassNames = KapiClassNames<"avatarGroup">;

/** Textos de `KapiAvatarGroup`; se pisan con `labels` o el `KapiLocaleProvider`. */
export type KapiAvatarGroupLabels = {
  /** Nombre accesible del "+N"; `{n}` = personas que no se muestran. */
  overflow: string;
};

export const DEFAULT_AVATAR_GROUP_LABELS: KapiAvatarGroupLabels = {
  overflow: "{n} más"
};

export type KapiAvatarGroupItem = {
  /** Nombre completo: iniciales, color automático y tooltip. */
  name?: string | undefined;
  /** Pisa las iniciales calculadas. */
  initials?: string | undefined;
  /** URL de imagen. */
  src?: string | undefined;
  /** Color por rol (`auto` según el nombre). */
  tone?: KapiAvatarTone | undefined;
  /** Nombre anterior de `tone`, deprecado. @deprecated Usar `tone` (mismos valores). */
  color?: KapiAvatarTone | undefined;
};

/**
 * `role` se omite porque el componente lo fija: la raíz es siempre `role="group"`. Antes el
 * `{...rest}` iba ÚLTIMO y un `role` del consumidor ganaba; ahora va primero —como pide la
 * convención de passthrough, para que rol, ARIA y handlers propios no se pisen— así que un
 * `role` pasado se descartaría EN SILENCIO. Omitirlo lo convierte en un error de compilación,
 * que es lo que ya hace `KapiAlert` con el suyo.
 */
export type KapiAvatarGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Ref al `<div>` raíz del grupo. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Personas a mostrar, en orden; las que pasan de `max` se resumen en "+N". */
  items: readonly KapiAvatarGroupItem[];
  /** Max avatars before the trailing "+N" tile. Default 4. */
  max?: number | undefined;
  /** Same scale as KapiAvatar: `sm` 28 · `md` 36 · `lg` 48, or px. */
  size?: KapiAvatarSize | undefined;
  /** Textos propios; pisan los del `KapiLocaleProvider` y los defaults. */
  labels?: KapiLabelsOverride<KapiAvatarGroupLabels> | undefined;
  /** Clases por parte (`root`, `item`, `more`). Se suman a las propias. */
  classNames?: KapiAvatarGroupClassNames | undefined;
};

const SIZE_PX = { sm: 28, md: 36, lg: 48 } as const;

/** Overlapping avatars capped at `max`, with a trailing "+N" tile. Each avatar keeps its name as tooltip. */
export function KapiAvatarGroup({
  items,
  max = 4,
  size = "md",
  labels,
  className,
  classNames,
  style,
  ...rest
}: KapiAvatarGroupProps) {
  const tx = useLabels("avatarGroup", DEFAULT_AVATAR_GROUP_LABELS, labels);
  const { visible, overflow } = splitAvatarGroup(items, max);
  const px = typeof size === "number" ? size : SIZE_PX[size];
  const groupStyle: CSSProperties = {
    ["--kapi-avatargroup-overlap" as string]: `${avatarOverlapPx(px)}px`,
    ...style
  };
  const hiddenNames = items
    .slice(visible.length)
    .map((i) => i.name)
    .filter(Boolean)
    .join(", ");
  return (
    <div
      {...rest}
      {...slot(AVATAR_GROUP_SLOTS, "root", classNames, className)}
      style={groupStyle}
      role="group"
    >
      {visible.map((item, i) => (
        <KapiAvatar
          key={`${item.name ?? item.initials ?? ""}-${i}`}
          {...slot(AVATAR_GROUP_SLOTS, "item", classNames)}
          title={item.name}
          size={size}
          {...item}
        />
      ))}
      {overflow > 0 && (
        <KapiAvatar
          /*
           * El "+N" es un ítem Y es el "more": lleva las dos clases. La de `item` se toma de la
           * TABLA y no se escribe literal, porque `slotCoverage.test.ts` rechaza que un `.tsx`
           * escriba a mano la clase de una parte declarada —quedaría sin `data-slot` ni
           * `classNames`—. Se suma también el `classNames.item` del consumidor, para que quien
           * pinte los ítems alcance también a éste.
           */
          {...slot(
            AVATAR_GROUP_SLOTS,
            "more",
            classNames,
            AVATAR_GROUP_SLOTS.parts.item,
            // Vestigial y a propósito: no la estiliza nada, pero se sigue emitiendo por si alguna
            // app la apunta desde afuera. Como la parte declara `null`, escribirla acá no choca
            // con la regla de no escribir a mano la clase de una parte declarada.
            "kapi-avatargroup__more",
            classNames?.item
          )}
          tone="neutral"
          size={size}
          initials={overflowLabel(overflow)}
          title={hiddenNames || undefined}
          aria-label={tx.overflow.replace("{n}", String(overflow))}
        />
      )}
    </div>
  );
}
