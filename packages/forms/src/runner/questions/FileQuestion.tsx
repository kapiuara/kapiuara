import { useRef, useState } from "react";
import { KapiField, KapiFileUpload, type KapiFileUploadItem } from "@kapiuara/ui";
import type { KapiFormFile, KapiFormFileQuestion } from "../../model";
import { acceptAttribute } from "../valueLogic";
import {
  diffFileRows,
  doneRow,
  failedRow,
  fileControlLabels,
  syncFileRows,
  uploadingRow,
  withFile,
  withoutFiles,
  withRow,
  type FileRow
} from "./fileLogic";
import type { QuestionProps } from "./types";

/**
 * Adjuntar archivos. La subida es de la app (`onUpload`): acá sólo se guarda lo que devuelve. Sin
 * `onUpload` la pregunta se ve, pero no se puede responder.
 *
 * La lista es una sola y la dibuja el control: los archivos que ya estaban en la respuesta, los que
 * suben y los que fallaron, con su mensaje y «Reintentar». A la respuesta van sólo los subidos.
 */
export const FileQuestion = ({
  question,
  id,
  label,
  labelSize,
  help,
  error,
  required,
  value,
  onChange,
  disabled,
  labels,
  place,
  onUpload
}: QuestionProps<KapiFormFileQuestion>) => {
  const maxFiles = question.maxFiles ?? 1;
  const answered = value?.files;
  const files = useRef<KapiFormFile[]>([]);
  files.current = answered ?? [];

  const [rows, setRows] = useState<FileRow<File>[]>(() => syncFileRows([], answered ?? []));
  // La respuesta cambió (un borrador que llega, un archivo que se sumó o salió): las filas la siguen.
  const [synced, setSynced] = useState(answered);
  if (answered !== synced) {
    setSynced(answered);
    setRows(syncFileRows(rows, answered ?? []));
  }

  // Las filas que están subiendo. Una que la persona quitó sale de acá, y su subida ya no cuenta.
  const inFlight = useRef(new Set<string>());

  // La subida termina después: tiene que avisar con el `onChange` de ese momento, no con el de cuando empezó.
  const notify = useRef(onChange);
  notify.current = onChange;
  const failure = useRef(labels.fileUploadError);
  failure.current = labels.fileUploadError;

  const commit = (next: KapiFormFile[]) => {
    files.current = next;
    notify.current(next.length === 0 ? undefined : { files: next });
  };

  const upload = async (rowId: string, file: File) => {
    if (onUpload === undefined) return;
    inFlight.current.add(rowId);
    try {
      const data = await onUpload(file, place);
      // Si la persona lo quitó mientras subía, ya no va a la respuesta.
      if (!inFlight.current.has(rowId)) return;
      setRows((current) => withRow(current, rowId, (row) => doneRow(row, data)));
      commit(withFile(files.current, data, maxFiles));
    } catch {
      if (!inFlight.current.has(rowId)) return;
      setRows((current) => withRow(current, rowId, (row) => failedRow(row, failure.current)));
    } finally {
      inFlight.current.delete(rowId);
    }
  };

  const handleFilesChange = (next: KapiFileUploadItem[]) => {
    if (disabled) return;
    const change = diffFileRows(rows, next, maxFiles);
    for (const row of change.removed) inFlight.current.delete(row.item.id);
    const removed = change.removed.flatMap((row) => (row.data === undefined ? [] : [row.data.id]));
    if (removed.length > 0) commit(withoutFiles(files.current, removed));
    setRows(change.rows);
    for (const row of change.added) if (row.item.file !== undefined) void upload(row.item.id, row.item.file);
  };

  const handleRetry = (item: KapiFileUploadItem) => {
    if (disabled || item.file === undefined) return;
    setRows((current) => withRow(current, item.id, uploadingRow));
    void upload(item.id, item.file);
  };

  const unavailable = onUpload === undefined;
  const hint = question.maxSizeMb === undefined ? undefined : labels.fileMaxSize(question.maxSizeMb);

  return (
    <KapiField
      label={label}
      labelSize={labelSize}
      htmlFor={id}
      help={unavailable ? labels.fileUnavailable : help}
      helpPosition="above"
      error={error}
      // El error de validación lo anuncia el resumen del paso. El de una subida lo dice su fila.
      errorAnnounce={false}
      required={required}
    >
      <KapiFileUpload
        id={id}
        multiple={maxFiles > 1}
        accept={acceptAttribute(question.accept)}
        disabled={disabled || unavailable}
        files={rows.map((row) => row.item)}
        onFilesChange={handleFilesChange}
        onRetry={handleRetry}
        labels={fileControlLabels(labels)}
        {...(hint !== undefined && { hint })}
      />
    </KapiField>
  );
};
