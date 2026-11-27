import type { HTMLAttributes, Ref } from "react";
import { KapiButton } from "../inputs/KapiButton";
import { unsavedCountLabel } from "./unsavedBarLogic";
import "./KapiUnsavedBar.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { UNSAVED_BAR_SLOTS } from "./unsavedBarSlots";

/** Partes de `KapiUnsavedBar` que acepta `classNames` (`root`, `label`, `dot`, `actions`). */
export type KapiUnsavedBarClassNames = KapiClassNames<"unsavedBar">;

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región; `role` y `aria-label` son propios. */
export type KapiUnsavedBarProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role" | "aria-label"> & {
  /** Ref al `<div>` raíz de la barra. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `label`, `dot`, `actions`). Se suman a las propias. */
  classNames?: KapiUnsavedBarClassNames | undefined;
  /** Cantidad de cambios; sin valor muestra "Cambios sin guardar". */
  count?: number | undefined;
  /** Click en "Descartar". */
  onDiscard: () => void;
  /** Click en "Guardar". */
  onSave: () => void;
  /** Guardando: deshabilita ambos botones y marca Guardar como ocupado. */
  saving?: boolean | undefined;
  /** Gana sobre `labels.discard` ("Descartar"). */
  discardLabel?: string | undefined;
  /** Gana sobre `labels.save` ("Guardar"). */
  saveLabel?: string | undefined;
  /** Texto del conteo. Default `unsavedCountLabel` ("Cambios sin guardar" / "N cambios sin guardar"). */
  countLabel?: ((count?: number) => string) | undefined;
  /** Textos fijos (nombre de la región, botones y "Guardando…"). */
  labels?: KapiLabelsOverride<KapiUnsavedBarLabels> | undefined;
};

export type KapiUnsavedBarLabels = {
  region: string;
  saving: string;
  discard: string;
  save: string;
  /** Conteo sin número. Lo pisa `countLabel`. */
  changes: string;
  /** Conteo con un cambio; `{n}` = cantidad. */
  changesOne: string;
  /** Conteo con 0 o varios cambios; `{n}` = cantidad. */
  changesMany: string;
};

export const DEFAULT_UNSAVED_BAR_LABELS: KapiUnsavedBarLabels = {
  region: "Cambios sin guardar",
  saving: "Guardando…",
  discard: "Descartar",
  save: "Guardar",
  changes: "Cambios sin guardar",
  changesOne: "{n} cambio sin guardar",
  changesMany: "{n} cambios sin guardar"
};

/**
 * Barra sticky de "cambios sin guardar": a la izquierda el conteo, a la derecha
 * Descartar (ghost) y Guardar (primary). Renderizala sólo mientras haya cambios.
 * Combinala con `useUnsavedGuard` para proteger la navegación.
 */
export const KapiUnsavedBar = ({
  count,
  onDiscard,
  onSave,
  saving = false,
  discardLabel,
  saveLabel,
  classNames,
  className,
  countLabel,
  labels,
  ...rest
}: KapiUnsavedBarProps) => {
  const tx = useLabels("unsavedBar", DEFAULT_UNSAVED_BAR_LABELS, labels);
  return (
    <div
      {...rest}
      {...slot(UNSAVED_BAR_SLOTS, "root", classNames, className)}
      role="region"
      aria-label={tx.region}
    >
      <span {...slot(UNSAVED_BAR_SLOTS, "label", classNames)} role="status">
        <span {...slot(UNSAVED_BAR_SLOTS, "dot", classNames)} aria-hidden="true" />
        {countLabel ? countLabel(count) : unsavedCountLabel(count, tx)}
      </span>
      <div {...slot(UNSAVED_BAR_SLOTS, "actions", classNames)}>
        <KapiButton size="sm" variant="ghost" onClick={onDiscard} disabled={saving}>
          {discardLabel ?? tx.discard}
        </KapiButton>
        <KapiButton
          size="sm"
          tone="primary"
          onClick={onSave}
          disabled={saving}
          aria-busy={saving || undefined}
        >
          {saving ? tx.saving : (saveLabel ?? tx.save)}
        </KapiButton>
      </div>
    </div>
  );
};
