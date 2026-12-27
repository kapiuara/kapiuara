import type { KapiClassNames } from "../slotCatalog";
import {
  useEffect,
  useId,
  useRef,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type Ref
} from "react";
import { focusableWithin } from "../../hooks/focusLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { rootNodeOf } from "../../hooks/ownerDocument";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { errorFocusTarget } from "./errorSummaryLogic";
import { ERROR_SUMMARY_SLOTS } from "./errorSummarySlots";
import "./KapiErrorSummary.css";

/** Partes de `KapiErrorSummary` que acepta `classNames` (`root`, `title`, `count`, `list`, `item`, `link`, `label`, `message`). */
export type KapiErrorSummaryClassNames = KapiClassNames<"errorSummary">;

export type KapiErrorSummaryLabels = {
  /** Título del resumen cuando no se pasa `title`. */
  title: string;
  /** Cuántos errores hay, debajo del título. */
  count: (count: number) => string;
};

export const DEFAULT_ERROR_SUMMARY_LABELS: KapiErrorSummaryLabels = {
  title: "Revisa estos datos antes de seguir",
  count: (count) => (count === 1 ? "Hay 1 error." : `Hay ${count} errores.`)
};

/** Un texto que ya termina en un signo no lleva «:» detrás. */
const endsClosed = (label: ReactNode): boolean => typeof label === "string" && /[?!.:…]\s*$/.test(label);

/** Un error del resumen. */
export type KapiErrorSummaryItem = {
  /** Id del campo con el error (o del elemento a enfocar). Si es un grupo (`<fieldset>`), se enfoca su primer control. */
  id: string;
  /** Mensaje del error. */
  message: ReactNode;
  /** Nombre del campo, antes del mensaje. Lleva «:» detrás, salvo que ya termine en un signo (`?`, `!`, `.`, `:`). */
  label?: ReactNode;
};

/** Atributos nativos (`id`, `style`, `data-*`, `aria-*`…) van a la región; `role` y `tabIndex` son propios. */
export type KapiErrorSummaryProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "role" | "children" | "onSelect" | "tabIndex"
> & {
  /** Ref al `<div>` raíz del resumen. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `title`, `count`, `list`, `item`, `link`, `label`, `message`). Se suman a las propias. */
  classNames?: KapiErrorSummaryClassNames | undefined;
  /** Errores a listar, uno por campo inválido. Sin errores no se dibuja nada. */
  errors: readonly KapiErrorSummaryItem[];
  /** Título del resumen. Sin la prop, el de `labels` («Revisa estos datos antes de seguir»). */
  title?: ReactNode;
  /**
   * El resumen toma el foco para que el lector de pantalla lo lea: al aparecer y cada vez que llega
   * una lista NUEVA con errores (un envío más que sigue fallando). Re-dibujar con la misma lista no
   * mueve el foco.
   * @default true
   */
  focusOnMount?: boolean | undefined;
  /** Se llama con el id del error elegido, antes de mover el foco a su campo. */
  onSelect?: ((id: string) => void) | undefined;
  /** Textos fijos (clave `errorSummary`). */
  labels?: KapiLabelsOverride<KapiErrorSummaryLabels> | undefined;
};

/** Enfocable sin `tabindex` propio: con `tabIndex` < 0 y sin atributo, `focus()` no hace nada. */
const ensureFocusable = (el: HTMLElement) => {
  if (el.tabIndex < 0 && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
};

/**
 * Resumen de errores al intentar seguir (un formulario, un paso de un asistente o de una encuesta),
 * al estilo del «error summary» de GOV.UK: un aviso `role="alert"` con un enlace por error que lleva
 * el foco al campo. Toma el foco al aparecer. Sin errores no renderiza nada.
 */
export const KapiErrorSummary = ({
  ref,
  classNames,
  className,
  errors,
  title,
  focusOnMount = true,
  onSelect,
  labels,
  ...rest
}: KapiErrorSummaryProps) => {
  const tx = useLabels("errorSummary", DEFAULT_ERROR_SUMMARY_LABELS, labels);
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergedRefs(rootRef, ref);
  const hasErrors = errors.length > 0;

  useEffect(() => {
    if (hasErrors && focusOnMount) rootRef.current?.focus();
  }, [errors, hasErrors, focusOnMount]);

  if (!hasErrors) return null;

  const select = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    onSelect?.(id);
    const root = rootNodeOf(event.currentTarget);
    const el = (root?.getElementById(id) ?? null) as HTMLElement | null;
    const target = errorFocusTarget(el, () => focusableWithin(el)[0] ?? null);
    if (!target) return;
    ensureFocusable(target);
    target.focus({ preventScroll: true });
    target.scrollIntoView?.({ block: "center" });
  };

  return (
    <div
      {...rest}
      ref={mergedRef}
      {...slot(ERROR_SUMMARY_SLOTS, "root", classNames, className)}
      role="alert"
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <h2 {...slot(ERROR_SUMMARY_SLOTS, "title", classNames)} id={titleId}>
        {title === undefined ? tx.title : title}
      </h2>
      <p {...slot(ERROR_SUMMARY_SLOTS, "count", classNames)}>{tx.count(errors.length)}</p>
      <ul {...slot(ERROR_SUMMARY_SLOTS, "list", classNames)}>
        {errors.map((error) => (
          <li key={error.id} {...slot(ERROR_SUMMARY_SLOTS, "item", classNames)}>
            <a
              {...slot(ERROR_SUMMARY_SLOTS, "link", classNames)}
              href={`#${error.id}`}
              onClick={(event) => select(event, error.id)}
            >
              {error.label != null && error.label !== false && (
                <span
                  {...slot(
                    ERROR_SUMMARY_SLOTS,
                    "label",
                    classNames,
                    endsClosed(error.label) && "kapi-error-summary__label--closed"
                  )}
                >
                  {error.label}
                </span>
              )}
              <span {...slot(ERROR_SUMMARY_SLOTS, "message", classNames)}>{error.message}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};
