import { useId, useState, type HTMLAttributes, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { normalizeOpenIds, toggleOpenId } from "./accordionLogic";
import "./navigation.css";
import { joinClasses } from "../rootProps";

export type CapyAccordionItem = {
  id: string;
  title: ReactNode;
  content: ReactNode;
  disabled?: boolean;
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor. */
export type CapyAccordionProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "onChange"> & {
  items: CapyAccordionItem[];
  /** `true` (default): un solo ítem abierto a la vez. `false`: abren varios. */
  single?: boolean;
  /** Controlado: ids abiertos. Con `onChange` el padre decide el estado. */
  openIds?: string[];
  /** Inicial cuando no es controlado. */
  defaultOpenIds?: string[];
  onChange?: (openIds: string[]) => void;
};

/** Acordeón: cada ítem es un botón (`aria-expanded`) que controla su región. */
export function CapyAccordion({
  items,
  single = true,
  openIds,
  defaultOpenIds = [],
  onChange,
  className,
  ...rest
}: CapyAccordionProps) {
  const uid = useId();
  const [internal, setInternal] = useState<string[]>(() => normalizeOpenIds(defaultOpenIds, single));
  const open = normalizeOpenIds(openIds ?? internal, single);

  const toggle = (id: string) => {
    const next = toggleOpenId(open, id, single);
    if (openIds === undefined) setInternal(next);
    onChange?.(next);
  };

  return (
    <div {...rest} className={joinClasses("capy-accordion", className)}>
      {items.map((it) => {
        const isOpen = open.includes(it.id);
        const btnId = `${uid}-b-${it.id}`;
        const panelId = `${uid}-p-${it.id}`;
        return (
          <div
            key={it.id}
            className={isOpen ? "capy-accordion__item capy-accordion__item--open" : "capy-accordion__item"}
          >
            <h3 className="capy-accordion__heading">
              <button
                type="button"
                id={btnId}
                className="capy-accordion__trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                disabled={it.disabled}
                onClick={() => toggle(it.id)}
              >
                <span className="capy-accordion__title">{it.title}</span>
                <ChevronDown className="capy-accordion__chevron" size={18} strokeWidth={2} aria-hidden />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              className="capy-accordion__region"
              inert={!isOpen}
            >
              <div className="capy-accordion__clip">
                <div className="capy-accordion__content">{it.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
