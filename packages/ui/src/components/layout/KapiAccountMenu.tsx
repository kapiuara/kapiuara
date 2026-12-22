import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject
} from "react";
import { Bell, LogOut, Settings, User } from "lucide-react";
import type { KapiCloseReason } from "../closeReason";
import { useKapiTheme, type KapiThemePreference } from "../../hooks/useKapiTheme";
import { useLabels } from "../locale/KapiLocaleProvider";
import { initialsFrom } from "../display/avatarLogic";
import { useExitPresence } from "../overlays/useExitPresence";
import {
  enabledIndexes,
  focusedMenuIndex,
  menuKeyIntent,
  nextEnabledIndex
} from "../overlays/menuKeyboardLogic";
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import { isActionMenuItem, submenuKeyAction, type MenuActionItem } from "../overlays/menuButtonLogic";
import { MenuEntry, useMenuSubmenus } from "../overlays/menuList";
import { DEFAULT_LINK_LABELS } from "../locale/linkLabels";
import type { KapiRootProps } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { ACCOUNT_MENU_SLOTS } from "./accountMenuSlots";
import type { KapiLabelsOverride } from "../labelsLogic";
import "../overlays/KapiContextMenu.css";
import "./KapiAccountMenu.css";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useDismiss } from "../../hooks/useDismiss";
import { useFocusReturn } from "../../hooks/useFocusReturn";
import { activeElementOf } from "../../hooks/ownerDocument";
import { usePlacement } from "../../hooks/usePlacement";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { KapiOverlayPortal } from "../overlays/overlayPortal";
import {
  ACCOUNT_MENU_ESTIMATE,
  ACCOUNT_MENU_PLACEMENT,
  resolveAccountMenuPlacement,
  type KapiAccountMenuPlacement
} from "./accountMenuLogic";

export type KapiAccountMenuUser = {
  name: string;
  email: string;
  role?: string | undefined;
  /** Pisa las iniciales calculadas desde `name`. */
  initials?: string | undefined;
};

/**
 * Partes de `KapiAccountMenu` que acepta `classNames` (la cabecera del usuario, los ítems fijos, la
 * fila de tema y el encabezado de sección de los `items` propios).
 */
export type KapiAccountMenuClassNames = KapiClassNames<"accountMenu">;

export type { KapiAccountMenuPlacement } from "./accountMenuLogic";

/** Ítems fijos del menú de cuenta, para ocultarlos con `hideBuiltins`. */
export type KapiAccountMenuBuiltin = "notifications" | "profile" | "config" | "theme" | "logout";

/** `className`/`style` van al menú (`role="menu"`); `id` también (para el `aria-controls` del disparador). */
export type KapiAccountMenuProps = KapiRootProps<HTMLDivElement> & {
  /** Muestra u oculta el menú (controlado). */
  open: boolean;
  /** Pide cerrar el menú (Escape, click afuera o tras elegir una acción); el foco vuelve al disparador. */
  onClose: (reason: KapiCloseReason) => void;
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
  items?: readonly KapiMenuItem[] | undefined;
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
  /**
   * Dónde aparece. `"trigger"`: anclado a `triggerRef`, debajo (o arriba si no entra) y alineado al
   * borde que tenga lugar, portaleado a la raíz `.kapi` y acotado al viewport. `"rail"`: la posición
   * fija junto al rail (abajo a la izquierda; en celular, encima de la barra inferior). `"auto"`
   * elige `"trigger"` si hay `triggerRef` y el disparador NO está dentro de un `.kapi-rail`, y
   * `"rail"` en otro caso, así el menú del rail se ve igual que siempre y un disparador en una
   * barra superior abre pegado a él. Sin `triggerRef` no hay ancla y siempre es `"rail"`.
   * @default "auto"
   */
  placement?: KapiAccountMenuPlacement | undefined;
  /**
   * Clases por parte (`root`, `head`, `item`, `label`…, más `itemHeader` para el encabezado de
   * sección de `items`): `classNames={{ item: "mi-fila" }}`. Se suman a las propias, sin
   * reemplazarlas. Cada parte además lleva `data-slot="accountMenu-<parte>"`. Los ítems de `items`
   * los dibuja el renderer compartido de menús: salen con las partes de `contextMenu` y no reciben
   * estas clases.
   */
  classNames?: KapiAccountMenuClassNames | undefined;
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

type SegProps = {
  label: string;
  children: ReactNode;
  /** Las clases por parte del menú: la fila es suya (`row`, `rowLabel`, `segmented`), no de otro componente. */
  classNames?: KapiAccountMenuClassNames | undefined;
};

/** Fila de opciones exclusivas (tema, fuente): `group` nombrado por su etiqueta, con `menuitemradio`. */
const SegRow = ({ label, children, classNames }: SegProps) => {
  const labelId = useId();
  return (
    <div {...slot(ACCOUNT_MENU_SLOTS, "row", classNames)} role="group" aria-labelledby={labelId}>
      <span id={labelId} {...slot(ACCOUNT_MENU_SLOTS, "rowLabel", classNames)}>
        {label}
      </span>
      <div {...slot(ACCOUNT_MENU_SLOTS, "segmented", classNames)}>{children}</div>
    </div>
  );
};

const ITEM_SELECTOR = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]';
const NO_ITEMS: readonly KapiMenuItem[] = [];
const NO_HIDDEN: readonly KapiAccountMenuBuiltin[] = [];
const NO_TRIGGER: RefObject<HTMLElement | null> = { current: null };
const REGION_STYLE = { display: "contents" } as const;

/**
 * Menú de cuenta: popover que nace del botón "Cuenta" del rail o de un disparador propio
 * (`triggerRef`), al que se ancla fuera del rail (ver `placement`). Controlado por
 * `open`; el tema y la fuente se leen y cambian con `useKapiTheme`. Se cierra con
 * click afuera (backdrop) o Escape. Abierto va dentro de una región con el mismo nombre
 * (`role="region"`), así no queda fuera de todo landmark cuando se portalea.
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
  placement = "auto",
  className,
  classNames,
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
  // Sigue montado mientras anima la salida (el CSS de `data-closing` define la duración).
  const { present, closing } = useExitPresence(open, menuRef);

  // Anclado: raíz `.kapi` del disparador como destino del portal (`null` = posición del rail, en el
  // lugar del árbol donde lo puso la app). Se decide al abrir y se conserva durante la salida.
  const [anchorRoot, setAnchorRoot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const trigger = triggerRef?.current ?? null;
    const mode = resolveAccountMenuPlacement(placement, trigger);
    setAnchorRoot(mode === "trigger" ? resolveKapiRoot(trigger) : null);
  }, [open, placement, triggerRef]);
  const anchored = anchorRoot !== null;
  const { style: placeStyle } = usePlacement({
    open: present,
    enabled: anchored,
    anchor: triggerRef ?? NO_TRIGGER,
    floatingRef: menuRef,
    estimate: ACCOUNT_MENU_ESTIMATE,
    // El menú toma el foco al abrir: oculto no podría recibirlo.
    hideUntilPlaced: false,
    ...ACCOUNT_MENU_PLACEMENT
  });

  // Ítems del menú raíz en orden visual: sin los de un submenú abierto (están dentro de su DOM).
  const items = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []).filter(
      (el) => el.closest('[role="menu"]') === menuRef.current
    );
  const enabledOf = (list: HTMLElement[]) =>
    enabledIndexes(list.length, (i) => list[i]!.getAttribute("aria-disabled") === "true");

  // Al abrir recuerda quién tenía el foco (o usa `triggerRef`): Escape o elegir lo devuelven ahí.
  const { restore: returnFocus } = useFocusReturn(open, { container: menuRef, target: triggerRef });
  const closeAndReturn = (reason: KapiCloseReason) => {
    onClose(reason);
    returnFocus();
  };

  // Al abrir: enfocar el primer ítem (otra vez si el menú pasó al portal, que lo vuelve a montar).
  useEffect(() => {
    if (!open) return;
    const list = items();
    list[enabledOf(list)[0] ?? -1]?.focus();
  }, [open, anchored]);

  // Escape por la pila compartida (con el foco adentro o afuera del menú: dentro de un modal cierra solo
  // el menú; con el foco adentro no llega a los ancestros de la app); el clic afuera es del backdrop.
  const onLayerKeyDown = useDismiss(open, {
    zones: [menuRef],
    outside: false,
    onDismiss: (reason) => closeAndReturn(reason)
  });

  if (!present) return null;

  // Cada acción cierra el menú (y devuelve el foco al disparador) además de ejecutar su callback.
  const act = (fn?: () => void) => () => {
    fn?.();
    closeAndReturn("item-selected");
  };

  const onMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const intent = menuKeyIntent(e.key);
    if (intent.kind === "move") {
      e.preventDefault();
      const list = items();
      const next = nextEnabledIndex(
        focusedMenuIndex(activeElementOf(e.currentTarget)),
        intent.dir,
        enabledOf(list)
      );
      list[next]?.focus();
    } else if (
      submenuKeyAction(e.key, { hasSubmenu: focusedSubmenuParent() >= 0, nested: false }) === "open"
    ) {
      e.preventDefault();
      subs.openSub(focusedSubmenuParent(), true);
    } else if (intent.kind === "close" && !intent.returnFocus) {
      // Tab: el ítem enfocado se desmonta al cerrar, así que el foco pasa antes al disparador y el Tab
      // nativo (sin preventDefault) sigue desde ahí en vez de caer en body.
      returnFocus();
      onClose("outside");
    } else {
      onLayerKeyDown(e);
    }
  };

  // Ítem propio con submenú que tiene el foco (índice en `customItems`), o -1.
  const focusedSubmenuParent = () => {
    const focused = activeElementOf(menuRef.current);
    const i = subs.itemEls.current.findIndex((el) => el !== null && el === focused);
    return i >= 0 && subs.hasSubmenu(i) ? i : -1;
  };

  const onCustomActivate = (item: MenuActionItem, event: MouseEvent<HTMLElement>) => {
    item.onClick?.(event);
    if (!item.keepOpen) closeAndReturn("item-selected");
  };

  // Índice de recorrido (`data-menu-index`) en orden visual, para `focusedMenuIndex`.
  let itemIndex = 0;
  const itemProps = () => ({ tabIndex: -1, "data-menu-index": itemIndex++ });

  // Región con nombre alrededor del menú: portaleado a la raíz `.kapi` queda fuera de todo
  // landmark y la regla `region` de axe lo marca. `display: contents` la deja fuera del layout (el
  // backdrop y el menú se posicionan igual que sin ella) y conserva su rol en el árbol de
  // accesibilidad; `role="menu"` y el teclado no cambian.
  const menu = (
    <div role="region" aria-label={tx.menu} style={REGION_STYLE}>
      {/*
        Se llama `__backdrop` pero NO es una cortina: no tiene color (`inset: 0` y nada más), existe
        para atrapar el clic. El usuario ve la página detrás y le apunta a eso, así que la razón es
        `outside` y no `backdrop`, que el vocabulario reserva para el fondo OSCURECIDO de un diálogo.
        No lo "corrijas" mirando el nombre de la clase.
      */}
      <div
        {...slot(ACCOUNT_MENU_SLOTS, "backdrop", classNames)}
        data-closing={closing || undefined}
        onClick={() => onClose("outside")}
        aria-hidden="true"
      />
      <div
        ref={menuRefs}
        id={id}
        {...slot(ACCOUNT_MENU_SLOTS, "root", classNames, className)}
        style={anchored ? { ...style, ...placeStyle } : style}
        role="menu"
        data-placement={anchored ? "trigger" : "rail"}
        data-closing={closing || undefined}
        inert={closing || undefined}
        aria-label={tx.menu}
        onKeyDown={onMenuKeyDown}
      >
        <div {...slot(ACCOUNT_MENU_SLOTS, "head", classNames)}>
          <span {...slot(ACCOUNT_MENU_SLOTS, "avatar", classNames)}>
            {user.initials ?? initialsFrom(user.name)}
          </span>
          <div {...slot(ACCOUNT_MENU_SLOTS, "who", classNames)}>
            <div {...slot(ACCOUNT_MENU_SLOTS, "name", classNames)}>{user.name}</div>
            <div {...slot(ACCOUNT_MENU_SLOTS, "email", classNames)}>
              {user.role ? `${user.email} · ${user.role}` : user.email}
            </div>
          </div>
        </div>
        <div {...slot(ACCOUNT_MENU_SLOTS, "body", classNames)}>
          {shows("notifications") && (
            <button
              type="button"
              role="menuitem"
              {...itemProps()}
              {...slot(ACCOUNT_MENU_SLOTS, "item", classNames)}
              onClick={act(onNotifications)}
            >
              <span {...slot(ACCOUNT_MENU_SLOTS, "label", classNames)}>
                <Bell {...ICON} color="var(--kapi-ink-3)" />
                {tx.notifications}
              </span>
              {notificationsCount > 0 && (
                <span {...slot(ACCOUNT_MENU_SLOTS, "badge", classNames)}>{notificationsCount}</span>
              )}
            </button>
          )}
          {shows("profile") && (
            <button
              type="button"
              role="menuitem"
              {...itemProps()}
              {...slot(ACCOUNT_MENU_SLOTS, "item", classNames)}
              onClick={act(onProfile)}
            >
              <span {...slot(ACCOUNT_MENU_SLOTS, "label", classNames)}>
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
              {...slot(ACCOUNT_MENU_SLOTS, "item", classNames)}
              onClick={act(onConfig)}
            >
              <span {...slot(ACCOUNT_MENU_SLOTS, "label", classNames)}>
                <Settings {...ICON} color="var(--kapi-ink-3)" />
                {tx.config}
              </span>
            </button>
          )}
          {customItems.map((it, i) => {
            if (it.sep)
              return (
                <div key={`s${i}`} role="separator" {...slot(ACCOUNT_MENU_SLOTS, "separator", classNames)} />
              );
            if (!isActionMenuItem(it))
              return (
                <div
                  key={`h${i}`}
                  role="presentation"
                  {...slot(ACCOUNT_MENU_SLOTS, "itemHeader", classNames)}
                >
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
                // El `onClose` de la fila sería el Tab que se va del menú (`MenuList` sólo pide
                // cierre por Tab). Ojo: medido, NO se alcanza — el keydown de este menú atiende el
                // Tab antes, y mutar esta línea no pone ningún test en rojo. La razón es `outside`
                // por consistencia con ese camino, no porque haya un test que la fije.
                onClose={(returnFocus) => (returnFocus ? closeAndReturn("outside") : onClose("outside"))}
              />
            );
          })}
          {shows("theme") && (
            <SegRow label={tx.theme} classNames={classNames}>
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
          {shows("logout") && <div role="separator" {...slot(ACCOUNT_MENU_SLOTS, "separator", classNames)} />}
          {shows("logout") && (
            <button
              type="button"
              role="menuitem"
              {...itemProps()}
              {...slot(ACCOUNT_MENU_SLOTS, "item", classNames, "kapi-acct__item--danger")}
              onClick={act(onLogout)}
            >
              <span {...slot(ACCOUNT_MENU_SLOTS, "label", classNames)}>
                <LogOut {...ICON} color="var(--kapi-danger)" />
                {tx.logout}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
  return anchored ? <KapiOverlayPortal root={anchorRoot}>{menu}</KapiOverlayPortal> : menu;
}
