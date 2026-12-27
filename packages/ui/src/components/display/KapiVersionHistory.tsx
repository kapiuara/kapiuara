import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import { formatDate, formatRelativeTime, isoDateTime } from "../../hooks/dateFormat";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { activeElementOf, docOf } from "../../hooks/ownerDocument";
import { useAsyncLoader, type UseAsyncLoaderResult } from "../../hooks/useAsyncLoader";
import { KapiAlert } from "../feedback/KapiAlert";
import { KapiEmpty } from "../feedback/KapiEmpty";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import { KapiButton } from "../inputs/KapiButton";
import { KapiSelect } from "../inputs/KapiSelect";
import { present } from "../inputs/inputLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useRemovedFocus } from "../layout/notificationFocus";
import { countAppended, loadedMessage } from "../layout/notificationListLogic";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import { confirmErrorMessage } from "../overlays/dialogStore";
import { KapiConfirm } from "../overlays/KapiConfirm";
import { KapiModal } from "../overlays/KapiModal";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { KapiBadge } from "./KapiBadge";
import { KapiDiff } from "./KapiDiff";
import { KapiTimeline } from "./KapiTimeline";
import { comparedPair } from "./versionHistoryLogic";
import { VERSION_HISTORY_SLOTS } from "./versionHistorySlots";
import "./KapiVersionHistory.css";

/** Una versión guardada. */
export type KapiVersion<Id extends string = string> = {
  id: Id;
  /** Cómo se la nombra («Versión 4»); también va en el nombre de sus botones. */
  label: string;
  /** Quién la guardó. */
  author?: string | undefined;
  /** Cuándo; se muestra relativa a `now`, con la fecha completa al pasar el puntero. */
  date?: Date | string | undefined;
  /** La fecha ya escrita, en lugar de la relativa. */
  dateText?: string | undefined;
  /** Qué cambió. */
  note?: ReactNode;
};

/** Textos de `KapiVersionHistory` (clave `versionHistory`). `{version}` es el `label` de la versión. */
export type KapiVersionHistoryLabels = {
  /** Nombre accesible de la lista. */
  list: string;
  current: string;
  /** Botones de cada versión; su nombre accesible suma el de la versión. */
  view: string;
  compare: string;
  restore: string;
  /** Título del diálogo de comparar y nombre de sus selectores. */
  compareTitle: string;
  before: string;
  after: string;
  textLoading: string;
  textError: string;
  restoreTitle: string;
  restoreMessage: string;
  /** Fallo de restaurar sin un motivo propio. */
  restoreError: string;
  /** Aviso (solo lectores de pantalla) después de restaurar. */
  restored: string;
  loadMore: string;
  /** Avisos después de «Cargar más»; `{n}` es la cantidad. */
  loadedOne: string;
  loadedMany: string;
  loadedNone: string;
  loading: string;
  empty: string;
  /** Título del error de carga, o su único texto con `error={true}`. */
  error: string;
  retry: string;
};

export const DEFAULT_VERSION_HISTORY_LABELS: KapiVersionHistoryLabels = {
  list: "Historial de versiones",
  current: "Actual",
  view: "Ver",
  compare: "Comparar",
  restore: "Restaurar",
  compareTitle: "Comparar versiones",
  before: "Antes",
  after: "Después",
  textLoading: "Cargando el texto…",
  textError: "No se pudo cargar el texto",
  restoreTitle: "¿Restaurar {version}?",
  restoreMessage: "Su contenido pasa a ser el actual.",
  restoreError: "No se pudo restaurar",
  restored: "Se restauró {version}",
  loadMore: "Cargar más",
  loadedOne: "Se cargó {n} versión más",
  loadedMany: "Se cargaron {n} versiones más",
  loadedNone: "No hay más versiones",
  loading: "Cargando versiones…",
  empty: "Todavía no hay versiones",
  error: "No se pudieron cargar las versiones",
  retry: "Reintentar"
};

/** Partes de `KapiVersionHistory` que acepta `classNames` (ver `versionHistorySlots.ts`). */
export type KapiVersionHistoryClassNames = KapiClassNames<"versionHistory">;

type LoadText<Id extends string> = (
  version: KapiVersion<Id>,
  context: { signal: AbortSignal }
) => string | Promise<string>;

/** Los atributos nativos (`className`, `id`, `data-*`…) van al contenedor; `aria-label`, a la lista. */
export type KapiVersionHistoryProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> & {
  /** Las versiones, de la más nueva a la más vieja. */
  versions: readonly KapiVersion<Id>[];
  /** La que está en uso: lleva la marca y no se restaura. */
  currentId?: NoInfer<Id> | undefined;
  /**
   * El texto de una versión, para verla y compararla; se pide al abrir. `signal` se aborta si el pedido
   * queda viejo. Sin esto no hay «Ver» ni «Comparar».
   */
  loadText?: LoadText<NoInfer<Id>> | undefined;
  /** Cómo se ve una versión, p. ej. con `KapiMailPreview`. Por defecto, su texto tal cual. */
  renderVersion?: ((version: KapiVersion<Id>, text: string) => ReactNode) | undefined;
  /**
   * Restaura, después de confirmar. Con una promesa el diálogo espera; si falla queda abierto con el
   * mensaje del error (o `labels.restoreError`). Sin esto no hay «Restaurar».
   */
  onRestore?: ((version: KapiVersion<Id>) => unknown) | undefined;
  /** Hora de referencia de las fechas relativas (tests y capturas). Sin valor, el reloj real. */
  now?: Date | undefined;
  /** Pide las versiones anteriores; con ella aparece «Cargar más». */
  onLoadMore?: (() => void) | undefined;
  /** Quedan versiones por cargar. @default true */
  hasMore?: boolean | undefined;
  /** Las siguientes están en camino: el botón queda cargando y conserva el foco. */
  loadingMore?: boolean | undefined;
  /** Carga inicial: sin versiones dibuja siluetas. */
  loading?: boolean | undefined;
  /** Falló la carga: el detalle, o `true` para el texto de `labels.error`. Conserva las que había. */
  error?: ReactNode;
  /** Con `error`: dibuja «Reintentar». */
  onRetry?: (() => void) | undefined;
  /** El reintento está en curso. */
  retrying?: boolean | undefined;
  /** Contenido sin versiones; pisa el `KapiEmpty` con `labels.empty`. */
  emptyMessage?: ReactNode;
  /** Textos propios; se suman a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiVersionHistoryLabels> | undefined;
  /** Clases por parte (`title`, `actions`, `text`…). Se suman a las propias. */
  classNames?: KapiVersionHistoryClassNames | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLDivElement> | undefined;
};

type Part = (name: keyof typeof VERSION_HISTORY_SLOTS.parts, extra?: string) => ReturnType<typeof slot>;

const useVersionText = <Id extends string>(version: KapiVersion<Id>, loadText: LoadText<Id>) =>
  useAsyncLoader<string>({
    query: version.id,
    enabled: true,
    delay: 0,
    cache: true,
    load: async (_id, context) => loadText(version, context)
  });

/** La caja de uno o más textos en camino: espera, error con reintento o lo que dibuje `children`. */
const LoadedTexts = ({
  loaders,
  labels,
  part,
  children
}: {
  loaders: readonly UseAsyncLoaderResult<string>[];
  labels: KapiVersionHistoryLabels;
  part: Part;
  children: (texts: string[]) => ReactNode;
}) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const keepFocus = useRemovedFocus(boxRef);
  const failed = loaders.filter((loader) => loader.result?.error);
  const loading = loaders.some((loader) => loader.loading);
  return (
    <div
      ref={boxRef}
      tabIndex={-1}
      aria-busy={loading || undefined}
      {...part("content")}
      onFocus={keepFocus.onFocus}
      onBlur={keepFocus.onBlur}
    >
      {failed.length > 0 ? (
        <KapiEmpty
          tone="danger"
          title={labels.textError}
          onRetry={() => failed.forEach((loader) => loader.reload())}
          labels={{ retry: labels.retry }}
        />
      ) : loading ? (
        <div role="status" {...part("skeleton")}>
          <span className="kapi-sr-only">{labels.textLoading}</span>
          <KapiSkeleton width="90%" />
          <KapiSkeleton width="75%" />
          <KapiSkeleton width="40%" />
        </div>
      ) : (
        children(loaders.map((loader) => loader.result?.data ?? ""))
      )}
    </div>
  );
};

type BodyProps<Id extends string> = {
  version: KapiVersion<Id>;
  loadText: LoadText<Id>;
  labels: KapiVersionHistoryLabels;
  part: Part;
};

const ViewBody = <Id extends string>({
  version,
  loadText,
  labels,
  part,
  renderVersion
}: BodyProps<Id> & { renderVersion: KapiVersionHistoryProps<Id>["renderVersion"] }) => (
  <LoadedTexts loaders={[useVersionText(version, loadText)]} labels={labels} part={part}>
    {([text = ""]) => (renderVersion ? renderVersion(version, text) : <div {...part("text")}>{text}</div>)}
  </LoadedTexts>
);

const CompareBody = <Id extends string>({
  version,
  loadText,
  labels,
  part,
  versions,
  currentId
}: BodyProps<Id> & { versions: readonly KapiVersion<Id>[]; currentId: Id | undefined }) => {
  // Se guardan las versiones y no sus ids: una elegida puede salir de la lista mientras se compara.
  const [pair, setPair] = useState(() => {
    const ids = comparedPair(
      versions.map((v) => v.id),
      version.id,
      currentId
    );
    const find = (id: Id) => versions.find((v) => v.id === id) ?? version;
    return { before: find(ids.before), after: find(ids.after) };
  });
  const shown = (v: KapiVersion<Id>) => versions.find(({ id }) => id === v.id) ?? v;
  const before = useVersionText(shown(pair.before), loadText);
  const after = useVersionText(shown(pair.after), loadText);
  const gone = [pair.before, pair.after].filter(
    (v, index, both) =>
      !versions.some(({ id }) => id === v.id) && both.findIndex(({ id }) => id === v.id) === index
  );
  const options = [...versions, ...gone].map((v) => ({
    value: v.id,
    label: v.id === currentId ? `${v.label} (${labels.current})` : v.label
  }));
  const side = (key: "before" | "after") => (
    <KapiSelect
      label={labels[key]}
      options={options}
      value={pair[key].id}
      onChange={(id) => {
        const chosen = [...versions, ...gone].find((v) => v.id === id);
        if (chosen) setPair({ ...pair, [key]: chosen });
      }}
    />
  );
  return (
    <>
      <div {...part("sides")}>
        {side("before")}
        {side("after")}
      </div>
      <LoadedTexts loaders={[before, after]} labels={labels} part={part}>
        {([old = "", next = ""]) => <KapiDiff before={old} after={next} defaultView="unified" />}
      </LoadedTexts>
    </>
  );
};

const SKELETON_ROWS = [0, 1, 2];

/**
 * Historial de versiones: quién, cuándo y qué cambió en cada una, con verla, comparar dos y restaurar
 * con confirmación. Compone `KapiTimeline`, `KapiDiff` y `KapiConfirm`. Los textos y la restauración son
 * de la app.
 */
export function KapiVersionHistory<Id extends string = string>({
  versions,
  currentId,
  loadText,
  renderVersion,
  onRestore,
  now: nowProp,
  onLoadMore,
  hasMore = true,
  loadingMore = false,
  loading = false,
  error,
  onRetry,
  retrying = false,
  emptyMessage,
  labels,
  className,
  classNames,
  ref,
  "aria-label": ariaLabel,
  onFocus,
  onBlur,
  ...rest
}: KapiVersionHistoryProps<Id>) {
  const tx = useLabels("versionHistory", DEFAULT_VERSION_HISTORY_LABELS, labels);
  const locale = useKapiFormatLocale();
  const now = nowProp ?? new Date();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  // Si la app cambia una versión por otra equivalente se vuelven a crear sus botones: el foco sigue por nombre.
  const focused = useRef<{ el: HTMLElement; name: string } | null>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !focused.current || root.contains(focused.current.el)) return;
    const { name } = focused.current;
    focused.current = null;
    const active = activeElementOf(root);
    if (active && active !== docOf(root)?.body) return;
    Array.from(root.querySelectorAll<HTMLElement>("[data-version] button"))
      .find((el) => el.getAttribute("aria-label") === name)
      ?.focus();
  });
  // Después del anterior: si ese botón ya no está, el foco pasa a la fila que ocupa su lugar.
  const keepFocus = useRemovedFocus(rootRef);
  const [announcement, setAnnouncement] = useState("");

  // `version` se conserva al cerrar: el diálogo la sigue mostrando mientras sale.
  const [dialog, setDialog] = useState<{
    kind: "view" | "compare" | "restore";
    version: KapiVersion<Id>;
    open: boolean;
  } | null>(null);
  const [restoring, setRestoring] = useState<{ running: boolean; error: string | null }>({
    running: false,
    error: null
  });
  // Guarda sincrónica contra el doble click, antes de que se pinte el estado ocupado.
  const busy = useRef(false);

  const isOpen = (kind: "view" | "compare" | "restore") => dialog?.kind === kind && dialog.open;
  const open = (kind: "view" | "compare" | "restore", version: KapiVersion<Id>) => {
    setDialog({ kind, version, open: true });
    setRestoring({ running: false, error: null });
    setAnnouncement("");
  };
  const close = () => setDialog((current) => current && { ...current, open: false });

  // La lista cambió con la pregunta abierta: esa versión ya es la actual, o no está.
  const outdated =
    dialog?.kind === "restore" &&
    dialog.open &&
    !restoring.running &&
    (dialog.version.id === currentId || !versions.some(({ id }) => id === dialog.version.id));
  if (outdated) setDialog({ ...dialog, open: false });

  const restore = (version: KapiVersion<Id>) => {
    if (busy.current) return;
    busy.current = true;
    setRestoring({ running: true, error: null });
    // new Promise atrapa también un throw sincrónico.
    new Promise((resolve) => resolve(onRestore?.(version))).then(
      () => {
        busy.current = false;
        setRestoring({ running: false, error: null });
        setAnnouncement(tx.restored.replace("{version}", () => version.label));
        close();
      },
      (reason: unknown) => {
        busy.current = false;
        setRestoring({ running: false, error: confirmErrorMessage(reason) ?? tx.restoreError });
      }
    );
  };

  // El diálogo devuelve el foco a «Restaurar», que ya no está si esa versión pasó a ser la actual.
  const asked = dialog?.version.id;
  const askedRef = useRef(asked);
  askedRef.current = asked;
  const confirmRef = useCallback((card: HTMLDivElement | null) => {
    if (card) return;
    queueMicrotask(() => {
      const root = rootRef.current;
      const focused = activeElementOf(root);
      if (!root || (focused && focused !== docOf(root)?.body)) return;
      const row = Array.from(root.querySelectorAll<HTMLElement>("[data-version]")).find(
        (el) => el.dataset.version === askedRef.current
      );
      (row?.querySelector<HTMLElement>("button") ?? root).focus();
    });
  }, []);

  // «Cargar más»: lo que había al pedirlo, para anunciar una vez lo que llegó (igual que KapiNotificationList).
  const request = useRef<{ known: Set<string>; busy: boolean } | null>(null);
  const [askedMore, setAskedMore] = useState(false);
  const failed = error === true || present(error);
  const ids = useMemo(() => versions.map((version) => version.id), [versions]);
  useEffect(() => {
    const pending = request.current;
    if (!pending) return;
    if (loadingMore || retrying) {
      pending.busy = true;
      return;
    }
    const added = countAppended(pending.known, ids);
    if (added === 0 && (failed || !pending.busy)) return;
    request.current = null;
    setAskedMore(false);
    setAnnouncement(loadedMessage(added, tx));
  }, [ids, loadingMore, retrying, failed, tx]);
  const askMore = (load: (() => void) | undefined) => {
    request.current = { known: new Set(ids), busy: false };
    setAskedMore(true);
    setAnnouncement("");
    load?.();
  };

  const part: Part = (name, extra) => slot(VERSION_HISTORY_SLOTS, name, classNames, extra);
  const detail = error === true ? null : error;
  // El error de «Cargar más» va donde se pidió, y su botón pasa a reintentar sin perder el foco.
  const moreFailed = failed && askedMore && versions.length > 0;

  const when = (version: KapiVersion<Id>) => {
    const dateTime = version.date === undefined ? null : isoDateTime(version.date);
    if (dateTime === null) return version.dateText;
    return (
      <time
        dateTime={dateTime}
        title={formatDate(version.date!, locale, { dateStyle: "medium", timeStyle: "short" })}
      >
        {version.dateText ?? formatRelativeTime(version.date!, now, locale)}
      </time>
    );
  };
  const meta = (version: KapiVersion<Id>) => {
    const date = when(version);
    return (
      <>
        {version.author}
        {version.author !== undefined && date !== undefined && " · "}
        {date}
      </>
    );
  };
  const action = (kind: "view" | "compare" | "restore", version: KapiVersion<Id>) => (
    <KapiButton
      size="sm"
      variant="outline"
      aria-label={`${tx[kind]} ${version.label}`}
      onClick={() => open(kind, version)}
    >
      {tx[kind]}
    </KapiButton>
  );

  const items = versions.map((version, index) => {
    const isCurrent = version.id === currentId;
    const canRestore = onRestore !== undefined && !isCurrent;
    return {
      id: version.id,
      tone: isCurrent ? ("primary" as const) : ("muted" as const),
      text: (
        <span {...part("title")} data-menu-index={index}>
          {version.label}
          {isCurrent && (
            <KapiBadge tone="primary" size="sm">
              {tx.current}
            </KapiBadge>
          )}
        </span>
      ),
      date: (
        <div data-version={version.id}>
          <div {...part("meta")}>{meta(version)}</div>
          {present(version.note) && <div {...part("note")}>{version.note}</div>}
          {(loadText !== undefined || canRestore) && (
            <div {...part("actions")}>
              {loadText && action("view", version)}
              {loadText && versions.length > 1 && action("compare", version)}
              {canRestore && action("restore", version)}
            </div>
          )}
        </div>
      )
    };
  });

  const target = dialog?.version;
  return (
    <div
      tabIndex={-1}
      {...rest}
      ref={rootRefs}
      aria-busy={loading || loadingMore || undefined}
      {...part("root", className)}
      onFocus={(event) => {
        onFocus?.(event);
        keepFocus.onFocus(event);
        const name = event.target.closest("[data-version] button")?.getAttribute("aria-label");
        focused.current = name ? { el: event.target, name } : null;
      }}
      onBlur={(event) => {
        onBlur?.(event);
        keepFocus.onBlur();
        focused.current = null;
      }}
    >
      {versions.length === 0 ? (
        failed ? (
          <KapiEmpty
            tone="danger"
            title={tx.error}
            description={detail}
            onRetry={onRetry}
            retrying={retrying || loading}
            labels={{ retry: tx.retry }}
          />
        ) : loading ? (
          <div role="status" {...part("skeleton")}>
            <span className="kapi-sr-only">{tx.loading}</span>
            {SKELETON_ROWS.map((row) => (
              <KapiSkeleton key={row} height={56} />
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
          <KapiTimeline aria-label={ariaLabel ?? tx.list} items={items} />
          {onLoadMore !== undefined && (hasMore || moreFailed) && (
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
        </>
      )}
      <span className="kapi-sr-only" role="status">
        {announcement}
      </span>
      {target && loadText && (
        <>
          <KapiModal open={isOpen("view")} onClose={close} title={target.label} subtitle={meta(target)}>
            <ViewBody
              key={target.id}
              version={target}
              loadText={loadText}
              renderVersion={renderVersion}
              labels={tx}
              part={part}
            />
          </KapiModal>
          <KapiModal open={isOpen("compare")} onClose={close} title={tx.compareTitle} size="lg">
            <CompareBody
              key={target.id}
              version={target}
              versions={versions}
              currentId={currentId}
              loadText={loadText}
              labels={tx}
              part={part}
            />
          </KapiModal>
        </>
      )}
      {target && (
        <KapiConfirm
          ref={confirmRef}
          open={isOpen("restore")}
          title={tx.restoreTitle.replace("{version}", () => target.label)}
          message={tx.restoreMessage}
          confirmLabel={tx.restore}
          loading={restoring.running}
          error={restoring.error ?? undefined}
          onConfirm={() => restore(target)}
          onClose={close}
        />
      )}
    </div>
  );
}
