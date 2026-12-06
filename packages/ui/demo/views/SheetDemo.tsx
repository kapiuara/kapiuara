import {
  KapiSheet,
  KapiSheetBody,
  KapiSheetCell,
  KapiSheetFoot,
  KapiSheetHead,
  KapiSheetHeaderCell,
  KapiSheetRow,
  KapiButton,
  KapiTable,
  type KapiTableColumn
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Line = { id: number; account: string; amount: number; section?: boolean };

const LINES: Line[] = [
  { id: 1, account: "ACTIVO CORRIENTE", amount: 0, section: true },
  { id: 2, account: "Caja y bancos", amount: 420_000 },
  { id: 3, account: "Créditos por ventas", amount: 310_000 },
  { id: 4, account: "Bienes de cambio", amount: 180_000 },
  { id: 5, account: "ACTIVO NO CORRIENTE", amount: 0, section: true },
  { id: 6, account: "Bienes de uso", amount: 940_000 },
  { id: 7, account: "Intangibles", amount: 60_000 }
];

const money = (n: number) => n.toLocaleString("es-UY");
const total = (lines: ReadonlyArray<Line>) => lines.reduce((sum, l) => sum + l.amount, 0);

const COLUMNS: KapiTableColumn<Line>[] = [
  // El rótulo de una sección ocupa las dos columnas: la celda del importe de esa fila no se dibuja.
  { key: "account", label: "Cuenta", colSpan: (l) => (l.section ? 2 : 1) },
  {
    key: "amount",
    label: "Saldo",
    align: "end",
    width: 140,
    render: (l) => money(l.amount)
  }
];

export const SheetDemo = () => (
  <DemoPage
    title="Tabla semántica y pie de totales"
    subtitle="KapiSheet arma la tabla a mano con el aspecto de KapiTable; KapiTable suma footer y colSpan para los informes con columnas."
  >
    <DemoCard title="KapiTable stale · recarga en segundo plano">
      <KapiTable columns={COLUMNS} rows={LINES} stale maxHeight={200} />
    </DemoCard>
    <DemoCard title="Columna que se ajusta a su contenido (shrink)">
      <KapiSheet caption="Normas en gestión">
        <KapiSheetHead>
          <KapiSheetRow>
            <KapiSheetHeaderCell shrink>Número</KapiSheetHeaderCell>
            <KapiSheetHeaderCell>Título</KapiSheetHeaderCell>
            <KapiSheetHeaderCell shrink align="end">
              Acciones
            </KapiSheetHeaderCell>
          </KapiSheetRow>
        </KapiSheetHead>
        <KapiSheetBody>
          {["Reglamento de compras", "Uso de canales de comunicación"].map((titulo, i) => (
            <KapiSheetRow key={titulo}>
              <KapiSheetCell shrink>{`R-${i + 12}/2026`}</KapiSheetCell>
              <KapiSheetCell>{titulo}</KapiSheetCell>
              <KapiSheetCell shrink align="end">
                <KapiButton size="sm" variant="ghost">
                  Editar
                </KapiButton>{" "}
                <KapiButton size="sm" variant="ghost" tone="danger">
                  Borrar
                </KapiButton>
              </KapiSheetCell>
            </KapiSheetRow>
          ))}
        </KapiSheetBody>
      </KapiSheet>
    </DemoCard>

    <DemoCard title="KapiTable · footer y colSpan">
      <KapiTable
        columns={COLUMNS}
        rows={LINES}
        maxHeight={280}
        footer={({ rows }) => [
          [
            { content: "Total activo", header: true },
            { content: money(total(rows)), align: "end" }
          ]
        ]}
      />
    </DemoCard>

    <DemoCard title="KapiSheet · informe con celdas combinadas">
      <KapiSheet caption="Estado de situación patrimonial" maxHeight={320} striped={false} rowHover>
        <KapiSheetHead>
          <KapiSheetRow>
            <KapiSheetHeaderCell>Rubro</KapiSheetHeaderCell>
            <KapiSheetHeaderCell>Cuenta</KapiSheetHeaderCell>
            <KapiSheetHeaderCell align="end">Saldo</KapiSheetHeaderCell>
          </KapiSheetRow>
        </KapiSheetHead>
        <KapiSheetBody>
          <KapiSheetRow>
            <KapiSheetHeaderCell rowSpan={3}>Corriente</KapiSheetHeaderCell>
            <KapiSheetCell>Caja y bancos</KapiSheetCell>
            <KapiSheetCell align="end">{money(420_000)}</KapiSheetCell>
          </KapiSheetRow>
          <KapiSheetRow>
            <KapiSheetCell>Créditos por ventas</KapiSheetCell>
            <KapiSheetCell align="end">{money(310_000)}</KapiSheetCell>
          </KapiSheetRow>
          <KapiSheetRow>
            <KapiSheetCell>Bienes de cambio</KapiSheetCell>
            <KapiSheetCell align="end">{money(180_000)}</KapiSheetCell>
          </KapiSheetRow>
          <KapiSheetRow>
            <KapiSheetHeaderCell rowSpan={2}>No corriente</KapiSheetHeaderCell>
            <KapiSheetCell>Bienes de uso</KapiSheetCell>
            <KapiSheetCell align="end">{money(940_000)}</KapiSheetCell>
          </KapiSheetRow>
          <KapiSheetRow>
            <KapiSheetCell>Intangibles</KapiSheetCell>
            <KapiSheetCell align="end">{money(60_000)}</KapiSheetCell>
          </KapiSheetRow>
        </KapiSheetBody>
        <KapiSheetFoot>
          <KapiSheetRow>
            <KapiSheetHeaderCell colSpan={2}>Total activo</KapiSheetHeaderCell>
            <KapiSheetCell align="end">{money(1_910_000)}</KapiSheetCell>
          </KapiSheetRow>
        </KapiSheetFoot>
      </KapiSheet>
    </DemoCard>

    <DemoCard title="KapiSheet · layout (tabla de maquetación)">
      <KapiSheet layout striped={false} caption="Datos del trámite">
        <KapiSheetBody>
          <KapiSheetRow>
            <KapiSheetCell wrap>Expediente</KapiSheetCell>
            <KapiSheetCell wrap>2026-0481</KapiSheetCell>
          </KapiSheetRow>
          <KapiSheetRow>
            <KapiSheetCell wrap>Estado</KapiSheetCell>
            <KapiSheetCell wrap>En revisión</KapiSheetCell>
          </KapiSheetRow>
        </KapiSheetBody>
      </KapiSheet>
    </DemoCard>
  </DemoPage>
);
