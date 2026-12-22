import { useId, type HTMLAttributes, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { ChevronDown } from "lucide-react";
import { normalizeOpenIds, toggleOpenId } from "./accordionLogic";
import { enabledIndexes, navKeyOf, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import "./contentShrink.css";
import "./KapiAccordion.css";
import { slot } from "../slotsLogic";
import { ACCORDION_SLOTS } from "./accordionSlots";
import type { KapiClassNames } from "../slotCatalog";

/** Sección de `KapiAccordion`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiAccordionItem<Id extends string = string> = {
  id: Id;
  title: ReactNode;
  content: ReactNode;
  disabled?: boolean | undefined;
};

/** Partes de `KapiAccordion` que acepta `classNames`. */
export type KapiAccordionClassNames = KapiClassNames<"accordion">;

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor. `Id` se infiere de `items`. */
export type KapiAccordionProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange"
> & {
  /** Clases por parte: `classNames={{ root: "mio" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiAccordionClassNames | undefined;
  /** Ref al `<div>` raíz del acordeón. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Secciones, en orden; cada una con `id`, título, contenido y `disabled` opcional. */
  items: readonly KapiAccordionItem<Id>[];
  /** `true` (default): un solo ítem abierto a la vez. `false`: abren varios. */
  single?: boolean | undefined;
  /** Controlado: ids abiertos. Con `onOpenIdsChange` el padre decide el estado. */
  openIds?: readonly NoInfer<Id>[] | undefined;
  /** Inicial cuando no es controlado. */
  defaultOpenIds?: readonly NoInfer<Id>[] | undefined;
  /** Se llama con los ids abiertos después de cada apertura o cierre (controlado o no). */
  onOpenIdsChange?: ((openIds: Id[]) => void) | undefined;
};

const TRIGGERS =
  ":scope > .kapi-accordion__item > .kapi-accordion__heading > .kapi-accordion__trigger:not(:disabled)";

/** Flechas Arriba/Abajo (con vuelta) y Home/End entre las cabeceras habilitadas de ESTE acordeón. */
const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const root = event.currentTarget.closest(".kapi-accordion");
  if (!root) return;
  const triggers = Array.from(root.querySelectorAll<HTMLButtonElement>(TRIGGERS));
  const i = triggers.indexOf(event.currentTarget);
  const dir = navKeyOf(event.key, "vertical");
  if (!dir || i < 0) return;
  event.preventDefault();
  triggers[nextEnabledIndex(i, dir, enabledIndexes(triggers.length))]?.focus();
};

/** Acordeón: cada ítem es un botón (`aria-expanded`) que controla su región; flechas y Home/End recorren las cabeceras. */
export function KapiAccordion<Id extends string = string>({
  items,
  single = true,
  openIds,
  defaultOpenIds = [],
  onOpenIdsChange,
  className,
  classNames,
  ...rest
}: KapiAccordionProps<Id>) {
  const uid = useId();
  const [current, setOpenIds] = useControllableState<readonly Id[], Id[]>(
    openIds,
    () => normalizeOpenIds(defaultOpenIds, single),
    onOpenIdsChange
  );
  const open = normalizeOpenIds(current, single);

  const toggle = (id: Id) => setOpenIds(toggleOpenId(open, id, single));

  return (
    <div {...rest} {...slot(ACCORDION_SLOTS, "root", classNames, className)}>
      {items.map((it) => {
        const isOpen = open.includes(it.id);
        const btnId = `${uid}-b-${it.id}`;
        const panelId = `${uid}-p-${it.id}`;
        return (
          <div
            key={it.id}
            {...slot(ACCORDION_SLOTS, "item", classNames, isOpen && "kapi-accordion__item--open")}
          >
            <h3 {...slot(ACCORDION_SLOTS, "heading", classNames)}>
              <button
                type="button"
                id={btnId}
                {...slot(ACCORDION_SLOTS, "trigger", classNames)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                disabled={it.disabled}
                onClick={() => toggle(it.id)}
                onKeyDown={onTriggerKeyDown}
              >
                <span className="kapi-accordion__title">{it.title}</span>
                <ChevronDown
                  {...slot(ACCORDION_SLOTS, "chevron", classNames)}
                  size={18}
                  strokeWidth={2}
                  aria-hidden
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              {...slot(ACCORDION_SLOTS, "region", classNames)}
              inert={!isOpen}
            >
              <div className="kapi-accordion__clip">
                <div {...slot(ACCORDION_SLOTS, "content", classNames)}>{it.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
