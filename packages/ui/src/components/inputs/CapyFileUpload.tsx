import { useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from "react";
import { FileText, UploadCloud, X } from "lucide-react";
import { formatFileSize, isActivationKey, matchesAccept, mergeFiles, removeFileAt } from "./fileUploadLogic";
import "./CapyFileUpload.css";
import { withLabels } from "../labelsLogic";

export type CapyFileUploadProps = {
  /** Permite varios archivos (agrega) o uno solo (reemplaza). */
  multiple?: boolean;
  /** Como el atributo nativo `accept` (p. ej. `.pdf,image/*`). */
  accept?: string;
  /** Texto de ayuda bajo el título. */
  hint?: string;
  /** Emite la lista completa de archivos cada vez que cambia (agregar o quitar). */
  onChange?: (files: File[]) => void;
  disabled?: boolean;
  className?: string;
  /** Textos fijos de la zona y del botón quitar. */
  labels?: Partial<CapyFileUploadLabels>;
};

/**
 * Dropzone de archivos: click, teclado (Enter / Espacio) o arrastrar; lista con tamaño y quitar.
 * La lista vive adentro; `onChange` emite el estado resultante.
 */
export type CapyFileUploadLabels = {
  /** Texto de la zona, antes del enlace. */
  drop: string;
  /** Enlace para elegir archivos. */
  choose: string;
  /** Prefijo del botón quitar ("Quitar archivo.pdf"). */
  remove: string;
};

export const DEFAULT_FILE_UPLOAD_LABELS: CapyFileUploadLabels = {
  drop: "Arrastrá archivos o",
  choose: "elegí",
  remove: "Quitar"
};

export const CapyFileUpload = ({
  multiple = true,
  accept,
  hint = "PDF, JPG, PNG · hasta 10MB",
  onChange,
  disabled = false,
  className,
  labels
}: CapyFileUploadProps) => {
  const tx = withLabels(DEFAULT_FILE_UPLOAD_LABELS, labels);
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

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
    <div className={["capy-upload-wrap", className].filter(Boolean).join(" ")}>
      <div
        className={`capy-upload${over ? " is-over" : ""}`}
        onClick={open}
        onKeyDown={onKeyDown}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
      >
        <span className="capy-upload__ico">
          <UploadCloud size={22} strokeWidth={1.9} />
        </span>
        <div className="capy-upload__body">
          <div className="capy-upload__t">
            {tx.drop} <b>{tx.choose}</b>
          </div>
          <div className="capy-upload__s">{hint}</div>
        </div>
        <input
          ref={inputRef}
          className="capy-upload__input"
          type="file"
          multiple={multiple}
          accept={accept}
          disabled={disabled}
          tabIndex={-1}
          onChange={onInputChange}
        />
      </div>
      {files.length > 0 && (
        <div className="capy-upload__list">
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} className="capy-upload__file">
              <FileText className="capy-upload__fileico" size={16} strokeWidth={1.9} />
              <span className="capy-upload__name">{f.name}</span>
              <span className="capy-upload__size">{formatFileSize(f.size)}</span>
              <button
                type="button"
                aria-label={`${tx.remove} ${f.name}`}
                onClick={() => update(removeFileAt(files, i))}
              >
                <X size={15} strokeWidth={2.2} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CapyFileUpload;
