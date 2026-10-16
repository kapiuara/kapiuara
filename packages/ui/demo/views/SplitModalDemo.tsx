import { useState } from "react";
import { ListTree } from "lucide-react";
import { CapyBadge } from "../../src/components/display/CapyBadge";
import { CapyAlert } from "../../src/components/feedback/CapyAlert";
import { CapyButton } from "../../src/components/inputs/CapyButton";
import { CapyField } from "../../src/components/inputs/CapyField";
import { CapyInput } from "../../src/components/inputs/CapyInput";
import { CapySelect, type CapySelectOption } from "../../src/components/inputs/CapySelect";
import { CapySplitModal } from "../../src/components/overlays/CapySplitModal";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const MEDIOS: CapySelectOption[] = [
  { value: "efe", label: "Efectivo" },
  { value: "tra", label: "Transferencia" },
  { value: "che", label: "Cheque" }
];

const CONCEPTOS: CapySelectOption[] = [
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
    <CapySplitModal
      title="Nuevo movimiento de caja"
      subtitle="Recibo N.° 34213"
      onClose={onClose}
      footer={
        <>
          <CapyButton
            variant={desglose ? "primary" : "default"}
            onClick={() => setDesglose((v) => !v)}
            style={{ marginRight: "auto" }}
          >
            <ListTree size={16} strokeWidth={2} /> Desglose
          </CapyButton>
          <CapyButton onClick={onClose}>Cancelar</CapyButton>
          <CapyButton variant="primary" onClick={onClose}>
            Registrar
          </CapyButton>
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
              <div key={d.id} className="capy-cluster" style={{ justifyContent: "space-between" }}>
                <span>
                  {d.concepto} · {d.periodo}
                </span>
                <CapyBadge>Pendiente</CapyBadge>
              </div>
            ))}
          </>
        )
      }}
    >
      <CapyField label="Medio de pago" required>
        <CapySelect options={MEDIOS} value={medio} onChange={(v) => setMedio(v as string | null)} />
      </CapyField>
      <CapyField label="Concepto" required>
        <CapySelect options={CONCEPTOS} value={concepto} onChange={(v) => setConcepto(v as string | null)} />
      </CapyField>
      <CapyInput label="Importe" num defaultValue="12500" />
      <CapyInput label="Observaciones" placeholder="Opcional" />
      <CapyAlert variant="info" title="Importe a imputar">
        El monto se distribuye entre los débitos seleccionados, del más antiguo al más reciente.
      </CapyAlert>
      {Array.from({ length: 6 }, (_, i) => (
        <CapyInput
          key={i}
          label={`Referencia ${i + 1}`}
          placeholder="Campo de relleno para probar el scroll"
        />
      ))}
    </CapySplitModal>
  );
};

export const SplitModalDemo = () => {
  const [side, setSide] = useState<"left" | "right" | null>(null);

  return (
    <DemoPage
      title="Modal con desglose"
      subtitle="CapySplitModal: un modal que puede abrir un panel lateral opcional. Ambos se ven a la vez y cada cuerpo hace scroll por su cuenta."
    >
      <DemoCard title="Abrir modal con desglose">
        <div className="capy-cluster">
          <CapyButton variant="primary" onClick={() => setSide("left")}>
            Abrir (aside a la izquierda)
          </CapyButton>
          <CapyButton onClick={() => setSide("right")}>Abrir (aside a la derecha)</CapyButton>
        </div>
        <p className="demo-doc">
          Dentro del modal, el botón «Desglose» del footer alterna <code>aside.open</code>. Con el aside
          cerrado el componente se ve y se comporta como CapyModal. Por debajo de 900 px las tarjetas se
          apilan en columna.
        </p>
      </DemoCard>
      {side && <MovimientoModal key={side} side={side} onClose={() => setSide(null)} />}
    </DemoPage>
  );
};
