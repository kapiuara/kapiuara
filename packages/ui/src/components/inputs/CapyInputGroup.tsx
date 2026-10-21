import { createContext, useContext, useMemo, type HTMLAttributes, type ReactNode } from "react";
import type { CapyFieldStatus } from "./CapyField";
import { inputGroupAddonClasses, inputGroupClasses, type CapyInputGroupSize } from "./inputGroupLogic";
import "./CapyInputGroup.css";

export type { CapyInputGroupSize };

/** Atributos nativos (`id`, `style`, `data-*`…) van a la caja `role="group"` (el rol es propio). */
export type CapyInputGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Escala compartida: los `CapyInput` y `CapySelect` de adentro la toman si no traen `size` propio. */
  size?: CapyInputGroupSize;
  /** Borde de validación del grupo entero (también se pinta solo si un input de adentro tiene `status`). */
  status?: CapyFieldStatus;
  /** Controles y adornos del grupo (`CapyInput`, `CapySelect`, `CapyInputGroupAddon`…), en orden. */
  children: ReactNode;
};

export type CapyInputGroupAddonProps = {
  /** Sólo decorativo (un ícono suelto): se oculta a lectores. Un texto como "https://" se deja visible. */
  decorative?: boolean;
  className?: string;
  children: ReactNode;
};

type CapyInputGroupContextValue = { size?: CapyInputGroupSize | undefined };

const InputGroupContext = createContext<CapyInputGroupContextValue | null>(null);

/** Lo que el grupo le pasa a los controles de adentro (el tamaño); `null` fuera de un grupo. */
export const useCapyInputGroup = (): CapyInputGroupContextValue | null => useContext(InputGroupContext);

/** Segmento estático del grupo: texto o ícono ("https://", "$", una lupa). */
const CapyInputGroupAddon = ({ decorative = false, className, children }: CapyInputGroupAddonProps) => (
  <span className={inputGroupAddonClasses(className)} aria-hidden={decorative || undefined}>
    {children}
  </span>
);

/**
 * Junta varios controles en UNA caja: borde y radio por fuera (sólo las esquinas externas), separadores
 * entre segmentos y un solo anillo de foco cuando cualquiera tiene el foco. Segmentos soportados:
 * `CapyInput` (con o sin adornos), `CapySelect` (el control cerrado), `CapyButton` y `CapyInputGroup.Addon`.
 * Sólo estiliza: cada control conserva su comportamiento. Un `CapyInput` con `label`/`help` no va adentro:
 * envuelve el grupo entero en un `CapyField`. Ahí la etiqueta apunta al input de texto; el `CapySelect`
 * usa su propio id (dale `aria-label`). Con varios inputs de texto, pasales `id` explícitos.
 */
export const CapyInputGroup = ({ size, status, className, children, ...rest }: CapyInputGroupProps) => {
  const ctx = useMemo<CapyInputGroupContextValue>(() => ({ size }), [size]);
  return (
    <InputGroupContext.Provider value={ctx}>
      <div {...rest} role="group" className={inputGroupClasses({ size, status, className })}>
        {children}
      </div>
    </InputGroupContext.Provider>
  );
};

CapyInputGroup.Addon = CapyInputGroupAddon;
