import type { ReactElement } from "react";
import { Star } from "lucide-react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAvatarGroup } from "./KapiAvatarGroup";
import { KapiBadge } from "./KapiBadge";
import { KapiDescriptionList } from "./KapiDescriptionList";
import { KapiIconTile } from "./KapiIconTile";
import { KapiStat } from "./KapiStat";
import { KapiTag } from "./KapiTag";
import { KapiTimeline } from "./KapiTimeline";

/* Componentes de display sin otro test DOM con axe: una pasada de render + axe por cada uno,
   con los casos que cambian la estructura (desborde, punto, botón de quitar, ícono). */
const CASES: ReadonlyArray<[string, ReactElement]> = [
  [
    "KapiAvatarGroup con desborde",
    <KapiAvatarGroup
      key="ag"
      max={2}
      items={[{ name: "Laura Beltrán" }, { name: "Mario Díaz" }, { initials: "JP" }, { name: "Ana Ruiz" }]}
    />
  ],
  [
    "KapiBadge",
    <KapiBadge key="b" tone="success">
      Activo
    </KapiBadge>
  ],
  [
    "KapiBadge con punto",
    <KapiBadge key="bd" dot tone="danger" size="sm">
      Vencido
    </KapiBadge>
  ],
  [
    "KapiDescriptionList",
    <KapiDescriptionList
      key="dl"
      columns={2}
      items={[
        { label: "Legajo", value: "12345" },
        { label: "Carrera", value: "Ingeniería" }
      ]}
    />
  ],
  [
    "KapiDescriptionList en línea",
    <KapiDescriptionList key="dli" inline items={[{ label: "Estado", value: "Regular" }]} />
  ],
  ["KapiIconTile", <KapiIconTile key="it" icon={<Star aria-hidden="true" />} tone="primary" soft />],
  [
    "KapiStat con ícono y nota",
    <KapiStat key="st" label="Inscriptos" value="1.204" note="+12 esta semana" icon={<Star />} />
  ],
  ["KapiTag", <KapiTag key="t">Borrador</KapiTag>],
  [
    "KapiTag que se puede quitar",
    <KapiTag key="tr" onRemove={() => {}} icon={<Star />}>
      Filtro
    </KapiTag>
  ],
  [
    "KapiTimeline",
    <KapiTimeline
      key="tl"
      items={[
        { text: "Solicitud enviada", date: "3/11/2026", tone: "success" },
        { text: "En revisión", date: "4/11/2026" }
      ]}
    />
  ]
];

describe("display (DOM): sin violaciones de axe", () => {
  it.each(CASES)("%s", async (_name, ui) => {
    const { container } = renderKapi(ui);
    expect(container.firstElementChild).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });
});
