import { useId, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { normalizeOpenIds, toggleOpenId } from "./accordionLogic";
import "./navigation.css";
import { joinClasses } from "../rootProps";

/** Sección de `CapyAccordion`. `Id` acota los ids (p. ej. una unión de literales). */
export type CapyAccordionItem<Id extends string = string> = {
  id: Id;
  title: ReactNode;
  content: ReactNode;
  disabled?: boolean;
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor. `Id` se infiere de `items`. */
export type CapyAccordionProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange"
> & {
  /** Secciones, en orden; cada una con `id`, título, contenido y `disabled` opcional. */
  items: CapyAccordionItem<Id>[];
  /** `true` (default): un solo ítem abierto a la vez. `false`: abren varios. */
  single?: boolean;
  /** Controlado: ids abiertos. Con `onOpenIdsChange` el padre decide el estado. */
  openIds?: Id[];
  /** Inicial cuando no es controlado. */
  defaultOpenIds?: Id[];
  /** Se llama con los ids abiertos después de cada apertura o cierre (controlado o no). */
  onOpenIdsChange?: (openIds: Id[]) => void;
};

const TRIGGERS =
  ":scope > .capy-accordion__item > .capy-accordion__heading > .capy-accordion__trigger:not(:disabled)";

/** Flechas Arriba/Abajo (con vuelta) y Home/End entre las cabeceras habilitadas de ESTE acordeón. */
const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const root = event.currentTarget.closest(".capy-accordion");
  if (!root) return;
  const triggers = Array.from(root.querySelectorAll<HTMLButtonElement>(TRIGGERS));
  const i = triggers.indexOf(event.currentTarget);
  const last = triggers.length - 1;
  const next =
    event.key === "ArrowDown"
      ? (i + 1) % triggers.length
      : event.key === "ArrowUp"
        ? (i - 1 + triggers.length) % triggers.length
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? last
            : null;
  if (next === null || i < 0) return;
  event.preventDefault();
  triggers[next]?.focus();
};

/** Acordeón: cada ítem es un botón (`aria-expanded`) que controla su región; flechas y Home/End recorren las cabeceras. */
export function CapyAccordion<Id extends string = string>({
  items,
  single = true,
  openIds,
  defaultOpenIds = [],
  onOpenIdsChange,
  className,
  ...rest
}: CapyAccordionProps<Id>) {
  const uid = useId();
  const [internal, setInternal] = useState<Id[]>(() => normalizeOpenIds(defaultOpenIds, single));
  const open = normalizeOpenIds(openIds ?? internal, single);

  const toggle = (id: Id) => {
    const next = toggleOpenId(open, id, single);
    if (openIds === undefined) setInternal(next);
    onOpenIdsChange?.(next);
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
                onKeyDown={onTriggerKeyDown}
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
