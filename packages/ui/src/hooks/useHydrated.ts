import { useSyncExternalStore } from "react";

// ¿Se puede leer el navegador en ESTE render? `false` en el servidor y en la pasada de hidratación
// (`hydrateRoot` usa el snapshot del servidor para que el HTML coincida); `true` en el render
// siguiente a hidratar y desde el primer render de una app sólo de cliente (`createRoot`), así ésta
// sigue leyendo storage y media queries sin un render intermedio con valores por defecto.

const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

/** `true` cuando el render corre en el navegador fuera de la pasada de hidratación. */
export const useHydrated = (): boolean => useSyncExternalStore(subscribe, onClient, onServer);
