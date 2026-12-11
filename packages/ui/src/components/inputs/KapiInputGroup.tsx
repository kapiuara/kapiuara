import { createContext, useContext, useMemo, type HTMLAttributes, type ReactNode, type Ref } from "react";
import type { KapiFieldStatus } from "./KapiField";
import { resolveValidation } from "./fieldLogic";
import { inputGroupAddonClasses, inputGroupClasses, type KapiInputGroupSize } from "./inputGroupLogic";
import { INPUT_GROUP_SLOTS } from "./inputGroupSlots";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { withControlSize } from "../scaleLogic";
import "./KapiInputGroup.css";
import "./inputAutofill.css";

export type { KapiInputGroupSize };

/** Partes de `KapiInputGroup` que acepta `classNames`. */
export type KapiInputGroupClassNames = KapiClassNames<"inputGroup">;

/** Atributos nativos (`id`, `style`, `data-*`…) van a la caja `role="group"` (el rol es propio). */
export type KapiInputGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Ref al `<div>` raíz del grupo. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Escala compartida (`xs` … `xl`, o el alto en px): los `KapiInput` y `KapiSelect` de adentro la
   * toman si no traen `size` propio.
   */
  size?: KapiInputGroupSize | undefined;
  /** Borde rojo del grupo entero (también se pinta solo si un input de adentro es inválido). Gana sobre `status`. */
  invalid?: boolean | undefined;
  /** Borde de validación no erróneo del grupo (`ok`, `pending`). Para marcar un error usa `invalid`. */
  status?: KapiFieldStatus | undefined;
  /** Controles y adornos del grupo (`KapiInput`, `KapiSelect`, `KapiInputGroupAddon`…), en orden. */
  children: ReactNode;
  /**
   * Clases por parte: `classNames={{ addon: "mi-addon" }}`. Se suman a las propias, no las
   * reemplazan. Llega a los `KapiInputGroup.Addon` del grupo por el contexto, no por su `className`.
   */
  classNames?: KapiInputGroupClassNames | undefined;
};

export type KapiInputGroupAddonProps = {
  /** Sólo decorativo (un ícono suelto): se oculta a lectores. Un texto como "https://" se deja visible. */
  decorative?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
};

type KapiInputGroupContextValue = {
  size?: KapiInputGroupSize | undefined;
  /** `classNames.addon` del grupo: el addon lo monta el consumidor y no hay prop por donde pasárselo. */
  addonClassName?: string | undefined;
};

const InputGroupContext = createContext<KapiInputGroupContextValue | null>(null);

/**
 * Lo que el grupo le pasa a sus hijos (el tamaño para los controles, la clase de la parte `addon`
 * para los segmentos estáticos); `null` fuera de un grupo.
 */
export const useKapiInputGroup = (): KapiInputGroupContextValue | null => useContext(InputGroupContext);

/** Segmento estático del grupo: texto o ícono ("https://", "$", una lupa). */
const KapiInputGroupAddon = ({ decorative = false, className, children }: KapiInputGroupAddonProps) => {
  // El `classNames` del grupo viaja por el contexto; fuera de un grupo no hay ninguno y la parte
  // igual sale con su `data-slot` y su clase.
  const group = useKapiInputGroup();
  return (
    <span
      {...slot(
        INPUT_GROUP_SLOTS,
        "addon",
        { addon: group?.addonClassName },
        inputGroupAddonClasses(className)
      )}
      aria-hidden={decorative || undefined}
    >
      {children}
    </span>
  );
};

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
  classNames,
  style,
  children,
  ...rest
}: KapiInputGroupProps) => {
  const { status } = resolveValidation(invalid, statusProp);
  // Contra el VALOR de la parte, no contra el objeto: una app escribe `classNames` en línea y
  // memoizar contra su identidad re-renderizaría todos los controles del grupo en cada render.
  const addonClassName = classNames?.addon;
  const ctx = useMemo<KapiInputGroupContextValue>(() => ({ size, addonClassName }), [size, addonClassName]);
  return (
    <InputGroupContext.Provider value={ctx}>
      <div
        {...rest}
        role="group"
        className={inputGroupClasses({ size, status, className })}
        style={withControlSize(size, style)}
      >
        {children}
      </div>
    </InputGroupContext.Provider>
  );
};

KapiInputGroup.Addon = KapiInputGroupAddon;
