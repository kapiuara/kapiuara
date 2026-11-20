import { useState } from "react";
import {
  KapiButton,
  KapiCard,
  KapiSelect,
  KapiTable,
  type KapiCardClassNames,
  type KapiSelectClassNames,
  type KapiTableClassNames
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";
import "./parts-styling-demo.css";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

const ROWS = [
  { id: "1", curso: "Cálculo I", cupos: 40 },
  { id: "2", curso: "Álgebra", cupos: 35 },
  { id: "3", curso: "Programación II", cupos: 28 }
];
const COLUMNS = [
  { key: "curso" as const, label: "Curso" },
  { key: "cupos" as const, label: "Cupos" }
];
const OPTIONS = [
  { value: "a", label: "Otoño" },
  { value: "b", label: "Primavera" },
  { value: "c", label: "Verano" }
];

type Skin = {
  card?: KapiCardClassNames;
  table?: KapiTableClassNames;
  select?: KapiSelectClassNames;
};

/** EL mismo componente en las tres pieles: lo único que cambia es lo que se le pasa por fuera. */
const Ficha = ({ skin = {} }: { skin?: Skin }) => {
  const [term, setTerm] = useState<string[]>(["a"]);
  return (
    <KapiCard
      title="Inscripciones vigentes"
      actions={<KapiButton size="sm">Exportar</KapiButton>}
      footer={
        <>
          <KapiButton size="sm">Cancelar</KapiButton>
          <KapiButton size="sm" tone="primary">
            Guardar
          </KapiButton>
        </>
      }
      classNames={skin.card}
    >
      <KapiSelect
        multiple
        aria-label="Períodos"
        options={OPTIONS}
        value={term}
        onChange={setTerm}
        classNames={skin.select}
      />
      <KapiTable
        columns={COLUMNS}
        rows={ROWS}
        keyField="id"
        toolbar={<span>3 cursos</span>}
        maxHeight={240}
        classNames={skin.table}
      />
    </KapiCard>
  );
};

export const PartsStylingDemo = () => (
  <DemoPage
    title="Personalizar por partes"
    subtitle="El mismo KapiCard + KapiSelect + KapiTable, con tres identidades distintas y sin tocar la librería."
  >
    <SectionTitle>1 · Sólo CSS, con data-slot</SectionTitle>
    <div className="skin-css">
      <Ficha />
    </div>

    <SectionTitle>2 · classNames por parte</SectionTitle>
    <div className="skin-cn">
      <Ficha
        skin={{
          card: {
            root: "skin-cn__card",
            header: "skin-cn__header",
            actions: "skin-cn__actions",
            footer: "skin-cn__footer"
          },
          table: { toolbar: "skin-cn__toolbar", table: "skin-cn__table" },
          select: { tag: "skin-cn__tag", tagLabel: "skin-cn__tag-label" }
        }}
      />
    </div>

    <SectionTitle>3 · Denso y oscuro (las dos formas juntas)</SectionTitle>
    <div className="skin-dense">
      <Ficha skin={{ card: { root: "skin-dense__card" } }} />
    </div>
  </DemoPage>
);
