import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject
} from "react";
import { Bell, LogOut, Settings, User } from "lucide-react";
import { useCapyTheme, type CapyFontKey, type CapyThemePreference } from "../../hooks/useCapyTheme";
import { useLabels } from "../locale/CapyLocaleProvider";
import { initialsFrom } from "../display/avatarLogic";
import { useExitPresence } from "../overlays/useExitPresence";
import { focusedMenuIndex, menuKeyIntent, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import { joinClasses, type CapyRootProps } from "../rootProps";
import type { CapyLabelsOverride } from "../labelsLogic";

export type CapyAccountMenuUser = {
  name: string;
  email: string;
  role?: string;
  /** Pisa las iniciales calculadas desde `name`. */
  initials?: string;
};

/** `className`/`style` van al menú (`role="menu"`); `id` también (para el `aria-controls` del disparador). */
export type CapyAccountMenuProps = CapyRootProps & {
  /** Muestra u oculta el menú (controlado). */
  open: boolean;
  /** Pide cerrar el menú (Escape, click afuera o tras elegir una acción); el foco vuelve al disparador. */
  onClose: () => void;
  /** Usuario de la cabecera: nombre, email, rol e iniciales opcionales. */
  user: CapyAccountMenuUser;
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
  /** Textos del menú. */
  labels?: CapyLabelsOverride<CapyAccountMenuLabels> | undefined;
  /**
   * Disparador al que vuelve el foco al cerrar con Escape o al elegir un ítem. Sin él, vuelve al
   * elemento que tenía el foco al abrir (normalmente el botón que lo abrió).
   */
  triggerRef?: RefObject<HTMLElement | null> | undefined;
};

export type CapyAccountMenuLabels = {
  notifications: string;
  profile: string;
  config: string;
  theme: string;
  themeLight: string;
  themeDark: string;
  /** Sigue al modo claro/oscuro del sistema operativo. */
  themeSystem: string;
  font: string;
  logout: string;
  /** Nombre accesible del menú. */
  menu: string;
};

export const DEFAULT_ACCOUNT_MENU_LABELS: CapyAccountMenuLabels = {
  notifications: "Notificaciones",
  profile: "Mi perfil",
  config: "Configuración",
  theme: "Tema",
  themeLight: "Claro",
  themeDark: "Oscuro",
  themeSystem: "Sistema",
  font: "Fuente",
  logout: "Cerrar sesión",
  menu: "Menú de cuenta"
};

const ICON = { size: 18, strokeWidth: 1.8 } as const;

const FONT_OPTIONS: ReadonlyArray<{ key: CapyFontKey; label: string }> = [
  { key: "nunito", label: "Nunito" },
  { key: "roboto", label: "Roboto" }
];

type SegProps = { label: string; children: ReactNode };

/** Fila de opciones exclusivas (tema, fuente): `group` nombrado por su etiqueta, con `menuitemradio`. */
const SegRow = ({ label, children }: SegProps) => {
  const labelId = useId();
  return (
    <div className="capy-acct__row" role="group" aria-labelledby={labelId}>
      <span id={labelId} className="capy-acct__rowlabel">
        {label}
      </span>
      <div className="capy-acct__seg">{children}</div>
    </div>
  );
};

const ITEM_SELECTOR = '[role="menuitem"], [role="menuitemradio"]';

/**
 * Menú de cuenta: popover que nace del botón "Cuenta" del rail. Controlado por
 * `open`; el tema y la fuente se leen y cambian con `useCapyTheme`. Se cierra con
 * click afuera (backdrop) o Escape.
 * Patrón WAI-ARIA menu button: al abrir enfoca el primer ítem; flechas (con vuelta), Home/End recorren
 * `menuitem`/`menuitemradio` (modelo compartido `menuKeyboardLogic`); Escape o elegir un ítem cierran y
 * devuelven el foco al disparador; Tab cierra y deja seguir el foco. El disparador lo pone el consumidor
 * (con `aria-haspopup="menu"` y `aria-expanded`).
 */
export function CapyAccountMenu({
  open,
  onClose,
  user,
  notificationsCount = 0,
  onNotifications,
  onProfile,
  onConfig,
  onLogout,
  labels,
  id,
  triggerRef,
  className,
  style
}: CapyAccountMenuProps) {
  const { preference, setPreference, font, setFont } = useCapyTheme();
  const tx = useLabels("accountMenu", DEFAULT_ACCOUNT_MENU_LABELS, labels);
  const themeOptions: ReadonlyArray<{ key: CapyThemePreference; label: string }> = [
    { key: "light", label: tx.themeLight },
    { key: "dark", label: tx.themeDark },
    { key: "system", label: tx.themeSystem }
  ];

  const menuRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  // Sigue montado mientras anima la salida (el CSS de `data-closing` define la duración).
  const { present, closing } = useExitPresence(open, menuRef);

  const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []);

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
    menuRef.current?.querySelector<HTMLElement>(ITEM_SELECTOR)?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Sin preventDefault, el <dialog> de un CapyModal contenedor también cancelaría (cierra los dos).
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
        list.map((_, i) => i)
      );
      list[next]?.focus();
    } else if (intent.kind === "close" && intent.returnFocus) {
      // Escape con el foco en el menú: se consume acá (preventDefault + stopPropagation) para que ni el
      // <dialog> de un CapyModal contenedor ni el listener de `document` cierren también lo de afuera.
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

  // Índice de recorrido (`data-menu-index`) en orden visual, para `focusedMenuIndex`.
  let itemIndex = 0;
  const itemProps = () => ({ tabIndex: -1, "data-menu-index": itemIndex++ });

  return (
    <>
      <div
        className="capy-acct__backdrop"
        data-closing={closing || undefined}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={menuRef}
        id={id}
        className={joinClasses("capy-acct", className)}
        style={style}
        role="menu"
        data-closing={closing || undefined}
        inert={closing || undefined}
        aria-label={tx.menu}
        onKeyDown={onMenuKeyDown}
      >
        <div className="capy-acct__head">
          <span className="capy-acct__av">{user.initials ?? initialsFrom(user.name)}</span>
          <div className="capy-acct__who">
            <div className="capy-acct__name">{user.name}</div>
            <div className="capy-acct__mail">{user.role ? `${user.email} · ${user.role}` : user.email}</div>
          </div>
        </div>
        <div className="capy-acct__body">
          <button
            type="button"
            role="menuitem"
            {...itemProps()}
            className="capy-acct__item"
            onClick={act(onNotifications)}
          >
            <span className="capy-acct__label">
              <Bell {...ICON} color="var(--capy-ink-3)" />
              {tx.notifications}
            </span>
            {notificationsCount > 0 && <span className="capy-acct__badge">{notificationsCount}</span>}
          </button>
          <button
            type="button"
            role="menuitem"
            {...itemProps()}
            className="capy-acct__item"
            onClick={act(onProfile)}
          >
            <span className="capy-acct__label">
              <User {...ICON} color="var(--capy-ink-3)" />
              {tx.profile}
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            {...itemProps()}
            className="capy-acct__item"
            onClick={act(onConfig)}
          >
            <span className="capy-acct__label">
              <Settings {...ICON} color="var(--capy-ink-3)" />
              {tx.config}
            </span>
          </button>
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
          <SegRow label={tx.font}>
            {FONT_OPTIONS.map((o) => (
              <button
                key={o.key}
                type="button"
                role="menuitemradio"
                {...itemProps()}
                className={font === o.key ? "on" : ""}
                aria-checked={font === o.key}
                onClick={() => setFont(o.key)}
              >
                {o.label}
              </button>
            ))}
          </SegRow>
          <div role="separator" className="capy-acct__sep" />
          <button
            type="button"
            role="menuitem"
            {...itemProps()}
            className="capy-acct__item capy-acct__item--danger"
            onClick={act(onLogout)}
          >
            <span className="capy-acct__label">
              <LogOut {...ICON} color="var(--capy-danger)" />
              {tx.logout}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
