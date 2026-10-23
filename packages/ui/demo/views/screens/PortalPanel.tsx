import { useState } from "react";
import {
  KapiBadge,
  KapiContextSlot,
  KapiPanelDivider,
  KapiPanelItem,
  KapiPanelLabel,
  KapiPanelList
} from "@kapiuara/ui";
import { bucketCount } from "../mock/portal";
import type { ScreenCtx } from "./screenCtx";
import "./screens.css";

const Count = ({ n, tone }: { n: number; tone?: "warning" | "danger" | undefined }) => (
  <KapiBadge size="sm" variant={tone ?? "neutral"}>
    {n}
  </KapiBadge>
);

/** Panel contextual del portal: vistas de "Mi trabajo" + módulos. */
export const PortalPanel = ({ ctx }: { ctx: ScreenCtx }) => {
  const [active, setActive] = useState("toca");
  const item = (id: string, label: string, n?: number, tone?: "warning" | "danger") => (
    <KapiPanelItem
      key={id}
      active={active === id}
      onClick={() => setActive(id)}
      trailing={n === undefined ? undefined : <Count n={n} tone={tone} />}
    >
      {label}
    </KapiPanelItem>
  );

  return (
    <KapiContextSlot title="Mi trabajo">
      <KapiPanelList>
        {item("toca", "Te toca a vos", bucketCount("toca"), "warning")}
        {item("curso", "En curso", 80)}
        {item("demorados", "Demorados", 41, "danger")}
        {item("todos", "Todos mis trámites")}
      </KapiPanelList>
      <KapiPanelDivider />
      <KapiPanelLabel>Por módulo</KapiPanelLabel>
      <KapiPanelList>
        {item("academico", "Académico", 94)}
        {item("administrativo", "Administrativo", 6)}
      </KapiPanelList>
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
    </KapiContextSlot>
  );
};
