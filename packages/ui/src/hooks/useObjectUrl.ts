import { useEffect, useState } from "react";

/**
 * URL temporal (`blob:`) para mostrar o descargar un Blob. Se revoca al cambiar de Blob y al
 * desmontar; con `null`/`undefined` devuelve `null`. El primer render con un Blob nuevo devuelve
 * `null`: la URL se crea en un efecto (así StrictMode no la revoca y la deja en uso).
 */
export const useObjectUrl = (source: Blob | null | undefined): string | null => {
  const [state, setState] = useState<{ source: Blob; url: string } | null>(null);

  useEffect(() => {
    if (!source || typeof URL.createObjectURL !== "function") {
      setState(null);
      return undefined;
    }
    const url = URL.createObjectURL(source);
    setState({ source, url });
    return () => URL.revokeObjectURL(url);
  }, [source]);

  // Nunca se devuelve una URL de un Blob que ya no es el actual (puede estar revocada).
  return state && source && state.source === source ? state.url : null;
};
