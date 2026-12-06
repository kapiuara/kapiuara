import {
  KapiAnchor,
  KapiBox,
  KapiCard,
  KapiCenter,
  KapiCluster,
  KapiRoot,
  KapiStack,
  KapiText,
  KapiTitle,
  type KapiTextSize
} from "@kapiuara/ui";
import { DemoPage } from "./DemoPage";

const SectionTitle = ({ children }: { children: string }) => <h2 className="kapi-subtitle">{children}</h2>;

const SIZES: KapiTextSize[] = [
  "3xs",
  "2xs",
  "xs",
  "sm",
  "base",
  "body",
  "md",
  "lg",
  "xl",
  "2xl",
  "3xl",
  "4xl"
];

export const TextPrimitivesDemo = () => (
  <DemoPage
    title="Texto y cajas"
    subtitle="KapiText, KapiTitle, KapiAnchor, KapiBox y KapiCenter: props con nombre, sin atajos de CSS."
  >
    <SectionTitle>KapiText · mono</SectionTitle>
    <KapiText>
      Lo establece la{" "}
      <KapiText as="span" mono break="word">
        Ley 18.331, art. 3
      </KapiText>
      , sin el recuadro de un código.
    </KapiText>
    <SectionTitle>brandTheme.fontMono · la monoespaciada de la identidad</SectionTitle>
    <KapiRoot brandTheme={{ fontMono: "'Courier New', monospace" }}>
      <KapiText mono>Ley 18.331, art. 3: la cita sale en la monoespaciada de la marca.</KapiText>
    </KapiRoot>
    <SectionTitle>KapiText · leading</SectionTitle>
    <KapiText leading="loose" size="lg">
      Lectura larga con interlineado amplio: el texto de una norma se sigue mejor con aire entre renglones.
    </KapiText>
    <SectionTitle>KapiText · keepLineBreaks</SectionTitle>
    <KapiText keepLineBreaks>
      {"Artículo 1. La ley rige desde su publicación.\nArtículo 2. Comuníquese."}
    </KapiText>
    <SectionTitle>KapiText · break</SectionTitle>
    <KapiText break="all" size="sm">
      https://portal.ejemplo.edu/aplicaciones/callback?state=8f14e45fceea167a5a36dedd4bea2543
    </KapiText>
    <SectionTitle>KapiText · tamaño</SectionTitle>
    <KapiCard style={{ padding: "18px 20px" }}>
      <KapiStack gap={4}>
        {SIZES.map((size) => (
          <KapiText key={size} size={size}>
            size=&quot;{size}&quot; · La escala sale de los tokens --kapi-fs-*
          </KapiText>
        ))}
      </KapiStack>
    </KapiCard>

    <SectionTitle>KapiText · tono, peso y alineación</SectionTitle>
    <KapiCard style={{ padding: "18px 20px" }}>
      <KapiStack gap={6}>
        <KapiCluster gap={14}>
          {(["neutral", "primary", "success", "info", "warning", "danger"] as const).map((tone) => (
            <KapiText key={tone} as="span" tone={tone} weight="semibold">
              {tone}
            </KapiText>
          ))}
          <KapiText as="span" muted>
            muted
          </KapiText>
        </KapiCluster>
        <KapiCluster gap={14}>
          {(["regular", "medium", "semibold", "bold"] as const).map((weight) => (
            <KapiText key={weight} as="span" weight={weight}>
              {weight}
            </KapiText>
          ))}
        </KapiCluster>
        <KapiText align="center">align=&quot;center&quot;</KapiText>
        <KapiText align="end">align=&quot;end&quot;</KapiText>
      </KapiStack>
    </KapiCard>

    <SectionTitle>KapiText · truncate</SectionTitle>
    <KapiCard style={{ padding: "18px 20px", maxWidth: 360 }}>
      <KapiStack gap={8}>
        <KapiText truncate>
          Una línea con elipsis: Profesorado de Enseñanza Superior, Especialización en Comunicación
          Corporativa
        </KapiText>
        <KapiText truncate={2}>
          Dos líneas con elipsis: Profesorado de Enseñanza Superior, Especialización en Comunicación
          Corporativa y Ciclo de Complementación Curricular para docentes en ejercicio
        </KapiText>
      </KapiStack>
    </KapiCard>

    <SectionTitle>KapiTitle · el nivel no decide el tamaño</SectionTitle>
    <KapiCard style={{ padding: "18px 20px" }}>
      <KapiStack gap={6}>
        <KapiTitle level={2} size="sm">
          Un h2 que se ve chico
        </KapiTitle>
        <KapiTitle level={3} size="3xl">
          Un h3 que se ve grande
        </KapiTitle>
        <KapiTitle level={3} tone="primary">
          h3 con tono primario
        </KapiTitle>
      </KapiStack>
    </KapiCard>

    <SectionTitle>KapiAnchor</SectionTitle>
    <KapiCard style={{ padding: "18px 20px" }}>
      <KapiStack gap={8}>
        <KapiText>
          Un link dentro de un párrafo hereda su tamaño: <KapiAnchor href="#texto">ver detalle</KapiAnchor>.
        </KapiText>
        <KapiText>
          <KapiAnchor href="https://example.com" newTab underline="always">
            Documentación externa
          </KapiAnchor>{" "}
          avisa que abre otra pestaña.
        </KapiText>
        <KapiCluster gap={18}>
          {(["hover", "always", "never"] as const).map((underline) => (
            <KapiAnchor key={underline} href="#texto" underline={underline} data-underline={underline}>
              underline=&quot;{underline}&quot;
            </KapiAnchor>
          ))}
        </KapiCluster>
        <KapiText>
          Con <code className="kapi-code">render</code>:{" "}
          <KapiAnchor render={<a href="#texto" data-router-link />}>un elemento del router</KapiAnchor>
        </KapiText>
      </KapiStack>
    </KapiCard>

    <SectionTitle>KapiBox y KapiCenter</SectionTitle>
    <KapiCluster gap={14} align="stretch">
      <KapiBox as="section" pad={16} className="kapi-card" aria-label="Caja con relleno">
        <KapiText size="sm">KapiBox pad={16}</KapiText>
      </KapiBox>
      <KapiBox pad="var(--kapi-space-18)" className="kapi-card">
        <KapiText size="sm">KapiBox pad=&quot;var(--kapi-space-18)&quot;</KapiText>
      </KapiBox>
      <KapiCenter className="kapi-card" style={{ width: 200, height: 90 }}>
        <KapiText size="sm" muted>
          KapiCenter
        </KapiText>
      </KapiCenter>
    </KapiCluster>
  </DemoPage>
);
