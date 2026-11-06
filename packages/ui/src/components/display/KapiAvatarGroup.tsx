import type { CSSProperties, HTMLAttributes, Ref } from "react";
import { KapiAvatar, type KapiAvatarSize, type KapiAvatarTone } from "./KapiAvatar";
import { avatarOverlapPx, overflowLabel, splitAvatarGroup } from "./avatarGroupLogic";
import "./display.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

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

export type KapiAvatarGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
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
};

const SIZE_PX = { sm: 28, md: 36, lg: 48 } as const;

/** Overlapping avatars capped at `max`, with a trailing "+N" tile. Each avatar keeps its name as tooltip. */
export function KapiAvatarGroup({
  items,
  max = 4,
  size = "md",
  labels,
  className,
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
      className={["kapi-avatargroup", className].filter(Boolean).join(" ")}
      style={groupStyle}
      role="group"
      {...rest}
    >
      {visible.map((item, i) => (
        <KapiAvatar
          key={`${item.name ?? item.initials ?? ""}-${i}`}
          className="kapi-avatargroup__item"
          title={item.name}
          size={size}
          {...item}
        />
      ))}
      {overflow > 0 && (
        <KapiAvatar
          className="kapi-avatargroup__item kapi-avatargroup__more"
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
