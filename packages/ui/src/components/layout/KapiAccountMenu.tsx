import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject
} from "react";
import { Bell, LogOut, Settings, User } from "lucide-react";
import { useKapiTheme, type KapiThemePreference } from "../../hooks/useKapiTheme";
import { useLabels } from "../locale/KapiLocaleProvider";
import { initialsFrom } from "../display/avatarLogic";
import { useExitPresence } from "../overlays/useExitPresence";
import { focusedMenuIndex, menuKeyIntent, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import { isActionMenuItem, submenuKeyAction, type MenuActionItem } from "../overlays/menuButtonLogic";
import { MenuEntry, useMenuSubmenus } from "../overlays/menuList";
import { DEFAULT_LINK_LABELS } from "../locale/linkLabels";
import { joinClasses, type KapiRootProps } from "../rootProps";
import type { KapiLabelsOverride } from "../labelsLogic";
import "../overlays/overlays.css";
import "./KapiAccountMenu.css";
import { useMergedRefs } from "../../hooks/mergeRefs";

export type KapiAccountMenuUser = {
  name: string;
  email: string;
  role?: string;
  /** Pisa las iniciales calculadas desde `name`. */
  initials?: string;
};

/** Ítems fijos del menú de cuenta, para ocultarlos con `hideBuiltins`. */
export type KapiAccountMenuBuiltin = "notifications" | "profile" | "config" | "theme" | "logout";

/** `className`/`style` van al menú (`role="menu"`); `id` también (para el `aria-controls` del disparador). */
export type KapiAccountMenuProps = KapiRootProps<HTMLDivElement> & {
  /** Muestra u oculta el menú (controlado). */
  open: boolean;
  /** Pide cerrar el menú (Escape, click afuera o tras elegir una acción); el foco vuelve al disparador. */
  onClose: () => void;
  /** Usuario de la cabecera: nombre, email, rol e iniciales opcionales. */
  user: KapiAccountMenuUser;
  /** Cantidad de notificaciones sin leer; con 0 o sin valor no se muestra el badge. */
  notificationsCount?: number | undefined;
  /** Click en "Notificaciones"; después el menú se cierra. */
  onNotifications?: (() => void) | undefined;
  /** Click en "Mi perfil"; después el menú se cierra. */
  onProfile?: (() => void) | undefined;
  /** Click en "Configuración"; después el menú se cierra. */
  onConfig?: (() => void) | undefined;
  /** Click en "Cerrar sesión"; después el menú se cierra. */
  onLogout?: (() => void) | undefined;
  /**
   * Ítems propios (por ejemplo "Cambiar organización"): van después de "Configuración" y antes del tema y
   * "Cerrar sesión", con el mismo `KapiMenuItem` y el mismo dibujo que el resto de los menús (enlaces,
   * ícono, atajo, descripción, marcables, separadores, encabezados y submenús). Al activarlos se llama a
   * su `onClick` y el menú se cierra (salvo `keepOpen`).
   */
  items?: KapiMenuItem[] | undefined;
  /**
   * Ítems fijos que no se muestran. Para cambiar el orden de uno, ocultarlo y agregarlo en `items` donde
   * corresponda. Ocultar `"logout"` también saca el separador que lo precede.
   */
  hideBuiltins?: readonly KapiAccountMenuBuiltin[] | undefined;
  /** Textos del menú. */
  labels?: KapiLabelsOverride<KapiAccountMenuLabels> | undefined;
  /**
   * Disparador al que vuelve el foco al cerrar con Escape o al elegir un ítem. Sin él, vuelve al
   * elemento que tenía el foco al abrir (normalmente el botón que lo abrió).
   */
  triggerRef?: RefObject<HTMLElement | null> | undefined;
};

export type KapiAccountMenuLabels = {
  notifications: string;
  profile: string;
  config: string;
  theme: string;
  themeLight: string;
  themeDark: string;
  /** Sigue al modo claro/oscuro del sistema operativo. */
  themeSystem: string;
  logout: string;
  /** Nombre accesible del menú. */
  menu: string;
};

export const DEFAULT_ACCOUNT_MENU_LABELS: KapiAccountMenuLabels = {
  notifications: "Notificaciones",
  profile: "Mi perfil",
  config: "Configuración",
  theme: "Tema",
  themeLight: "Claro",
  themeDark: "Oscuro",
  themeSystem: "Sistema",
  logout: "Cerrar sesión",
  menu: "Menú de cuenta"
};

const ICON = { size: 18, strokeWidth: 1.8 } as const;

type SegProps = { label: string; children: ReactNode };

/** Fila de opciones exclusivas (tema, fuente): `group` nombrado por su etiqueta, con `menuitemradio`. */
const SegRow = ({ label, children }: SegProps) => {
  const labelId = useId();
  return (
    <div className="kapi-acct__row" role="group" aria-labelledby={labelId}>
      <span id={labelId} className="kapi-acct__rowlabel">
        {label}
      </span>
      <div className="kapi-acct__seg">{children}</div>
    </div>
  );
};

const ITEM_SELECTOR = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]';
const NO_ITEMS: readonly KapiMenuItem[] = [];
const NO_HIDDEN: readonly KapiAccountMenuBuiltin[] = [];

/**
 * Menú de cuenta: popover que nace del botón "Cuenta" del rail. Controlado por
 * `open`; el tema y la fuente se leen y cambian con `useKapiTheme`. Se cierra con
 * click afuera (backdrop) o Escape.
 * Patrón WAI-ARIA menu button: al abrir enfoca el primer ítem; flechas (con vuelta), Home/End recorren
 * `menuitem`/`menuitemradio` (modelo compartido `menuKeyboardLogic`); Escape o elegir un ítem cierran y
 * devuelven el foco al disparador; Tab cierra y deja seguir el foco. El disparador lo pone el consumidor
 * (con `aria-haspopup="menu"` y `aria-expanded`). Los `items` propios se dibujan con el renderer de
 * ítems compartido (`MenuEntry`); sus submenús abren con ArrowRight, Enter, Espacio, click o hover.
 */
export function KapiAccountMenu({
  open,
  onClose,
  user,
  notificationsCount = 0,
  onNotifications,
  onProfile,
  onConfig,
  onLogout,
  items: itemsProp,
  hideBuiltins = NO_HIDDEN,
  labels,
  id,
  ref,
  triggerRef,
  className,
  style
}: KapiAccountMenuProps) {
  const { preference, setPreference } = useKapiTheme();
  const tx = useLabels("accountMenu", DEFAULT_ACCOUNT_MENU_LABELS, labels);
  const link = useLabels("link", DEFAULT_LINK_LABELS);
  const customItems = itemsProp ?? NO_ITEMS;
  const subs = useMenuSubmenus(customItems);
  const shows = (builtin: KapiAccountMenuBuiltin) => !hideBuiltins.includes(builtin);
  const themeOptions: ReadonlyArray<{ key: KapiThemePreference; label: string }> = [
    { key: "light", label: tx.themeLight },
    { key: "dark", label: tx.themeDark },
    { key: "system", label: tx.themeSystem }
  ];

  const menuRef = useRef<HTMLDivElement>(null);
  const menuRefs = useMergedRefs(menuRef, ref);
  const returnTo = useRef<HTMLElement | null>(null);
  // Sigue montado mientras anima la salida (el CSS de `data-closing` define la duración).
  const { present, closing } = useExitPresence(open, menuRef);

  // Ítems del menú raíz en orden visual: sin los de un submenú abierto (están dentro de su DOM).
  const items = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []).filter(
      (el) => el.closest('[role="menu"]') === menuRef.current
    );
  const enabledIndexes = (list: HTMLElement[]) =>
    list.flatMap((el, i) => (el.getAttribute("aria-disabled") === "true" ? [] : [i]));

  const closeAndReturn = () => {
    onClose();
    (triggerRef?.current ?? returnTo.current)?.focus();
  };
  const closeRef = useRef(closeAndReturn);
  closeRef.current = closeAndReturn;

  // Al abrir: recordar quién tenía el foco y enfocar el primer ítem.
  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const list = items();
    list[enabledIndexes(list)[0] ?? -1]?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Sin preventDefault, el <dialog> de un KapiModal contenedor también cancelaría (cierra los dos).
        // Este listener de `document` cubre el Escape con el foco fuera del menú (dentro lo consume onKeyDown).
        e.preventDefault();
        closeRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!present) return null;

  // Cada acción cierra el menú (y devuelve el foco al disparador) además de ejecutar su callback.
  const act = (fn?: () => void) => () => {
    fn?.();
    closeAndReturn();
  };

  const onMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const intent = menuKeyIntent(e.key);
    if (intent.kind === "move") {
      e.preventDefault();
      const list = items();
      const next = nextEnabledIndex(
        focusedMenuIndex(document.activeElement),
        intent.dir,
        enabledIndexes(list)
      );
      list[next]?.focus();
    } else if (
      submenuKeyAction(e.key, { hasSubmenu: focusedSubmenuParent() >= 0, nested: false }) === "open"
    ) {
      e.preventDefault();
      subs.openSub(focusedSubmenuParent(), true);
    } else if (intent.kind === "close" && intent.returnFocus) {
      // Escape con el foco en el menú: se consume acá (preventDefault + stopPropagation) para que ni el
      // <dialog> de un KapiModal contenedor ni el listener de `document` cierren también lo de afuera.
      e.preventDefault();
      e.stopPropagation();
      closeAndReturn();
    } else if (intent.kind === "close" && !intent.returnFocus) {
      // Tab: el ítem enfocado se desmonta al cerrar, así que el foco pasa antes al disparador y el Tab
      // nativo (sin preventDefault) sigue desde ahí en vez de caer en body.
      (triggerRef?.current ?? returnTo.current)?.focus();
      onClose();
    }
  };

  // Ítem propio con submenú que tiene el foco (índice en `customItems`), o -1.
  const focusedSubmenuParent = () => {
    const i = subs.itemEls.current.findIndex((el) => el !== null && el === document.activeElement);
    return i >= 0 && subs.hasSubmenu(i) ? i : -1;
  };

  const onCustomActivate = (item: MenuActionItem, event: MouseEvent<HTMLElement>) => {
    item.onClick?.(event);
    if (!item.keepOpen) closeAndReturn();
  };

  // Índice de recorrido (`data-menu-index`) en orden visual, para `focusedMenuIndex`.
  let itemIndex = 0;
  const itemProps = () => ({ tabIndex: -1, "data-menu-index": itemIndex++ });

  return (
    <>
      <div
        className="kapi-acct__backdrop"
        data-closing={closing || undefined}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={menuRefs}
        id={id}
        className={joinClasses("kapi-acct", className)}
        style={style}
        role="menu"
        data-closing={closing || undefined}
        inert={closing || undefined}
        aria-label={tx.menu}
        onKeyDown={onMenuKeyDown}
      >
        <div className="kapi-acct__head">
          <span className="kapi-acct__av">{user.initials ?? initialsFrom(user.name)}</span>
          <div className="kapi-acct__who">
            <div className="kapi-acct__name">{user.name}</div>
            <div className="kapi-acct__mail">{user.role ? `${user.email} · ${user.role}` : user.email}</div>
          </div>
        </div>
        <div className="kapi-acct__body">
          {shows("notifications") && (
            <button
              type="button"
              role="menuitem"
              {...itemProps()}
              className="kapi-acct__item"
              onClick={act(onNotifications)}
            >
              <span className="kapi-acct__label">
                <Bell {...ICON} color="var(--kapi-ink-3)" />
                {tx.notifications}
              </span>
              {notificationsCount > 0 && <span className="kapi-acct__badge">{notificationsCount}</span>}
            </button>
          )}
          {shows("profile") && (
            <button
              type="button"
              role="menuitem"
              {...itemProps()}
              className="kapi-acct__item"
              onClick={act(onProfile)}
            >
              <span className="kapi-acct__label">
                <User {...ICON} color="var(--kapi-ink-3)" />
                {tx.profile}
              </span>
            </button>
          )}
          {shows("config") && (
            <button
              type="button"
              role="menuitem"
              {...itemProps()}
              className="kapi-acct__item"
              onClick={act(onConfig)}
            >
              <span className="kapi-acct__label">
                <Settings {...ICON} color="var(--kapi-ink-3)" />
                {tx.config}
              </span>
            </button>
          )}
          {customItems.map((it, i) => {
            if (it.sep) return <div key={`s${i}`} role="separator" className="kapi-acct__sep" />;
            if (!isActionMenuItem(it))
              return (
                <div key={`h${i}`} role="presentation" className="kapi-ctxmenu__header">
                  {it.header}
                </div>
              );
            return (
              <MenuEntry
                key={it.id ?? `m${i}`}
                {...subs.entryProps(i)}
                item={it}
                index={itemIndex++}
                newTabLabel={link.newTab}
                onActivate={onCustomActivate}
                onClose={(returnFocus) => (returnFocus ? closeAndReturn() : onClose())}
              />
            );
          })}
          {shows("theme") && (
            <SegRow label={tx.theme}>
              {themeOptions.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  role="menuitemradio"
                  {...itemProps()}
                  className={preference === o.key ? "on" : ""}
                  aria-checked={preference === o.key}
                  onClick={() => setPreference(o.key)}
                >
                  {o.label}
                </button>
              ))}
            </SegRow>
          )}
          {shows("logout") && <div role="separator" className="kapi-acct__sep" />}
          {shows("logout") && (
            <button
              type="button"
              role="menuitem"
              {...itemProps()}
              className="kapi-acct__item kapi-acct__item--danger"
              onClick={act(onLogout)}
            >
              <span className="kapi-acct__label">
                <LogOut {...ICON} color="var(--kapi-danger)" />
                {tx.logout}
              </span>
            </button>
          )}
        </div>
      </div>
    </>
  );
}
