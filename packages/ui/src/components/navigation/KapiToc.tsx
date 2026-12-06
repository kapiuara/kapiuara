import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, HTMLAttributes, MouseEvent, Ref } from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { docOf, winOf } from "../../hooks/ownerDocument";
import { onViewportChange } from "../../hooks/rafThrottle";
import { useControllableState } from "../../hooks/useControllableState";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { TOC_SLOTS } from "./tocSlots";
import { activeTocId, isAtBottom, visibleTocItems, type KapiTocItem } from "./tocLogic";
import "./KapiToc.css";

export type { KapiTocItem, KapiTocPosition } from "./tocLogic";

/** Textos de `KapiToc`; se pisan con `labels` o el `KapiLocaleProvider`. */
export type KapiTocLabels = {
  /** Nombre accesible de la navegación. */
  region: string;
};

export const DEFAULT_TOC_LABELS: KapiTocLabels = {
  region: "En esta página"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<nav>` raíz. */
export type KapiTocProps = Omit<HTMLAttributes<HTMLElement>, "children" | "onChange"> & {
  /** Ref al `<nav>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
  /** Los títulos, en el orden en que aparecen en la página. */
  items: readonly KapiTocItem[];
  /** Id del título activo. Con esto manda la app (el router, normalmente) y el scroll no decide. */
  activeId?: string | null | undefined;
  /** Avisa cuándo cambia el título activo, lo decida el scroll o un clic. */
  onActiveIdChange?: ((id: string) => void) | undefined;
  /** Alto del header pegajoso, en px: el título se activa ese tanto antes. @default 0 */
  offset?: number | undefined;
  /**
   * Pegajoso: el índice acompaña el scroll (`position: sticky`, a `offset` px del borde de arriba) y,
   * si es más largo que la pantalla, scrollea solo. Para la columna lateral de un documento.
   */
  sticky?: boolean | undefined;
  /** Nivel máximo de encabezado que entra (2 = sólo `<h2>`). @default 3 */
  maxLevel?: number | undefined;
  /** Título visible sobre la lista. Sin esto, el nombre va sólo al lector de pantalla. */
  heading?: string | undefined;
  /** Textos propios; pisan los del `KapiLocaleProvider` y los defaults. */
  labels?: KapiLabelsOverride<KapiTocLabels> | undefined;
  /** Clases por parte (`root`, `heading`, `list`, `item`, `link`). Se suman a las propias. */
  classNames?: KapiClassNames<"toc"> | undefined;
};

/**
 * Índice de la página con seguimiento del scroll (scrollspy).
 *
 * **Un solo juego de listeners, no un observer por título.** Se mide con `onViewportChange`, que
 * agrupa a todos los suscriptores de la ventana en un recálculo por frame; con un
 * `IntersectionObserver` por ítem, una página de cuarenta títulos crea cuarenta observers, y aun
 * así hay que resolver a mano cuál gana cuando dos entran en el mismo frame.
 *
 * **La decisión de cuál está activo es pura** (`activeTocId`) y ahí viven los tres bordes que se
 * sienten rotos cuando faltan: arriba de todo gana el primero, al fondo gana el último aunque no
 * haya llegado al tope, y un scroll exacto sobre un título lo marca a él.
 *
 * Pasando `activeId` el componente queda controlado y el scroll deja de decidir: es lo que hace
 * falta cuando el id activo lo manda el router.
 */
export function KapiToc({
  items,
  activeId,
  onActiveIdChange,
  offset = 0,
  sticky = false,
  maxLevel = 3,
  heading,
  labels,
  classNames,
  className,
  style,
  ref,
  ...rest
}: KapiTocProps) {
  const tx = useLabels("toc", DEFAULT_TOC_LABELS, labels);
  const visibles = visibleTocItems(items, maxLevel);
  const navRef = useRef<HTMLElement | null>(null);
  /* El ref propio NO puede pisar el del consumidor: con `{...rest}` primero y `ref={navRef}`
     después, el de afuera se perdía en silencio. Se fusionan. */
  const refRaiz = useMergedRefs<HTMLElement>(ref, navRef);
  const [porScroll, setPorScroll] = useState<string | null>(null);
  const [activo, setActivo] = useControllableState<string | null>(
    activeId,
    null,
    onActiveIdChange as ((next: string | null) => void) | undefined
  );
  // Controlado: manda la prop. Libre: manda lo que midió el scroll, con el primero como piso.
  const marcado = activeId !== undefined ? activo : (porScroll ?? visibles[0]?.id ?? null);

  const ids = visibles.map((i) => i.id).join("\u0000");
  const medirYMarcar = useCallback(() => {
    const doc = docOf(navRef.current);
    const win = winOf(navRef.current);
    if (!doc || !win) return;
    const posiciones = ids
      .split("\u0000")
      .filter(Boolean)
      .map((id) => {
        const el = doc.getElementById(id);
        return el ? { id, top: el.getBoundingClientRect().top + win.scrollY } : null;
      })
      .filter((p): p is { id: string; top: number } => p !== null);
    const fondo = isAtBottom(win.scrollY, win.innerHeight, doc.documentElement.scrollHeight);
    setPorScroll(activeTocId(posiciones, win.scrollY, offset, fondo));
  }, [ids, offset]);

  useEffect(() => {
    // Medición inicial sincrónica: sin esto el índice arranca sin nada marcado por un frame.
    medirYMarcar();
    return onViewportChange(medirYMarcar, { target: winOf(navRef.current) ?? undefined });
  }, [medirYMarcar]);

  // El `onActiveIdChange` también avisa lo que decidió el scroll, no sólo los clics.
  const ultimoAvisado = useRef<string | null>(null);
  useEffect(() => {
    if (activeId !== undefined || marcado === null || ultimoAvisado.current === marcado) return;
    ultimoAvisado.current = marcado;
    onActiveIdChange?.(marcado);
  }, [marcado, activeId, onActiveIdChange]);

  const alHacerClic = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (e.defaultPrevented) return;
    if (activeId !== undefined) setActivo(id);
    else setPorScroll(id);
  };

  if (visibles.length === 0) return null;
  return (
    <nav
      {...rest}
      ref={refRaiz}
      {...slot(TOC_SLOTS, "root", classNames, sticky && "kapi-toc--sticky", className)}
      style={sticky && offset > 0 ? ({ "--kapi-toc-top": `${offset}px`, ...style } as CSSProperties) : style}
      aria-label={heading ?? tx.region}
    >
      {heading !== undefined && <p {...slot(TOC_SLOTS, "heading", classNames)}>{heading}</p>}
      <ol {...slot(TOC_SLOTS, "list", classNames)}>
        {visibles.map((it) => (
          <li key={it.id} {...slot(TOC_SLOTS, "item", classNames)} data-level={it.level ?? 2}>
            <a
              href={`#${it.id}`}
              {...slot(TOC_SLOTS, "link", classNames, marcado === it.id && "is-on")}
              // `aria-current="location"` es el valor que la especificación define justo para
              // "dónde estoy dentro de esta página", y no `true`, que es genérico.
              aria-current={marcado === it.id ? "location" : undefined}
              onClick={(e) => alHacerClic(e, it.id)}
            >
              {it.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
