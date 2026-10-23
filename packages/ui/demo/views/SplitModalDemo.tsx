import { useState } from "react";
import { ListTree } from "lucide-react";
import { KapiBadge } from "../../src/components/display/KapiBadge";
import { KapiAlert } from "../../src/components/feedback/KapiAlert";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiField } from "../../src/components/inputs/KapiField";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import { KapiSelect, type KapiSelectOption } from "../../src/components/inputs/KapiSelect";
import { KapiSplitModal } from "../../src/components/overlays/KapiSplitModal";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const MEDIOS: KapiSelectOption[] = [
  { value: "efe", label: "Efectivo" },
  { value: "tra", label: "Transferencia" },
  { value: "che", label: "Cheque" }
];

const CONCEPTOS: KapiSelectOption[] = [
  { value: "cuo", label: "Cuota mensual" },
  { value: "mat", label: "Matrícula" },
  { value: "otr", label: "Otros conceptos" }
];

const DEBITOS = Array.from({ length: 14 }, (_, i) => ({
  id: i + 1,
  concepto: i % 3 === 0 ? "Matrícula" : "Cuota mensual",
  periodo: `${String((i % 12) + 1).padStart(2, "0")}/2026`
}));

const MovimientoModal = ({ side, onClose }: { side: "left" | "right"; onClose: () => void }) => {
  const [desglose, setDesglose] = useState(false);
  const [medio, setMedio] = useState<string | null>(null);
  const [concepto, setConcepto] = useState<string | null>(null);

  return (
    <KapiSplitModal
      open
      title="Nuevo movimiento de caja"
      subtitle="Recibo N.° 34213"
      onClose={onClose}
      footer={
        <>
          <KapiButton
            variant={desglose ? "primary" : "default"}
            onClick={() => setDesglose((v) => !v)}
            style={{ marginRight: "auto" }}
          >
            <ListTree size={16} strokeWidth={2} /> Desglose
          </KapiButton>
          <KapiButton onClick={onClose}>Cancelar</KapiButton>
          <KapiButton variant="primary" onClick={onClose}>
            Registrar
          </KapiButton>
        </>
      }
      aside={{
        open: desglose,
        side,
        title: "Desglose",
        onClose: () => setDesglose(false),
        children: (
          <>
            <p className="demo-doc">Seleccioná uno o más débitos para ver el desglose.</p>
            {DEBITOS.map((d) => (
              <div key={d.id} className="kapi-cluster" style={{ justifyContent: "space-between" }}>
                <span>
                  {d.concepto} · {d.periodo}
                </span>
                <KapiBadge>Pendiente</KapiBadge>
              </div>
            ))}
          </>
        )
      }}
    >
      <KapiField label="Medio de pago" required>
        <KapiSelect options={MEDIOS} value={medio} onChange={setMedio} />
      </KapiField>
      <KapiField label="Concepto" required>
        <KapiSelect options={CONCEPTOS} value={concepto} onChange={setConcepto} />
      </KapiField>
      <KapiInput label="Importe" num defaultValue="12500" />
      <KapiInput label="Observaciones" placeholder="Opcional" />
      <KapiAlert variant="info" title="Importe a imputar">
        El monto se distribuye entre los débitos seleccionados, del más antiguo al más reciente.
      </KapiAlert>
      {Array.from({ length: 6 }, (_, i) => (
        <KapiInput
          key={i}
          label={`Referencia ${i + 1}`}
          placeholder="Campo de relleno para probar el scroll"
        />
      ))}
    </KapiSplitModal>
  );
};

export const SplitModalDemo = () => {
  const [side, setSide] = useState<"left" | "right" | null>(null);

  return (
    <DemoPage
      title="Modal con desglose"
      subtitle="KapiSplitModal: un modal que puede abrir un panel lateral opcional. Ambos se ven a la vez y cada cuerpo hace scroll por su cuenta."
    >
      <DemoCard title="Abrir modal con desglose">
        <div className="kapi-cluster">
          <KapiButton variant="primary" onClick={() => setSide("left")}>
            Abrir (aside a la izquierda)
          </KapiButton>
          <KapiButton onClick={() => setSide("right")}>Abrir (aside a la derecha)</KapiButton>
        </div>
        <p className="demo-doc">
          Dentro del modal, el botón «Desglose» del footer alterna <code>aside.open</code>. Con el aside
          cerrado el componente se ve y se comporta como KapiModal. Por debajo de 900 px las tarjetas se
          apilan en columna.
        </p>
      </DemoCard>
      {side && <MovimientoModal key={side} side={side} onClose={() => setSide(null)} />}
    </DemoPage>
  );
};
