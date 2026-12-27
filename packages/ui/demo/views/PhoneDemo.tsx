import { useState } from "react";
import {
  KapiBadge,
  KapiButton,
  KapiCard,
  KapiDescriptionList,
  KapiFieldset,
  KapiGrid,
  KapiInput,
  KapiPageHeader,
  KapiSelect,
  KapiStack,
  KapiStat,
  KapiTable,
  KapiWizard,
  type KapiTableColumn
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./PhoneDemo.css";

type Course = { id: string; name: string; teacher: string; status: string; note?: string };

const COURSES: Course[] = Array.from({ length: 12 }, (_, i) => ({
  id: String(i + 1),
  name: ["Análisis de datos", "Redacción técnica", "Gestión de proyectos"][i % 3]!,
  teacher: ["Ana Pérez", "Bruno Díaz", "Carla Gómez"][i % 3]!,
  status: i % 4 === 0 ? "Pendiente de la aprobación de la coordinación" : "Activo",
  ...(i % 2 === 0 && { note: "Empieza la segunda semana." })
}));

const COLUMNS: KapiTableColumn<Course>[] = [
  { key: "name", label: "Curso", flex: true },
  { key: "teacher", label: "Docente", flex: true },
  { key: "status", label: "Estado", render: (r) => <KapiBadge tone="info">{r.status}</KapiBadge> }
];

const fields = (count: number, name: string) =>
  Array.from({ length: count }, (_, i) => <KapiInput key={i} label={`${name} ${i + 1}`} />);

/** Lo que cada componente hace en un teléfono sin que la app configure nada. */
export const PhoneDemo = () => {
  const [step, setStep] = useState(0);
  return (
    <DemoPage
      title="En el celular"
      subtitle="Lo que cambia solo en una pantalla angosta o táctil. Ninguno de estos ejemplos configura nada."
    >
      <DemoCard title="Cabecera fija dentro de un contenido con relleno">
        <div className="pd-screen" tabIndex={0} role="region" aria-label="Pantalla con cabecera fija">
          <KapiStack fill>
            <KapiPageHeader
              sticky
              title="Primer cuatrimestre"
              back={{ onClick: () => undefined }}
              actions={<KapiButton tone="primary">Guardar</KapiButton>}
            />
            <KapiCard>
              <KapiStack>{fields(12, "Dato")}</KapiStack>
            </KapiCard>
          </KapiStack>
        </div>
      </DemoCard>

      <DemoCard title="Asistente con los botones pegados al pie">
        <div className="pd-screen" tabIndex={0} role="region" aria-label="Pantalla con asistente">
          <KapiWizard
            sticky
            navVariant="floating"
            step={step}
            onStepChange={setStep}
            steps={["Datos", "Contacto", "Final"].map((label) => ({
              id: label,
              title: label,
              content: <KapiStack>{fields(12, label)}</KapiStack>
            }))}
          />
        </div>
      </DemoCard>

      <DemoCard title="Datos, grupos y tarjetas">
        <KapiStack>
          <KapiGrid cols={2}>
            <KapiInput label="Nombre" defaultValue="Ana" />
            <KapiSelect label="Sede" options={[{ value: "centro", label: "Centro" }]} />
          </KapiGrid>
          <KapiFieldset legend="Contacto">
            <KapiInput label="Correo" />
          </KapiFieldset>
          <KapiDescriptionList
            columns={2}
            items={[
              { label: "Correo", value: "ana.perez@ejemplo.com" },
              { label: "Domicilio", value: "Avenida de los Constituyentes 1234, piso 5" }
            ]}
          />
          <KapiGrid min="8rem" fillLastRow>
            {["Cursos", "Docentes", "Sedes", "Turnos", "Aulas"].map((label, i) => (
              <KapiStat key={label} label={label} value={String((i + 1) * 12)} />
            ))}
          </KapiGrid>
          <KapiBadge tone="warning">
            Pendiente de la aprobación de la coordinación general y de la secretaría
          </KapiBadge>
        </KapiStack>
      </DemoCard>

      <DemoCard title="Tabla en tarjetas: se desplaza la página, no la tabla">
        <KapiTable
          aria-label="Cursos"
          mobileCards
          columns={COLUMNS}
          rows={COURSES}
          renderSubComponent={(r) => r.note}
          isRowExpandable={(r) => r.note !== undefined}
        />
      </DemoCard>
    </DemoPage>
  );
};
