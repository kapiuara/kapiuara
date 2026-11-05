import type { HTMLAttributes, ReactNode, Ref } from "react";
import "./feedback.css";

export type KapiEmptyProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** Ref al `<div>` raíz del estado vacío. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Ícono o ilustración (se muestra en un círculo suave). */
  icon?: ReactNode;
  /** Título del estado vacío. */
  title: ReactNode;
  /** Texto secundario bajo el título (qué pasó o qué hacer). */
  description?: ReactNode;
  /** Acción principal (típicamente un `KapiButton`). */
  action?: ReactNode;
};

/** Estado vacío: ícono, título, descripción y acción opcionales, centrados. */
export function KapiEmpty({ icon, title, description, action, className, ...rest }: KapiEmptyProps) {
  return (
    <div className={["kapi-empty", className].filter(Boolean).join(" ")} {...rest}>
      {icon != null && (
        <div className="kapi-empty__icon" aria-hidden>
          {icon}
        </div>
      )}
      <div className="kapi-empty__title">{title}</div>
      {description != null && <div className="kapi-empty__desc">{description}</div>}
      {action != null && <div className="kapi-empty__action">{action}</div>}
    </div>
  );
}
