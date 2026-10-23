import { useState } from "react";
import {
  CapyBadge,
  CapyContextSlot,
  CapyPanelDivider,
  CapyPanelItem,
  CapyPanelLabel,
  CapyPanelList
} from "@capy/ui";
import { bucketCount } from "../mock/portal";
import type { ScreenCtx } from "./screenCtx";
import "./screens.css";

const Count = ({ n, tone }: { n: number; tone?: "warning" | "danger" | undefined }) => (
  <CapyBadge size="sm" variant={tone ?? "neutral"}>
    {n}
  </CapyBadge>
);

/** Panel contextual del portal: vistas de "Mi trabajo" + módulos. */
export const PortalPanel = ({ ctx }: { ctx: ScreenCtx }) => {
  const [active, setActive] = useState("toca");
  const item = (id: string, label: string, n?: number, tone?: "warning" | "danger") => (
    <CapyPanelItem
      key={id}
      active={active === id}
      onClick={() => setActive(id)}
      trailing={n === undefined ? undefined : <Count n={n} tone={tone} />}
    >
      {label}
    </CapyPanelItem>
  );

  return (
    <CapyContextSlot title="Mi trabajo">
      <CapyPanelList>
        {item("toca", "Te toca a vos", bucketCount("toca"), "warning")}
        {item("curso", "En curso", 80)}
        {item("demorados", "Demorados", 41, "danger")}
        {item("todos", "Todos mis trámites")}
      </CapyPanelList>
      <CapyPanelDivider />
      <CapyPanelLabel>Por módulo</CapyPanelLabel>
      <CapyPanelList>
        {item("academico", "Académico", 94)}
        {item("administrativo", "Administrativo", 6)}
      </CapyPanelList>
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
    </CapyContextSlot>
  );
};
