import { createContext, useContext, useMemo, type HTMLAttributes, type ReactNode } from "react";
import type { KapiuaraFieldStatus } from "./KapiuaraField";
import { inputGroupAddonClasses, inputGroupClasses, type KapiuaraInputGroupSize } from "./inputGroupLogic";
import "./KapiuaraInputGroup.css";

export type { KapiuaraInputGroupSize };

/** Atributos nativos (`id`, `style`, `data-*`…) van a la caja `role="group"` (el rol es propio). */
export type KapiuaraInputGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Escala compartida: los `KapiuaraInput` y `KapiuaraSelect` de adentro la toman si no traen `size` propio. */
  size?: KapiuaraInputGroupSize;
  /** Borde de validación del grupo entero (también se pinta solo si un input de adentro tiene `status`). */
  status?: KapiuaraFieldStatus;
  /** Controles y adornos del grupo (`KapiuaraInput`, `KapiuaraSelect`, `KapiuaraInputGroupAddon`…), en orden. */
  children: ReactNode;
};

export type KapiuaraInputGroupAddonProps = {
  /** Sólo decorativo (un ícono suelto): se oculta a lectores. Un texto como "https://" se deja visible. */
  decorative?: boolean;
  className?: string;
  children: ReactNode;
};

type KapiuaraInputGroupContextValue = { size?: KapiuaraInputGroupSize | undefined };

const InputGroupContext = createContext<KapiuaraInputGroupContextValue | null>(null);

/** Lo que el grupo le pasa a los controles de adentro (el tamaño); `null` fuera de un grupo. */
export const useKapiuaraInputGroup = (): KapiuaraInputGroupContextValue | null =>
  useContext(InputGroupContext);

/** Segmento estático del grupo: texto o ícono ("https://", "$", una lupa). */
const KapiuaraInputGroupAddon = ({
  decorative = false,
  className,
  children
}: KapiuaraInputGroupAddonProps) => (
  <span className={inputGroupAddonClasses(className)} aria-hidden={decorative || undefined}>
    {children}
  </span>
);

/**
 * Junta varios controles en UNA caja: borde y radio por fuera (sólo las esquinas externas), separadores
 * entre segmentos y un solo anillo de foco cuando cualquiera tiene el foco. Segmentos soportados:
 * `KapiuaraInput` (con o sin adornos), `KapiuaraSelect` (el control cerrado), `KapiuaraButton` y `KapiuaraInputGroup.Addon`.
 * Sólo estiliza: cada control conserva su comportamiento. Un `KapiuaraInput` con `label`/`help` no va adentro:
 * envuelve el grupo entero en un `KapiuaraField`. Ahí la etiqueta apunta al input de texto; el `KapiuaraSelect`
 * usa su propio id (dale `aria-label`). Con varios inputs de texto, pasales `id` explícitos.
 */
export const KapiuaraInputGroup = ({
  size,
  status,
  className,
  children,
  ...rest
}: KapiuaraInputGroupProps) => {
  const ctx = useMemo<KapiuaraInputGroupContextValue>(() => ({ size }), [size]);
  return (
    <InputGroupContext.Provider value={ctx}>
      <div {...rest} role="group" className={inputGroupClasses({ size, status, className })}>
        {children}
      </div>
    </InputGroupContext.Provider>
  );
};

KapiuaraInputGroup.Addon = KapiuaraInputGroupAddon;
