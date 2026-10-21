import type { CSSProperties, HTMLAttributes } from "react";
import { CapyAvatar, type CapyAvatarColor, type CapyAvatarSize } from "./CapyAvatar";
import { avatarOverlapPx, overflowLabel, splitAvatarGroup } from "./avatarGroupLogic";
import "./display.css";

export type CapyAvatarGroupItem = {
  name?: string;
  initials?: string;
  src?: string;
  color?: CapyAvatarColor;
};

export type CapyAvatarGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Personas a mostrar, en orden; las que pasan de `max` se resumen en "+N". */
  items: readonly CapyAvatarGroupItem[];
  /** Max avatars before the trailing "+N" tile. Default 4. */
  max?: number;
  /** Same scale as CapyAvatar: `sm` 28 · `md` 36 · `lg` 48, or px. */
  size?: CapyAvatarSize;
};

const SIZE_PX = { sm: 28, md: 36, lg: 48 } as const;

/** Overlapping avatars capped at `max`, with a trailing "+N" tile. Each avatar keeps its name as tooltip. */
export function CapyAvatarGroup({
  items,
  max = 4,
  size = "md",
  className,
  style,
  ...rest
}: CapyAvatarGroupProps) {
  const { visible, overflow } = splitAvatarGroup(items, max);
  const px = typeof size === "number" ? size : SIZE_PX[size];
  const groupStyle: CSSProperties = {
    ["--capy-avatargroup-overlap" as string]: `${avatarOverlapPx(px)}px`,
    ...style
  };
  const hiddenNames = items
    .slice(visible.length)
    .map((i) => i.name)
    .filter(Boolean)
    .join(", ");
  return (
    <div
      className={["capy-avatargroup", className].filter(Boolean).join(" ")}
      style={groupStyle}
      role="group"
      {...rest}
    >
      {visible.map((item, i) => (
        <CapyAvatar
          key={`${item.name ?? item.initials ?? ""}-${i}`}
          className="capy-avatargroup__item"
          title={item.name}
          size={size}
          {...item}
        />
      ))}
      {overflow > 0 && (
        <CapyAvatar
          className="capy-avatargroup__item capy-avatargroup__more"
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
