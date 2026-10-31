import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { kapiToast } from "@kapiuara/ui";

/** Cuánto dura el «copiado» antes de volver al texto original. */
const COPIADO_MS = 2000;

/** Copia `texto` al portapapeles y devuelve si hay que mostrar el «copiado». Vuelve solo a `false`. */
export const useCopiar = (texto: string) => {
  const [copiado, setCopiado] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copiar = useCallback(() => {
    void navigator.clipboard?.writeText(texto).catch(() => undefined);
    setCopiado(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopiado(false), COPIADO_MS);
  }, [texto]);
  return { copiado, copiar };
};

/** Lo que en una app real sería una descarga o una pantalla aparte: en el demo avisa que no está conectado. */
export const avisoDemo = (accion: string) =>
  kapiToast.info(`Demo: ${accion} no está conectado a ningún archivo.`);

/** Enlace de texto que navega dentro del demo sin recargar, pero conserva el `href` (clic medio, copiar enlace). */
export const enlaceInterno = (go: () => void) => (e: MouseEvent<HTMLAnchorElement>) => {
  // Con modificador el navegador abre otra pestaña: no se lo impide.
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  go();
};
