import { useState } from "react";
import { KapiButton } from "../../src/components/inputs/KapiButton";
import { KapiField } from "../../src/components/inputs/KapiField";
import { KapiInput } from "../../src/components/inputs/KapiInput";
import { KapiSelect, type KapiSelectOption } from "../../src/components/inputs/KapiSelect";
import { useFieldErrors } from "../../src/hooks/useFieldErrors";
import { DemoCard } from "./DemoCard";

const ESTADOS: KapiSelectOption[] = [
  { value: "registrada", label: "Registrada" },
  { value: "concedida", label: "Concedida" },
  { value: "rechazada", label: "Rechazada" }
];
const DEPENDENCIAS: KapiSelectOption[] = [
  { value: "fcye", label: "Ciencias de la Educación" },
  { value: "fing", label: "Ingeniería" }
];

/** Filtro con opción «Todas» (`allOption`) y formulario con errores al tocar o enviar (`useFieldErrors`). */
export const FormPatternsDemo = () => {
  const [estado, setEstado] = useState<string | null>(null);
  const [dependencia, setDependencia] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [convenio, setConvenio] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const form = useFieldErrors({
    nombre: !nombre.trim() && "Escribe el nombre",
    convenio: !convenio && "Elige el convenio"
  });

  return (
    <>
      <DemoCard title="Select con opción «Todas» (allOption)">
        <div className="kapi-gal__sub">
          Vacío es una opción más: se muestra «Todas» y elegirla emite null (sin filtro)
        </div>
        <div className="kapi-cluster">
          <KapiSelect
            aria-label="Estado"
            searchable={false}
            allOption
            options={ESTADOS}
            value={estado}
            onChange={setEstado}
          />
          <KapiSelect
            aria-label="Dependencia"
            searchable={false}
            allOption="Todas mis dependencias"
            clearable
            options={DEPENDENCIAS}
            value={dependencia}
            onChange={setDependencia}
          />
          <span className="kapi-muted">
            Filtro: {estado ?? "null"} · {dependencia ?? "null"}
          </span>
        </div>
      </DemoCard>

      <DemoCard title="Errores al tocar o enviar (useFieldErrors)">
        <div className="kapi-gal__sub">
          El error aparece al salir del campo o al intentar guardar, no mientras escribes
        </div>
        <form
          noValidate
          className="kapi-stack"
          onSubmit={(event) => {
            event.preventDefault();
            setGuardado(form.submit());
          }}
        >
          <KapiInput
            label="Nombre"
            required
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            {...form.fieldProps("nombre")}
          />
          <KapiSelect
            label="Convenio"
            required
            searchable={false}
            options={DEPENDENCIAS}
            value={convenio}
            onChange={setConvenio}
            {...form.fieldProps("convenio", "Según el cargo")}
          />
          <div className="kapi-cluster">
            <KapiButton type="submit" tone="primary">
              Guardar
            </KapiButton>
            <KapiButton
              onClick={() => {
                setNombre("");
                setConvenio(null);
                setGuardado(false);
                form.reset();
              }}
            >
              Vaciar
            </KapiButton>
            {guardado && <span className="kapi-muted">Guardado.</span>}
          </div>
        </form>
      </DemoCard>
      <DemoCard title="2.1 · KapiField width con nombre: el ancho del dato en una fila de filtros">
        <div className="kapi-filters">
          <KapiField label="Buscar" minWidth="md" grow>
            <KapiInput />
          </KapiField>
          <KapiField label="Rol" width="sm">
            <KapiInput />
          </KapiField>
          <KapiField label="Legajo" width="xs">
            <KapiInput />
          </KapiField>
        </div>
      </DemoCard>
    </>
  );
};
