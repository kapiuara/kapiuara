import { createContext, useContext, useMemo, type HTMLAttributes, type ReactNode, type Ref } from "react";
import type { KapiFieldStatus } from "./KapiField";
import { resolveValidation } from "./fieldLogic";
import { inputGroupAddonClasses, inputGroupClasses, type KapiInputGroupSize } from "./inputGroupLogic";
import "./KapiInputGroup.css";

export type { KapiInputGroupSize };

/** Atributos nativos (`id`, `style`, `data-*`…) van a la caja `role="group"` (el rol es propio). */
export type KapiInputGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Ref al `<div>` raíz del grupo. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Escala compartida: los `KapiInput` y `KapiSelect` de adentro la toman si no traen `size` propio. */
  size?: KapiInputGroupSize | undefined;
  /** Borde rojo del grupo entero (también se pinta solo si un input de adentro es inválido). Gana sobre `status`. */
  invalid?: boolean | undefined;
  /** Borde de validación no erróneo del grupo (`ok`, `pending`). El valor `err` está deprecado: usa `invalid`. */
  status?: KapiFieldStatus | undefined;
  /** Controles y adornos del grupo (`KapiInput`, `KapiSelect`, `KapiInputGroupAddon`…), en orden. */
  children: ReactNode;
};

export type KapiInputGroupAddonProps = {
  /** Sólo decorativo (un ícono suelto): se oculta a lectores. Un texto como "https://" se deja visible. */
  decorative?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
};

type KapiInputGroupContextValue = { size?: KapiInputGroupSize | undefined };

const InputGroupContext = createContext<KapiInputGroupContextValue | null>(null);

/** Lo que el grupo le pasa a los controles de adentro (el tamaño); `null` fuera de un grupo. */
export const useKapiInputGroup = (): KapiInputGroupContextValue | null => useContext(InputGroupContext);

/** Segmento estático del grupo: texto o ícono ("https://", "$", una lupa). */
const KapiInputGroupAddon = ({ decorative = false, className, children }: KapiInputGroupAddonProps) => (
  <span className={inputGroupAddonClasses(className)} aria-hidden={decorative || undefined}>
    {children}
  </span>
);

/**
 * Junta varios controles en UNA caja: borde y radio por fuera (sólo las esquinas externas), separadores
 * entre segmentos y un solo anillo de foco cuando cualquiera tiene el foco. Segmentos soportados:
 * `KapiInput` (con o sin adornos), `KapiSelect` (el control cerrado), `KapiButton` y `KapiInputGroup.Addon`.
 * Sólo estiliza: cada control conserva su comportamiento. Un `KapiInput` con `label`/`help` no va adentro:
 * envuelve el grupo entero en un `KapiField`. Ahí la etiqueta apunta al input de texto; el `KapiSelect`
 * usa su propio id (dale `aria-label`). Con varios inputs de texto, pasales `id` explícitos.
 */
export const KapiInputGroup = ({
  size,
  invalid,
  status: statusProp,
  className,
  children,
  ...rest
}: KapiInputGroupProps) => {
  const { status } = resolveValidation(invalid, statusProp);
  const ctx = useMemo<KapiInputGroupContextValue>(() => ({ size }), [size]);
  return (
    <InputGroupContext.Provider value={ctx}>
      <div {...rest} role="group" className={inputGroupClasses({ size, status, className })}>
        {children}
      </div>
    </InputGroupContext.Provider>
  );
};

KapiInputGroup.Addon = KapiInputGroupAddon;
