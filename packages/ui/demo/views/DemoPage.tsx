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
  <div className="kapi-stack">
    <div className="kapi-pagehead demo-pagehead">
      <h1 className="kapi-title">{title}</h1>
      {subtitle && <p className="kapi-pagehead__sub">{subtitle}</p>}
    </div>
    {children}
  </div>
);
