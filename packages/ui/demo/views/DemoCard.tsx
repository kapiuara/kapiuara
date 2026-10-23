import type { ReactNode } from "react";
import "./demo-card.css";

type DemoCardProps = {
  title?: string;
  children: ReactNode;
};

/** Card backing for a showcase group inside a demo page. */
export const DemoCard = ({ title, children }: DemoCardProps) => (
  <section className="kapiuara-card demo-card">
    {title && <h2 className="kapiuara-subtitle">{title}</h2>}
    {children}
  </section>
);
