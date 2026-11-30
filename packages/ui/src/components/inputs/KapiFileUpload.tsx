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
import { FileText, UploadCloud, X } from "lucide-react";
import { formatFileSize, isActivationKey, matchesAccept, mergeFiles, removeFileAt } from "./fileUploadLogic";
import "./KapiFileUpload.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import { KapiProgress } from "../feedback/KapiProgress";
import { useKapiField } from "./KapiField";
import { fieldControlProps, joinIds } from "./fieldLogic";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { FILE_UPLOAD_SLOTS as SLOTS } from "./fileUploadSlots";
import type { KapiLabelsOverride } from "../labelsLogic";

/**
 * Partes de `KapiFileUpload` que acepta `classNames`: `root` (el envoltorio), `zone`, `icon`, `body`, `title`,
 * `hint`, `input`, `list`, `file`, `fileIcon`, `name`, `size`, `remove` y `progress`.
 */
export type KapiFileUploadClassNames = KapiClassNames<"fileUpload">;

export type KapiFileUploadProps = {
  /** Permite varios archivos (agrega) o uno solo (reemplaza). */
  multiple?: boolean | undefined;
  /** Como el atributo nativo `accept` (p. ej. `.pdf,image/*`). */
  accept?: string | undefined;
  /** Texto de ayuda bajo el título. Gana sobre `labels.hint`. */
  hint?: string | undefined;
  /** Emite la lista completa de archivos cada vez que cambia (agregar o quitar). */
  onChange?: ((files: File[]) => void) | undefined;
  /** Deshabilita la zona de carga (no abre el selector ni acepta archivos soltados). */
  disabled?: boolean | undefined;
  /** Clase del envoltorio (zona + lista). */
  className?: string | undefined;
  /** Estilo del envoltorio (zona + lista). */
  style?: CSSProperties | undefined;
  /** Clases por parte: `classNames={{ zone: "mi-zona" }}`. Se suman a las propias; `root` se suma a `className`. */
  classNames?: KapiFileUploadClassNames | undefined;
  /** Textos fijos de la zona y del botón quitar. */
  labels?: KapiLabelsOverride<KapiFileUploadLabels> | undefined;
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
   * lista admite dos archivos con el mismo nombre y un mapa se los pisaría entre sí.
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
};

export const DEFAULT_FILE_UPLOAD_LABELS: KapiFileUploadLabels = {
  drop: "Arrastra archivos o",
  choose: "elige",
  remove: "Quitar",
  hint: "PDF, JPG, PNG · hasta 10MB",
  uploading: "Subiendo"
};

/**
 * Dropzone de archivos: click, teclado (Enter / Espacio) o arrastrar; lista con tamaño y quitar.
 * La lista vive adentro; `onChange` emite el estado resultante.
 * Dentro de un `KapiField` la zona toma id, nombre (label del campo + texto de la zona), ayuda y `aria-invalid`.
 * No lleva `aria-required` (no es válido en `role="button"`): el obligatorio se ve en el asterisco del label.
 */
export const KapiFileUpload = ({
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
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const hintId = `${baseId}-hint`;
  // Con el label del campo como nombre, el hint deja de estar en el nombre: pasa a la descripción.
  const named = Boolean(field?.labelId);
  const a11y = fieldControlProps(field, {
    id,
    describedBy: joinIds(named && hintId, describedBy),
    invalid
  });

  // Con `name`, el input nativo refleja la lista completa para que un submit nativo la envíe.
  useEffect(() => {
    const input = inputRef.current;
    if (!name || !input || typeof DataTransfer === "undefined") return;
    if (files.length === 0 && !input.files?.length) return; // nada que sincronizar
    const transfer = new DataTransfer();
    files.forEach((f) => transfer.items.add(f));
    input.files = transfer.files;
  }, [files, name]);

  const update = (next: File[]) => {
    setFiles(next);
    onChange?.(next);
  };

  const add = (list: FileList | null) => {
    const incoming = Array.from(list ?? []);
    if (incoming.length === 0) return;
    update(mergeFiles(files, incoming, multiple));
  };

  const open = () => inputRef.current?.click();

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    if (disabled) return;
    const dropped = Array.from(e.dataTransfer.files).filter((f) => matchesAccept(f, accept));
    if (dropped.length === 0) return;
    update(mergeFiles(files, dropped, multiple));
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
    update(mergeFiles(files, pegados, multiple));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!isActivationKey(e.key)) return;
    e.preventDefault(); // Espacio no debe scrollear la página.
    open();
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    add(e.target.files);
    e.target.value = ""; // permite volver a elegir el mismo archivo
  };

  return (
    <div {...slot(SLOTS, "root", classNames, className)} style={style}>
      <div
        ref={ref}
        id={a11y.id}
        aria-describedby={a11y["aria-describedby"]}
        aria-invalid={a11y["aria-invalid"]}
        aria-labelledby={named ? joinIds(field?.labelId, titleId) : undefined}
        onBlur={onBlur}
        {...slot(SLOTS, "zone", classNames, over && "is-over")}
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
        <span {...slot(SLOTS, "icon", classNames)}>
          <UploadCloud size={22} strokeWidth={1.9} />
        </span>
        <div {...slot(SLOTS, "body", classNames)}>
          <div id={titleId} {...slot(SLOTS, "title", classNames)}>
            {tx.drop} <b>{tx.choose}</b>
          </div>
          <div id={hintId} {...slot(SLOTS, "hint", classNames)}>
            {hint}
          </div>
        </div>
      </div>
      {/* Fuera de la zona: un control dentro de `role="button"` sería interactivo anidado. */}
      <input
        ref={inputRef}
        {...slot(SLOTS, "input", classNames)}
        type="file"
        hidden
        name={name}
        multiple={multiple}
        accept={accept}
        disabled={disabled}
        tabIndex={-1}
        onChange={onInputChange}
      />
      {files.length > 0 && (
        <div {...slot(SLOTS, "list", classNames)}>
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} {...slot(SLOTS, "file", classNames)}>
              <FileText {...slot(SLOTS, "fileIcon", classNames)} size={16} strokeWidth={1.9} />
              <span {...slot(SLOTS, "name", classNames)}>{f.name}</span>
              <span {...slot(SLOTS, "size", classNames)}>{formatFileSize(f.size)}</span>
              <button
                type="button"
                {...slot(SLOTS, "remove", classNames)}
                aria-label={`${tx.remove} ${f.name}`}
                onClick={() => update(removeFileAt(files, i))}
              >
                <X size={15} strokeWidth={2.2} />
              </button>
              {progress?.(f, i) !== undefined && (
                <KapiProgress
                  {...slot(SLOTS, "progress", classNames)}
                  value={progress(f, i) ?? 0}
                  size="sm"
                  label={`${tx.uploading} ${f.name}`}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
