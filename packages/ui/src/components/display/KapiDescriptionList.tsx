import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import "./display.css";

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
  /** `true`: etiqueta a la izquierda y valor a la derecha, en la misma línea. */
  inline?: boolean | undefined;
};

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
  className,
  style,
  ...rest
}: KapiDescriptionListProps) {
  const cols = Math.max(1, Math.floor(columns));
  return (
    <dl
      {...rest}
      className={descriptionListClasses({ inline, className })}
      style={{ ...style, "--kapi-dl-cols": cols } as CSSProperties}
    >
      {items.map((it, i) => (
        <div key={i} className="kapi-dl__item">
          <dt className="kapi-dl__label">{it.label}</dt>
          <dd className="kapi-dl__value">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
