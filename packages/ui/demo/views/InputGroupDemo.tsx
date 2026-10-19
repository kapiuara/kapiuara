import { useState } from "react";
import { Copy, Link2, Search } from "lucide-react";
import { CapyButton } from "../../src/components/inputs/CapyButton";
import { CapyField } from "../../src/components/inputs/CapyField";
import { CapyInput } from "../../src/components/inputs/CapyInput";
import { CapyInputGroup } from "../../src/components/inputs/CapyInputGroup";
import { CapySelect, type CapySelectOption } from "../../src/components/inputs/CapySelect";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const COLUMNAS: CapySelectOption[] = [
  { value: "all", label: "Todas" },
  { value: "nombre", label: "Nombre" },
  { value: "carrera", label: "Carrera" },
  { value: "dni", label: "DNI" }
];
const MONEDAS: CapySelectOption[] = [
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
        <div className="capy-gal__sub">Input con ícono y limpiar (sin grupo)</div>
        <div className="demo-ig">
          <CapyInput
            type="search"
            aria-label="Buscar alumno"
            placeholder="Buscar alumno…"
            startIcon={<Search />}
            clearable
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <div className="capy-gal__sub">Select + input (búsqueda por columna)</div>
        <div className="demo-ig">
          <CapyInputGroup aria-label="Buscar por columna">
            <CapySelect
              isSearchable={false}
              aria-label="Columna"
              options={COLUMNAS}
              value={columna}
              onChange={(v) => typeof v === "string" && setColumna(v)}
            />
            <CapyInput
              type="search"
              aria-label="Texto a buscar"
              placeholder="Filtrar…"
              startIcon={<Search />}
              clearable
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </CapyInputGroup>
        </div>
      </DemoCard>

      <DemoCard title="Montos, links y acciones">
        <div className="demo-ig demo-ig--grid">
          <CapyField label="Monto">
            <CapyInputGroup>
              <CapyInputGroup.Addon>$</CapyInputGroup.Addon>
              <CapyInput inputMode="decimal" placeholder="0,00" defaultValue="1.500,00" />
              <CapyInputGroup.Addon>ARS</CapyInputGroup.Addon>
            </CapyInputGroup>
          </CapyField>
          <CapyField label="Monto con moneda">
            <CapyInputGroup>
              <CapyInput inputMode="decimal" prefix="$" placeholder="0,00" />
              <CapySelect
                id="demo-ig-moneda"
                isSearchable={false}
                aria-label="Moneda"
                options={MONEDAS}
                value={moneda}
                onChange={(v) => typeof v === "string" && setMoneda(v)}
              />
            </CapyInputGroup>
          </CapyField>
          <CapyField label="Sitio web">
            <CapyInputGroup>
              <CapyInputGroup.Addon>
                <Link2 aria-hidden="true" />
                https://
              </CapyInputGroup.Addon>
              <CapyInput placeholder="ucu.edu.ar" />
            </CapyInputGroup>
          </CapyField>
          <CapyField label="Enlace para compartir">
            <CapyInputGroup>
              <CapyInput readOnly value="https://capy.ucu.edu.ar/i/9f2k" />
              <CapyButton
                icon={<Copy size={15} />}
                onClick={() => {
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 1500);
                }}
              >
                {copiado ? "Copiado" : "Copiar"}
              </CapyButton>
            </CapyInputGroup>
          </CapyField>
        </div>
      </DemoCard>

      <DemoCard title="Tamaños, validación y deshabilitado">
        <div className="capy-sizes demo-ig-sizes">
          {SIZES.map((size) => (
            <div key={size} className="capy-sizes__row">
              <span className="capy-sizes__tag">{size}</span>
              <div className="demo-ig">
                <CapyInputGroup size={size} aria-label={`Búsqueda ${size}`}>
                  <CapySelect
                    isSearchable={false}
                    aria-label="Columna"
                    options={COLUMNAS}
                    defaultValue="all"
                  />
                  <CapyInput type="search" aria-label="Texto" placeholder="Filtrar…" startIcon={<Search />} />
                  <CapyButton variant="primary">Buscar</CapyButton>
                </CapyInputGroup>
              </div>
            </div>
          ))}
        </div>
        <div className="demo-ig demo-ig--grid">
          <CapyField label="CUIT" status="err" help="Dígito verificador inválido">
            <CapyInputGroup>
              <CapyInputGroup.Addon>CUIT</CapyInputGroup.Addon>
              <CapyInput status="err" defaultValue="20-12345678-0" />
            </CapyInputGroup>
          </CapyField>
          <CapyField label="Deshabilitado">
            <CapyInputGroup>
              <CapyInputGroup.Addon>$</CapyInputGroup.Addon>
              <CapyInput disabled value="2.000,00" readOnly />
              <CapyButton disabled>Aplicar</CapyButton>
            </CapyInputGroup>
          </CapyField>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
