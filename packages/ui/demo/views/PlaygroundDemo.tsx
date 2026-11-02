import { Component, useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  KapiAlert,
  KapiField,
  KapiInput,
  KapiNumberStepper,
  KapiSelect,
  KapiSwitch,
  KapiTag,
  kapiToast
} from "@kapiuara/ui";
import * as kapi from "@kapiuara/ui";
import { PROPS_DOC, type ComponentDoc, type PropDoc } from "virtual:kapi-props-doc";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";
import { useHashRoute } from "../useHashRoute";
import { controlFor, groupByCategory, initialValue, snippetFor } from "./propsDocLogic";

const DEFAULT_COMPONENT = "KapiButton";

type Values = Record<string, string | number | boolean | undefined>;

/**
 * Lo único que no puede ser una función: React sólo atrapa un error de render en una clase. Sin
 * esto, un componente que no tolera las props que el playground le arma se lleva la página entera.
 */
class RenderBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidUpdate(prev: { resetKey: string }) {
    // Cambiar de componente o de props limpia el error: si no, queda pegado para siempre.
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  override render() {
    if (this.state.error)
      return (
        <KapiAlert variant="danger" title="Este componente no se puede dibujar así">
          {this.state.error.message}
        </KapiAlert>
      );
    return this.props.children;
  }
}

/** Un control por prop, elegido por `controlFor`. Las que no se pueden editar dicen por qué. */
const PropControl = ({
  prop,
  value,
  onChange
}: {
  prop: PropDoc;
  value: Values[string];
  onChange: (next: Values[string]) => void;
}) => {
  const control = controlFor(prop);
  const help = prop.description || undefined;

  if (control.kind === "boolean")
    return (
      <KapiField label={prop.name} help={help}>
        <KapiSwitch checked={value === true} onChange={(e) => onChange(e.currentTarget.checked)} />
      </KapiField>
    );

  if (control.kind === "choice")
    return (
      <KapiField label={prop.name} help={help}>
        <KapiSelect
          value={typeof value === "string" ? value : null}
          onChange={(next) => onChange(next ?? undefined)}
          options={control.options.map((o) => ({ value: o, label: o }))}
          clearable
        />
      </KapiField>
    );

  if (control.kind === "number")
    return (
      <KapiField label={prop.name} help={help}>
        <KapiNumberStepper
          value={typeof value === "number" ? value : 0}
          onChange={(next) => onChange(next)}
        />
      </KapiField>
    );

  if (control.kind === "text")
    return (
      <KapiField label={prop.name} help={help}>
        <KapiInput
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.currentTarget.value)}
        />
      </KapiField>
    );

  return (
    <div className="demo-play__fixed">
      <code>{prop.name}</code> <KapiTag size="sm">{control.reason}</KapiTag>
    </div>
  );
};

/** Props obligatorias que el playground no sabe inventar: con una sola, no se dibuja nada. */
const blockers = (doc: ComponentDoc): PropDoc[] =>
  doc.props.filter((p) => p.required && controlFor(p).kind === "none");

export const PlaygroundDemo = () => {
  const route = useHashRoute();
  const options = useMemo(() => groupByCategory(PROPS_DOC.components), []);
  const name = route.param || DEFAULT_COMPONENT;
  const doc = useMemo(
    () => PROPS_DOC.components.find((c) => c.name === name) ?? PROPS_DOC.components[0],
    [name]
  );

  const [values, setValues] = useState<Values>(() => ({}));
  const pick = (next: string) => {
    route.go(route.group, route.section, next);
    setValues({}); // los defaults de un componente no significan nada en el siguiente
  };

  if (!doc) return <DemoPage title="Playground">Sin componentes documentados.</DemoPage>;

  const stopped = blockers(doc);
  const editable = doc.props.filter((p) => controlFor(p).kind !== "none");
  const fixed = doc.props.filter((p) => controlFor(p).kind === "none");

  // El default documentado es el punto de partida; lo elegido pisa.
  const effective: Values = {};
  for (const prop of doc.props) {
    const chosen = values[prop.name];
    const base = initialValue(prop);
    if (chosen !== undefined) effective[prop.name] = chosen;
    else if (base !== undefined) effective[prop.name] = base;
  }
  if (effective.children === undefined && editable.some((p) => p.name === "children"))
    effective.children = doc.name.replace(/^Kapi/, "");

  const Component = (kapi as unknown as Record<string, ComponentType<Values>>)[doc.name];
  const code = snippetFor(doc.name, effective, doc.props);

  return (
    <DemoPage
      title="Playground"
      subtitle="Elegí un componente, movelo con sus props reales y copiá el código que sale."
    >
      <KapiField label="Componente" className="demo-picker">
        <KapiSelect value={name} onChange={(v) => pick(v ?? DEFAULT_COMPONENT)} options={options} />
      </KapiField>

      <div className="demo-play">
        <DemoCard title="Vista">
          <div className="demo-play__stage">
            {stopped.length > 0 ? (
              <KapiAlert variant="info" title="Este componente necesita props que no se escriben acá">
                {stopped.map((p) => p.name).join(", ")}. Mirá su ejemplo en el catálogo.
              </KapiAlert>
            ) : Component ? (
              <RenderBoundary resetKey={`${doc.name}:${code}`}>
                <Component {...effective} />
              </RenderBoundary>
            ) : (
              <KapiAlert variant="info" title="No exportado como componente">
                {doc.name} está documentado pero no se puede dibujar solo.
              </KapiAlert>
            )}
          </div>

          <div className="demo-play__code">
            <pre className="demo-play__pre">
              <code>{code}</code>
            </pre>
            <button
              type="button"
              className="kapi-btn kapi-btn--sm"
              onClick={() => {
                void navigator.clipboard?.writeText(code);
                kapiToast.success("Código copiado");
              }}
            >
              Copiar
            </button>
          </div>
        </DemoCard>

        <DemoCard title="Props">
          <div className="demo-play__controls">
            {editable.map((prop) => (
              <PropControl
                key={prop.name}
                prop={prop}
                value={effective[prop.name]}
                onChange={(next) => setValues((v) => ({ ...v, [prop.name]: next }))}
              />
            ))}
          </div>
          {fixed.length > 0 && (
            <>
              <p className="kapi-muted demo-doc">
                Estas no se editan desde acá; están en la referencia de props con su tipo completo.
              </p>
              <div className="demo-play__fixedlist">
                {fixed.map((prop) => (
                  <PropControl key={prop.name} prop={prop} value={undefined} onChange={() => {}} />
                ))}
              </div>
            </>
          )}
        </DemoCard>
      </div>
    </DemoPage>
  );
};
