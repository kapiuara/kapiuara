import { useRef, useState } from "react";
import { KapiButton, KapiCluster, KapiField, KapiFileUpload, KapiStack, KapiText } from "@kapiuara/ui";
import type { KapiFormFile, KapiFormFileQuestion } from "../../model";
import { acceptAttribute } from "../valueLogic";
import { diffFileList, restoredFiles, withFile, withoutFiles } from "./fileLogic";
import type { QuestionProps } from "./types";

/**
 * Adjuntar archivos. La subida es de la app (`onUpload`): acá sólo se guarda lo que devuelve. Sin
 * `onUpload` la pregunta se ve, pero no se puede responder.
 */
export const FileQuestion = ({
  question,
  id,
  label,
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
  // Los archivos que eligió la persona en esta visita, con los datos que devolvió la app.
  const known = useRef(new Map<File, KapiFormFile>());
  const inFlight = useRef(new Set<File>());
  const files = useRef<KapiFormFile[]>([]);
  files.current = value?.files ?? [];
  const [uploading, setUploading] = useState(0);
  const [failed, setFailed] = useState(false);

  // La subida termina después: tiene que avisar con el `onChange` de ese momento, no con el de cuando empezó.
  const notify = useRef(onChange);
  notify.current = onChange;

  const commit = (next: KapiFormFile[]) => {
    files.current = next;
    notify.current(next.length === 0 ? undefined : { files: next });
  };

  const upload = async (file: File) => {
    if (onUpload === undefined) return;
    inFlight.current.add(file);
    setUploading((count) => count + 1);
    try {
      const data = await onUpload(file, place);
      // Si la persona lo quitó mientras subía, ya no va a la respuesta.
      if (!inFlight.current.has(file)) return;
      known.current.set(file, data);
      commit(withFile(files.current, data, maxFiles));
    } catch {
      setFailed(true);
    } finally {
      inFlight.current.delete(file);
      setUploading((count) => count - 1);
    }
  };

  const handleChange = (list: File[]) => {
    setFailed(false);
    const change = diffFileList(list, known.current, inFlight.current);
    for (const file of [...inFlight.current]) if (!list.includes(file)) inFlight.current.delete(file);
    for (const [file] of [...known.current]) if (!list.includes(file)) known.current.delete(file);
    if (change.removed.length > 0) {
      commit(
        withoutFiles(
          files.current,
          change.removed.map((file) => file.id)
        )
      );
    }
    for (const file of change.added) void upload(file);
  };

  const restored = restoredFiles(files.current, known.current);
  const unavailable = onUpload === undefined;
  const ownError = failed ? labels.fileUploadError : undefined;
  const hint = question.maxSizeMb === undefined ? undefined : labels.fileMaxSize(question.maxSizeMb);

  return (
    <KapiStack density="compact">
      <KapiField
        label={label}
        htmlFor={id}
        help={unavailable ? labels.fileUnavailable : help}
        helpPosition="above"
        error={error ?? ownError}
        // El error de validación lo anuncia el resumen del paso; el de la subida no tiene quién más lo diga.
        errorAnnounce={error === undefined}
        required={required}
      >
        <KapiFileUpload
          id={id}
          multiple={maxFiles > 1}
          accept={acceptAttribute(question.accept)}
          disabled={disabled || unavailable}
          onChange={handleChange}
          {...(hint !== undefined && { hint })}
        />
      </KapiField>
      {uploading > 0 && (
        <KapiText size="sm" muted role="status">
          {labels.fileUploading}
        </KapiText>
      )}
      {restored.length > 0 && (
        <KapiStack as="ul" density="compact" aria-label={labels.fileAttached}>
          {restored.map((file) => (
            <li key={file.id}>
              <KapiCluster justify="between">
                <KapiText as="span" break="all">
                  {file.name}
                </KapiText>
                <KapiButton
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  onClick={() => commit(withoutFiles(files.current, [file.id]))}
                >
                  {labels.fileRemove(file.name)}
                </KapiButton>
              </KapiCluster>
            </li>
          ))}
        </KapiStack>
      )}
    </KapiStack>
  );
};
