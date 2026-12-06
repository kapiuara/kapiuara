import { useState, type ReactNode } from "react";
import {
  KapiBreadcrumb,
  KapiCard,
  KapiCodeBlock,
  KapiDiff,
  KapiGrid,
  KapiHighlight,
  KapiInput,
  KapiPrevNext,
  KapiPropsForm,
  KapiStack,
  KapiText,
  KapiToc,
  missingPropsFormFields,
  type KapiPropsFormField,
  type KapiPropsFormValues
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

const ANTES = `## Reglamento de trámites

El plazo de presentación es de 30 días.
Los documentos se entregan en Mesa de Entradas.
Las excepciones las aprueba la Secretaría.

Vigencia: desde marzo.`;

const DESPUES = `## Reglamento de trámites

El plazo de presentación es de 45 días hábiles.
Los documentos se entregan en Mesa de Entradas.
También se aceptan por el portal.
Las excepciones las aprueba la Secretaría.

Vigencia: desde marzo.`;

const CODIGO = `import { KapiToc } from "@kapiuara/ui";
const $titulos = leerTitulos();

<KapiToc
  items={$titulos}
  offset={64}
  maxLevel={3}
  onActiveIdChange={(id) => router.replace(\`#\${id}\`)}
/>;`;

/*
 * Un resaltador de juguete, para mostrar el contrato: el highlighter lo trae la app (acá, unas
 * expresiones regulares; en una app real, Prism o highlight.js) y dibuja clases `token …` que el
 * bloque pinta con la paleta `--kapi-code-*`. Lo que se copia sigue siendo `code`.
 */
const TOKEN =
  /(\$\w+)|(\/\/.*$)|("[^"]*"|`(?:[^`\\]|\\.)*`)|\b(import|from|const|return)\b|\b(\d+)\b|\b([A-Z]\w*)\b|\b(\w+)(?==)|\b(\w+)(?=\()|([{}()[\];,.<>/=])/gm;
const CLASES = [
  "variable",
  "comment",
  "string",
  "keyword",
  "number",
  "class-name",
  "attr-name",
  "function",
  "punctuation"
];

const resaltar = (code: string): ReactNode[] => {
  const out: ReactNode[] = [];
  let desde = 0;
  for (const m of code.matchAll(TOKEN)) {
    const at = m.index;
    if (at > desde) out.push(code.slice(desde, at));
    const grupo = m.slice(1).findIndex((g) => g !== undefined);
    out.push(
      <span key={at} className={`token ${CLASES[grupo] ?? ""}`}>
        {m[0]}
      </span>
    );
    desde = at + m[0].length;
  }
  if (desde < code.length) out.push(code.slice(desde));
  return out;
};

const TITULOS = [
  { id: "doc-resaltado", label: "Resaltado", level: 2 },
  { id: "doc-codigo", label: "Bloque de código", level: 2 },
  { id: "doc-diff", label: "Diferencias", level: 2 },
  { id: "doc-indice", label: "Índice de la página", level: 3 },
  { id: "doc-esquema", label: "Formulario por esquema", level: 2 }
];

const BLOQUE: KapiPropsFormField[] = [
  { name: "titulo", label: "Título", kind: "text", required: true, placeholder: "Nombre del bloque" },
  { name: "resumen", label: "Resumen", kind: "textarea", hint: "Se muestra en el listado." },
  { name: "columnas", label: "Columnas", kind: "number", min: 1, max: 4, defaultValue: 2 },
  {
    name: "tono",
    label: "Tono",
    kind: "select",
    options: [
      { value: "info", label: "Información" },
      { value: "warning", label: "Atención" },
      { value: "danger", label: "Peligro" }
    ]
  },
  { name: "plegado", label: "Arranca plegado", kind: "boolean" }
];

export const DocToolingDemo = () => {
  const [consulta, setConsulta] = useState("plazo");
  const [valores, setValores] = useState<KapiPropsFormValues>({});
  const faltan = missingPropsFormFields(BLOQUE, valores);

  return (
    <DemoPage
      title="Documentación y contenido"
      subtitle="Las piezas que necesita una wiki: resaltar, mostrar código, comparar versiones, indexar y configurar."
    >
      <SectionTitle>Migas de contexto (KapiBreadcrumb muted)</SectionTitle>
      <KapiStack gap={2}>
        <KapiBreadcrumb
          aria-label="Ubicación (por defecto)"
          items={[
            { label: "Inicio", href: "#/contenido/documentacion" },
            { label: "Guías", href: "#/contenido/documentacion" },
            { label: "Alta de usuarios" }
          ]}
        />
        <KapiBreadcrumb
          aria-label="Ubicación (muted)"
          muted
          items={[
            { label: "Inicio", href: "#/contenido/documentacion" },
            { label: "Guías", href: "#/contenido/documentacion" },
            { label: "Alta de usuarios" }
          ]}
        />
      </KapiStack>

      <SectionTitle>Anterior y siguiente (KapiPrevNext)</SectionTitle>
      <KapiPrevNext
        prev={{ title: "Alta de usuarios en los sistemas", href: "#/contenido/documentacion" }}
        next={{ title: "Bajas y suspensiones", href: "#/contenido/documentacion" }}
      />

      <SectionTitle>Resaltado de búsqueda</SectionTitle>
      <KapiCard style={{ padding: "18px 20px" }}>
        <KapiStack gap={4}>
          <KapiInput
            label="Buscar en el texto"
            value={consulta}
            onChange={(e) => setConsulta(e.currentTarget.value)}
            help="Sin tildes ni mayúsculas y palabra por palabra: prueba «tramite plazo». Se compara como texto, nunca como expresión regular."
          />
          <KapiText id="doc-resaltado">
            <KapiHighlight
              text="El plazo de presentación es de 45 días hábiles; vencido el plazo, el trámite se archiva."
              query={consulta}
              words
            />
          </KapiText>
        </KapiStack>
      </KapiCard>

      <SectionTitle>Bloque de código</SectionTitle>
      <div id="doc-codigo">
        <KapiCodeBlock code={CODIGO} lang="tsx" title="indice.tsx" lineNumbers>
          {resaltar(CODIGO)}
        </KapiCodeBlock>
      </div>

      <SectionTitle>Diferencias entre versiones</SectionTitle>
      <div id="doc-diff">
        <KapiDiff before={ANTES} after={DESPUES} />
      </div>

      <SectionTitle>Índice de la página y formulario por esquema</SectionTitle>
      <KapiGrid min={260} gap={4}>
        <KapiCard style={{ padding: "18px 20px" }}>
          <div id="doc-indice">
            <KapiToc items={TITULOS} heading="En esta página" activeId="doc-diff" sticky />
          </div>
        </KapiCard>
        <KapiCard style={{ padding: "18px 20px" }}>
          <KapiStack gap={3}>
            <div id="doc-esquema">
              <KapiPropsForm
                fields={BLOQUE}
                values={valores}
                onChange={setValores}
                showErrors={faltan.length > 0 && Object.keys(valores).length > 0}
                min={200}
              />
            </div>
            <KapiText size="sm" tone="neutral">
              {faltan.length > 0
                ? `Faltan ${faltan.length} campos obligatorios.`
                : "El esquema está completo."}
            </KapiText>
          </KapiStack>
        </KapiCard>
      </KapiGrid>
    </DemoPage>
  );
};
