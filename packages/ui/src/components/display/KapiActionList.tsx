import { useId, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { ChevronRight, Search } from "lucide-react";
import { filterGroups, foldSearchText, searchTextOf } from "../groupSearchLogic";
import { KapiInput } from "../inputs/KapiInput";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { ACTION_LIST_SLOTS } from "./actionListSlots";
import type { KapiFamilyTone } from "../tone";
import { KapiIconTile } from "./KapiIconTile";
import type { KapiIconTileTone } from "./iconTileLogic";
import "./KapiActionList.css";

/** Una acción de `KapiActionList`: una fila entera que se toca. */
export type KapiActionListItem<Id extends string = string> = {
  /** Id único de la acción (lo recibe `onSelect`). */
  id: Id;
  /** Nombre de la acción: es el nombre accesible de la fila. */
  title: ReactNode;
  /** Bajada bajo el título (qué hace la acción). Se lee como descripción de la fila. */
  description?: ReactNode;
  /** Ícono (lucide-react) dentro de un recuadro suave del color de `tone`. */
  icon?: ReactNode;
  /** Color del recuadro del ícono: un `KapiTone` o una familia de la app. @default "primary" */
  tone?: KapiIconTileTone | KapiFamilyTone | undefined;
  /** Estado al final de la fila, antes del chevrón (p. ej. un `KapiTag` «Sin vincular»). */
  tag?: ReactNode;
  /** Acción no disponible: se ve atenuada y no se puede tocar. */
  disabled?: boolean | undefined;
  /** Texto que mira el buscador; sin esto, el `title` y la `description` cuando son texto. */
  searchText?: string | undefined;
};

/** Grupo de `KapiActionList`: un título y sus acciones, en una superficie con borde propia. */
export type KapiActionListGroup<Id extends string = string> = {
  /** Id único del grupo. */
  id: string;
  /** Título del grupo, sobre su superficie. Sin él, la superficie va sola. */
  label?: ReactNode;
  /** Las acciones del grupo, en orden. */
  items: readonly KapiActionListItem<Id>[];
};

/** Textos propios de `KapiActionList` (clave `actionList`). */
export type KapiActionListLabels = {
  /** Nombre accesible del buscador de `searchable`. */
  search: string;
  /** Texto de ayuda del buscador. */
  searchPlaceholder: string;
  /** Lo que se ve cuando la búsqueda no deja ninguna acción. */
  noResults: string;
};

export const DEFAULT_ACTION_LIST_LABELS: KapiActionListLabels = {
  search: "Buscar",
  searchPlaceholder: "Buscar…",
  noResults: "Ninguna acción coincide."
};

/**
 * Partes de `KapiActionList` que acepta `classNames` (`root`, `group`, `label`, `list`, `item`, `row`,
 * `text`, `title`, `description`, `tag`, `affordance`, `empty`).
 */
export type KapiActionListClassNames = KapiClassNames<"actionList">;

/** Nivel de encabezado de los títulos de grupo de `KapiActionList`. */
export type KapiActionListTitleElement = "h2" | "h3" | "h4" | "h5" | "h6";

type KapiActionListOwnProps<Id extends string> = {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Se llama con el id de la acción tocada. */
  onSelect?: ((id: Id) => void) | undefined;
  /**
   * Buscador arriba de la lista: filtra las acciones de todos los grupos sin distinguir acentos ni
   * mayúsculas y avisa `labels.noResults` si no queda ninguna. Para listas largas.
   */
  searchable?: boolean | undefined;
  /** El buscador empieza con el foco: para una lista que se abre a pedido (un panel, un diálogo). Sólo con `searchable`. */
  autoFocusSearch?: boolean | undefined;
  /** Nivel de encabezado de los títulos de grupo, para el esquema de la página. @default "h3" */
  groupTitleAs?: KapiActionListTitleElement | undefined;
  /** Textos fijos (clave `actionList`: `search`, `searchPlaceholder`, `noResults`). */
  labels?: KapiLabelsOverride<KapiActionListLabels> | undefined;
  /** Clases por parte (`root`, `group`, `row`, `title`…). Se suman a las propias. */
  classNames?: KapiActionListClassNames | undefined;
};

type KapiActionListItemsForm<Id extends string> = {
  /** Las acciones en una sola superficie, sin grupos. Excluye `groups`. */
  items: readonly KapiActionListItem<Id>[];
  /** Sólo en la forma agrupada. */
  groups?: undefined;
};

type KapiActionListGroupsForm<Id extends string> = {
  /** Las acciones en grupos, cada uno con su título y su superficie. Excluye `items`. */
  groups: readonly KapiActionListGroup<Id>[];
  /** Sólo en la forma simple. */
  items?: undefined;
};

/**
 * Atributos nativos (`id`, `style`, `aria-*`, `data-*`…) van al `<div>` raíz. Dos formas que no se
 * mezclan: `items` (una superficie) o `groups` (una superficie por grupo, con su título).
 */
export type KapiActionListProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onSelect"
> &
  KapiActionListOwnProps<Id> &
  (KapiActionListItemsForm<Id> | KapiActionListGroupsForm<Id>);

const itemText = (item: KapiActionListItem): string =>
  item.searchText ?? `${searchTextOf(item.title)} ${searchTextOf(item.description)}`;

/**
 * Lista de acciones agrupada, como las opciones de una ficha o una pantalla de ajustes: cada fila es
 * un botón entero con ícono, título, bajada, un estado opcional y el chevrón; cada grupo va en una
 * superficie con borde, con su título arriba. Para accesos que se ven como tarjetas sueltas,
 * `KapiAccessCard`.
 */
export function KapiActionList<Id extends string = string>(props: KapiActionListProps<Id>) {
  const {
    items,
    groups,
    onSelect,
    searchable = false,
    autoFocusSearch = false,
    groupTitleAs = "h3",
    labels,
    className,
    classNames,
    ref,
    ...rest
  } = props as Omit<HTMLAttributes<HTMLDivElement>, "children" | "onSelect"> &
    KapiActionListOwnProps<Id> & {
      items?: readonly KapiActionListItem<Id>[] | undefined;
      groups?: readonly KapiActionListGroup<Id>[] | undefined;
    };
  const text = useLabels("actionList", DEFAULT_ACTION_LIST_LABELS, labels);
  const uid = useId();
  const [query, setQuery] = useState("");
  const all: readonly KapiActionListGroup<Id>[] = groups ?? [{ id: "items", items: items ?? [] }];
  const shown = filterGroups(all, query, itemText);
  const searching = foldSearchText(query) !== "";
  const Title = groupTitleAs;

  return (
    <div {...rest} ref={ref} {...slot(ACTION_LIST_SLOTS, "root", classNames, className)}>
      {searchable && (
        <KapiInput
          type="search"
          size="sm"
          aria-label={text.search}
          placeholder={text.searchPlaceholder}
          spellCheck={false}
          autoFocus={autoFocusSearch}
          startIcon={<Search />}
          clearable
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery("")}
        />
      )}
      {shown.map((group) => {
        const titleId = `${uid}-${group.id}`;
        const hasLabel = group.label !== undefined && group.label !== null;
        return (
          <section
            key={group.id}
            {...slot(ACTION_LIST_SLOTS, "group", classNames)}
            {...(hasLabel ? { "aria-labelledby": titleId } : {})}
          >
            {hasLabel && (
              <Title id={titleId} {...slot(ACTION_LIST_SLOTS, "label", classNames)}>
                {group.label}
              </Title>
            )}
            <ul {...slot(ACTION_LIST_SLOTS, "list", classNames)}>
              {group.items.map((item) => {
                const rowId = `${uid}-${group.id}-${item.id}`;
                const described = [
                  item.description !== undefined && `${rowId}-desc`,
                  item.tag !== undefined && `${rowId}-tag`
                ].filter(Boolean);
                return (
                  <li key={item.id} {...slot(ACTION_LIST_SLOTS, "item", classNames)}>
                    <button
                      type="button"
                      {...slot(ACTION_LIST_SLOTS, "row", classNames)}
                      disabled={item.disabled}
                      aria-labelledby={`${rowId}-title`}
                      {...(described.length > 0 ? { "aria-describedby": described.join(" ") } : {})}
                      onClick={() => onSelect?.(item.id)}
                    >
                      {item.icon !== undefined && (
                        <KapiIconTile icon={item.icon} tone={item.tone ?? "primary"} soft size="sm" />
                      )}
                      <span {...slot(ACTION_LIST_SLOTS, "text", classNames)}>
                        <span id={`${rowId}-title`} {...slot(ACTION_LIST_SLOTS, "title", classNames)}>
                          {item.title}
                        </span>
                        {item.description !== undefined && (
                          <span id={`${rowId}-desc`} {...slot(ACTION_LIST_SLOTS, "description", classNames)}>
                            {item.description}
                          </span>
                        )}
                      </span>
                      {item.tag !== undefined && (
                        <span id={`${rowId}-tag`} {...slot(ACTION_LIST_SLOTS, "tag", classNames)}>
                          {item.tag}
                        </span>
                      )}
                      <ChevronRight
                        {...slot(ACTION_LIST_SLOTS, "affordance", classNames, "kapi-flip-rtl")}
                        size={18}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {/* Montado siempre: se anuncia el texto que cambia, no una región que aparece ya escrita. */}
      {searchable && (
        <p {...slot(ACTION_LIST_SLOTS, "empty", classNames)} role="status">
          {searching && shown.length === 0 ? text.noResults : null}
        </p>
      )}
    </div>
  );
}
