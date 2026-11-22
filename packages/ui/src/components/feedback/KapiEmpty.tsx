import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { EMPTY_SLOTS } from "./emptySlots";
import "./feedback.css";

/** Partes de `KapiEmpty` que acepta `classNames` (`root`, `icon`, `title`, `description`, `action`). */
export type KapiEmptyClassNames = KapiClassNames<"empty">;

export type KapiEmptyProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** Ref al `<div>` raíz del estado vacío. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Ícono o ilustración (se muestra en un círculo suave). */
  icon?: ReactNode;
  /** Título del estado vacío. */
  title: ReactNode;
  /** Texto secundario bajo el título (qué pasó o qué hacer). */
  description?: ReactNode;
  /** Acción principal (típicamente un `KapiButton`). */
  action?: ReactNode;
  /** Clases por parte (`root`, `icon`, `title`, `description`, `action`). Se suman a las propias. */
  classNames?: KapiEmptyClassNames | undefined;
};

/** Estado vacío: ícono, título, descripción y acción opcionales, centrados. */
export function KapiEmpty({
  icon,
  title,
  description,
  action,
  className,
  classNames,
  ...rest
}: KapiEmptyProps) {
  return (
    <div {...rest} {...slot(EMPTY_SLOTS, "root", classNames, className)}>
      {icon != null && (
        <div {...slot(EMPTY_SLOTS, "icon", classNames)} aria-hidden>
          {icon}
        </div>
      )}
      <div {...slot(EMPTY_SLOTS, "title", classNames)}>{title}</div>
      {description != null && <div {...slot(EMPTY_SLOTS, "description", classNames)}>{description}</div>}
      {action != null && <div {...slot(EMPTY_SLOTS, "action", classNames)}>{action}</div>}
    </div>
  );
}
