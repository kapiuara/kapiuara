import type { HTMLAttributes, ReactNode, Ref } from "react";
import { showConnector, timelineDotClass, type KapiTimelineTone } from "./timelineLogic";
import "./display.css";

export type KapiTimelineItem = {
  text: ReactNode;
  date?: ReactNode;
  tone?: KapiTimelineTone | undefined;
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
  return (
    <ol {...rest} className={["kapi-timeline", className].filter(Boolean).join(" ")}>
      {items.map((it, i) => (
        <li key={i} className="kapi-timeline__item">
          <div className="kapi-timeline__rail" aria-hidden>
            <span className={timelineDotClass(it.tone)} />
            {showConnector(i, items.length) && <span className="kapi-tl-line" />}
          </div>
          <div className="kapi-timeline__body">
            <div className="kapi-strong">{it.text}</div>
            {it.date != null && <div className="kapi-muted">{it.date}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
