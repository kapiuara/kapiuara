import type { HTMLAttributes, ReactNode } from "react";
import "./feedback.css";

export type KapiuaraEmptyProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** Ícono o ilustración (se muestra en un círculo suave). */
  icon?: ReactNode;
  /** Título del estado vacío. */
  title: ReactNode;
  /** Texto secundario bajo el título (qué pasó o qué hacer). */
  description?: ReactNode;
  /** Acción principal (típicamente un `KapiuaraButton`). */
  action?: ReactNode;
};

/** Estado vacío: ícono, título, descripción y acción opcionales, centrados. */
export function KapiuaraEmpty({ icon, title, description, action, className, ...rest }: KapiuaraEmptyProps) {
  return (
    <div className={["kapiuara-empty", className].filter(Boolean).join(" ")} {...rest}>
      {icon != null && (
        <div className="kapiuara-empty__icon" aria-hidden>
          {icon}
        </div>
      )}
      <div className="kapiuara-empty__title">{title}</div>
      {description != null && <div className="kapiuara-empty__desc">{description}</div>}
      {action != null && <div className="kapiuara-empty__action">{action}</div>}
    </div>
  );
}
