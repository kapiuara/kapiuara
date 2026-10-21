import "./navigation.css";
import { useId, useRef, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { nextTabId, tabClasses, tabId, tabPanelId } from "./tabsLogic";
import { joinClasses } from "../rootProps";

/** Pestaña de `CapyTabs`. `Id` acota los ids (p. ej. una unión de literales). */
export type CapyTabItem<Id extends string = string> = {
  /** Id único de la pestaña (es el `value` cuando está activa). */
  id: Id;
  /** Texto visible de la pestaña. */
  label: ReactNode;
  /** Ícono (lucide-react) antes del label. */
  icon?: ReactNode | undefined;
  /** Contador en una píldora tras el label (p. ej. documentos adjuntos); `0` también se muestra. */
  count?: number | undefined;
};

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `role="tablist"`. `Id` se infiere de
 * `tabs` (o del `onChange`), sin escribir el argumento de tipo.
 */
export type CapyTabsProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "role" | "defaultValue"
> & {
  /** Pestañas, en orden; cada una con `id`, `label` e `icon` opcional. */
  tabs: CapyTabItem<Id>[];
  /** Id de la pestaña activa (controlado). */
  value: Id;
  /** Se llama con el `id` de la pestaña elegida (click o flechas). */
  onChange: (id: Id) => void;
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
export function CapyTabs<Id extends string = string>({
  tabs,
  value,
  onChange,
  className,
  idBase,
  onKeyDown: onKeyDownProp,
  ...rest
}: CapyTabsProps<Id>) {
  const autoBase = useId();
  const base = idBase ?? autoBase;
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active: value,
    deps: [tabs],
    findActive: (tablist) => tablist.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
  });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDownProp?.(e);
    if (e.defaultPrevented) return;
    const next = nextTabId(
      tabs.map((t) => t.id),
      value,
      e.key
    );
    if (next === undefined) return;
    e.preventDefault();
    onChange(next);
    refs.current[next]?.focus();
  };

  return (
    <div
      {...rest}
      ref={containerRef}
      className={joinClasses("capy-tabs", className)}
      role="tablist"
      onKeyDown={onKeyDown}
    >
      <span ref={indicatorRef} className="capy-tabs__indicator" aria-hidden="true" />
      {tabs.map((t) => {
        const on = t.id === value;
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
            {t.count !== undefined && (
              <>
                {/* El espacio separa label y número en el nombre accesible («Documentos 3»). */}{" "}
                <span className="capy-tabs__count">{t.count}</span>
              </>
            )}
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
  /** Clase del panel (`role="tabpanel"`). */
  className?: string;
  /** Contenido del panel. */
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
