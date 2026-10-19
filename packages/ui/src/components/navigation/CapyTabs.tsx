import "./navigation.css";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { nextTabId, tabClasses, tabId, tabPanelId } from "./tabsLogic";

export type CapyTabItem = { id: string; label: ReactNode; icon?: ReactNode };

export type CapyTabsProps = {
  tabs: CapyTabItem[];
  /** Id de la pestaña activa (controlado). */
  active: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  className?: string;
  /**
   * Base de ids para vincular cada tab con su `CapyTabPanel` (misma `idBase`). Con ella, cada tab
   * lleva `aria-controls`; sin ella, los tabs igual tienen id estable pero no apuntan a paneles
   * (el consumidor que pinta el contenido por su cuenta no queda con referencias rotas).
   */
  idBase?: string;
};

/**
 * Pestañas segmentadas de Suave (controladas), con navegación por teclado (activación automática).
 * Para el vínculo tab ↔ panel del patrón WAI-ARIA, pasar `idBase` y renderizar `CapyTabPanel`.
 */
export function CapyTabs({ tabs, active, onChange, ariaLabel, className, idBase }: CapyTabsProps) {
  const autoBase = useId();
  const base = idBase ?? autoBase;
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active,
    deps: [tabs],
    findActive: (tablist) => tablist.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
  });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = nextTabId(
      tabs.map((t) => t.id),
      active,
      e.key
    );
    if (next === undefined) return;
    e.preventDefault();
    onChange(next);
    refs.current[next]?.focus();
  };

  return (
    <div
      ref={containerRef}
      className={["capy-tabs", className].filter(Boolean).join(" ")}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
    >
      <span ref={indicatorRef} className="capy-tabs__indicator" aria-hidden="true" />
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[t.id] = el;
            }}
            type="button"
            id={tabId(base, t.id)}
            role="tab"
            aria-controls={idBase ? tabPanelId(idBase, t.id) : undefined}
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            className={tabClasses(on)}
            onClick={() => onChange(t.id)}
          >
            {t.icon}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export type CapyTabPanelProps = {
  /** Misma base que el `idBase` del `CapyTabs` que lo controla. */
  idBase: string;
  /** Id de la pestaña dueña del panel. */
  tabId: string;
  /** Si es el panel de la pestaña activa. Los inactivos quedan `hidden`. */
  active: boolean;
  /** Mantener montado el contenido de los paneles inactivos (conserva su estado). */
  keepMounted?: boolean;
  className?: string;
  children?: ReactNode;
};

/**
 * Panel de una pestaña (`role="tabpanel"`), nombrado por su tab vía `aria-labelledby` y enfocable
 * (`tabIndex=0`) para llegar al contenido con Tab. Los inactivos se renderizan `hidden` para que las
 * referencias `aria-controls` sigan siendo válidas.
 */
export function CapyTabPanel({
  idBase,
  tabId: owner,
  active,
  keepMounted = false,
  className,
  children
}: CapyTabPanelProps) {
  return (
    <div
      id={tabPanelId(idBase, owner)}
      role="tabpanel"
      aria-labelledby={tabId(idBase, owner)}
      tabIndex={0}
      hidden={!active}
      className={className}
    >
      {active || keepMounted ? children : null}
    </div>
  );
}

export default CapyTabs;
