/*
 * Pedido de una pantalla para plegar el panel de navegación mientras está montada (un acta, una ficha
 * con mucho contenido). `KapiShell` lleva la cuenta (varias pantallas pueden pedirlo a la vez: es un
 * contador, no un booleano) y `KapiContextSlot` lo lee. El pliegue es SÓLO de vista: el slot no cambia
 * su `open` ni llama a `onOpenChange`, así que nada que la app guarde con eso se pisa, y al salir de la
 * pantalla el panel queda exactamente como estaba.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type PanelCollapseState = {
  /** Alguna pantalla montada pide el panel plegado. */
  requested: boolean;
  /** Suma un pedido; devuelve cómo soltarlo. */
  acquire: () => () => void;
};

const noop = () => {};

/** Sin `KapiShell` alrededor no hay panel que plegar: el pedido no hace nada. */
export const KapiPanelCollapseContext = createContext<PanelCollapseState>({
  requested: false,
  acquire: () => noop
});

/** Interno: lo monta `KapiShell` alrededor del rail, los paneles y el contenido. */
export const KapiPanelCollapseProvider = ({ children }: { children?: ReactNode }) => {
  const [count, setCount] = useState(0);
  const acquire = useCallback(() => {
    setCount((n) => n + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      setCount((n) => Math.max(0, n - 1));
    };
  }, []);
  const value = useMemo(() => ({ requested: count > 0, acquire }), [count, acquire]);
  return <KapiPanelCollapseContext.Provider value={value}>{children}</KapiPanelCollapseContext.Provider>;
};

/**
 * Pliega el panel de navegación de `KapiShell` mientras la pantalla que lo llama está montada (con
 * `active`), y al desmontarse lo deja como estaba. Para una pantalla de detalle con mucho contenido:
 *
 *   function ActaDetalle() {
 *     useKapiPanelCollapse();
 *     return <KapiPageHeader title="Acta 7983/2026" back={{ render: <Link to="/actas" /> }} />;
 *   }
 *
 * - Sólo en escritorio: en el celular el panel ya es un drawer cerrado.
 * - Pliega como el botón de plegar (a la tira de íconos con `collapsedMode="mini"`), sin cambiar el
 *   `open` del panel ni llamar a su `onOpenChange`: la preferencia que la app guarde no se toca.
 * - Si la persona lo despliega a mano durante la visita, queda desplegado hasta que la pantalla se va;
 *   la próxima visita lo vuelve a plegar.
 * - Varias pantallas a la vez (una dentro de otra) se cuentan: el panel vuelve cuando se va la última.
 * - Lo respetan los `KapiContextSlot` del lado izquierdo (el de navegación); uno con
 *   `collapseOnRequest={false}` no se pliega, y uno a la derecha sólo con `collapseOnRequest`.
 * - Fuera de un `KapiShell` no hace nada.
 */
export const useKapiPanelCollapse = (active: boolean = true): void => {
  const { acquire } = useContext(KapiPanelCollapseContext);
  useEffect(() => (active ? acquire() : undefined), [active, acquire]);
};
