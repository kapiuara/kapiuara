import { createContext, useCallback, useContext, useId, useLayoutEffect, useMemo, useState } from "react";
import { pickReopenOwner, type KapiReopenHost } from "./reopenBusLogic";

/**
 * El puente entre el panel contextual plegado y la cabecera de la página.
 *
 * POR QUÉ EXISTE. En celular el panel se pliega a un drawer que desaparece, y para volver a
 * abrirlo `KapiContextSlot` dibujaba un botón `position: fixed` arriba a la izquierda. Un botón
 * fijo sobre un contenedor que scrollea no reserva lugar: despeja la primera pantalla con el
 * `padding-top` del contenido y después se le pasa el texto POR DEBAJO. Medido a 390px: ocupa de
 * x=10 a x=48 y la columna de contenido arranca en x=14, así que se come 34px del principio de
 * cada renglón que pasa por esa franja — «Ordenanza CS N° 1/24» se lee «anza CS N° 1/24».
 *
 * Se evaluaron cuatro salidas y tres cambian un defecto por otro: reservarle ancho cuesta 42px de
 * los 390 en TODAS las filas para despejar un botón que sólo está arriba; moverlo a la derecha
 * rompe el mapeo espacial con un drawer que sale de la izquierda; y achicarlo a una pestaña de
 * borde baja el solapamiento a 4px pero deja el objetivo táctil en 18px contra los 44 que promete
 * `--kapi-tap`, y expandirlo con el `::before` invisible de `touch.css` pondría una trampa táctil
 * encima del texto.
 *
 * La cuarta es esta: que el botón viva DENTRO de la cabecera, que es un elemento del flujo y por
 * lo tanto reserva su propio lugar. No tapa nada, nunca. Si además la cabecera es pegajosa
 * (`KapiPageHeader` con `sticky`, que es opt-in) queda a mano todo el scroll; si no, se va con el
 * contenido, que sigue siendo estrictamente mejor que taparlo.
 *
 * CÓMO. `KapiContextSlot` y `KapiPageHeader` no se contienen: son ramas hermanas colgando de
 * `KapiShell` (`{panel}` y `<main>{children}</main>`). Así que la cáscara provee este bus, el slot
 * PUBLICA su estado y la cabecera se REGISTRA como anfitriona. Mientras haya al menos una
 * anfitriona, el slot no dibuja su botón flotante; sin ninguna —una pantalla sin cabecera, o el
 * slot usado fuera de una cáscara— sigue dibujándolo como antes, que es la degradación correcta:
 * es preferible un botón que tapa a ningún modo de reabrir el panel.
 *
 * `KapiAppFrame` provee el mismo bus, por el mismo motivo: su `panel` y su `header` también son
 * ramas hermanas. Ahí la anfitriona natural es `KapiAppBar` (en `leading`), que vive fuera del
 * `<main>` que scrollea y por eso nunca se va de la pantalla. Con más de una anfitriona registrada
 * —una barra arriba y una `KapiPageHeader` en la página— lo dibuja UNA sola, la de mayor prioridad
 * (`REOPEN_PRIORITY` en `reopenBusLogic.ts`): dos botones para la misma acción es el defecto que
 * esto existe para evitar.
 *
 * Quién dibuja el respaldo cuando no hay anfitriona lo decide el proveedor (`drawsFallback`):
 * `KapiShell` lo pone en el flujo de su contenido; `KapiAppFrame` no trae uno y deja que el slot
 * siga dibujando su botón flotante, que es lo que hacía antes del bus.
 *
 * Sólo aplica a celular. En escritorio el panel plegado queda como un riel de 44px y el botón vive
 * adentro, donde no tapa nada.
 */
export type KapiReopenInfo = {
  /** Qué hace el botón. */
  expand: () => void;
  /** Nombre accesible, que sale de las etiquetas del slot. */
  label: string;
  /** De qué lado sale el panel. Decide hacia dónde apunta la flecha, igual que en el slot. */
  side: "left" | "right";
  /** `id` del panel, para el `aria-controls` del botón que lo aloja (mismo contrato que el del slot). */
  controls: string;
};

export type KapiReopenBus = {
  /** Lo que el slot publicó, o `null` si no hay nada que reabrir. */
  info: KapiReopenInfo | null;
  /** Lo llama el slot. Pasar `null` al desmontarse o al dejar de estar plegado. */
  publish: (info: KapiReopenInfo | null) => void;
  /** `id` de la anfitriona que lo dibuja, o `null` si no se ofreció ninguna. */
  owner: string | null;
  /** La llama una anfitriona al montarse, con su `id` y su prioridad; devuelve la baja. */
  addHost: (id: string, priority: number) => () => void;
  /**
   * Si el proveedor dibuja su propio botón cuando no hay anfitriona. Con `false` el slot sigue
   * dibujando el flotante en ese caso.
   */
  drawsFallback: boolean;
};

export const KapiReopenContext = createContext<KapiReopenBus | null>(null);

/** `null` cuando el componente se usa fuera de una `KapiShell` o un `KapiAppFrame`, que es un caso válido. */
export const useReopenBus = (): KapiReopenBus | null => useContext(KapiReopenContext);

/**
 * El estado del bus, para el proveedor (`KapiShell`, `KapiAppFrame`). Una sola implementación: dos
 * copias divergirían en la regla de quién dibuja.
 */
export const useReopenBusState = (drawsFallback: boolean): KapiReopenBus => {
  const [info, setInfo] = useState<KapiReopenInfo | null>(null);
  const [hosts, setHosts] = useState<readonly KapiReopenHost[]>([]);
  const addHost = useCallback((id: string, priority: number) => {
    setHosts((list) => [...list, { id, priority }]);
    return () => setHosts((list) => list.filter((host) => host.id !== id));
  }, []);
  const owner = pickReopenOwner(hosts);
  return useMemo(
    () => ({ info, publish: setInfo, owner, addHost, drawsFallback }),
    [info, owner, addHost, drawsFallback]
  );
};

/**
 * Se ofrece como anfitriona y devuelve lo que tiene que dibujar: lo publicado por el slot si esta
 * anfitriona es la dueña, si no `null`. Fuera de un proveedor no hace nada y devuelve `null`.
 *
 * Se registra aunque ahora mismo no haya nada que reabrir: el slot necesita saber si hay
 * anfitriona ANTES de decidir si dibuja el suyo flotando. Va en `useLayoutEffect` para que el
 * registro caiga antes de pintar: si no, el primer frame en celular muestra el botón de respaldo.
 */
export const useReopenHost = (priority: number): KapiReopenInfo | null => {
  const bus = useReopenBus();
  const id = useId();
  const addHost = bus?.addHost;
  useLayoutEffect(() => addHost?.(id, priority), [addHost, id, priority]);
  return bus && bus.owner === id ? bus.info : null;
};
