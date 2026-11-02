import { useMemo } from "react";
import { KapiField, KapiSelect, KapiTag } from "@kapiuara/ui";
import { PROPS_DOC, type ComponentDoc } from "virtual:kapi-props-doc";
import { DemoPage } from "./DemoPage";
import { groupByCategory } from "./propsDocLogic";
import { useHashRoute } from "../useHashRoute";

const DEFAULT_COMPONENT = "KapiButton";

const PropsTable = ({ doc }: { doc: ComponentDoc }) => (
  <div className="demo-props__scroll">
    <table className="demo-props__table">
      <thead>
        <tr>
          <th scope="col">Prop</th>
          <th scope="col">Tipo</th>
          <th scope="col">Requerida</th>
          <th scope="col">Por defecto</th>
          <th scope="col">Descripción</th>
        </tr>
      </thead>
      <tbody>
        {doc.props.map((prop) => (
          <tr key={prop.name}>
            <th scope="row">
              <code>{prop.name}</code>
            </th>
            <td>
              <code className="demo-props__type">{prop.type}</code>
            </td>
            <td>{prop.required ? "Sí" : "No"}</td>
            <td>{prop.default === null ? "—" : <code>{prop.default}</code>}</td>
            <td>
              {prop.deprecated !== null && (
                <KapiTag size="sm" tone="warning" className="demo-props__flag">
                  obsoleta: {prop.deprecated}
                </KapiTag>
              )}
              {prop.description || (
                <span className="demo-props__missing">Sin descripción (falta JSDoc).</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

/**
 * "Referencia de props": tabla de props de cada componente exportado, generada desde el código
 * TypeScript (JSDoc incluido) por `scripts/propsDoc.mjs`. Enlazable: `#/fundamentos/props/KapiButton`.
 */
export const PropsReferenceDemo = () => {
  const route = useHashRoute();
  const options = useMemo(() => groupByCategory(PROPS_DOC.components), []);
  const selected =
    PROPS_DOC.components.find((c) => c.name === (route.param || DEFAULT_COMPONENT)) ??
    PROPS_DOC.components[0];

  return (
    <DemoPage
      title="Referencia de props"
      subtitle={`${PROPS_DOC.components.length} componentes. Generada desde el código TypeScript: el JSDoc de cada prop es la fuente.`}
    >
      <div className="demo-props__picker">
        <KapiField label="Componente" className="demo-picker">
          <KapiSelect
            options={options}
            value={selected?.name ?? null}
            onChange={(name) => name && route.go(route.group, route.section, name)}
            placeholder="Busca un componente…"
          />
        </KapiField>
      </div>

      {selected ? (
        <section className="kapi-card demo-props" aria-labelledby="demo-props-title">
          <h2 id="demo-props-title" className="kapi-subtitle">
            {selected.name}
          </h2>
          {selected.deprecated !== null && <KapiTag tone="warning">Obsoleto: {selected.deprecated}</KapiTag>}
          {selected.description && <p>{selected.description}</p>}
          <p className="demo-props__file">
            <code>src/{selected.file}</code>
          </p>
          {selected.props.length > 0 ? <PropsTable doc={selected} /> : <p>No tiene props propias.</p>}
          {selected.native && (
            <p className="demo-props__native">
              Además acepta {selected.native.count} atributos nativos ({selected.native.sources.join(", ")}):
              se pasan al elemento nativo del componente.
            </p>
          )}
        </section>
      ) : (
        <p>No se encontraron componentes.</p>
      )}
    </DemoPage>
  );
};
