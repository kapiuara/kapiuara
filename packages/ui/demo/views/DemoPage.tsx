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
  <div className="kapiuara-stack">
    <div className="kapiuara-pagehead">
      <h1 className="kapiuara-title">{title}</h1>
      {subtitle && <p className="kapiuara-pagehead__sub">{subtitle}</p>}
    </div>
    {children}
  </div>
);
