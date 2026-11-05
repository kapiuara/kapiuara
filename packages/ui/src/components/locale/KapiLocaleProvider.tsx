import { createContext, useContext, useMemo, type ReactNode } from "react";
import { withLabels, type KapiLabelsOverride } from "../labelsLogic";
import type { KapiLabelOverrides, KapiLabelRegistry } from "./labelRegistry";
import { isWeekday, resolveFormatLocale, weekStartForLocale, type KapiWeekday } from "./localeLogic";
import type { KapiDir } from "../../hooks/directionLogic";

type KapiLocaleValue = {
  locale: string | undefined;
  labels: KapiLabelOverrides;
  weekStartsOn: KapiWeekday | undefined;
  dir: KapiDir | undefined;
};

// Sin provider el contexto es `null`: los componentes usan sus defaults y nada más (costo cero).
const LocaleContext = createContext<KapiLocaleValue | null>(null);

export type KapiLocaleProviderProps = {
  /**
   * Locale BCP 47 (`"es-AR"`, `"en-US"`…) de los formatos (fechas, fecha relativa, números,
   * tamaños, nombres del calendario) y de las comparaciones. Sin valor: los formatos usan `"es"`
   * y las comparaciones de KapiTable el locale del runtime.
   */
  locale?: string | undefined;
  /**
   * Primer día de la semana de los calendarios (0 = domingo … 6 = sábado, como `Date#getDay`).
   * Sin valor se deriva de `locale` (`Intl.Locale#getWeekInfo`); sin locale o sin soporte, lunes.
   * La prop `weekStartsOn` de cada calendario le gana.
   */
  weekStartsOn?: KapiWeekday | undefined;
  /**
   * Dirección del texto que lee `useKapiDir`. No dibuja nada: el `dir` del DOM va en la raíz
   * `.kapi` (KapiShell lo toma de acá si no recibe uno propio).
   */
  dir?: KapiDir | undefined;
  /**
   * Textos por clave del registro, cada uno parcial: `{ table: { empty: "No data" } }`.
   * Defínelo fuera del render (o memoízalo): un objeto nuevo por render re-renderiza a todos.
   */
  labels?: KapiLabelOverrides | undefined;
  /** Subárbol que usa estos textos. */
  children: ReactNode;
};

const NO_LABELS: KapiLabelOverrides = {};

/**
 * Un solo lugar para localizar o pisar el copy del DS. Precedencia por clave:
 * defaults del componente < provider < prop `labels` del componente.
 * Se puede anidar: el provider interno reemplaza al externo (no se mezclan).
 */
export function KapiLocaleProvider({
  locale,
  labels = NO_LABELS,
  weekStartsOn,
  dir,
  children
}: KapiLocaleProviderProps) {
  const value = useMemo(() => ({ locale, labels, weekStartsOn, dir }), [locale, labels, weekStartsOn, dir]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Locale del `KapiLocaleProvider` más cercano, o `undefined` (= el del runtime) sin provider. */
export const useKapiLocale = (): string | undefined => useContext(LocaleContext)?.locale;

/**
 * Locale listo para `Intl` en los formatos: el del provider (canonicalizado) o `"es"` sin provider,
 * sin locale o con uno inválido. Es el único lugar donde los componentes leen el locale para formatear.
 */
export const useKapiFormatLocale = (): string => resolveFormatLocale(useKapiLocale());

/**
 * Primer día de la semana (0 = domingo … 6 = sábado): `prop` del componente < provider
 * `weekStartsOn` < el del locale del provider < lunes. Un valor fuera de 0..6 se ignora.
 */
export const useKapiWeekStart = (prop?: KapiWeekday): KapiWeekday => {
  const ctx = useContext(LocaleContext);
  if (isWeekday(prop)) return prop;
  if (isWeekday(ctx?.weekStartsOn)) return ctx.weekStartsOn;
  return weekStartForLocale(ctx?.locale);
};

/** `dir` del `KapiLocaleProvider` más cercano, o `undefined` sin provider (o sin `dir`). */
export const useKapiDir = (): KapiDir | undefined => useContext(LocaleContext)?.dir;

/**
 * Textos resueltos de un componente: `defaults` < provider (por `key`) < `prop`.
 * Una clave en `undefined` (en el provider o en la prop) no borra el valor anterior.
 * Llamalo en el tope del componente (es un hook). El resultado es estable mientras no cambien
 * `defaults`, el override del provider ni `prop`.
 */
export function useLabels<K extends keyof KapiLabelRegistry, L extends Partial<KapiLabelRegistry[K]>>(
  key: K,
  defaults: L,
  prop?: KapiLabelsOverride<L>
): L {
  const override = useContext(LocaleContext)?.labels[key] as KapiLabelsOverride<L> | undefined;
  return useMemo(
    () => (override ? withLabels(withLabels(defaults, override), prop) : withLabels(defaults, prop)),
    [defaults, override, prop]
  );
}
