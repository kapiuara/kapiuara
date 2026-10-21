import type { HTMLAttributes, ReactNode } from "react";
import "./feedback.css";

export type CapyEmptyProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** Ícono o ilustración (se muestra en un círculo suave). */
  icon?: ReactNode;
  /** Título del estado vacío. */
  title: ReactNode;
  /** Texto secundario bajo el título (qué pasó o qué hacer). */
  description?: ReactNode;
  /** Acción principal (típicamente un `CapyButton`). */
  action?: ReactNode;
};

/** Estado vacío: ícono, título, descripción y acción opcionales, centrados. */
export function CapyEmpty({ icon, title, description, action, className, ...rest }: CapyEmptyProps) {
  return (
    <div className={["capy-empty", className].filter(Boolean).join(" ")} {...rest}>
      {icon != null && (
        <div className="capy-empty__icon" aria-hidden>
          {icon}
        </div>
      )}
      <div className="capy-empty__title">{title}</div>
      {description != null && <div className="capy-empty__desc">{description}</div>}
      {action != null && <div className="capy-empty__action">{action}</div>}
    </div>
  );
}
