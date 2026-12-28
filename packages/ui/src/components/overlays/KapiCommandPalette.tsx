import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { KapiCloseReason } from "../closeReason";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";
import {
  clampActiveIndex,
  filterGroups,
  flattenNavigable,
  nodeText,
  type CommandLike
} from "./commandPaletteLogic";
import { enabledIndexes, nextEnabledIndex } from "./menuKeyboardLogic";
import { usePortalRoot, useBackdropClose, useNativeDialog } from "./useNativeDialog";
import "./KapiCommandPalette.css";
import type { KapiRootProps } from "../rootProps";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { COMMAND_PALETTE_SLOTS as SLOTS } from "./commandPaletteSlots";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import { KapiSpinner } from "../feedback/KapiSpinner";
import { useDelayedBusy } from "../inputs/useDelayedBusy";

/** Partes de `KapiCommandPalette` que acepta `classNames` (`root` es el `<dialog>`; `item` cada comando). */
export type KapiCommandPaletteClassNames = KapiClassNames<"commandPalette">;

export type KapiCommand = {
  id: string;
  /** Texto visible. También se usa para filtrar (si es un elemento, se extrae su texto; suma `keywords` si hace falta). */
  label: ReactNode;
  icon?: ReactNode;
  /** Contenido a la derecha (atajo, contador, badge…). */
  trailing?: ReactNode;
  /** Términos extra que también matchean la búsqueda. */
  keywords?: string[] | undefined;
  disabled?: boolean | undefined;
  /** Se ejecuta al elegir el comando; después la paleta llama a `onClose`. */
  onSelect: () => void;
};

export type KapiCommandGroup = {
  id: string;
  /** Título de la sección ("IR A", "Módulos"…). Se muestra sólo si el grupo tiene resultados. */
  label?: ReactNode;
  commands: KapiCommand[];
  /**
   * Sus comandos ya vienen buscados por el servidor (con `onQueryChange`): se muestran todos, sin
   * volver a filtrarlos por el texto. Así aparece quien coincidió por un dato que el `label` no dice.
   * @default false
   */
  remote?: boolean | undefined;
};

/** `className`/`style`/`id` (`KapiRootProps`) van al `<dialog>` `.kapi-cmdk` (la tarjeta de la paleta). */
export type KapiCommandPaletteProps = KapiRootProps<HTMLDialogElement> & {
  /** Controlado. */
  open: boolean;
  /** Pedido de cierre (Esc, click afuera, o después de elegir un comando). */
  onClose: (reason: KapiCloseReason) => void;
  /** Secciones de comandos, en orden; la búsqueda filtra dentro de cada una. */
  groups: readonly KapiCommandGroup[];
  /** Cada cambio del texto buscado, para pedir resultados al servidor y sumarlos en un grupo `remote`. */
  onQueryChange?: ((query: string) => void) | undefined;
  /**
   * Hay una búsqueda en curso en el servidor: un spinner reemplaza a la lupa, el campo toma
   * `aria-busy`, un aviso para lectores dice `labels.searching` y no se afirma que no hay resultados.
   * @default false
   */
  loading?: boolean | undefined;
  /** Gana sobre `labels.placeholder` ("Buscar o ir a…"). */
  placeholder?: string | undefined;
  /** Texto sin resultados. Gana sobre `labels.empty` ("Sin resultados"). */
  emptyMessage?: ReactNode | undefined;
  /** Pie con la ayuda de teclado. Default `labels.footerHint`; `null` lo oculta. */
  footerHint?: ReactNode;
  /** Textos fijos (clave `commandPalette`). */
  labels?: KapiLabelsOverride<KapiCommandPaletteLabels> | undefined;
  /** Clases por parte: `classNames={{ item: "mi-item" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiCommandPaletteClassNames | undefined;
};

export const DEFAULT_FOOTER_HINT = "↑↓ para moverte · Enter para ir · Esc para cerrar";

export type KapiCommandPaletteLabels = {
  placeholder: string;
  empty: string;
  footerHint: string;
  /** Aviso para lectores mientras `loading`. */
  searching: string;
};

export const DEFAULT_COMMAND_PALETTE_LABELS: KapiCommandPaletteLabels = {
  placeholder: "Buscar o ir a…",
  empty: "Sin resultados",
  footerHint: DEFAULT_FOOTER_HINT,
  searching: "Buscando…"
};

type Entry = KapiCommand & CommandLike;

const PaletteDialog = ({
  onClose,
  groups,
  onQueryChange,
  loading,
  placeholder: placeholderProp,
  emptyMessage,
  footerHint: footerHintProp,
  labels,
  classNames,
  className,
  style,
  id,
  ref: dialogRefProp
}: Omit<KapiCommandPaletteProps, "open">) => {
  const tx = useLabels("commandPalette", DEFAULT_COMMAND_PALETTE_LABELS, labels);
  const placeholder = placeholderProp ?? tx.placeholder;
  const emptyLabel = emptyMessage ?? tx.empty;
  const footerHint = footerHintProp === undefined ? tx.footerHint : footerHintProp;
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const optionId = (id: string) => `${baseId}-opt-${id}`;
  const listRef = useRef<HTMLDivElement>(null);
  // Señal de "sigue más abajo" en la lista: el mismo motor y fade que las demás zonas con scroll.
  const { ref: edgesRef, edges } = useScrollEdges<HTMLDivElement>({ axis: "y" });
  const listRefs = useMergedRefs(listRef, edgesRef);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const busy = useDelayedBusy(loading === true);

  const { ref, dialogProps } = useNativeDialog({ onRequestClose: () => onClose("escape") });
  const dialogRefs = useMergedRefs(ref, dialogRefProp);
  const backdrop = useBackdropClose(() => onClose("backdrop"));

  const visibleGroups = useMemo(() => {
    const withText = groups.map((g) => ({
      ...g,
      commands: g.commands.map<Entry>((c) => ({ ...c, text: nodeText(c.label) }))
    }));
    return filterGroups<Entry, (typeof withText)[number]>(withText, query);
  }, [groups, query]);

  const navigable = useMemo(() => flattenNavigable<Entry>(visibleGroups), [visibleGroups]);
  const active = clampActiveIndex(activeIndex, navigable.length);
  const activeCommand = active >= 0 ? navigable[active] : undefined;

  useEffect(() => {
    if (!activeCommand) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-cmd-id="${CSS.escape(activeCommand.id)}"]`);
    el?.scrollIntoView?.({ block: "nearest" });
  }, [activeCommand]);

  const choose = (command: KapiCommand) => {
    if (command.disabled) return;
    command.onSelect();
    onClose("item-selected");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex(
          nextEnabledIndex(
            active,
            event.key === "ArrowDown" ? "next" : "prev",
            enabledIndexes(navigable.length)
          )
        );
        break;
      case "Home":
      case "End":
        if (navigable.length > 0) {
          event.preventDefault();
          setActiveIndex(
            nextEnabledIndex(
              active,
              event.key === "Home" ? "first" : "last",
              enabledIndexes(navigable.length)
            )
          );
        }
        break;
      case "Enter":
        if (activeCommand && !event.nativeEvent.isComposing) {
          event.preventDefault();
          choose(activeCommand);
        }
        break;
    }
  };

  const root = usePortalRoot();
  if (!root) return null;

  return createPortal(
    <dialog
      ref={dialogRefs}
      id={id}
      style={style}
      {...slot(SLOTS, "root", classNames, className)}
      aria-modal="true"
      aria-label={placeholder}
      {...dialogProps}
      {...backdrop}
    >
      <div {...slot(SLOTS, "search", classNames)}>
        {busy ? (
          <span {...slot(SLOTS, "searchIcon", classNames)} aria-hidden="true">
            <KapiSpinner size="xs" decorative />
          </span>
        ) : (
          <Search size={17} strokeWidth={2.2} aria-hidden="true" {...slot(SLOTS, "searchIcon", classNames)} />
        )}
        <input
          data-autofocus
          type="text"
          {...slot(SLOTS, "input", classNames)}
          role="combobox"
          aria-expanded="true"
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeCommand ? optionId(activeCommand.id) : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-busy={busy || undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            onQueryChange?.(e.target.value);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>
      <div
        ref={listRefs}
        id={listboxId}
        role="listbox"
        aria-label={placeholder}
        {...slot(SLOTS, "list", classNames, "kapi-fade-y")}
        data-edge-start={edges.start ? "" : undefined}
        data-edge-end={edges.end ? "" : undefined}
      >
        {visibleGroups.map((group) => {
          const labelId = `${baseId}-grp-${group.id}`;
          return (
            <div
              key={group.id}
              role="group"
              {...slot(SLOTS, "group", classNames)}
              aria-labelledby={group.label != null ? labelId : undefined}
            >
              {group.label != null && (
                <div id={labelId} {...slot(SLOTS, "groupLabel", classNames)} role="presentation">
                  {group.label}
                </div>
              )}
              {group.commands.map((command) => {
                const isActive = activeCommand?.id === command.id;
                return (
                  <div
                    key={command.id}
                    id={optionId(command.id)}
                    data-cmd-id={command.id}
                    role="option"
                    aria-selected={isActive}
                    aria-disabled={command.disabled || undefined}
                    {...slot(
                      SLOTS,
                      "item",
                      classNames,
                      isActive && "kapi-cmdk__item--active",
                      command.disabled && "kapi-cmdk__item--disabled"
                    )}
                    // Keep focus in the input: clicking an option must not blur it.
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseMove={() => {
                      const i = navigable.findIndex((c) => c.id === command.id);
                      if (i >= 0 && i !== active) setActiveIndex(i);
                    }}
                    onClick={() => choose(command)}
                  >
                    {command.icon && (
                      <span {...slot(SLOTS, "icon", classNames)} aria-hidden="true">
                        {command.icon}
                      </span>
                    )}
                    <span {...slot(SLOTS, "label", classNames)}>{command.label}</span>
                    {command.trailing && (
                      <span {...slot(SLOTS, "trailing", classNames)}>{command.trailing}</span>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      {/*
        El aviso de "sin resultados" va FUERA del listbox, no adentro. Un `role="listbox"` sólo
        admite `option` y `group` como hijos, así que un `role="status"` adentro es marcado
        inválido: lo reporta axe como `aria-required-children`. El listbox se sigue dibujando
        vacío para que el `aria-controls` del campo nunca apunte a un id que no existe. Y está
        montado siempre: se anuncia el texto que cambia, no una región que aparece ya escrita.
      */}
      {loading !== undefined && (
        <span role="status" aria-live="polite" className="kapi-sr-only">
          {busy ? tx.searching : ""}
        </span>
      )}
      <div {...slot(SLOTS, "empty", classNames)} role="status">
        {visibleGroups.length === 0 && !loading && !busy ? emptyLabel : null}
      </div>
      {footerHint && <div {...slot(SLOTS, "footer", classNames)}>{footerHint}</div>}
    </dialog>,
    root
  );
};

/**
 * Paleta de comandos ("Buscar o ir a…", típicamente con Ctrl/Cmd+K — ver `useHotkey`).
 * Panel flotante centrado sobre `<dialog>` nativo (`showModal()`): top-layer, focus trap, Escape y
 * restauración de foco los da el navegador. Búsqueda por subcadena sobre el texto del `label` y los
 * `keywords`; resultados agrupados; ↑/↓ recorren los comandos de todos los grupos, Enter elige.
 *
 * Para buscar además en el servidor (personas, expedientes): `onQueryChange` avisa el texto, `loading`
 * muestra la espera y los resultados van en un grupo `remote`, que no se vuelve a filtrar.
 *
 * PERMISOS: es puramente presentacional. La app debe pasar SÓLO los comandos que el usuario puede ver
 * (filtrados upstream con su propio motor de permisos); la paleta no valida ni oculta nada por sí misma.
 * `disabled` sólo deshabilita visualmente un comando; no es un control de acceso.
 */
export const KapiCommandPalette = ({ open, ...props }: KapiCommandPaletteProps) =>
  open ? <PaletteDialog {...props} /> : null;
