import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useToneLookResolver } from "../../hooks/useToneFamilies";
import { KapiAnchor } from "./KapiAnchor";
import type { KapiRender } from "../renderSlot";
import {
  isTimelineTone,
  needsToneResolver,
  showConnector,
  timelineDotClass,
  type KapiTimelineToneName
} from "./timelineLogic";
import "./KapiTimeline.css";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { TIMELINE_SLOTS } from "./timelineSlots";

/** Partes de `KapiTimeline` que acepta `classNames` (`root`, `item`, `rail`, `dot`, `body`, `text`, `date`). */
export type KapiTimelineClassNames = KapiClassNames<"timeline">;

export type KapiTimelineItem = {
  /**
   * Identidad del ítem, única en la lista. Pasala si la lista puede cambiar por arriba o por el medio: sin
   * ella se usa el lugar, y un ítem nuevo arriba vuelve a crear los demás (pierden el foco y lo escrito).
   */
  id?: string | undefined;
  /** Qué pasó. */
  text: ReactNode;
  /** Cuándo pasó; se dibuja apagado debajo del texto. */
  date?: ReactNode;
  /** Color del punto: un tono de la línea de tiempo o una familia propia de la app. @default "primary" */
  tone?: KapiTimelineToneName | undefined;
  /**
   * Convierte el texto en un link al destino. La **fecha queda afuera** a propósito: es contexto,
   * no destino, y adentro haría que el lector anuncie «texto fecha, enlace».
   */
  href?: string | undefined;
  /** Abre el link en una pestaña nueva, con el aviso compartido del locale. Sólo con `href`. */
  newTab?: boolean | undefined;
  /** Dibuja otro elemento con el aspecto del link (el `<Link>` de tu router). Sólo con `href`. */
  render?: KapiRender | undefined;
  /** Ícono adentro del punto. Decorativo: el riel entero es `aria-hidden`, así que el significado va en el texto. */
  icon?: ReactNode;
  /** Reemplaza el punto entero por un nodo propio. Gana sobre `icon` y sobre `tone`. */
  marker?: ReactNode;
};

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<ol>`. */
export type KapiTimelineProps = Omit<HTMLAttributes<HTMLOListElement>, "children"> & {
  /** Ref al `<ol>` raíz. */
  ref?: Ref<HTMLOListElement> | undefined;
  /** Eventos en orden de aparición; cada uno con texto, fecha y tono opcionales. */
  items: readonly KapiTimelineItem[];
  /** Clases por parte (`root`, `item`, `rail`, `dot`, `body`, `text`, `date`). Se suman a las propias. */
  classNames?: KapiTimelineClassNames | undefined;
};

/** Línea de tiempo vertical (historial). El último ítem no dibuja conector. */
export function KapiTimeline({ items, className, classNames, ...rest }: KapiTimelineProps) {
  /* El tono es POR ÍTEM, así que `useToneLook` —que es un hook— no sirve: no se puede llamar
     dentro del `map`. El resolver se pide una vez acá arriba y se usa por punto. */
  const resolveTone = useToneLookResolver<KapiTimelineToneName>("KapiTimeline");
  return (
    <ol {...rest} {...slot(TIMELINE_SLOTS, "root", classNames, className)}>
      {items.map((it, i) => {
        const look = needsToneResolver(it.tone) ? resolveTone(it.tone) : undefined;
        return (
          <li key={it.id ?? i} {...slot(TIMELINE_SLOTS, "item", classNames)}>
            <div {...slot(TIMELINE_SLOTS, "rail", classNames)} aria-hidden>
              {it.marker ?? (
                <span
                  {...slot(
                    TIMELINE_SLOTS,
                    "dot",
                    classNames,
                    timelineDotClass(isTimelineTone(it.tone) ? it.tone : undefined, look?.style !== undefined)
                  )}
                  style={look?.style}
                >
                  {it.icon}
                </span>
              )}
              {showConnector(i, items.length) && <span className="kapi-tl-line" />}
            </div>
            <div {...slot(TIMELINE_SLOTS, "body", classNames)}>
              <div {...slot(TIMELINE_SLOTS, "text", classNames, "kapi-strong")}>
                {it.href === undefined ? (
                  it.text
                ) : (
                  <KapiAnchor
                    href={it.href}
                    {...(it.newTab ? { newTab: true } : {})}
                    {...(it.render ? { render: it.render } : {})}
                  >
                    {it.text}
                  </KapiAnchor>
                )}
              </div>
              {it.date != null && (
                <div {...slot(TIMELINE_SLOTS, "date", classNames, "kapi-muted")}>{it.date}</div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
