import { useState } from "react";
import { ListTree } from "lucide-react";
import { KapiuaraBadge } from "../../src/components/display/KapiuaraBadge";
import { KapiuaraAlert } from "../../src/components/feedback/KapiuaraAlert";
import { KapiuaraButton } from "../../src/components/inputs/KapiuaraButton";
import { KapiuaraField } from "../../src/components/inputs/KapiuaraField";
import { KapiuaraInput } from "../../src/components/inputs/KapiuaraInput";
import { KapiuaraSelect, type KapiuaraSelectOption } from "../../src/components/inputs/KapiuaraSelect";
import { KapiuaraSplitModal } from "../../src/components/overlays/KapiuaraSplitModal";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const MEDIOS: KapiuaraSelectOption[] = [
  { value: "efe", label: "Efectivo" },
  { value: "tra", label: "Transferencia" },
  { value: "che", label: "Cheque" }
];

const CONCEPTOS: KapiuaraSelectOption[] = [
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
    <KapiuaraSplitModal
      open
      title="Nuevo movimiento de caja"
      subtitle="Recibo N.° 34213"
      onClose={onClose}
      footer={
        <>
          <KapiuaraButton
            variant={desglose ? "primary" : "default"}
            onClick={() => setDesglose((v) => !v)}
            style={{ marginRight: "auto" }}
          >
            <ListTree size={16} strokeWidth={2} /> Desglose
          </KapiuaraButton>
          <KapiuaraButton onClick={onClose}>Cancelar</KapiuaraButton>
          <KapiuaraButton variant="primary" onClick={onClose}>
            Registrar
          </KapiuaraButton>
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
              <div key={d.id} className="kapiuara-cluster" style={{ justifyContent: "space-between" }}>
                <span>
                  {d.concepto} · {d.periodo}
                </span>
                <KapiuaraBadge>Pendiente</KapiuaraBadge>
              </div>
            ))}
          </>
        )
      }}
    >
      <KapiuaraField label="Medio de pago" required>
        <KapiuaraSelect options={MEDIOS} value={medio} onChange={setMedio} />
      </KapiuaraField>
      <KapiuaraField label="Concepto" required>
        <KapiuaraSelect options={CONCEPTOS} value={concepto} onChange={setConcepto} />
      </KapiuaraField>
      <KapiuaraInput label="Importe" num defaultValue="12500" />
      <KapiuaraInput label="Observaciones" placeholder="Opcional" />
      <KapiuaraAlert variant="info" title="Importe a imputar">
        El monto se distribuye entre los débitos seleccionados, del más antiguo al más reciente.
      </KapiuaraAlert>
      {Array.from({ length: 6 }, (_, i) => (
        <KapiuaraInput
          key={i}
          label={`Referencia ${i + 1}`}
          placeholder="Campo de relleno para probar el scroll"
        />
      ))}
    </KapiuaraSplitModal>
  );
};

export const SplitModalDemo = () => {
  const [side, setSide] = useState<"left" | "right" | null>(null);

  return (
    <DemoPage
      title="Modal con desglose"
      subtitle="KapiuaraSplitModal: un modal que puede abrir un panel lateral opcional. Ambos se ven a la vez y cada cuerpo hace scroll por su cuenta."
    >
      <DemoCard title="Abrir modal con desglose">
        <div className="kapiuara-cluster">
          <KapiuaraButton variant="primary" onClick={() => setSide("left")}>
            Abrir (aside a la izquierda)
          </KapiuaraButton>
          <KapiuaraButton onClick={() => setSide("right")}>Abrir (aside a la derecha)</KapiuaraButton>
        </div>
        <p className="demo-doc">
          Dentro del modal, el botón «Desglose» del footer alterna <code>aside.open</code>. Con el aside
          cerrado el componente se ve y se comporta como KapiuaraModal. Por debajo de 900 px las tarjetas se
          apilan en columna.
        </p>
      </DemoCard>
      {side && <MovimientoModal key={side} side={side} onClose={() => setSide(null)} />}
    </DemoPage>
  );
};
