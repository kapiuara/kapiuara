import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { useToneLookResolver } from "../../hooks/useToneFamilies";
import {
  isTimelineTone,
  needsToneResolver,
  showConnector,
  timelineDotClass,
  type KapiTimelineToneName
} from "./timelineLogic";
import "./display.css";

export type KapiTimelineItem = {
  /** Qué pasó. */
  text: ReactNode;
  /** Cuándo pasó; se dibuja apagado debajo del texto. */
  date?: ReactNode;
  /** Color del punto: un tono de la línea de tiempo o una familia propia de la app. @default "primary" */
  tone?: KapiTimelineToneName | undefined;
};

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<ol>`. */
export type KapiTimelineProps = Omit<HTMLAttributes<HTMLOListElement>, "children"> & {
  /** Ref al `<ol>` raíz. */
  ref?: Ref<HTMLOListElement> | undefined;
  /** Eventos en orden de aparición; cada uno con texto, fecha y tono opcionales. */
  items: readonly KapiTimelineItem[];
};

/** Línea de tiempo vertical (historial). El último ítem no dibuja conector. */
export function KapiTimeline({ items, className, ...rest }: KapiTimelineProps) {
  /* El tono es POR ÍTEM, así que `useToneLook` —que es un hook— no sirve: no se puede llamar
     dentro del `map`. El resolver se pide una vez acá arriba y se usa por punto. */
  const resolveTone = useToneLookResolver<KapiTimelineToneName>("KapiTimeline");
  return (
    <ol {...rest} className={["kapi-timeline", className].filter(Boolean).join(" ")}>
      {items.map((it, i) => {
        const look = needsToneResolver(it.tone) ? resolveTone(it.tone) : undefined;
        return (
          <li key={i} className="kapi-timeline__item">
            <div className="kapi-timeline__rail" aria-hidden>
              <span
                className={timelineDotClass(
                  isTimelineTone(it.tone) ? it.tone : undefined,
                  look?.style !== undefined
                )}
                style={look?.style as CSSProperties | undefined}
              />
              {showConnector(i, items.length) && <span className="kapi-tl-line" />}
            </div>
            <div className="kapi-timeline__body">
              <div className="kapi-strong">{it.text}</div>
              {it.date != null && <div className="kapi-muted">{it.date}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
