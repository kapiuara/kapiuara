import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { formatCount } from "../../hooks/numberFormatLogic";
import { activeElementOf } from "../../hooks/ownerDocument";
import { KapiAlert } from "../feedback/KapiAlert";
import { KapiEmpty } from "../feedback/KapiEmpty";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import { KapiButton } from "../inputs/KapiButton";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { loadsAlone, shownMessage } from "./cardListLogic";
import { CARD_LIST_SLOTS } from "./cardListSlots";
import { KapiGrid } from "./KapiGrid";
import type { KapiGridMin } from "./layoutPrimitives";
import { countAppended, loadedMessage } from "./notificationListLogic";
import { useKeptPosition } from "./useKeptPosition";
import { scrollerOf } from "./useStickyEdge";
import "./KapiCardList.css";

/** Textos de `KapiCardList` (clave `cardList`). */
export type KapiCardListLabels = {
  loadMore: string;
  /** Cuántas se ven del total (`{n}` y `{total}`); sólo con `total`. */
  shown: string;
  /** Aviso (solo lectores de pantalla) de lo que llegó; `{n}` es la cantidad. */
  loadedOne: string;
  loadedMany: string;
  /** Aviso cuando no llegó ninguna. */
  loadedNone: string;
  /** Lista vacía (lo pisa `emptyMessage`). */
  empty: string;
  loading: string;
  /** Título del error, o su único texto con `error={true}`. */
  error: string;
  retry: string;
};

export const DEFAULT_CARD_LIST_LABELS: KapiCardListLabels = {
  loadMore: "Cargar más",
  shown: "{n} de {total}",
  loadedOne: "Se cargó {n} más",
  loadedMany: "Se cargaron {n} más",
  loadedNone: "No hay más para cargar",
  empty: "No hay nada para mostrar",
  loading: "Cargando…",
  error: "No se pudo cargar la lista",
  retry: "Reintentar"
};

/** Partes de `KapiCardList` que acepta `classNames` (ver `cardListSlots.ts`). */
export type KapiCardListClassNames = KapiClassNames<"cardList">;

/** Los atributos nativos (`className`, `id`, `data-*`…) van al contenedor; `aria-label` nombra la lista. */
export type KapiCardListProps<T> = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Todo lo cargado hasta ahora, en orden: cada página se suma al final. */
  items: readonly T[];
  /** Identificador único y estable de cada ítem. */
  getId: (item: T) => string;
  /** La tarjeta de un ítem (`KapiCard`, `KapiProductCard`…). */
  renderItem: (item: T, index: number) => ReactNode;
  /** Pide la página siguiente; con ella aparece «Cargar más» al final. */
  onLoadMore?: (() => void) | undefined;
  /** Quedan páginas por cargar; en `false` el botón desaparece. @default true */
  hasMore?: boolean | undefined;
  /** La página siguiente está en camino: el botón queda cargando y conserva el foco. */
  loadingMore?: boolean | undefined;
  /** Al acercarse al final pide la página siguiente sin tocar el botón. @default false */
  autoLoad?: boolean | undefined;
  /**
   * Con `autoLoad`: cuántas páginas seguidas pide sola. Después espera el botón, así se puede llegar a lo que
   * está debajo de la lista y la pantalla no crece sin fin. Tocarlo vuelve a empezar la cuenta.
   * @default 3
   */
  autoLoadLimit?: number | undefined;
  /** Cuántos hay en total: dibuja «24 de 130» sobre el botón. */
  total?: number | undefined;
  /**
   * Con una clave propia de la pantalla, al volver (de la ficha de un ítem) la lista queda donde estaba. La app
   * tiene que conservar lo cargado: si la tarjeta que se veía no está en `items`, arranca del principio.
   */
  positionKey?: string | undefined;
  /** Ancho mínimo de cada tarjeta, como `KapiGrid min`. @default "md" */
  min?: KapiGridMin | undefined;
  /** Cantidad fija de columnas, como `KapiGrid cols`. */
  cols?: number | undefined;
  /** Carga inicial: sin ítems dibuja siluetas; con ítems los conserva y marca `aria-busy`. */
  loading?: boolean | undefined;
  /** Se está trayendo una versión nueva (cambió un filtro): las tarjetas quedan, atenuadas. */
  stale?: boolean | undefined;
  /** Cuántas siluetas dibuja la carga inicial. @default 6 */
  skeletonCount?: number | undefined;
  /** El contenido de cada silueta, con el alto de la tarjeta de verdad. Sin él, un bloque de 120px. */
  skeleton?: ReactNode;
  /** Falló la carga: el detalle a mostrar, o `true` para el texto de `labels.error`. Conserva lo cargado. */
  error?: ReactNode;
  /** Con `error`: dibuja «Reintentar». */
  onRetry?: (() => void) | undefined;
  /** El reintento está en curso: el botón queda cargando y conserva el foco. */
  retrying?: boolean | undefined;
  /** Contenido de la lista vacía; pisa el `KapiEmpty` con `labels.empty`. */
  emptyMessage?: ReactNode;
  /** Textos fijos (clave `cardList`). */
  labels?: KapiLabelsOverride<KapiCardListLabels> | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `item`, `more`, `count`). Se suman a las propias. */
  classNames?: KapiCardListClassNames | undefined;
};

/** Con cuánta anticipación pide la página siguiente. */
const AHEAD = "0px 0px 400px 0px";

/**
 * Lista de tarjetas que carga de a partes, con un botón o al llegar al final. Anuncia cuántas llegaron, lleva
 * el foco a la primera nueva cuando se pidió con el botón y, con `positionKey`, vuelve a donde estaba. No
 * pide datos: todo llega por props.
 */
export function KapiCardList<T>({
  items,
  getId,
  renderItem,
  onLoadMore,
  hasMore = true,
  loadingMore = false,
  autoLoad = false,
  autoLoadLimit = 3,
  total,
  positionKey,
  min = "md",
  cols,
  loading = false,
  stale = false,
  skeletonCount = 6,
  skeleton,
  error,
  onRetry,
  retrying = false,
  emptyMessage,
  labels,
  ref,
  className,
  classNames,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...rest
}: KapiCardListProps<T>) {
  const tx = useLabels("cardList", DEFAULT_CARD_LIST_LABELS, labels);
  const locale = useKapiFormatLocale();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const moreRef = useRef<HTMLDivElement | null>(null);

  // La lista de ids sólo cambia si cambian los ids: `items` y `getId` suelen ser nuevos en cada render.
  const signature = JSON.stringify(items.map(getId));
  const ids = useMemo(() => JSON.parse(signature) as string[], [signature]);
  useKeptPosition(rootRef, positionKey, ids);

  // Lo que había al pedir: para contar lo que llegó, anunciarlo una vez y saber cuál es la primera nueva.
  const asked = useRef<{ known: Set<string>; busy: boolean; button: boolean } | null>(null);
  const [askedMore, setAskedMore] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [aloneCount, setAloneCount] = useState(0);
  const failed = error !== undefined && error !== null && error !== false && error !== "";

  // De layout: con la última página el botón se va, y el foco no puede quedar un cuadro en `<body>`.
  useLayoutEffect(() => {
    const request = asked.current;
    if (!request) return;
    // Un reintento puede avisarse sólo con `retrying`.
    if (loadingMore || retrying) {
      request.busy = true;
      return;
    }
    const added = countAppended(request.known, ids);
    if (added === 0 && (failed || !request.busy)) return;
    asked.current = null;
    setAskedMore(false);
    setAnnouncement(loadedMessage(added, tx));
    const box = rootRef.current;
    if (!box || !request.button) return;
    // Sólo si el foco sigue en el botón o se quedó sin lugar: quien ya se movió no pierde el suyo.
    const active = activeElementOf(box);
    const free = !active || active === box.ownerDocument.body || moreRef.current?.contains(active);
    if (!free) return;
    const cards = box.querySelectorAll<HTMLElement>("[data-kapi-card]");
    // Sin nuevas y con el botón todavía puesto, el foco se queda ahí.
    const target =
      added > 0 ? cards[ids.length - added] : moreRef.current ? null : (cards[cards.length - 1] ?? box);
    target?.focus();
  }, [ids, loadingMore, retrying, failed, tx]);

  // Otra lista (cambió un filtro) vuelve a tener sus páginas automáticas.
  const first = ids[0];
  useEffect(() => setAloneCount(0), [first]);

  const askMore = (request: (() => void) | undefined, button: boolean) => {
    asked.current = { known: new Set(ids), busy: false, button };
    setAskedMore(true);
    setAnnouncement("");
    setAloneCount((n) => (button ? 0 : n + 1));
    request?.();
  };

  const detail = error === true ? null : error;
  // El error de la página siguiente va donde se pidió, y su botón pasa a ser el de reintentar.
  const moreFailed = failed && askedMore;
  const waiting = items.length === 0 && ((failed && !moreFailed) || loading);
  const showMore = onLoadMore !== undefined && (hasMore || moreFailed) && !waiting;

  const alone =
    showMore &&
    loadsAlone({
      autoLoad,
      limit: autoLoadLimit,
      done: aloneCount,
      busy: loadingMore || loading || stale || retrying,
      failed
    });
  const loadAlone = useRef(() => {});
  useLayoutEffect(() => {
    loadAlone.current = () => {
      if (!asked.current) askMore(onLoadMore, false);
    };
  });
  // Un observer nuevo por página: con una página corta el final sigue a la vista y no habría otro cambio que avise.
  useEffect(() => {
    const el = moreRef.current;
    if (!alone || !el || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadAlone.current();
      },
      { root: scrollerOf(el), rootMargin: AHEAD }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [alone, ids]);

  const part = (name: keyof typeof CARD_LIST_SLOTS.parts) => slot(CARD_LIST_SLOTS, name, classNames);
  const shown = shownMessage(items.length, total, tx.shown, (n) => formatCount(n, locale));
  const grid = { min, ...(cols === undefined ? {} : { cols }) };

  return (
    <div
      tabIndex={-1}
      {...rest}
      ref={rootRefs}
      aria-busy={loading || loadingMore || stale || undefined}
      {...slot(CARD_LIST_SLOTS, "root", classNames, className)}
    >
      {items.length === 0 ? (
        failed && !moreFailed ? (
          <KapiEmpty
            tone="danger"
            title={tx.error}
            description={detail}
            onRetry={onRetry}
            retrying={retrying || loading}
            labels={{ retry: tx.retry }}
          />
        ) : loading ? (
          <div role="status">
            <span className="kapi-sr-only">{tx.loading}</span>
            <KapiGrid {...grid}>
              {Array.from({ length: Math.max(1, Math.floor(skeletonCount) || 1) }, (_, i) => (
                <div key={i} aria-hidden="true">
                  {skeleton ?? <KapiSkeleton height={120} radius="var(--kapi-radius)" />}
                </div>
              ))}
            </KapiGrid>
          </div>
        ) : emptyMessage === undefined ? (
          <KapiEmpty title={tx.empty} />
        ) : (
          emptyMessage
        )
      ) : (
        <>
          {failed && !moreFailed && (
            <KapiAlert
              tone="danger"
              title={detail === null ? undefined : tx.error}
              action={
                onRetry && (
                  <KapiButton size="sm" loading={retrying || loading} onClick={onRetry}>
                    {tx.retry}
                  </KapiButton>
                )
              }
            >
              {detail ?? tx.error}
            </KapiAlert>
          )}
          <KapiGrid
            {...grid}
            role="list"
            stale={stale}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
          >
            {items.map((item, index) => (
              <div
                key={ids[index]}
                role="listitem"
                tabIndex={-1}
                data-kapi-card={ids[index]}
                {...part("item")}
              >
                {renderItem(item, index)}
              </div>
            ))}
          </KapiGrid>
        </>
      )}
      {showMore && (
        <div ref={moreRef} {...part("more")}>
          {moreFailed && (
            <KapiAlert tone="danger" title={detail === null ? undefined : tx.error}>
              {detail ?? tx.error}
            </KapiAlert>
          )}
          {shown !== null && items.length > 0 && <p {...part("count")}>{shown}</p>}
          <KapiButton
            loading={loadingMore || (moreFailed && retrying)}
            onClick={() => askMore(moreFailed ? (onRetry ?? onLoadMore) : onLoadMore, true)}
          >
            {moreFailed ? tx.retry : tx.loadMore}
          </KapiButton>
        </div>
      )}
      <span className="kapi-sr-only" role="status">
        {announcement}
      </span>
    </div>
  );
}
