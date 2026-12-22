import { useState } from "react";
import { KapiBarChart } from "../../src/components/data/KapiBarChart";
import { KapiHeatmap } from "../../src/components/data/KapiHeatmap";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import { KapiNumberInput } from "../../src/components/inputs/KapiNumberInput";
import { KapiRepeater, KapiRepeaterCell, KapiRepeaterTotal } from "../../src/components/inputs/KapiRepeater";
import { KapiSelect } from "../../src/components/inputs/KapiSelect";
import { KapiStack } from "../../src/components/layout/KapiStack";
import { KapiModal } from "../../src/components/overlays/KapiModal";
import { useDiscardGuard } from "../../src/hooks/useDiscardGuard";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Imputacion = { cuenta: string; detalle: string; importe: number | null };

const IMPUTACIONES: Imputacion[] = [
  { cuenta: "5.1.02", detalle: "Insumos de laboratorio", importe: 184500 },
  { cuenta: "5.1.07", detalle: "Servicio de limpieza", importe: 92000 },
  { cuenta: "5.2.01", detalle: "Viáticos", importe: 23500.5 }
];

const PESOS = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const CUENTAS = Array.from({ length: 40 }, (_, i) => ({
  value: `c${i + 1}`,
  label: `Cuenta ${String(i + 1).padStart(3, "0")}`
}));

const PREGUNTAS = [
  "¿Qué tan fácil te resultó encontrar el trámite que necesitabas en la página de inicio?",
  "¿La información que recibiste por correo fue suficiente para completar el trámite sin ayuda?",
  "¿Volverías a usar el canal en línea?"
];
const RESPUESTAS = [128, 96, 81];
const PORCENTAJE = new Intl.NumberFormat("es-AR", { style: "percent", maximumFractionDigits: 0 });

/** 2.52.0: repeatable rows with totals, the discard guard, a remote select with a saved value. */
export const FormRowsDemo = () => {
  const [filas, setFilas] = useState<Imputacion[]>(IMPUTACIONES);
  const [abierto, setAbierto] = useState(false);
  const [nota, setNota] = useState("");
  const guarda = useDiscardGuard({
    dirty: nota !== "",
    onClose: () => {
      setAbierto(false);
      setNota("");
    }
  });
  const [cuenta, setCuenta] = useState<string | null>("c37");

  return (
    <DemoPage
      title="Filas repetibles y borradores"
      subtitle="Filas con los mismos campos y un pie de totales, el aviso de cambios sin guardar al cerrar un modal y un buscador remoto que muestra el valor guardado."
    >
      <DemoCard title="KapiRepeater · filas con totales">
        <KapiRepeater
          label="Imputaciones"
          help="Cada fila lleva sus campos; el total se alinea con la columna del importe."
          columns={[
            { id: "cuenta", label: "Cuenta", width: 140 },
            { id: "detalle", label: "Detalle" },
            { id: "importe", label: "Importe", width: 170 }
          ]}
          value={filas}
          onChange={setFilas}
          min={1}
          createRow={() => ({ cuenta: "", detalle: "", importe: null })}
          renderRow={(fila, { update }) => (
            <>
              <KapiRepeaterCell column="cuenta">
                <KapiInput value={fila.cuenta} onChange={(e) => update({ cuenta: e.target.value })} />
              </KapiRepeaterCell>
              <KapiRepeaterCell column="detalle">
                <KapiInput value={fila.detalle} onChange={(e) => update({ detalle: e.target.value })} />
              </KapiRepeaterCell>
              <KapiRepeaterCell column="importe">
                <KapiNumberInput
                  prefix="$"
                  value={fila.importe}
                  onChange={(importe) => update({ importe })}
                />
              </KapiRepeaterCell>
            </>
          )}
          footer={(rows) => (
            <KapiRepeaterTotal column="importe">
              $ {PESOS.format(rows.reduce((suma, fila) => suma + (fila.importe ?? 0), 0))}
            </KapiRepeaterTotal>
          )}
        />
      </DemoCard>
      <DemoCard title="useDiscardGuard · cambios sin guardar en un modal">
        <KapiStack gap="sm">
          <p className="kapi-muted">
            Escribe algo en el modal y ciérralo con Escape, la X, el fondo o «Cancelar»: pregunta antes de
            descartar.
          </p>
          <div>
            <KapiButton onClick={() => setAbierto(true)}>Agregar una nota</KapiButton>
          </div>
        </KapiStack>
        <KapiModal
          open={abierto}
          title="Nota del expediente"
          onClose={guarda.onClose}
          footer={
            <>
              <KapiButton variant="ghost" onClick={() => guarda.onClose("cancel")}>
                Cancelar
              </KapiButton>
              <KapiButton
                variant="solid"
                onClick={() => {
                  setAbierto(false);
                  setNota("");
                }}
              >
                Guardar
              </KapiButton>
            </>
          }
        >
          <KapiInput label="Nota" value={nota} onChange={(e) => setNota(e.target.value)} />
        </KapiModal>
        {guarda.confirm}
      </DemoCard>
      <DemoCard title="KapiSelect · buscador remoto con un valor ya guardado">
        <KapiSelect
          label="Cuenta contable"
          help="La cuenta guardada no está en la primera página: `selectedOption` le da su nombre."
          searchable
          value={cuenta}
          onChange={setCuenta}
          selectedOption={{ value: "c37", label: "Cuenta 037" }}
          loadOptions={(query) =>
            Promise.resolve(
              CUENTAS.filter((c) => c.label.toLowerCase().includes(query.toLowerCase())).slice(0, 10)
            )
          }
        />
      </DemoCard>
      <DemoCard title="Resultados · rótulos largos, dos valores y tabla junto al gráfico">
        <KapiStack gap="lg">
          <KapiBarChart
            title="Respuestas afirmativas"
            horizontal
            view="both"
            labelWidth={260}
            axisLabel="Personas"
            categories={PREGUNTAS}
            series={[{ id: "si", label: "Sí", values: RESPUESTAS }]}
            formatValue={(value) => `${value} · ${PORCENTAJE.format(value / 160)}`}
          />
          <KapiHeatmap
            title="Consultas por canal y día"
            rows={["Atención en ventanilla de la sede central", "Web", "Teléfono"]}
            columns={["Lun", "Mar", "Mié", "Jue", "Vie"]}
            values={[
              [12, 18, 9, 14, 20],
              [40, 36, 44, 38, 30],
              [6, 9, 4, 7, 11]
            ]}
            rowValue={(row) => row.total}
          />
        </KapiStack>
      </DemoCard>
    </DemoPage>
  );
};
