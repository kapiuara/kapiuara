import type { CSSProperties } from "react";
import {
  checkToneFamilyContrast,
  defineToneFamilies,
  KapiAccessCard,
  KapiAlert,
  KapiAvatarGroup,
  KapiBadge,
  KapiButton,
  KapiCard,
  KapiCluster,
  KapiSegmented,
  KapiStack,
  KapiText,
  KapiTimeline,
  KapiTitle
} from "@kapiuara/ui";
import { Building2 } from "lucide-react";
import { parseColor } from "../../src/hooks/colorLogic";
import { baseSurfaces } from "../../src/hooks/themeDeriveLogic";
import { resolveToneFamilies } from "../../src/hooks/toneFamilyLogic";
import { ToneFamilyNamesContext } from "../../src/hooks/useToneFamilies";
import { DEMO_TONE_FAMILIES } from "../toneFamilies";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

const FAMILY_NAMES = ["ocean", "ember"] as const;

/**
 * Un esquema fijo, aunque la app esté en el otro, para ver los dos a la vez. Es andamiaje del demo:
 * una app real sólo pasa `toneFamilies` a `KapiShell`/`KapiRoot` y la raíz hace esto con el tema
 * que se ve. Acá se emite a mano porque una raíz sólo sigue UN esquema por vez.
 */
const SchemePreview = ({ scheme }: { scheme: "light" | "dark" }) => {
  const surfaces = baseSurfaces(scheme);
  const card = parseColor(surfaces.card)!;
  const resolved = resolveToneFamilies(DEMO_TONE_FAMILIES, scheme, card, parseColor(surfaces.bg)!);
  return (
    <ToneFamilyNamesContext.Provider value={new Set(resolved.names)}>
      <div
        className="kapi kapi--embed"
        data-theme={scheme}
        style={
          {
            ...resolved.tokens,
            background: "var(--kapi-card)",
            border: "1px solid var(--kapi-border)",
            borderRadius: "var(--kapi-radius-surface)",
            padding: "18px 20px"
          } as CSSProperties
        }
      >
        <KapiStack gap={12}>
          <KapiText weight="semibold">{scheme === "light" ? "Claro" : "Oscuro"}</KapiText>
          {FAMILY_NAMES.map((name) => (
            <KapiStack key={name} gap={8}>
              <KapiCluster gap={8}>
                <KapiBadge tone={name}>{name}</KapiBadge>
                <KapiBadge tone={name} variant="solid">
                  {name}
                </KapiBadge>
                <KapiText as="span" tone={name} weight="semibold">
                  texto {name}
                </KapiText>
              </KapiCluster>
              <KapiCluster gap={8}>
                <KapiButton tone={name}>Sólido</KapiButton>
                <KapiButton tone={name} variant="outline">
                  Borde
                </KapiButton>
                <KapiButton tone={name} variant="tonal">
                  Suave
                </KapiButton>
                <KapiButton tone={name} variant="ghost">
                  Fantasma
                </KapiButton>
              </KapiCluster>
              <KapiAlert tone={name} title={`Aviso ${name}`}>
                Un aviso con el color de la familia.
              </KapiAlert>
              <KapiTitle level={3} size="md" tone={name}>
                Título {name}
              </KapiTitle>
            </KapiStack>
          ))}
          {/* Un tono POR ÍTEM: cada punto, opción y persona lleva SU familia, no la del primero. */}
          <KapiTimeline
            items={[
              { text: "Ingresó", date: "10:02", tone: "ocean" },
              { text: "En curso", date: "11:40", tone: "ember" },
              { text: "Cerrado", date: "16:15", tone: "muted" }
            ]}
          />
          <KapiSegmented
            aria-label="Estado del trámite"
            defaultValue="curso"
            items={[
              { id: "nuevos", label: "Nuevos", tone: "ocean", count: 12 },
              { id: "curso", label: "En curso", activeTone: "ember" },
              { id: "todos", label: "Todos" }
            ]}
          />
          <KapiAvatarGroup
            max={3}
            items={[
              { name: "Ana Pérez", tone: "ocean" },
              { name: "Beto Díaz", tone: "ember" },
              { name: "Caro Ruiz" },
              { name: "Dani Mota" },
              { name: "Eva Sosa" }
            ]}
          />
          <KapiAccessCard
            icon={<Building2 />}
            title="Gestión"
            description="Cada sistema con su color de marca."
            tone="ocean"
            href="#/estructura/tono-familias"
          />
        </KapiStack>
      </div>
    </ToneFamilyNamesContext.Provider>
  );
};

// Familias SÓLO para medir: ninguna se dibuja, así que no pueden poner en rojo el gate de contraste.
const MEASURED = defineToneFamilies({
  ...DEMO_TONE_FAMILIES,
  pale: { light: { color: "#bcd0f5" }, dark: { color: "#8fb4f5" } }
});

const SLOT_LABEL = { color: "color", fg: "fg sobre color" } as const;
const BACKGROUND_LABEL = { card: "la tarjeta", page: "el fondo", bg: "su tinte", color: "el color" } as const;

export const ToneFamiliesDemo = () => {
  const failures = checkToneFamilyContrast(MEASURED);
  return (
    <DemoPage
      title="Familias de tono"
      subtitle="Una app declara sus propios colores semánticos y los usa donde un componente acepta `tone`."
    >
      <SectionTitle>Declarar</SectionTitle>
      <KapiCard style={{ padding: "18px 20px" }}>
        <KapiStack gap={8}>
          <KapiText>
            En <code className="kapi-code">demo/toneFamilies.ts</code>: dos familias, una con las dos mitades
            a mano (<code className="kapi-code">ocean</code>) y otra sólo con el color claro (
            <code className="kapi-code">ember</code>). El resto, tinte, borde y tinta, sale de ese color.
          </KapiText>
          <pre className="kapi-code" style={{ margin: 0, overflowX: "auto" }}>
            {`const toneFamilies = defineToneFamilies({
  ocean: { light: { color: "#1f4e9c" }, dark: { color: "#8fb4f5" } },
  ember: { color: "#a8431c" }
});

declare module "@kapiuara/ui" {
  interface KapiCustomTones extends Record<keyof typeof toneFamilies, true> {}
}

<KapiShell toneFamilies={toneFamilies}>…</KapiShell>
<KapiBadge tone="ocean">Vigente</KapiBadge>`}
          </pre>
        </KapiStack>
      </KapiCard>

      <SectionTitle>Claro y oscuro, a la vez</SectionTitle>
      <KapiText muted>
        Cada mitad se dibuja con el esquema que dice su título, sin importar el de la app. `ember` no definió
        el oscuro: se aclaró hasta ser legible, no se copió.
      </KapiText>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
        <SchemePreview scheme="light" />
        <SchemePreview scheme="dark" />
      </div>

      <SectionTitle>En vivo, con el tema de la app</SectionTitle>
      <KapiCard style={{ padding: "18px 20px" }}>
        <KapiCluster gap={8}>
          {FAMILY_NAMES.map((name) => (
            <KapiBadge key={name} tone={name}>
              {name}
            </KapiBadge>
          ))}
          <KapiButton tone="ocean" variant="outline">
            Cambia con el tema
          </KapiButton>
        </KapiCluster>
      </KapiCard>

      <SectionTitle>Medir el contraste</SectionTitle>
      <KapiCard style={{ padding: "18px 20px" }}>
        <KapiStack gap={8}>
          <KapiText>
            <code className="kapi-code">checkToneFamilyContrast(families)</code> usa el verificador de temas
            de la librería sobre las dos mitades de cada familia. Acá mide las dos de arriba y una tercera,
            `pale`, que sólo existe para fallar:
          </KapiText>
          {failures.length === 0 ? (
            <KapiAlert tone="success">Todas las familias llegan a 4.5:1.</KapiAlert>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}>
              {failures.map((f) => (
                <li key={`${f.family}-${f.scheme}-${f.foreground}-${f.background}`}>
                  <strong>{f.family}</strong> ({f.scheme === "light" ? "claro" : "oscuro"}):{" "}
                  {SLOT_LABEL[f.foreground]} sobre {BACKGROUND_LABEL[f.background]}, {f.ratio.toFixed(2)}:1
                  (mínimo {f.threshold}:1)
                </li>
              ))}
            </ul>
          )}
        </KapiStack>
      </KapiCard>
    </DemoPage>
  );
};
