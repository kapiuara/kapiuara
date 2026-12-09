import { useMemo, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import {
  DEFAULT_PASSWORD_REQUIREMENTS_LABELS,
  evaluatePasswordRules,
  type KapiPasswordRequirementsLabels
} from "./passwordRulesLogic";
import { PASSWORD_REQUIREMENTS_SLOTS } from "./passwordRulesSlots";
import "./KapiPasswordRequirements.css";

export type { KapiPasswordRequirementsLabels };

/** Una regla de contraseña: id estable, texto y prueba. */
export type KapiPasswordRule<Id extends string = string> = {
  /** Id estable de la regla (clave de React). */
  id: Id;
  /** Texto visible. Las reglas listas (`passwordMinLengthRule`…) lo resuelven con los labels. */
  label: ReactNode | ((labels: KapiPasswordRequirementsLabels) => ReactNode);
  /** `true` si la contraseña cumple la regla. */
  test: (value: string) => boolean;
};

/** Partes de `KapiPasswordRequirements` que acepta `classNames`. */
export type KapiPasswordRequirementsClassNames = {
  [P in keyof typeof PASSWORD_REQUIREMENTS_SLOTS.parts]?: string | undefined;
};

/** Atributos nativos (`id`, `style`, `data-*`…) van a la raíz; `aria-label`/`aria-labelledby` nombran la lista. */
export type KapiPasswordRequirementsProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** La contraseña que se está escribiendo (el mismo valor del campo). */
  value: string;
  /** Reglas en el orden en que se muestran. */
  rules: readonly KapiPasswordRule<Id>[];
  /** Clases por parte: `classNames={{ item: "mi-fila" }}`. Se suman a las propias. */
  classNames?: KapiPasswordRequirementsClassNames | undefined;
  /** Textos fijos (clave `passwordRequirements`). */
  labels?: KapiLabelsOverride<KapiPasswordRequirementsLabels> | undefined;
};

/**
 * Lista de requisitos de una contraseña con su estado en vivo: cada regla dice si se cumple con
 * ícono, color y texto (el estado se lee también sin color). Va al lado del campo; para que el
 * lector de pantalla la lea al enfocarlo, dale un `id` y ponlo en el `aria-describedby` del campo.
 *
 * Anuncia una sola vez, en una región cortés, cuando se cumplen todas: anunciar cada regla al
 * tipear taparía el eco de las teclas, y el estado de cada una ya está en el texto de la lista.
 */
export function KapiPasswordRequirements<Id extends string = string>({
  value,
  rules,
  classNames,
  labels,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...rest
}: KapiPasswordRequirementsProps<Id>) {
  const tx = useLabels("passwordRequirements", DEFAULT_PASSWORD_REQUIREMENTS_LABELS, labels);
  const states = useMemo(() => evaluatePasswordRules(rules, value), [rules, value]);
  const allMet = rules.length > 0 && states.every((state) => state.met);

  return (
    <div {...rest} {...slot(PASSWORD_REQUIREMENTS_SLOTS, "root", classNames, className)}>
      <ul
        {...slot(PASSWORD_REQUIREMENTS_SLOTS, "list", classNames)}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
      >
        {rules.map((rule, index) => {
          const met = states[index]!.met;
          const Icon = met ? CheckCircle2 : Circle;
          return (
            <li
              key={rule.id}
              {...slot(PASSWORD_REQUIREMENTS_SLOTS, "item", classNames, met && "is-met")}
              data-met={met}
            >
              <Icon {...slot(PASSWORD_REQUIREMENTS_SLOTS, "icon", classNames)} aria-hidden="true" />
              <span {...slot(PASSWORD_REQUIREMENTS_SLOTS, "text", classNames)}>
                {typeof rule.label === "function" ? rule.label(tx) : rule.label}
              </span>
              <span className="kapi-sr-only"> {met ? tx.met : tx.unmet}</span>
            </li>
          );
        })}
      </ul>
      <div className="kapi-sr-only" role="status" aria-live="polite">
        {allMet ? tx.allMet : ""}
      </div>
    </div>
  );
}
