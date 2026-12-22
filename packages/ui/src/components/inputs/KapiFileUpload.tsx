import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
  type FocusEvent,
  type KeyboardEvent,
  type Ref
} from "react";
import { AlertCircle, CheckCircle2, FileText, RotateCw, UploadCloud, X } from "lucide-react";
import {
  filesOf,
  formatFileSize,
  isActivationKey,
  itemFromFile,
  itemProgress,
  matchesAccept,
  mergeFiles,
  removeFileAt,
  statusAnnouncement,
  type FileUploadItem,
  type FileUploadStatus
} from "./fileUploadLogic";
import "./KapiFileUpload.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS } from "../locale/linkLabels";
import { useControllableState } from "../../hooks/useControllableState";
import { KapiProgress } from "../feedback/KapiProgress";
import { useKapiField } from "./KapiField";
import { fieldControlProps, joinIds } from "./fieldLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { FILE_UPLOAD_SLOTS } from "./fileUploadSlots";
import type { KapiClassNames } from "../slotCatalog";

/** Partes de `KapiFileUpload` que acepta `classNames`. */
export type KapiFileUploadClassNames = KapiClassNames<"fileUpload">;

/** Estado de subida de un ítem de `KapiFileUpload`: subiendo, terminado o fallido. */
export type KapiFileUploadStatus = FileUploadStatus;

/**
 * Un ítem de la lista de `KapiFileUpload`. Lo que el usuario elige llega con `file`; lo que la app
 * restaura de un borrador llega sin él (`id` + `name`, y `size`/`href` si los tiene).
 */
export type KapiFileUploadItem = FileUploadItem;

export type KapiFileUploadProps = {
  /**
   * Lista controlada: la app es dueña de los ítems (los que restaura de un borrador, los que sube y
   * su estado). Agregar o quitar sólo avisa con `onFilesChange`; la lista cambia cuando cambia la prop.
   * @default undefined (lista interna)
   */
  files?: KapiFileUploadItem[] | undefined;
  /**
   * Lista inicial cuando el control guarda su propia lista (sin `files`).
   * @default []
   */
  defaultFiles?: KapiFileUploadItem[] | undefined;
  /**
   * Avisa la lista resultante al agregar o quitar. Un archivo recién elegido llega como
   * `{ id, name, size, file }`, con un `id` generado y sin `status`: la app lo sube y devuelve el
   * ítem con su estado (y, si quiere, con el id del servidor).
   * @default undefined
   */
  onFilesChange?: ((files: KapiFileUploadItem[]) => void) | undefined;
  /**
   * Con esta prop, una fila fallida (`status: "error"`) suma un botón «Reintentar» que la llama.
   * @default undefined (sin botón de reintentar)
   */
  onRetry?: ((item: KapiFileUploadItem, index: number) => void) | undefined;
  /**
   * Marca el control obligatorio. Sin la prop, lo toma del `KapiField`. La zona lo expone en su
   * descripción accesible (`labels.required`), no con `aria-required`: ese atributo no es válido en
   * `role="button"` y axe lo marca (`aria-allowed-attr`).
   * @default false
   */
  required?: boolean | undefined;
  /** Permite varios archivos (agrega) o uno solo (reemplaza). */
  multiple?: boolean | undefined;
  /** Como el atributo nativo `accept` (p. ej. `.pdf,image/*`). */
  accept?: string | undefined;
  /** Texto de ayuda bajo el título. Gana sobre `labels.hint`. */
  hint?: string | undefined;
  /**
   * Emite los `File` de la lista cada vez que cambia (agregar o quitar). Con ítems sin `File`
   * (restaurados) usa `onFilesChange`, que emite la lista entera.
   */
  onChange?: ((files: File[]) => void) | undefined;
  /** Deshabilita la zona de carga (no abre el selector ni acepta archivos soltados). */
  disabled?: boolean | undefined;
  /** Clase del envoltorio (zona + lista). */
  className?: string | undefined;
  /** Estilo del envoltorio (zona + lista). */
  style?: CSSProperties | undefined;
  /** Textos fijos de la zona y del botón quitar. */
  labels?: KapiLabelsOverride<KapiFileUploadLabels> | undefined;
  /** Clases por parte: `classNames={{ dropzone: "mi-zona" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiFileUploadClassNames | undefined;
  /**
   * Nombre para formularios nativos: va al `<input type="file">`, que se sincroniza con la lista
   * (también lo arrastrado) vía `DataTransfer`. Sin `DataTransfer` (navegadores viejos, jsdom) el input
   * sólo lleva la última elección: en ese caso el host arma el `FormData` con lo que emite `onChange`.
   */
  name?: string | undefined;
  /**
   * `id` de la zona (el control). Sin él, lo toma del `KapiField` que la envuelve. Por eso el
   * passthrough de la raíz no incluye `id`: `className`/`style` van al envoltorio.
   */
  id?: string | undefined;
  /** Se dispara cuando el foco sale de la zona. */
  onBlur?: ((event: FocusEvent<HTMLDivElement>) => void) | undefined;
  /** Marca la zona como inválida (`aria-invalid`). Sin la prop, lo toma del `KapiField` (`invalid`). */
  invalid?: boolean | undefined;
  /**
   * Progreso de subida de cada archivo, 0–100. Devolver `undefined` para un archivo es no mostrarle
   * barra (todavía no empezó, o ya terminó). Es una **función y no un mapa por nombre** porque la
   * lista admite dos archivos con el mismo nombre y un mapa se los pisaría entre sí. Sólo se consulta
   * para ítems con `File` que no terminaron ni fallaron; el `progress` del propio ítem gana.
   */
  progress?: ((file: File, index: number) => number | undefined) | undefined;
  /**
   * Permite pegar archivos del portapapeles con Ctrl/Cmd+V cuando la zona tiene el foco (una captura
   * de pantalla, por ejemplo). Respeta `accept` y `multiple`, igual que arrastrar.
   */
  paste?: boolean | undefined;
  /** `id`s extra para `aria-describedby` (se suman a la ayuda del campo y al hint). */
  "aria-describedby"?: string | undefined;
  /** Ref a la zona (el elemento enfocable, `role="button"`). */
  ref?: Ref<HTMLDivElement> | undefined;
};

export type KapiFileUploadLabels = {
  /** Texto de la zona, antes del enlace. */
  drop: string;
  /** Enlace para elegir archivos. */
  choose: string;
  /** Prefijo del botón quitar ("Quitar archivo.pdf"). */
  remove: string;
  /** Ayuda bajo el título (sin `hint`). */
  hint: string;
  /** Prefijo del nombre accesible de la barra de progreso ("Subiendo informe.pdf"). */
  uploading: string;
  /** Anuncio de una subida terminada ("Subido: informe.pdf"). */
  done: string;
  /** Texto de una subida fallida sin mensaje propio, y prefijo de su anuncio ("No se pudo subir informe.pdf"). */
  failed: string;
  /** Botón de reintentar de una fila fallida ("Reintentar informe.pdf"). */
  retry: string;
  /** Texto con que la zona se describe como obligatoria a un lector de pantalla. */
  required: string;
};

export const DEFAULT_FILE_UPLOAD_LABELS: KapiFileUploadLabels = {
  drop: "Arrastra archivos o",
  choose: "elige",
  remove: "Quitar",
  hint: "PDF, JPG, PNG · hasta 10MB",
  uploading: "Subiendo",
  done: "Subido",
  failed: "No se pudo subir",
  retry: "Reintentar",
  required: "Obligatorio"
};

/**
 * Dropzone de archivos: click, teclado (Enter / Espacio) o arrastrar; lista con tamaño y quitar.
 * La lista vive adentro (`onChange` emite los `File`) o la controla la app con `files` /
 * `onFilesChange`: ítems con id, que pueden venir de un borrador sin `File` y llevar su estado de
 * subida (`uploading`, `done`, `error`). Una fila fallida se ve fallida y se puede quitar o reintentar.
 * Dentro de un `KapiField` la zona toma id, nombre (label del campo + texto de la zona), ayuda,
 * `aria-invalid` y el obligatorio. No lleva `aria-required` (no es válido en `role="button"`): el
 * obligatorio va en la descripción accesible de la zona, además del asterisco del label.
 */
export const KapiFileUpload = ({
  files: filesProp,
  defaultFiles,
  onFilesChange,
  onRetry,
  required,
  multiple = true,
  accept,
  hint: hintProp,
  onChange,
  disabled = false,
  className,
  classNames,
  style,
  labels,
  name,
  id,
  onBlur,
  invalid,
  progress,
  paste = false,
  "aria-describedby": describedBy,
  ref
}: KapiFileUploadProps) => {
  const tx = useLabels("fileUpload", DEFAULT_FILE_UPLOAD_LABELS, labels);
  const hint = hintProp ?? tx.hint;
  const field = useKapiField();
  const link = useLabels("link", DEFAULT_LINK_LABELS);
  const [items, setItems] = useControllableState<KapiFileUploadItem[]>(
    filesProp,
    () => defaultFiles ?? [],
    onFilesChange
  );
  // Ids de lo que se elige acá: únicos por instancia (`useId`) y por archivo (el contador).
  const nextId = useRef(0);
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const hintId = `${baseId}-hint`;
  // Con el label del campo como nombre, el hint deja de estar en el nombre: pasa a la descripción.
  const named = Boolean(field?.labelId);
  const requiredId = `${baseId}-required`;
  const isRequired = required ?? field?.required ?? false;
  const a11y = fieldControlProps(field, {
    id,
    describedBy: joinIds(isRequired && requiredId, named && hintId, describedBy),
    invalid
  });
  // Con `name`, el input nativo refleja los `File` de la lista para que un submit nativo los envíe.
  // Un ítem restaurado no tiene `File`: no hay nada suyo que enviar.
  useEffect(() => {
    const input = inputRef.current;
    if (!name || !input || typeof DataTransfer === "undefined") return;
    const files = filesOf(items);
    if (files.length === 0 && !input.files?.length) return; // nada que sincronizar
    const transfer = new DataTransfer();
    files.forEach((f) => transfer.items.add(f));
    input.files = transfer.files;
  }, [items, name]);

  const update = (next: KapiFileUploadItem[]) => {
    setItems(next);
    onChange?.(filesOf(next));
  };

  /** Las tres puertas (elegir, arrastrar, pegar) terminan acá: mismo id, mismo `mergeFiles`. */
  const addFiles = (incoming: File[]) => {
    if (incoming.length === 0) return;
    const added = incoming.map((file) => itemFromFile(file, `${baseId}-file-${nextId.current++}`));
    update(mergeFiles(items, added, multiple));
  };

  const open = () => inputRef.current?.click();

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    if (disabled) return;
    addFiles(Array.from(e.dataTransfer.files).filter((f) => matchesAccept(f, accept)));
  };

  /**
   * Pegar es soltar por otro camino: mismo filtro de `accept` y mismo `mergeFiles`, para que las
   * tres puertas (elegir, arrastrar, pegar) no puedan divergir en qué aceptan.
   */
  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    if (!paste || disabled) return;
    const pegados = Array.from(e.clipboardData?.files ?? []).filter((f) => matchesAccept(f, accept));
    if (pegados.length === 0) return;
    e.preventDefault();
    addFiles(pegados);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!isActivationKey(e.key)) return;
    e.preventDefault(); // Espacio no debe scrollear la página.
    open();
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files ?? []));
    e.target.value = ""; // permite volver a elegir el mismo archivo
  };

  return (
    <div {...slot(FILE_UPLOAD_SLOTS, "root", classNames, className)} style={style}>
      <div
        ref={ref}
        id={a11y.id}
        aria-describedby={a11y["aria-describedby"]}
        aria-invalid={a11y["aria-invalid"]}
        aria-labelledby={named ? joinIds(field?.labelId, titleId) : undefined}
        onBlur={onBlur}
        {...slot(FILE_UPLOAD_SLOTS, "dropzone", classNames, over && "is-over")}
        onClick={open}
        onKeyDown={onKeyDown}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        onPaste={onPaste}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
      >
        <span {...slot(FILE_UPLOAD_SLOTS, "icon", classNames)}>
          <UploadCloud size={22} strokeWidth={1.9} />
        </span>
        <div {...slot(FILE_UPLOAD_SLOTS, "body", classNames)}>
          <div id={titleId} {...slot(FILE_UPLOAD_SLOTS, "title", classNames)}>
            {tx.drop} <b>{tx.choose}</b>
          </div>
          <div id={hintId} {...slot(FILE_UPLOAD_SLOTS, "hint", classNames)}>
            {hint}
          </div>
        </div>
      </div>
      {/* Fuera de la zona: un control dentro de `role="button"` sería interactivo anidado. */}
      <input
        ref={inputRef}
        {...slot(FILE_UPLOAD_SLOTS, "input", classNames)}
        type="file"
        hidden
        name={name}
        multiple={multiple}
        accept={accept}
        disabled={disabled}
        tabIndex={-1}
        onChange={onInputChange}
      />
      {isRequired && (
        <span id={requiredId} className="kapi-sr-only">
          {tx.required}
        </span>
      )}
      {items.length > 0 && (
        <div {...slot(FILE_UPLOAD_SLOTS, "list", classNames)}>
          {items.map((item, i) => {
            const failed = item.status === "error";
            const pct = itemProgress(item, item.file ? progress?.(item.file, i) : undefined);
            // Texto visible del estado: el motivo del fallo, o «Subiendo…» cuando no hay barra.
            const statusText = failed
              ? (item.error ?? tx.failed)
              : item.status === "uploading" && pct === undefined
                ? `${tx.uploading}…`
                : undefined;
            const statusId = `${baseId}-status-${i}`;
            const Icon = failed ? AlertCircle : item.status === "done" ? CheckCircle2 : FileText;
            return (
              <div
                key={item.id}
                {...slot(
                  FILE_UPLOAD_SLOTS,
                  "file",
                  classNames,
                  item.status !== undefined && `is-${item.status}`
                )}
              >
                <Icon {...slot(FILE_UPLOAD_SLOTS, "fileIcon", classNames)} size={16} strokeWidth={1.9} />
                {item.href === undefined ? (
                  <span {...slot(FILE_UPLOAD_SLOTS, "name", classNames)}>{item.name}</span>
                ) : (
                  <a
                    {...slot(FILE_UPLOAD_SLOTS, "name", classNames)}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {item.name}
                    <span className="kapi-sr-only"> {link.newTab}</span>
                  </a>
                )}
                {item.size !== undefined && (
                  <span {...slot(FILE_UPLOAD_SLOTS, "size", classNames)}>{formatFileSize(item.size)}</span>
                )}
                {failed && onRetry && (
                  <button
                    type="button"
                    {...slot(FILE_UPLOAD_SLOTS, "retry", classNames)}
                    aria-label={`${tx.retry} ${item.name}`}
                    aria-describedby={statusId}
                    onClick={() => onRetry(item, i)}
                  >
                    <RotateCw size={15} strokeWidth={2.2} />
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`${tx.remove} ${item.name}`}
                  onClick={() => update(removeFileAt(items, i))}
                >
                  <X size={15} strokeWidth={2.2} />
                </button>
                {statusText !== undefined && (
                  <span id={statusId} {...slot(FILE_UPLOAD_SLOTS, "status", classNames)}>
                    {statusText}
                  </span>
                )}
                {/* Región viva SIEMPRE montada (fuera del flujo, no ocupa lugar): un lector de pantalla
                    anuncia el texto que cambia en un nodo que ya estaba, no uno que aparece con texto. */}
                <span role="status" className="kapi-sr-only">
                  {statusAnnouncement(item, tx)}
                </span>
                {pct !== undefined && (
                  <KapiProgress
                    className="kapi-upload__progress"
                    value={pct}
                    size="sm"
                    label={`${tx.uploading} ${item.name}`}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
