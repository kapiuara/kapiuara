import { useEffect, type ReactNode } from "react";
import { Bell, LogOut, Settings, User } from "lucide-react";
import { useCapyTheme, type CapyFontKey } from "../../hooks/useCapyTheme";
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
  onLogout
}: CapyAccountMenuProps) {
  const { theme, toggle, font, setFont } = useCapyTheme();
  const dark = theme === "dark";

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
              Notificaciones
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
              Mi perfil
            </span>
          </button>
          <button type="button" role="menuitem" className="capy-acct__item" onClick={act(onConfig)}>
            <span style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <Settings {...ICON} color="var(--capy-ink-3)" />
              Configuración
            </span>
          </button>
          <SegRow label="Tema">
            <button
              type="button"
              className={dark ? "" : "on"}
              aria-pressed={!dark}
              onClick={() => {
                if (dark) toggle();
              }}
            >
              Claro
            </button>
            <button
              type="button"
              className={dark ? "on" : ""}
              aria-pressed={dark}
              onClick={() => {
                if (!dark) toggle();
              }}
            >
              Oscuro
            </button>
          </SegRow>
          <SegRow label="Fuente">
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
              Cerrar sesión
            </span>
          </button>
        </div>
      </div>
    </>
  );
}

export default CapyAccountMenu;
