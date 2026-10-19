import { useEffect, type ReactNode } from "react";
import { Bell, LogOut, Settings, User } from "lucide-react";
import { useCapyTheme, type CapyFontKey, type CapyThemePreference } from "../../hooks/useCapyTheme";
import { withLabels } from "../labelsLogic";
import { initialsFrom } from "../display/avatarLogic";

export type CapyAccountMenuUser = {
  name: string;
  email: string;
  role?: string;
  /** Pisa las iniciales calculadas desde `name`. */
  initials?: string;
};

export type CapyAccountMenuProps = {
  open: boolean;
  onClose: () => void;
  user: CapyAccountMenuUser;
  /** Cantidad de notificaciones sin leer; con 0 o sin valor no se muestra el badge. */
  notificationsCount?: number;
  onNotifications?: () => void;
  onProfile?: () => void;
  onConfig?: () => void;
  onLogout?: () => void;
  /** Textos del menú. */
  labels?: Partial<CapyAccountMenuLabels>;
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
  logout: "Cerrar sesión"
};

const ICON = { size: 18, strokeWidth: 1.8 } as const;

const FONT_OPTIONS: ReadonlyArray<{ key: CapyFontKey; label: string }> = [
  { key: "nunito", label: "Nunito" },
  { key: "roboto", label: "Roboto" }
];

type SegProps = { label: string; children: ReactNode };

const SegRow = ({ label, children }: SegProps) => (
  <div className="capy-acct__row">
    <span style={{ fontWeight: 700, fontSize: 14, color: "var(--capy-ink-2)" }}>{label}</span>
    <div className="capy-acct__seg">{children}</div>
  </div>
);

/**
 * Menú de cuenta: popover que nace del botón "Cuenta" del rail. Controlado por
 * `open`; el tema y la fuente se leen y cambian con `useCapyTheme`. Se cierra con
 * click afuera (backdrop) o Escape.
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
  labels
}: CapyAccountMenuProps) {
  const { preference, setPreference, font, setFont } = useCapyTheme();
  const tx = withLabels(DEFAULT_ACCOUNT_MENU_LABELS, labels);
  const themeOptions: ReadonlyArray<{ key: CapyThemePreference; label: string }> = [
    { key: "light", label: tx.themeLight },
    { key: "dark", label: tx.themeDark },
    { key: "system", label: tx.themeSystem }
  ];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  // Cada acción cierra el menú además de ejecutar su callback.
  const act = (fn?: () => void) => () => {
    fn?.();
    onClose();
  };

  return (
    <>
      <div
        style={{ position: "fixed", inset: 0, zIndex: "var(--capy-z-dropdown)" }}
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="capy-acct" role="menu">
        <div className="capy-acct__head">
          <span className="capy-acct__av">{user.initials ?? initialsFrom(user.name)}</span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 14, color: "var(--capy-ink)" }}>{user.name}</div>
            <div
              style={{
                fontWeight: 600,
                fontSize: 12,
                color: "var(--capy-muted)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap"
              }}
            >
              {user.role ? `${user.email} · ${user.role}` : user.email}
            </div>
          </div>
        </div>
        <div style={{ padding: 6 }}>
          <button type="button" role="menuitem" className="capy-acct__item" onClick={act(onNotifications)}>
            <span style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <Bell {...ICON} color="var(--capy-ink-3)" />
              {tx.notifications}
            </span>
            {notificationsCount > 0 && (
              <span
                style={{
                  fontWeight: 800,
                  fontSize: 11,
                  color: "#fff",
                  background: "var(--capy-danger)",
                  borderRadius: 999,
                  padding: "1px 7px"
                }}
              >
                {notificationsCount}
              </span>
            )}
          </button>
          <button type="button" role="menuitem" className="capy-acct__item" onClick={act(onProfile)}>
            <span style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <User {...ICON} color="var(--capy-ink-3)" />
              {tx.profile}
            </span>
          </button>
          <button type="button" role="menuitem" className="capy-acct__item" onClick={act(onConfig)}>
            <span style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <Settings {...ICON} color="var(--capy-ink-3)" />
              {tx.config}
            </span>
          </button>
          <SegRow label={tx.theme}>
            {themeOptions.map((o) => (
              <button
                key={o.key}
                type="button"
                className={preference === o.key ? "on" : ""}
                aria-pressed={preference === o.key}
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
                className={font === o.key ? "on" : ""}
                aria-pressed={font === o.key}
                onClick={() => setFont(o.key)}
              >
                {o.label}
              </button>
            ))}
          </SegRow>
          <div style={{ height: 1, background: "var(--capy-divider)", margin: "4px 8px" }} />
          <button
            type="button"
            role="menuitem"
            className="capy-acct__item"
            style={{ color: "var(--capy-danger)" }}
            onClick={act(onLogout)}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <LogOut {...ICON} color="var(--capy-danger)" />
              {tx.logout}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}

export default CapyAccountMenu;
