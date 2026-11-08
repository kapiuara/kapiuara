import { useCallback, useEffect, useId, useRef, useState, type SubmitEvent, type ReactNode } from "react";
import type { KapiCloseReason } from "../closeReason";
import { KapiButton } from "../inputs/KapiButton";
import { runSubmit } from "./canvasFormLogic";
import { KapiOffcanvas, type KapiOffcanvasProps } from "./KapiOffcanvas";
import { useLabels } from "../locale/KapiLocaleProvider";

/**
 * Textos de los botones (clave `canvasForm` del provider). No hay prop `labels` propia: `labels` es la
 * del `KapiOffcanvas`; por componente se usan `submitLabel`/`cancelLabel`.
 */
export type KapiCanvasFormLabels = { submit: string; cancel: string };

export const DEFAULT_CANVAS_FORM_LABELS: KapiCanvasFormLabels = { submit: "Guardar", cancel: "Cancelar" };

export type KapiCanvasFormProps = Omit<KapiOffcanvasProps, "footer" | "children" | "onClose"> & {
  /**
   * Pedido de cierre, con la razón: `close-button` la X, `backdrop` el fondo, `escape` la tecla y
   * `cancel` el botón Cancelar del pie. Se ignora mientras se está guardando.
   */
  onClose: (reason: KapiCloseReason) => void;
  /** Los campos del formulario. */
  children?: ReactNode;
  /**
   * Se llama al enviar el form (botón Guardar o Enter en un campo). Si devuelve una promesa, el
   * formulario queda en estado "guardando" hasta que se resuelva. No cierra el panel: el padre decide.
   */
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void | Promise<void>;
  /** Recibe el rechazo de `onSubmit`. Sin esto el error se vuelve a lanzar (queda visible en consola). */
  onError?: ((error: unknown) => void) | undefined;
  /** Texto del botón de envío. Gana sobre la clave `canvasForm.submit` ("Guardar"). */
  submitLabel?: string | undefined;
  /** Texto del botón de cancelar. Gana sobre la clave `canvasForm.cancel` ("Cancelar"). */
  cancelLabel?: string | undefined;
  /** Deshabilita el envío (p. ej. formulario inválido o sin cambios). */
  submitDisabled?: boolean | undefined;
  /** `id` del `<form>`. Se genera uno si no se pasa. */
  formId?: string | undefined;
};

/**
 * Formulario dentro de un `KapiOffcanvas`: cuerpo con scroll, footer fijo con Cancelar / Guardar
 * y manejo del envío asíncrono.
 *
 * El `<form>` vive en el cuerpo y el footer queda fuera de él en el DOM, así que el botón de envío
 * se asocia con el atributo `form={formId}`: así `type="submit"` envía el form del cuerpo.
 * Mientras `onSubmit` está pendiente: el footer se deshabilita, Guardar muestra un spinner con
 * `aria-busy`, y se ignoran los cierres y los reenvíos.
 */
export const KapiCanvasForm = ({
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
}: KapiCanvasFormProps) => {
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
    (event: SubmitEvent<HTMLFormElement>) => {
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

  // La razón viene de abajo (la X y el fondo del KapiOffcanvas, Escape) o del botón Cancelar de este
  // pie. Reenviarla es el punto del contrato: `cancel` y `close-button` son descartes deliberados y
  // `escape` puede ser un dedo perdido, y este es justo el overlay donde esa diferencia decide si se
  // pregunta «¿descartás los cambios?».
  const requestClose = (reason: KapiCloseReason) => {
    if (!busyRef.current) onClose(reason);
  };

  const footer = (
    <>
      <KapiButton onClick={() => requestClose("cancel")} disabled={submitting}>
        {cancelLabel ?? tx.cancel}
      </KapiButton>
      <KapiButton tone="primary" type="submit" form={id} loading={submitting} disabled={submitDisabled}>
        {submitLabel ?? tx.submit}
      </KapiButton>
    </>
  );

  return (
    <KapiOffcanvas
      {...offcanvas}
      onClose={requestClose}
      closeOnBackdrop={submitting ? false : closeOnBackdrop}
      closeOnEscape={submitting ? false : closeOnEscape}
      footer={footer}
    >
      <form id={id} className="kapi-stack" onSubmit={handleSubmit}>
        {children}
      </form>
    </KapiOffcanvas>
  );
};
