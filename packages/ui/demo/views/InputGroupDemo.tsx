import { useState } from "react";
import { Copy, Link2, Search } from "lucide-react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiField } from "../../src/components/inputs/KapiField";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import { KapiInputGroup } from "../../src/components/inputs/KapiInputGroup";
import { KapiSelect, type KapiSelectOption } from "../../src/components/inputs/KapiSelect";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const COLUMNAS: KapiSelectOption[] = [
  { value: "all", label: "Todas" },
  { value: "nombre", label: "Nombre" },
  { value: "especialidad", label: "Especialidad" },
  { value: "dni", label: "DNI" }
];
const MONEDAS: KapiSelectOption[] = [
  { value: "ARS", label: "ARS" },
  { value: "USD", label: "USD" }
];
const SIZES = ["sm", "md", "lg"] as const;

export const InputGroupDemo = () => {
  const [busqueda, setBusqueda] = useState("Pereira");
  const [columna, setColumna] = useState("all");
  const [moneda, setMoneda] = useState("ARS");
  const [copiado, setCopiado] = useState(false);

  return (
    <DemoPage
      title="Grupo de inputs"
      subtitle="Varios controles como una sola caja: un borde, un anillo de foco y separadores entre segmentos. Input, select, botón y addon de texto o ícono."
    >
      <DemoCard title="Búsqueda">
        <div className="kapi-gal__sub">Input con ícono y limpiar (sin grupo)</div>
        <div className="demo-ig">
          <KapiInput
            type="search"
            aria-label="Buscar participante"
            placeholder="Buscar participante…"
            startIcon={<Search />}
            clearable
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <div className="kapi-gal__sub">Select + input (búsqueda por columna)</div>
        <div className="demo-ig">
          <KapiInputGroup aria-label="Buscar por columna">
            <KapiSelect
              searchable={false}
              aria-label="Columna"
              options={COLUMNAS}
              value={columna}
              onChange={(v) => v !== null && setColumna(v)}
            />
            <KapiInput
              type="search"
              aria-label="Texto a buscar"
              placeholder="Filtrar…"
              startIcon={<Search />}
              clearable
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </KapiInputGroup>
        </div>
      </DemoCard>

      <DemoCard title="Montos, links y acciones">
        <div className="demo-ig demo-ig--grid">
          <KapiField label="Monto">
            <KapiInputGroup>
              <KapiInputGroup.Addon>$</KapiInputGroup.Addon>
              <KapiInput inputMode="decimal" placeholder="0,00" defaultValue="1.500,00" />
              <KapiInputGroup.Addon>ARS</KapiInputGroup.Addon>
            </KapiInputGroup>
          </KapiField>
          <KapiField label="Monto con moneda">
            <KapiInputGroup>
              <KapiInput inputMode="decimal" prefix="$" placeholder="0,00" />
              <KapiSelect
                id="demo-ig-moneda"
                searchable={false}
                aria-label="Moneda"
                options={MONEDAS}
                value={moneda}
                onChange={(v) => v !== null && setMoneda(v)}
              />
            </KapiInputGroup>
          </KapiField>
          <KapiField label="Sitio web">
            <KapiInputGroup>
              <KapiInputGroup.Addon>
                <Link2 aria-hidden="true" />
                https://
              </KapiInputGroup.Addon>
              <KapiInput placeholder="example.com" />
            </KapiInputGroup>
          </KapiField>
          <KapiField label="Enlace para compartir">
            <KapiInputGroup>
              <KapiInput readOnly value="https://kapi.example.com/i/9f2k" />
              <KapiButton
                icon={<Copy size={15} />}
                onClick={() => {
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 1500);
                }}
              >
                {copiado ? "Copiado" : "Copiar"}
              </KapiButton>
            </KapiInputGroup>
          </KapiField>
        </div>
      </DemoCard>

      <DemoCard title="Tamaños, validación y deshabilitado">
        <div className="kapi-sizes demo-ig-sizes">
          {SIZES.map((size) => (
            <div key={size} className="kapi-sizes__row">
              <span className="kapi-sizes__tag">{size}</span>
              <div className="demo-ig">
                <KapiInputGroup size={size} aria-label={`Búsqueda ${size}`}>
                  <KapiSelect searchable={false} aria-label="Columna" options={COLUMNAS} defaultValue="all" />
                  <KapiInput type="search" aria-label="Texto" placeholder="Filtrar…" startIcon={<Search />} />
                  <KapiButton variant="primary">Buscar</KapiButton>
                </KapiInputGroup>
              </div>
            </div>
          ))}
        </div>
        <div className="demo-ig demo-ig--grid">
          <KapiField label="CUIT" status="err" help="Dígito verificador inválido">
            <KapiInputGroup>
              <KapiInputGroup.Addon>CUIT</KapiInputGroup.Addon>
              <KapiInput status="err" defaultValue="20-12345678-0" />
            </KapiInputGroup>
          </KapiField>
          <KapiField label="Deshabilitado">
            <KapiInputGroup>
              <KapiInputGroup.Addon>$</KapiInputGroup.Addon>
              <KapiInput disabled value="2.000,00" readOnly />
              <KapiButton disabled>Aplicar</KapiButton>
            </KapiInputGroup>
          </KapiField>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
