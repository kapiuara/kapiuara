import type { HTMLAttributes, ReactNode, Ref } from "react";
import type { KapiTone } from "../tone";
import { STATUS_TONE_ICONS } from "../toneIcons";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CALLOUT_SLOTS } from "./calloutSlots";
import "./KapiCallout.css";

/** Tonos de `KapiCallout` (subconjunto de `KapiTone`). */
export type KapiCalloutTone = Extract<KapiTone, "info" | "success" | "warning" | "danger">;

/** Partes de `KapiCallout` que acepta `classNames` (`root`, `icon`, `body`, `title`, `content`). */
export type KapiCalloutClassNames = KapiClassNames<"callout">;

/**
 * Prefijo que oye el lector de pantalla antes del contenido, uno por tono. Es lo que el color y el
 * ícono dicen a la vista: sin él, una advertencia y una nota suenan igual.
 */
export type KapiCalloutLabels = Record<KapiCalloutTone, string>;

export const DEFAULT_CALLOUT_LABELS: KapiCalloutLabels = {
  info: "Nota",
  success: "Consejo",
  warning: "Atención",
  danger: "Peligro"
};

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<div>` raíz. */
export type KapiCalloutProps = Omit<HTMLAttributes<HTMLDivElement>, "title" | "role" | "children"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Rol semántico: color del borde, fondo, ícono y prefijo para lectores de pantalla.
   * @default "info"
   */
  tone?: KapiCalloutTone | undefined;
  /** Título en negrita sobre el contenido. */
  title?: ReactNode;
  /** Contenido de la nota: texto, párrafos, listas, código, enlaces. */
  children?: ReactNode;
  /**
   * Ícono a la izquierda. Sin la prop, el del tono (el mismo que `KapiAlert`); `false` lo oculta y
   * un nodo propio lo reemplaza (decorativo: se marca `aria-hidden`).
   */
  icon?: ReactNode | false | undefined;
  /** Prefijos por tono que oye el lector de pantalla («Nota», «Atención»…). */
  labels?: KapiLabelsOverride<KapiCalloutLabels> | undefined;
  /** Clases por parte (`root`, `icon`, `body`, `title`, `content`). Se suman a las propias. */
  classNames?: KapiCalloutClassNames | undefined;
};

/**
 * Nota destacada de un documento (wiki, guía, reglamento): borde de acento y fondo suave del tono.
 *
 * **No es un `KapiAlert`.** El aviso es estado de la aplicación y se anuncia (`alert`/`status`); la
 * nota es contenido estático del documento, así que va como `role="note"` y no interrumpe al lector
 * de pantalla. No es `<aside>` a propósito: dentro de `<main>` un `<aside>` es un landmark
 * `complementary`, y diez notas en una página serían diez landmarks en el menú de regiones.
 */
export function KapiCallout({
  tone = "info",
  title,
  children,
  icon,
  labels,
  classNames,
  className,
  ...rest
}: KapiCalloutProps) {
  const tx = useLabels("callout", DEFAULT_CALLOUT_LABELS, labels);
  const Icon = STATUS_TONE_ICONS[tone];
  return (
    <div
      {...rest}
      {...slot(CALLOUT_SLOTS, "root", classNames, `kapi-callout--${tone}`, className)}
      role="note"
    >
      {icon === undefined ? (
        <span {...slot(CALLOUT_SLOTS, "icon", classNames)}>
          <Icon size={18} strokeWidth={2} aria-hidden="true" />
        </span>
      ) : icon === false || icon === null ? null : (
        <span {...slot(CALLOUT_SLOTS, "icon", classNames)} aria-hidden="true">
          {icon}
        </span>
      )}
      <div {...slot(CALLOUT_SLOTS, "body", classNames)}>
        <span className="kapi-sr-only">{`${tx[tone]}: `}</span>
        {title !== undefined && title !== null && title !== false && (
          <div {...slot(CALLOUT_SLOTS, "title", classNames)}>{title}</div>
        )}
        {children !== undefined && children !== null && (
          <div {...slot(CALLOUT_SLOTS, "content", classNames)}>{children}</div>
        )}
      </div>
    </div>
  );
}
