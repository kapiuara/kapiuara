import "./navigation.css";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { nextTabId, tabClasses } from "./tabsLogic";

export type CapyTabItem = { id: string; label: ReactNode; icon?: ReactNode };

export type CapyTabsProps = {
  tabs: CapyTabItem[];
  /** Id de la pestaña activa (controlado). */
  active: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  className?: string;
};

/** Pestañas segmentadas de Suave (controladas), con navegación por teclado. */
export function CapyTabs({ tabs, active, onChange, ariaLabel, className }: CapyTabsProps) {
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
            role="tab"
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

export default CapyTabs;
