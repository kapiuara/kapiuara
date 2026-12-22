import { useSyncExternalStore, type CSSProperties, type ReactNode, type Ref } from "react";
import { KapiModal } from "./KapiModal";
import type { KapiCloseReason } from "../closeReason";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { groupHotkeys, hotkeyKeys, hotkeyRegistry } from "../../hooks/hotkeyRegistry";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { SHORTCUTS_HELP_SLOTS } from "./shortcutsHelpSlots";
import "./KapiShortcutsHelp.css";

/** Partes de `KapiShortcutsHelp` que acepta `classNames` (`group`, `groupTitle`, `list`, `row`, `keys`, `description`). */
export type KapiShortcutsHelpClassNames = KapiClassNames<"shortcutsHelp">;

/** Textos de `KapiShortcutsHelp`. */
export type KapiShortcutsHelpLabels = {
  /** Título del diálogo. */
  title: string;
  /** Encabezado de los atajos que no declararon grupo. */
  general: string;
  /** Qué se ve cuando no hay ningún atajo con descripción. */
  empty: string;
};

export const DEFAULT_SHORTCUTS_HELP_LABELS: KapiShortcutsHelpLabels = {
  title: "Atajos de teclado",
  general: "General",
  empty: "No hay atajos disponibles en esta pantalla."
};

/** `className`/`style`/`id` van al diálogo. */
export type KapiShortcutsHelpProps = {
  /** Ref al `<div>` del diálogo. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Abre el diálogo. */
  open: boolean;
  /** Se llama al cerrar (Escape, fondo, X). */
  onClose: (reason: KapiCloseReason) => void;
  /** Título propio. Sin él, el del locale. */
  title?: ReactNode | undefined;
  /**
   * Fuerza el dibujo de las teclas al estilo de macOS (`⌘`, `⌥`, `⇧`). Sin la prop se deduce de la
   * plataforma, que es lo que corresponde: el mismo `"mod+k"` se escribe distinto en cada una.
   */
  mac?: boolean | undefined;
  /** Clase del diálogo. */
  className?: string | undefined;
  /** Estilo del diálogo. */
  style?: CSSProperties | undefined;
  /** `id` del diálogo. */
  id?: string | undefined;
  /** Clases por parte (`group`, `groupTitle`, `list`, `row`, `keys`, `description`). Se suman a las propias. */
  classNames?: KapiShortcutsHelpClassNames | undefined;
  /** Textos fijos. */
  labels?: KapiLabelsOverride<KapiShortcutsHelpLabels> | undefined;
};

/** `true` en Mac. Se mira una vez por render y nunca en el servidor. */
const esMac = (): boolean =>
  typeof navigator !== "undefined" && /mac/i.test(navigator.platform || navigator.userAgent);

/**
 * La ayuda «?» que lista los atajos que registró `useHotkey`.
 *
 * Sólo aparecen los que pasaron `description`: un atajo sin explicación sería una tecla suelta en
 * una lista, que no ayuda a nadie. La lista se arma sola y **sigue al estado**: un atajo que está
 * apagado (`enabled: false`) no se lista, porque prometería una tecla que no hace nada.
 *
 * El diálogo no registra ningún atajo propio para abrirse: quién abre la ayuda lo decide la app,
 * normalmente con `useHotkey("?", …)`, y así la ayuda no se mete en el teclado de nadie.
 */
export const KapiShortcutsHelp = ({
  ref,
  open,
  onClose,
  title,
  mac,
  className,
  style,
  id,
  classNames,
  labels
}: KapiShortcutsHelpProps) => {
  const tx = useLabels("shortcutsHelp", DEFAULT_SHORTCUTS_HELP_LABELS, labels);
  const atajos = useSyncExternalStore(
    hotkeyRegistry.subscribe,
    hotkeyRegistry.getSnapshot,
    // En el servidor no hay atajos registrados: la lista vacía es la respuesta correcta, no un error.
    hotkeyRegistry.getSnapshot
  );
  const grupos = groupHotkeys(atajos, tx.general);
  const enMac = mac ?? esMac();

  return (
    <KapiModal
      open={open}
      onClose={onClose}
      title={title === undefined ? tx.title : title}
      size="sm"
      {...(ref === undefined ? {} : { ref })}
      {...(className === undefined ? {} : { className })}
      {...(style === undefined ? {} : { style })}
      {...(id === undefined ? {} : { id })}
    >
      {grupos.length === 0 ? (
        <p className="kapi-muted">{tx.empty}</p>
      ) : (
        grupos.map(({ group, items }) => (
          <section key={group} {...slot(SHORTCUTS_HELP_SLOTS, "group", classNames)}>
            <h3 {...slot(SHORTCUTS_HELP_SLOTS, "groupTitle", classNames)}>{group}</h3>
            <dl {...slot(SHORTCUTS_HELP_SLOTS, "list", classNames)}>
              {items.map((info, i) => (
                <div key={`${info.combo}-${i}`} {...slot(SHORTCUTS_HELP_SLOTS, "row", classNames)}>
                  <dt {...slot(SHORTCUTS_HELP_SLOTS, "keys", classNames)}>
                    {hotkeyKeys(info.combo, enMac).map((k, j) => (
                      <kbd key={j} className="kapi-kbd">
                        {k}
                      </kbd>
                    ))}
                  </dt>
                  <dd {...slot(SHORTCUTS_HELP_SLOTS, "description", classNames)}>{info.description}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))
      )}
    </KapiModal>
  );
};
