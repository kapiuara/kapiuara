import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { KapiuaraButton } from "../inputs/KapiuaraButton";
import { runSubmit } from "./canvasFormLogic";
import { KapiuaraOffcanvas, type KapiuaraOffcanvasProps } from "./KapiuaraOffcanvas";
import { useLabels } from "../locale/KapiuaraLocaleProvider";

/**
 * Textos de los botones (clave `canvasForm` del provider). No hay prop `labels` propia: `labels` es la
 * del `KapiuaraOffcanvas`; por componente se usan `submitLabel`/`cancelLabel`.
 */
export type KapiuaraCanvasFormLabels = { submit: string; cancel: string };

export const DEFAULT_CANVAS_FORM_LABELS: KapiuaraCanvasFormLabels = { submit: "Guardar", cancel: "Cancelar" };

export type KapiuaraCanvasFormProps = Omit<KapiuaraOffcanvasProps, "footer" | "children" | "onClose"> & {
  /** Pedido de cierre (X, fondo, Escape, Cancelar). Se ignora mientras se está guardando. */
  onClose: () => void;
  /** Los campos del formulario. */
  children?: ReactNode;
  /**
   * Se llama al enviar el form (botón Guardar o Enter en un campo). Si devuelve una promesa, el
   * formulario queda en estado "guardando" hasta que se resuelva. No cierra el panel: el padre decide.
   */
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  /** Recibe el rechazo de `onSubmit`. Sin esto el error se vuelve a lanzar (queda visible en consola). */
  onError?: (error: unknown) => void;
  /** Texto del botón de envío. Gana sobre la clave `canvasForm.submit` ("Guardar"). */
  submitLabel?: string;
  /** Texto del botón de cancelar. Gana sobre la clave `canvasForm.cancel` ("Cancelar"). */
  cancelLabel?: string;
  /** Deshabilita el envío (p. ej. formulario inválido o sin cambios). */
  submitDisabled?: boolean;
  /** `id` del `<form>`. Se genera uno si no se pasa. */
  formId?: string;
};

/**
 * Formulario dentro de un `KapiuaraOffcanvas`: cuerpo con scroll, footer fijo con Cancelar / Guardar
 * y manejo del envío asíncrono.
 *
 * El `<form>` vive en el cuerpo y el footer queda fuera de él en el DOM, así que el botón de envío
 * se asocia con el atributo `form={formId}`: así `type="submit"` envía el form del cuerpo.
 * Mientras `onSubmit` está pendiente: el footer se deshabilita, Guardar muestra un spinner con
 * `aria-busy`, y se ignoran los cierres y los reenvíos.
 */
export const KapiuaraCanvasForm = ({
  onClose,
  children,
  onSubmit,
  onError,
  submitLabel,
  cancelLabel,
  submitDisabled = false,
  formId,
  closeOnBackdrop,
  closeOnEscape,
  ...offcanvas
}: KapiuaraCanvasFormProps) => {
  const tx = useLabels("canvasForm", DEFAULT_CANVAS_FORM_LABELS);
  const autoId = useId();
  const id = formId ?? `canvas-form-${autoId}`;
  const [submitting, setSubmitting] = useState(false);
  // The ref blocks a second submit in the same tick, before the state re-render lands.
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (busyRef.current) return;
      void runSubmit(() => onSubmit(event), {
        onStart: () => {
          busyRef.current = true;
          setSubmitting(true);
        },
        onEnd: () => {
          busyRef.current = false;
          if (mountedRef.current) setSubmitting(false);
        },
        onError
      });
    },
    [onSubmit, onError]
  );

  const requestClose = () => {
    if (!busyRef.current) onClose();
  };

  const footer = (
    <>
      <KapiuaraButton onClick={requestClose} disabled={submitting}>
        {cancelLabel ?? tx.cancel}
      </KapiuaraButton>
      <KapiuaraButton
        variant="primary"
        type="submit"
        form={id}
        disabled={submitting || submitDisabled}
        aria-busy={submitting}
        icon={
          submitting ? (
            <span className="kapiuara-spinner kapiuara-spinner--sm" aria-hidden="true" />
          ) : undefined
        }
      >
        {submitLabel ?? tx.submit}
      </KapiuaraButton>
    </>
  );

  return (
    <KapiuaraOffcanvas
      {...offcanvas}
      onClose={requestClose}
      closeOnBackdrop={submitting ? false : closeOnBackdrop}
      closeOnEscape={submitting ? false : closeOnEscape}
      footer={footer}
    >
      <form id={id} className="kapiuara-stack" onSubmit={handleSubmit}>
        {children}
      </form>
    </KapiuaraOffcanvas>
  );
};
