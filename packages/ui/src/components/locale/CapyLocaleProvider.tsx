import { createContext, useContext, useMemo, type ReactNode } from "react";
import { withLabels, type CapyLabelsOverride } from "../labelsLogic";
import type { CapyLabelOverrides, CapyLabelRegistry } from "./labelRegistry";

type CapyLocaleValue = { locale: string | undefined; labels: CapyLabelOverrides };

// Sin provider el contexto es `null`: los componentes usan sus defaults y nada más (costo cero).
const LocaleContext = createContext<CapyLocaleValue | null>(null);

export type CapyLocaleProviderProps = {
  /** Locale BCP 47 (`"es-AR"`, `"en"`…) para comparaciones/formatos. Sin valor = el del runtime. */
  locale?: string | undefined;
  /**
   * Textos por clave del registro, cada uno parcial: `{ table: { empty: "No data" } }`.
   * Defínelo fuera del render (o memoízalo): un objeto nuevo por render re-renderiza a todos.
   */
  labels?: CapyLabelOverrides | undefined;
  /** Subárbol que usa estos textos. */
  children: ReactNode;
};

const NO_LABELS: CapyLabelOverrides = {};

/**
 * Un solo lugar para localizar o pisar el copy del DS. Precedencia por clave:
 * defaults del componente < provider < prop `labels` del componente.
 * Se puede anidar: el provider interno reemplaza al externo (no se mezclan).
 */
export function CapyLocaleProvider({ locale, labels = NO_LABELS, children }: CapyLocaleProviderProps) {
  const value = useMemo(() => ({ locale, labels }), [locale, labels]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Locale del `CapyLocaleProvider` más cercano, o `undefined` (= el del runtime) sin provider. */
export const useCapyLocale = (): string | undefined => useContext(LocaleContext)?.locale;

/**
 * Textos resueltos de un componente: `defaults` < provider (por `key`) < `prop`.
 * Una clave en `undefined` (en el provider o en la prop) no borra el valor anterior.
 * Llamalo en el tope del componente (es un hook). El resultado es estable mientras no cambien
 * `defaults`, el override del provider ni `prop`.
 */
export function useLabels<K extends keyof CapyLabelRegistry, L extends Partial<CapyLabelRegistry[K]>>(
  key: K,
  defaults: L,
  prop?: CapyLabelsOverride<L>
): L {
  const override = useContext(LocaleContext)?.labels[key] as CapyLabelsOverride<L> | undefined;
  return useMemo(
    () => (override ? withLabels(withLabels(defaults, override), prop) : withLabels(defaults, prop)),
    [defaults, override, prop]
  );
}
