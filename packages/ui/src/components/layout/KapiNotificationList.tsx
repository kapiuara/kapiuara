import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type Ref
} from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useControllableState } from "../../hooks/useControllableState";
import { useRangeSelect } from "../../hooks/useRangeSelect";
import { selectionState, toggleAllIds } from "../data/tableLogic";
import { KapiAlert } from "../feedback/KapiAlert";
import { KapiEmpty } from "../feedback/KapiEmpty";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import { KapiButton } from "../inputs/KapiButton";
import { KapiCheckbox } from "../inputs/KapiCheckbox";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { useRemovedFocus } from "./notificationFocus";
import { NotificationItem, type KapiNotification } from "./notificationItem";
import { countAppended, dayHeading, groupByDay as splitByDay, loadedMessage } from "./notificationListLogic";
import { NOTIFICATION_LIST_SLOTS } from "./notificationListSlots";
import "./KapiNotificationList.css";

/** Textos de `KapiNotificationList` (clave `notificationList`). */
export type KapiNotificationListLabels = {
  /** Nombre accesible de la bandeja (lo pisa `aria-label`). */
  list: string;
  /** Marca (solo lectores de pantalla) de cada ítem no leído. */
  unreadItem: string;
  /** Título del grupo de los ítems sin fecha. */
  undated: string;
  /** Enlace del motivo (lo pisa `reason.linkLabel`). */
  reasonLink: string;
  /** Casilla que marca o desmarca todas. */
  selectAll: string;
  /** Casilla de un ítem; su nombre accesible suma el título. */
  selectItem: string;
  loadMore: string;
  /** Aviso (solo lectores de pantalla) después de «Cargar más»; `{n}` es la cantidad. */
  loadedOne: string;
  loadedMany: string;
  /** Aviso cuando «Cargar más» no trajo ninguna. */
  loadedNone: string;
  /** Lista vacía (lo pisa `emptyMessage`). */
  empty: string;
  loading: string;
  /** Título del error, o su único texto con `error={true}`. */
  error: string;
  retry: string;
};

export const DEFAULT_NOTIFICATION_LIST_LABELS: KapiNotificationListLabels = {
  list: "Notificaciones",
  unreadItem: "Sin leer",
  undated: "Sin fecha",
  reasonLink: "Configurar",
  selectAll: "Seleccionar todas",
  selectItem: "Seleccionar",
  loadMore: "Cargar más",
  loadedOne: "Se cargó {n} notificación más",
  loadedMany: "Se cargaron {n} notificaciones más",
  loadedNone: "No hay más notificaciones",
  empty: "No tienes notificaciones",
  loading: "Cargando notificaciones…",
  error: "No se pudieron cargar las notificaciones",
  retry: "Reintentar"
};

/** Partes de `KapiNotificationList` que acepta `classNames` (ver `notificationListSlots.ts`). */
export type KapiNotificationListClassNames = KapiClassNames<"notificationList">;

/** Nivel de encabezado de los días de `KapiNotificationList`. */
export type KapiNotificationListTitleElement = "h2" | "h3" | "h4" | "h5" | "h6";

/** Los atributos nativos (`className`, `id`, `aria-label`, `data-*`…) van al contenedor. */
export type KapiNotificationListProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onSelect" | "role"
> & {
  /** Notificaciones a listar, en el orden en que se muestran; las mismas que recibe la campana. */
  items: readonly KapiNotification<Id>[];
  /** Click (o Enter) en un ítem. El evento permite `preventDefault` en enlaces (router). */
  onItemSelect?: ((item: KapiNotification<Id>, event: ReactMouseEvent<HTMLElement>) => void) | undefined;
  /** Un grupo por día, con su título («Hoy», «Ayer»). @default true */
  groupByDay?: boolean | undefined;
  /** Nivel de encabezado de los días, para el esquema de la página. @default "h3" */
  groupTitleAs?: KapiNotificationListTitleElement | undefined;
  /** Hora de referencia de los días y las fechas relativas (tests y capturas). Sin valor, el reloj real. */
  now?: Date | undefined;
  /** Una casilla por ítem y otra para todas. La barra de acciones (`KapiBulkBar`) la dibuja la app. */
  selectable?: boolean | undefined;
  /** Con `selectable`: ids elegidos (controlado). */
  selectedIds?: readonly NoInfer<Id>[] | undefined;
  /** Con `selectable`: ids elegidos al montar (sin controlar). */
  defaultSelectedIds?: readonly NoInfer<Id>[] | undefined;
  /** Con `selectable`: cambio de la selección. Shift + click marca el tramo. */
  onSelectedIdsChange?: ((ids: Id[]) => void) | undefined;
  /** Pide la página siguiente; con ella aparece «Cargar más» al final. */
  onLoadMore?: (() => void) | undefined;
  /** Quedan páginas por cargar; en `false` el botón desaparece. @default true */
  hasMore?: boolean | undefined;
  /** La página siguiente está en camino: el botón queda cargando y conserva el foco. */
  loadingMore?: boolean | undefined;
  /** Carga inicial: sin ítems dibuja siluetas; con ítems los conserva y marca `aria-busy`. */
  loading?: boolean | undefined;
  /** Falló la carga: el detalle a mostrar, o `true` para el texto de `labels.error`. Conserva los ítems que había. */
  error?: ReactNode;
  /** Con `error`: dibuja «Reintentar». */
  onRetry?: (() => void) | undefined;
  /** El reintento está en curso: el botón queda cargando y conserva el foco. */
  retrying?: boolean | undefined;
  /** Contenido de la lista vacía; pisa el `KapiEmpty` con `labels.empty`. */
  emptyMessage?: ReactNode;
  /** Textos fijos (clave `notificationList`). */
  labels?: KapiLabelsOverride<KapiNotificationListLabels> | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `group`, `day`, `row`, `actions`…). Se suman a las propias. */
  classNames?: KapiNotificationListClassNames | undefined;
};

const SKELETON_ROWS = [0, 1, 2, 3];

/**
 * Bandeja de notificaciones a página completa: el ítem de `KapiNotificationBell` en grande, por día, con
 * selección múltiple, «Cargar más» y los estados vacío, cargando y error. No pide datos ni guarda el
 * leído: todo llega por props.
 */
export function KapiNotificationList<Id extends string = string>({
  items,
  onItemSelect,
  groupByDay = true,
  groupTitleAs: Day = "h3",
  now: nowProp,
  selectable = false,
  selectedIds,
  defaultSelectedIds,
  onSelectedIdsChange,
  onLoadMore,
  hasMore = true,
  loadingMore = false,
  loading = false,
  error,
  onRetry,
  retrying = false,
  emptyMessage,
  labels,
  ref,
  className,
  classNames,
  onFocus,
  onBlur,
  ...rest
}: KapiNotificationListProps<Id>) {
  const tx = useLabels("notificationList", DEFAULT_NOTIFICATION_LIST_LABELS, labels);
  const locale = useKapiFormatLocale();
  const uid = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const keepFocus = useRemovedFocus(rootRef);
  const now = nowProp ?? new Date();

  const days = groupByDay ? splitByDay(items) : [{ key: "all", date: null, items: [...items] }];
  // En el orden en que se ven: es el del tramo de Shift + click.
  const ids = days.flatMap((day) => day.items.map((item) => item.id));

  const [selection, setSelection] = useControllableState<readonly Id[], Id[]>(
    selectedIds,
    defaultSelectedIds ?? [],
    onSelectedIdsChange
  );
  const selected = useMemo(() => new Set(selection), [selection]);
  const range = useRangeSelect<Id>();
  const allState = selectionState(ids, selected);

  // «Cargar más»: lo que había al pedirla, para contar lo que llegó y anunciarlo una vez.
  const asked = useRef<{ known: Set<string>; busy: boolean } | null>(null);
  const [askedMore, setAskedMore] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const failed = error !== undefined && error !== null && error !== false && error !== "";
  const itemIds = useMemo(() => items.map((item) => item.id), [items]);

  useEffect(() => {
    const request = asked.current;
    if (!request) return;
    // Un reintento puede avisarse sólo con `retrying`.
    if (loadingMore || retrying) {
      request.busy = true;
      return;
    }
    const added = countAppended(request.known, itemIds);
    if (added === 0 && (failed || !request.busy)) return;
    asked.current = null;
    setAskedMore(false);
    setAnnouncement(loadedMessage(added, tx));
  }, [itemIds, loadingMore, retrying, failed, tx]);

  const askMore = (request: (() => void) | undefined) => {
    asked.current = { known: new Set(itemIds), busy: false };
    setAskedMore(true);
    setAnnouncement("");
    request?.();
  };

  const part = (name: keyof typeof NOTIFICATION_LIST_SLOTS.parts) =>
    slot(NOTIFICATION_LIST_SLOTS, name, classNames);

  const detail = error === true ? null : error;
  // El error de «Cargar más» va donde se pidió, y su botón pasa a ser el de reintentar (no pierde el foco).
  const moreFailed = failed && askedMore;
  // Sin ítems también: se pudieron quitar todos los cargados y quedar páginas.
  const waiting = items.length === 0 && ((failed && !moreFailed) || loading);
  const showMore = onLoadMore !== undefined && (hasMore || moreFailed) && !waiting;
  let position = 0;

  const list = days.map((day) => {
    const dayId = `${uid}-${day.key}`;
    const rows = (
      <ul
        {...part("list")}
        {...(groupByDay ? { "aria-labelledby": dayId } : { "aria-label": rest["aria-label"] ?? tx.list })}
      >
        {day.items.map((item) => (
          <NotificationItem
            key={item.id}
            item={item}
            index={position++}
            part={(name, ...extra) => slot(NOTIFICATION_LIST_SLOTS, name, classNames, ...extra)}
            now={now}
            locale={locale}
            labels={tx}
            onSelect={onItemSelect && ((e) => onItemSelect(item, e))}
            row
            leading={
              selectable
                ? (titleId) => (
                    <span {...part("check")}>
                      <span id={`${titleId}-select`} hidden>
                        {tx.selectItem}
                      </span>
                      <KapiCheckbox
                        aria-labelledby={`${titleId}-select ${titleId}`}
                        checked={selected.has(item.id)}
                        onChange={(e) =>
                          setSelection([
                            ...range.toggle({
                              selected,
                              ids,
                              target: item.id,
                              // El `change` de una casilla nace de un click, que trae la tecla.
                              shift: (e.nativeEvent as MouseEvent).shiftKey === true
                            })
                          ])
                        }
                      />
                    </span>
                  )
                : undefined
            }
          />
        ))}
      </ul>
    );
    return groupByDay ? (
      <div key={day.key} {...part("group")}>
        <Day id={dayId} {...part("day")}>
          {dayHeading(day.date, now, locale, tx.undated)}
        </Day>
        {rows}
      </div>
    ) : (
      <div key={day.key} {...part("group")}>
        {rows}
      </div>
    );
  });

  return (
    <div
      aria-label={tx.list}
      tabIndex={-1}
      {...rest}
      ref={rootRefs}
      role="group"
      aria-busy={loading || loadingMore || undefined}
      {...slot(NOTIFICATION_LIST_SLOTS, "root", classNames, className)}
      onFocus={(e) => {
        onFocus?.(e);
        keepFocus.onFocus(e);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        keepFocus.onBlur();
      }}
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
          <div {...part("list")} role="status">
            <span className="kapi-sr-only">{tx.loading}</span>
            {SKELETON_ROWS.map((row) => (
              <div key={row} {...part("skeleton")}>
                <KapiSkeleton width="45%" />
                <KapiSkeleton width="80%" height={12} />
                <KapiSkeleton width="25%" height={10} />
              </div>
            ))}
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
          {selectable && (
            <div {...part("selectAll")}>
              <KapiCheckbox
                label={tx.selectAll}
                checked={allState === "all"}
                ref={(el) => {
                  if (el) el.indeterminate = allState === "some";
                }}
                onChange={() => {
                  range.setAnchor(null);
                  setSelection([...toggleAllIds(selected, ids)]);
                }}
              />
            </div>
          )}
          {list}
        </>
      )}
      {showMore && (
        <div {...part("more")}>
          {moreFailed && (
            <KapiAlert tone="danger" title={detail === null ? undefined : tx.error}>
              {detail ?? tx.error}
            </KapiAlert>
          )}
          <KapiButton
            loading={loadingMore || (moreFailed && retrying)}
            onClick={() => askMore(moreFailed ? (onRetry ?? onLoadMore) : onLoadMore)}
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
