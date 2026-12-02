// Lógica pura compartida por los diálogos (Modal, Confirm, Loading, Offcanvas).
// Sin React ni DOM real: es lo que se testea.
import { isKapiWidthName, resolveWidth, type KapiWidth } from "../scaleLogic";

export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

/**
 * Normaliza un ancho: número → px, string numérico → px, otro string → tal cual
 * (`"40rem"`, `"min(520px, 90vw)"`). Vacío / inválido → `fallback`.
 */
export const toCssSize = (size: number | string | undefined, fallback: string): string => {
  if (typeof size === "number") return Number.isFinite(size) && size > 0 ? `${size}px` : fallback;
  const text = size?.trim();
  if (!text) return fallback;
  return /^\d+(\.\d+)?$/.test(text) ? `${text}px` : text;
};

/**
 * Un ancho de overlay: un nombre de la escala (`sm` … `xl`, `--kapi-width-*`) o `"full"` (100%), y si
 * no, lo mismo que `toCssSize` (número → px, string numérico → px, otro string tal cual).
 */
export const toCssWidth = (width: KapiWidth | undefined, fallback: string): string =>
  isKapiWidthName(width) || width === "full" ? (resolveWidth(width) as string) : toCssSize(width, fallback);

export type DialogNameInput = {
  /** id del título visible del header. */
  titleId: string;
  /** Título del header; si es string sirve de nombre cuando no hay header. */
  title: unknown;
  /** Sin header visible. */
  hideHeader: boolean;
  "aria-label"?: string | undefined;
  "aria-labelledby"?: string | undefined;
};

/**
 * Nombre accesible de un diálogo (KapiModal, KapiSplitModal). Precedencia: `aria-labelledby` del
 * consumidor > `aria-label` del consumidor > título del header visible (por id) > título string
 * (sin header). Nunca emite los dos atributos a la vez.
 */
export const dialogNameProps = ({
  titleId,
  title,
  hideHeader,
  "aria-label": label,
  "aria-labelledby": labelledBy
}: DialogNameInput): { "aria-labelledby": string | undefined; "aria-label": string | undefined } => {
  if (labelledBy !== undefined) return { "aria-labelledby": labelledBy, "aria-label": undefined };
  if (label !== undefined) return { "aria-labelledby": undefined, "aria-label": label };
  if (!hideHeader) return { "aria-labelledby": titleId, "aria-label": undefined };
  return { "aria-labelledby": undefined, "aria-label": typeof title === "string" ? title : undefined };
};

export type KapiModalSize = "sm" | "md" | "lg" | "full";

const MODAL_SIZE_CLASS: Record<KapiModalSize, string> = {
  sm: " kapi-modal--sm",
  md: "",
  lg: " kapi-modal--lg",
  full: " kapi-modal--full"
};

/** Clases de la tarjeta del modal (mismas del original). */
export const modalClasses = (size: KapiModalSize = "md", className = ""): string =>
  `kapi-modal${MODAL_SIZE_CLASS[size] ?? ""}${className ? ` ${className}` : ""}`;

/**
 * transform-origin ("x y") a partir del rect de un botón disparador y el viewport:
 * tercios izquierdo/centro/derecho y arriba/centro/abajo. Se pasa al modal vía
 * `className="kapi-modal--origin"` + `style={{ transformOrigin }}` para que "crezca"
 * desde el botón (misma heurística de la referencia).
 */
export const originFromRect = (
  rect: { left: number; top: number; width: number },
  viewport: { width: number; height: number }
): string => {
  const cx = rect.left + rect.width / 2;
  const x = cx < viewport.width / 3 ? "left" : cx > (2 * viewport.width) / 3 ? "right" : "center";
  const y =
    rect.top < viewport.height / 3 ? "top" : rect.top > (2 * viewport.height) / 3 ? "bottom" : "center";
  return `${x} ${y}`;
};

/** "0.28s" → 280, "150ms" → 150. Valor inválido → 0. */
export const parseCssTime = (token: string): number => {
  const match = /^\s*(-?\d*\.?\d+)(ms|s)\s*$/.exec(token);
  if (!match) return 0;
  const n = Number(match[1]);
  return match[2] === "s" ? n * 1000 : n;
};

/**
 * Duración total más larga (delay + duration) de una lista de transiciones
 * (`getComputedStyle().transitionDuration` / `.transitionDelay`). Las listas se
 * repiten cíclicamente como define CSS. 0 = nada que esperar.
 */
export const maxTransitionMs = (durations: string, delays: string): number => {
  const d = durations.split(",").map(parseCssTime);
  const w = delays.split(",").map(parseCssTime);
  const count = Math.max(d.length, w.length);
  let max = 0;
  for (let i = 0; i < count; i += 1) {
    const total = (d[i % d.length] ?? 0) + (w[i % w.length] ?? 0);
    if (total > max) max = total;
  }
  return max;
};

/* ---------------------------- bloqueo de scroll --------------------------- */

export type ScrollLockTarget = { style: { overflow: string; paddingRight: string } };

export type ScrollLockDeps = {
  getTarget: () => ScrollLockTarget | null;
  /** Ancho de la barra de scroll y padding-right actual (px) para evitar el salto de layout. */
  measure: () => { scrollbar: number; padding: number };
};

/**
 * Bloqueo de scroll con contador de referencias: varios diálogos apilados lo
 * adquieren a la vez y sólo el último en soltarlo restaura el estilo original.
 */
export const createScrollLock = ({ getTarget, measure }: ScrollLockDeps) => {
  let count = 0;
  let saved: { overflow: string; paddingRight: string } | null = null;

  const acquire = (): (() => void) => {
    count += 1;
    if (count === 1) {
      const target = getTarget();
      if (target) {
        saved = { overflow: target.style.overflow, paddingRight: target.style.paddingRight };
        const { scrollbar, padding } = measure();
        target.style.overflow = "hidden";
        if (scrollbar > 0) target.style.paddingRight = `${padding + scrollbar}px`;
      }
    }
    let released = false;
    return () => {
      if (released) return;
      released = true;
      count = Math.max(0, count - 1);
      if (count === 0 && saved) {
        const target = getTarget();
        if (target) {
          target.style.overflow = saved.overflow;
          target.style.paddingRight = saved.paddingRight;
        }
        saved = null;
      }
    };
  };

  return { acquire, getCount: () => count };
};

/* ------------------------------ vías de cierre ----------------------------- */

export type DismissInput = {
  /** Atajo: `false` apaga Escape, fondo y X salvo que cada uno venga explícito. Default true. */
  dismissible?: boolean | undefined;
  closeOnEscape?: boolean | undefined;
  closeOnBackdrop?: boolean | undefined;
  closeButton?: boolean | undefined;
};

export type DismissResolved = { closeOnEscape: boolean; closeOnBackdrop: boolean; closeButton: boolean };

/**
 * Vías de cierre de un diálogo (Modal, SplitModal, Offcanvas, CanvasForm). Cada prop explícita gana;
 * la que falta toma el valor de `dismissible` (default true).
 */
export const resolveDismiss = ({
  dismissible = true,
  closeOnEscape,
  closeOnBackdrop,
  closeButton
}: DismissInput): DismissResolved => ({
  closeOnEscape: closeOnEscape ?? dismissible,
  closeOnBackdrop: closeOnBackdrop ?? dismissible,
  closeButton: closeButton ?? dismissible
});

/** Selector de lo que un usuario puede accionar dentro de un diálogo bloqueante. */
const ACTIONABLE = "button:not([disabled]), a[href], [role='button'], input[type='submit']";

/**
 * Aviso de desarrollo: un diálogo sin X ni Escape tiene que traer al menos un control propio para
 * salir; si no, el usuario queda atrapado. `false` = no hay de qué avisar.
 */
export const isTrappedDialog = (resolved: DismissResolved, root: ParentNode | null): boolean =>
  !resolved.closeButton &&
  !resolved.closeOnEscape &&
  root !== null &&
  root.querySelector(ACTIONABLE) === null;
