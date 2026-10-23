import type { ReactNode } from "react";
import type { Tone } from "../mock/types";

export const Pill = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={`kapiuara-pill kapiuara-pill--${tone}`}>{children}</span>
);
