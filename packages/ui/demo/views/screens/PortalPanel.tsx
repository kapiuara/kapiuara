import { useState } from "react";
import {
  KapiuaraBadge,
  KapiuaraContextSlot,
  KapiuaraPanelDivider,
  KapiuaraPanelItem,
  KapiuaraPanelLabel,
  KapiuaraPanelList
} from "@kapiuara/ui";
import { bucketCount } from "../mock/portal";
import type { ScreenCtx } from "./screenCtx";
import "./screens.css";

const Count = ({ n, tone }: { n: number; tone?: "warning" | "danger" | undefined }) => (
  <KapiuaraBadge size="sm" variant={tone ?? "neutral"}>
    {n}
  </KapiuaraBadge>
);

/** Panel contextual del portal: vistas de "Mi trabajo" + módulos. */
export const PortalPanel = ({ ctx }: { ctx: ScreenCtx }) => {
  const [active, setActive] = useState("toca");
  const item = (id: string, label: string, n?: number, tone?: "warning" | "danger") => (
    <KapiuaraPanelItem
      key={id}
      active={active === id}
      onClick={() => setActive(id)}
      trailing={n === undefined ? undefined : <Count n={n} tone={tone} />}
    >
      {label}
    </KapiuaraPanelItem>
  );

  return (
    <KapiuaraContextSlot title="Mi trabajo">
      <KapiuaraPanelList>
        {item("toca", "Te toca a vos", bucketCount("toca"), "warning")}
        {item("curso", "En curso", 80)}
        {item("demorados", "Demorados", 41, "danger")}
        {item("todos", "Todos mis trámites")}
      </KapiuaraPanelList>
      <KapiuaraPanelDivider />
      <KapiuaraPanelLabel>Por módulo</KapiuaraPanelLabel>
      <KapiuaraPanelList>
        {item("academico", "Académico", 94)}
        {item("administrativo", "Administrativo", 6)}
      </KapiuaraPanelList>
      <div className="scr-ctx__toggle">{ctx.railToggle}</div>
    </KapiuaraContextSlot>
  );
};
