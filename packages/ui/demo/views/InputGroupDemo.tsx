import { useState } from "react";
import { Copy, Link2, Search } from "lucide-react";
import { KapiuaraButton } from "../../src/components/inputs/KapiuaraButton";
import { KapiuaraField } from "../../src/components/inputs/KapiuaraField";
import { KapiuaraInput } from "../../src/components/inputs/KapiuaraInput";
import { KapiuaraInputGroup } from "../../src/components/inputs/KapiuaraInputGroup";
import { KapiuaraSelect, type KapiuaraSelectOption } from "../../src/components/inputs/KapiuaraSelect";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

const COLUMNAS: KapiuaraSelectOption[] = [
  { value: "all", label: "Todas" },
  { value: "nombre", label: "Nombre" },
  { value: "carrera", label: "Carrera" },
  { value: "dni", label: "DNI" }
];
const MONEDAS: KapiuaraSelectOption[] = [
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
        <div className="kapiuara-gal__sub">Input con ícono y limpiar (sin grupo)</div>
        <div className="demo-ig">
          <KapiuaraInput
            type="search"
            aria-label="Buscar alumno"
            placeholder="Buscar alumno…"
            startIcon={<Search />}
            clearable
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <div className="kapiuara-gal__sub">Select + input (búsqueda por columna)</div>
        <div className="demo-ig">
          <KapiuaraInputGroup aria-label="Buscar por columna">
            <KapiuaraSelect
              searchable={false}
              aria-label="Columna"
              options={COLUMNAS}
              value={columna}
              onChange={(v) => v !== null && setColumna(v)}
            />
            <KapiuaraInput
              type="search"
              aria-label="Texto a buscar"
              placeholder="Filtrar…"
              startIcon={<Search />}
              clearable
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </KapiuaraInputGroup>
        </div>
      </DemoCard>

      <DemoCard title="Montos, links y acciones">
        <div className="demo-ig demo-ig--grid">
          <KapiuaraField label="Monto">
            <KapiuaraInputGroup>
              <KapiuaraInputGroup.Addon>$</KapiuaraInputGroup.Addon>
              <KapiuaraInput inputMode="decimal" placeholder="0,00" defaultValue="1.500,00" />
              <KapiuaraInputGroup.Addon>ARS</KapiuaraInputGroup.Addon>
            </KapiuaraInputGroup>
          </KapiuaraField>
          <KapiuaraField label="Monto con moneda">
            <KapiuaraInputGroup>
              <KapiuaraInput inputMode="decimal" prefix="$" placeholder="0,00" />
              <KapiuaraSelect
                id="demo-ig-moneda"
                searchable={false}
                aria-label="Moneda"
                options={MONEDAS}
                value={moneda}
                onChange={(v) => v !== null && setMoneda(v)}
              />
            </KapiuaraInputGroup>
          </KapiuaraField>
          <KapiuaraField label="Sitio web">
            <KapiuaraInputGroup>
              <KapiuaraInputGroup.Addon>
                <Link2 aria-hidden="true" />
                https://
              </KapiuaraInputGroup.Addon>
              <KapiuaraInput placeholder="ucu.edu.ar" />
            </KapiuaraInputGroup>
          </KapiuaraField>
          <KapiuaraField label="Enlace para compartir">
            <KapiuaraInputGroup>
              <KapiuaraInput readOnly value="https://kapiuara.ucu.edu.ar/i/9f2k" />
              <KapiuaraButton
                icon={<Copy size={15} />}
                onClick={() => {
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 1500);
                }}
              >
                {copiado ? "Copiado" : "Copiar"}
              </KapiuaraButton>
            </KapiuaraInputGroup>
          </KapiuaraField>
        </div>
      </DemoCard>

      <DemoCard title="Tamaños, validación y deshabilitado">
        <div className="kapiuara-sizes demo-ig-sizes">
          {SIZES.map((size) => (
            <div key={size} className="kapiuara-sizes__row">
              <span className="kapiuara-sizes__tag">{size}</span>
              <div className="demo-ig">
                <KapiuaraInputGroup size={size} aria-label={`Búsqueda ${size}`}>
                  <KapiuaraSelect
                    searchable={false}
                    aria-label="Columna"
                    options={COLUMNAS}
                    defaultValue="all"
                  />
                  <KapiuaraInput
                    type="search"
                    aria-label="Texto"
                    placeholder="Filtrar…"
                    startIcon={<Search />}
                  />
                  <KapiuaraButton variant="primary">Buscar</KapiuaraButton>
                </KapiuaraInputGroup>
              </div>
            </div>
          ))}
        </div>
        <div className="demo-ig demo-ig--grid">
          <KapiuaraField label="CUIT" status="err" help="Dígito verificador inválido">
            <KapiuaraInputGroup>
              <KapiuaraInputGroup.Addon>CUIT</KapiuaraInputGroup.Addon>
              <KapiuaraInput status="err" defaultValue="20-12345678-0" />
            </KapiuaraInputGroup>
          </KapiuaraField>
          <KapiuaraField label="Deshabilitado">
            <KapiuaraInputGroup>
              <KapiuaraInputGroup.Addon>$</KapiuaraInputGroup.Addon>
              <KapiuaraInput disabled value="2.000,00" readOnly />
              <KapiuaraButton disabled>Aplicar</KapiuaraButton>
            </KapiuaraInputGroup>
          </KapiuaraField>
        </div>
      </DemoCard>
    </DemoPage>
  );
};
