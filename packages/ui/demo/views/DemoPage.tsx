import type { ReactNode } from "react";

/** Cabecera + cuerpo estándar de una página del playground. */
export const DemoPage = ({
  title,
  subtitle,
  children
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) => (
  <div className="capy-stack">
    <div className="capy-pagehead">
      <h1 className="capy-title">{title}</h1>
      {subtitle && <p className="capy-pagehead__sub">{subtitle}</p>}
    </div>
    {children}
  </div>
);
