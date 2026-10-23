import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";
import {
  clampActiveIndex,
  filterGroups,
  flattenNavigable,
  moveActiveIndex,
  nodeText,
  type CommandLike
} from "./commandPaletteLogic";
import { getPortalRoot, useBackdropClose, useNativeDialog } from "./useNativeDialog";
import "./KapiuaraCommandPalette.css";
import { joinClasses, type KapiuaraRootProps } from "../rootProps";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type KapiuaraCommand = {
  id: string;
  /** Texto visible. También se usa para filtrar (si es un elemento, se extrae su texto; suma `keywords` si hace falta). */
  label: ReactNode;
  icon?: ReactNode;
  /** Contenido a la derecha (atajo, contador, badge…). */
  trailing?: ReactNode;
  /** Términos extra que también matchean la búsqueda. */
  keywords?: string[];
  disabled?: boolean;
  /** Se ejecuta al elegir el comando; después la paleta llama a `onClose`. */
  onSelect: () => void;
};

export type KapiuaraCommandGroup = {
  id: string;
  /** Título de la sección ("IR A", "Módulos"…). Se muestra sólo si el grupo tiene resultados. */
  label?: ReactNode;
  commands: KapiuaraCommand[];
};

/** `className`/`style`/`id` (`KapiuaraRootProps`) van al `<dialog>` `.kapiuara-cmdk` (la tarjeta de la paleta). */
export type KapiuaraCommandPaletteProps = KapiuaraRootProps & {
  /** Controlado. */
  open: boolean;
  /** Pedido de cierre (Esc, click afuera, o después de elegir un comando). */
  onClose: () => void;
  /** Secciones de comandos, en orden; la búsqueda filtra dentro de cada una. */
  groups: KapiuaraCommandGroup[];
  /** Gana sobre `labels.placeholder` ("Buscar o ir a…"). */
  placeholder?: string;
  /** Gana sobre `labels.empty` ("Sin resultados"). */
  emptyLabel?: string;
  /** Pie con la ayuda de teclado. Default `labels.footerHint`; `null` lo oculta. */
  footerHint?: ReactNode;
  /** Textos fijos (clave `commandPalette`). */
  labels?: KapiuaraLabelsOverride<KapiuaraCommandPaletteLabels> | undefined;
};

export const DEFAULT_FOOTER_HINT = "↑↓ para moverte · Enter para ir · Esc para cerrar";

export type KapiuaraCommandPaletteLabels = { placeholder: string; empty: string; footerHint: string };

export const DEFAULT_COMMAND_PALETTE_LABELS: KapiuaraCommandPaletteLabels = {
  placeholder: "Buscar o ir a…",
  empty: "Sin resultados",
  footerHint: DEFAULT_FOOTER_HINT
};

type Entry = KapiuaraCommand & CommandLike;

const PaletteDialog = ({
  onClose,
  groups,
  placeholder: placeholderProp,
  emptyLabel: emptyLabelProp,
  footerHint: footerHintProp,
  labels,
  className,
  style,
  id
}: Omit<KapiuaraCommandPaletteProps, "open">) => {
  const tx = useLabels("commandPalette", DEFAULT_COMMAND_PALETTE_LABELS, labels);
  const placeholder = placeholderProp ?? tx.placeholder;
  const emptyLabel = emptyLabelProp ?? tx.empty;
  const footerHint = footerHintProp === undefined ? tx.footerHint : footerHintProp;
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const optionId = (id: string) => `${baseId}-opt-${id}`;
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const { ref, dialogProps } = useNativeDialog({ onRequestClose: onClose });
  const backdrop = useBackdropClose(onClose);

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
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "nearest" });
  }, [activeCommand]);

  const choose = (command: KapiuaraCommand) => {
    if (command.disabled) return;
    command.onSelect();
    onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex(moveActiveIndex(active, navigable.length, event.key === "ArrowDown" ? 1 : -1));
        break;
      case "Home":
      case "End":
        if (navigable.length > 0) {
          event.preventDefault();
          setActiveIndex(event.key === "Home" ? 0 : navigable.length - 1);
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

  const root = getPortalRoot();
  if (!root) return null;

  return createPortal(
    <dialog
      ref={ref}
      id={id}
      style={style}
      className={joinClasses("kapiuara-cmdk", className)}
      aria-modal="true"
      aria-label={placeholder}
      {...dialogProps}
      {...backdrop}
    >
      <div className="kapiuara-cmdk__search">
        <Search size={17} strokeWidth={2.2} aria-hidden="true" className="kapiuara-cmdk__search-icon" />
        <input
          data-autofocus
          type="text"
          className="kapiuara-cmdk__input"
          role="combobox"
          aria-expanded="true"
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeCommand ? optionId(activeCommand.id) : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          aria-label={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>
      <div
        ref={listRef}
        id={listboxId}
        role="listbox"
        aria-label={placeholder}
        className="kapiuara-cmdk__list"
      >
        {visibleGroups.map((group) => {
          const labelId = `${baseId}-grp-${group.id}`;
          return (
            <div
              key={group.id}
              role="group"
              className="kapiuara-cmdk__group"
              aria-labelledby={group.label != null ? labelId : undefined}
            >
              {group.label != null && (
                <div id={labelId} className="kapiuara-cmdk__group-label" role="presentation">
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
                    className={[
                      "kapiuara-cmdk__item",
                      isActive && "kapiuara-cmdk__item--active",
                      command.disabled && "kapiuara-cmdk__item--disabled"
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    // Keep focus in the input: clicking an option must not blur it.
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseMove={() => {
                      const i = navigable.findIndex((c) => c.id === command.id);
                      if (i >= 0 && i !== active) setActiveIndex(i);
                    }}
                    onClick={() => choose(command)}
                  >
                    {command.icon && (
                      <span className="kapiuara-cmdk__icon" aria-hidden="true">
                        {command.icon}
                      </span>
                    )}
                    <span className="kapiuara-cmdk__label">{command.label}</span>
                    {command.trailing && <span className="kapiuara-cmdk__trailing">{command.trailing}</span>}
                  </div>
                );
              })}
            </div>
          );
        })}
        {visibleGroups.length === 0 && (
          <div className="kapiuara-cmdk__empty" role="status">
            {emptyLabel}
          </div>
        )}
      </div>
      {footerHint && <div className="kapiuara-cmdk__foot">{footerHint}</div>}
    </dialog>,
    root
  );
};

/**
 * Paleta de comandos Suave ("Buscar o ir a…", típicamente con Ctrl/Cmd+K — ver `useHotkey`).
 * Panel flotante centrado sobre `<dialog>` nativo (`showModal()`): top-layer, focus trap, Escape y
 * restauración de foco los da el navegador. Búsqueda por subcadena sobre el texto del `label` y los
 * `keywords`; resultados agrupados; ↑/↓ recorren los comandos de todos los grupos, Enter elige.
 *
 * PERMISOS: es puramente presentacional. La app debe pasar SÓLO los comandos que el usuario puede ver
 * (filtrados upstream con su propio motor de permisos); la paleta no valida ni oculta nada por sí misma.
 * `disabled` sólo deshabilita visualmente un comando; no es un control de acceso.
 */
export const KapiuaraCommandPalette = ({ open, ...props }: KapiuaraCommandPaletteProps) =>
  open ? <PaletteDialog {...props} /> : null;
