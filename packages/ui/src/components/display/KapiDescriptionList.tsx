import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import "./KapiDescriptionList.css";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { DESCRIPTION_LIST_SLOTS } from "./descriptionListSlots";

/** Partes de `KapiDescriptionList` que acepta `classNames` (`root`, `item`, `label`, `value`). */
export type KapiDescriptionListClassNames = KapiClassNames<"descriptionList">;

export type KapiDescriptionItem = {
  label: ReactNode;
  value: ReactNode;
};

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<dl>`. */
export type KapiDescriptionListProps = Omit<HTMLAttributes<HTMLDListElement>, "children"> & {
  /** Ref al `<dl>` raíz. */
  ref?: Ref<HTMLDListElement> | undefined;
  /** Pares etiqueta/valor; cada uno es un `<dt>`/`<dd>`. */
  items: readonly KapiDescriptionItem[];
  /** Cantidad de columnas (default 1). */
  columns?: number | undefined;
  /**
   * `true`: etiqueta y valor en la misma fila. Angosta (un panel), la etiqueta al inicio y el valor al
   * final; desde 32rem de ancho, una columna de etiquetas y el valor pegado a ella. El ancho de esa
   * columna se cambia con `--kapi-dl-label-w` (default `minmax(8rem, 30%)`).
   */
  inline?: boolean | undefined;
  /**
   * Los datos están en camino: las etiquetas quedan y cada valor se ve en gris, con el alto de un renglón.
   * @default false
   */
  loading?: boolean | undefined;
  /** Clases por parte (`root`, `item`, `label`, `value`). Se suman a las propias. */
  classNames?: KapiDescriptionListClassNames | undefined;
};

/** Anchos de los valores mientras cargan: distintos, para que no parezcan una tabla vacía. */
const VALUE_WIDTHS = ["9ch", "14ch", "11ch"];

/** Clases de la lista. Pura y exportada. */
export const descriptionListClasses = ({
  inline = false,
  className = ""
}: Pick<KapiDescriptionListProps, "inline" | "className"> = {}): string =>
  ["kapi-dl", inline && "kapi-dl--inline", className].filter(Boolean).join(" ");

/** Lista de pares etiqueta/valor (`<dl>`), en una o varias columnas. */
export function KapiDescriptionList({
  items,
  columns = 1,
  inline = false,
  loading = false,
  className,
  classNames,
  style,
  ...rest
}: KapiDescriptionListProps) {
  const cols = Math.max(1, Math.floor(columns));
  return (
    <dl
      aria-busy={loading || undefined}
      {...rest}
      {...slot(DESCRIPTION_LIST_SLOTS, "root", classNames, descriptionListClasses({ inline, className }))}
      style={{ ...style, "--kapi-dl-cols": cols } as CSSProperties}
    >
      {items.map((it, i) => (
        <div key={i} {...slot(DESCRIPTION_LIST_SLOTS, "item", classNames)}>
          <dt {...slot(DESCRIPTION_LIST_SLOTS, "label", classNames)}>{it.label}</dt>
          <dd {...slot(DESCRIPTION_LIST_SLOTS, "value", classNames)}>
            {loading ? (
              <KapiSkeleton inline width={VALUE_WIDTHS[i % VALUE_WIDTHS.length]} height="0.8em" radius={6} />
            ) : (
              it.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
