import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import "./display.css";

export type CapyDescriptionItem = {
  label: ReactNode;
  value: ReactNode;
};

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<dl>`. */
export type CapyDescriptionListProps = Omit<HTMLAttributes<HTMLDListElement>, "children"> & {
  /** Pares etiqueta/valor; cada uno es un `<dt>`/`<dd>`. */
  items: CapyDescriptionItem[];
  /** Cantidad de columnas (default 1). */
  columns?: number;
  /** `true`: etiqueta a la izquierda y valor a la derecha, en la misma línea. */
  inline?: boolean;
};

/** Clases de la lista. Pura y exportada. */
export const descriptionListClasses = ({
  inline = false,
  className = ""
}: Pick<CapyDescriptionListProps, "inline" | "className"> = {}): string =>
  ["capy-dl", inline && "capy-dl--inline", className].filter(Boolean).join(" ");

/** Lista de pares etiqueta/valor (`<dl>`), en una o varias columnas. */
export function CapyDescriptionList({
  items,
  columns = 1,
  inline = false,
  className,
  style,
  ...rest
}: CapyDescriptionListProps) {
  const cols = Math.max(1, Math.floor(columns));
  return (
    <dl
      {...rest}
      className={descriptionListClasses({ inline, className })}
      style={{ ...style, "--capy-dl-cols": cols } as CSSProperties}
    >
      {items.map((it, i) => (
        <div key={i} className="capy-dl__item">
          <dt className="capy-dl__label">{it.label}</dt>
          <dd className="capy-dl__value">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
