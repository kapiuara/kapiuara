import type { HTMLAttributes, ReactNode } from "react";
import { showConnector, timelineDotClass, type KapiuaraTimelineTone } from "./timelineLogic";
import "./display.css";

export type KapiuaraTimelineItem = {
  text: ReactNode;
  date?: ReactNode;
  tone?: KapiuaraTimelineTone;
};

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van al `<ol>`. */
export type KapiuaraTimelineProps = Omit<HTMLAttributes<HTMLOListElement>, "children"> & {
  /** Eventos en orden de aparición; cada uno con texto, fecha y tono opcionales. */
  items: KapiuaraTimelineItem[];
};

/** Línea de tiempo vertical (historial). El último ítem no dibuja conector. */
export function KapiuaraTimeline({ items, className, ...rest }: KapiuaraTimelineProps) {
  return (
    <ol {...rest} className={["kapiuara-timeline", className].filter(Boolean).join(" ")}>
      {items.map((it, i) => (
        <li key={i} className="kapiuara-timeline__item">
          <div className="kapiuara-timeline__rail" aria-hidden>
            <span className={timelineDotClass(it.tone)} />
            {showConnector(i, items.length) && <span className="kapiuara-tl-line" />}
          </div>
          <div className="kapiuara-timeline__body">
            <div className="kapiuara-strong">{it.text}</div>
            {it.date != null && <div className="kapiuara-muted">{it.date}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
