import type { CSSProperties, HTMLAttributes } from "react";
import { KapiuaraAvatar, type KapiuaraAvatarColor, type KapiuaraAvatarSize } from "./KapiuaraAvatar";
import { avatarOverlapPx, overflowLabel, splitAvatarGroup } from "./avatarGroupLogic";
import "./display.css";

export type KapiuaraAvatarGroupItem = {
  name?: string;
  initials?: string;
  src?: string;
  color?: KapiuaraAvatarColor;
};

export type KapiuaraAvatarGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Personas a mostrar, en orden; las que pasan de `max` se resumen en "+N". */
  items: readonly KapiuaraAvatarGroupItem[];
  /** Max avatars before the trailing "+N" tile. Default 4. */
  max?: number;
  /** Same scale as KapiuaraAvatar: `sm` 28 · `md` 36 · `lg` 48, or px. */
  size?: KapiuaraAvatarSize;
};

const SIZE_PX = { sm: 28, md: 36, lg: 48 } as const;

/** Overlapping avatars capped at `max`, with a trailing "+N" tile. Each avatar keeps its name as tooltip. */
export function KapiuaraAvatarGroup({
  items,
  max = 4,
  size = "md",
  className,
  style,
  ...rest
}: KapiuaraAvatarGroupProps) {
  const { visible, overflow } = splitAvatarGroup(items, max);
  const px = typeof size === "number" ? size : SIZE_PX[size];
  const groupStyle: CSSProperties = {
    ["--kapiuara-avatargroup-overlap" as string]: `${avatarOverlapPx(px)}px`,
    ...style
  };
  const hiddenNames = items
    .slice(visible.length)
    .map((i) => i.name)
    .filter(Boolean)
    .join(", ");
  return (
    <div
      className={["kapiuara-avatargroup", className].filter(Boolean).join(" ")}
      style={groupStyle}
      role="group"
      {...rest}
    >
      {visible.map((item, i) => (
        <KapiuaraAvatar
          key={`${item.name ?? item.initials ?? ""}-${i}`}
          className="kapiuara-avatargroup__item"
          title={item.name}
          size={size}
          {...item}
        />
      ))}
      {overflow > 0 && (
        <KapiuaraAvatar
          className="kapiuara-avatargroup__item kapiuara-avatargroup__more"
          color="neutral"
          size={size}
          initials={overflowLabel(overflow)}
          title={hiddenNames || undefined}
          aria-label={`${overflow} más`}
        />
      )}
    </div>
  );
}
