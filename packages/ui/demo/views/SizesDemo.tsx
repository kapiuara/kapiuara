import { useState, type CSSProperties } from "react";
import {
  KapiAvatar,
  KapiBadge,
  KapiButton,
  KapiCluster,
  KapiDatePicker,
  KapiInput,
  KapiModal,
  KapiProgress,
  KapiRating,
  KapiSearchChip,
  KapiSegmented,
  KapiSelect,
  KapiSpinner,
  KapiStack,
  KapiTabs,
  KapiTag,
  type KapiSize,
  type KapiWidth
} from "@kapiuara/ui";
import { Users } from "lucide-react";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./sizes-demo.css";

const SIZES: KapiSize[] = ["xs", "sm", "md", "lg", "xl"];
const ALTOS: Record<KapiSize, string> = { xs: "24px", sm: "32px", md: "40px", lg: "48px", xl: "56px" };
const ESPACIOS: Record<KapiSize, string> = { xs: "10px", sm: "12px", md: "16px", lg: "20px", xl: "32px" };
const ANCHOS: Array<{ width: KapiWidth; px: string; uso: string }> = [
  { width: "sm", px: "640px", uso: "un formulario o un texto corto" },
  { width: "md", px: "880px", uso: "lectura cómoda, un detalle con su formulario" },
  { width: "lg", px: "1180px", uso: "la página de un portal" },
  { width: "xl", px: "1440px", uso: "tablas y tableros" },
  { width: "full", px: "100%", uso: "todo el ancho disponible" }
];
const PERIODOS = [{ value: "a", label: "Otoño" }];
const VISTAS = [
  { id: "lista", label: "Lista" },
  { id: "grilla", label: "Grilla" }
] as const;
const noop = () => {};

const Codigo = ({ children }: { children: string }) => <code className="kapi-code">{children}</code>;

/** La escala compartida: los mismos cinco nombres en todo componente con `size`, `gap`/`pad` y `width`. */
export const SizesDemo = () => {
  const [modal, setModal] = useState<KapiWidth | null>(null);
  return (
    <DemoPage
      title="Tamaños"
      subtitle="Una sola escala para todos los sistemas: xs · sm · md · lg · xl en controles, indicadores y espacios, y sm · md · lg · xl · full en anchos. Cada prop acepta además un valor propio."
    >
      <DemoCard title="Controles: el mismo alto en cada paso">
        <div className="sizes-demo__grid" role="list" aria-label="Controles por tamaño">
          {SIZES.map((size) => (
            <div key={size} className="sizes-demo__row" role="listitem">
              <span className="sizes-demo__name">
                <Codigo>{size}</Codigo> <span className="kapi-muted">{ALTOS[size]}</span>
              </span>
              <KapiButton size={size} tone="primary">
                Guardar
              </KapiButton>
              <KapiInput
                size={size}
                aria-label={`Nombre (${size})`}
                placeholder="Nombre"
                className="sizes-demo__field"
              />
              <KapiSelect
                size={size}
                aria-label={`Período (${size})`}
                options={PERIODOS}
                value="a"
                onChange={noop}
                className="sizes-demo__field"
              />
              <KapiSegmented
                size={size}
                aria-label={`Vista (${size})`}
                items={VISTAS}
                value="lista"
                onChange={noop}
              />
            </div>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Chips de filtro">
        <div className="sizes-demo__grid" role="list" aria-label="Chips de filtro por tamaño">
          {SIZES.map((size) => (
            <div key={size} className="sizes-demo__row" role="listitem">
              <span className="sizes-demo__name">
                <Codigo>{size}</Codigo> <span className="kapi-muted">{ALTOS[size]}</span>
              </span>
              <KapiSearchChip className="sizes-demo__field" size={size} aria-label={`Buscar (${size})`} />
              <KapiSelect
                variant="chip"
                size={size}
                chipLabel="Período"
                aria-label={`Período, chip (${size})`}
                options={PERIODOS}
                value="a"
                onChange={noop}
              />
              <KapiDatePicker
                variant="chip"
                size={size}
                chipLabel="Fecha"
                aria-label={`Fecha, chip (${size})`}
              />
            </div>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Indicadores">
        <div className="sizes-demo__grid" role="list" aria-label="Indicadores por tamaño">
          {SIZES.map((size) => (
            <div key={size} className="sizes-demo__row" role="listitem">
              <span className="sizes-demo__name">
                <Codigo>{size}</Codigo>
              </span>
              <KapiBadge size={size} tone="success">
                Aprobado
              </KapiBadge>
              <KapiTag size={size} tone="primary">
                Etiqueta
              </KapiTag>
              <KapiAvatar size={size} name="Ana Díaz" />
              <KapiAvatar size={size} name="Equipo" icon={<Users />} tone="info" />
              <KapiSpinner size={size} label={`Cargando (${size})`} />
              <KapiRating size={size} value={3} readOnly aria-label={`Puntaje (${size})`} />
              <KapiProgress
                size={size}
                value={60}
                aria-label={`Avance (${size})`}
                className="sizes-demo__bar"
              />
              <KapiTabs
                size={size}
                aria-label={`Secciones (${size})`}
                items={[
                  { id: "datos", label: "Datos" },
                  { id: "notas", label: "Notas" }
                ]}
                defaultValue="datos"
              />
            </div>
          ))}
        </div>
      </DemoCard>

      <DemoCard title="Espacios con nombre (gap y pad)">
        <p className="kapi-muted" style={{ marginTop: 0 }}>
          <Codigo>{'gap="md"'}</Codigo> en <Codigo>KapiStack</Codigo>, <Codigo>KapiCluster</Codigo>,{" "}
          <Codigo>KapiGrid</Codigo>, <Codigo>KapiCenter</Codigo> y <Codigo>KapiMasonry</Codigo>, y{" "}
          <Codigo>{'pad="lg"'}</Codigo> en <Codigo>KapiBox</Codigo>: alias de <Codigo>--kapi-space-*</Codigo>,
          con los mismos píxeles que Mantine. Los números y los largos CSS siguen valiendo.
        </p>
        <KapiStack gap="sm">
          {SIZES.map((size) => (
            <KapiCluster key={size} gap="md" align="center">
              <span className="sizes-demo__name">
                <Codigo>{size}</Codigo> <span className="kapi-muted">{ESPACIOS[size]}</span>
              </span>
              <KapiCluster gap={size} wrap={false}>
                <span className="sizes-demo__chip" />
                <span className="sizes-demo__chip" />
                <span className="sizes-demo__chip" />
              </KapiCluster>
            </KapiCluster>
          ))}
        </KapiStack>
      </DemoCard>

      <DemoCard title="Anchos con nombre">
        <p className="kapi-muted" style={{ marginTop: 0 }}>
          <Codigo>width</Codigo> de <Codigo>KapiModal</Codigo>, <Codigo>KapiSplitModal</Codigo> y{" "}
          <Codigo>KapiOffcanvas</Codigo>, <Codigo>contentWidth</Codigo> de <Codigo>KapiAppFrame</Codigo>,{" "}
          <Codigo>maxWidth</Codigo> de <Codigo>KapiAppBar</Codigo> y <Codigo>KapiPageHeader</Codigo>: la misma
          escala <Codigo>--kapi-width-*</Codigo>. Un número (px) o un largo CSS siguen valiendo.
        </p>
        <KapiStack gap="xs">
          {ANCHOS.map(({ width, px, uso }) => (
            <KapiCluster key={String(width)} gap="md" align="center">
              <span className="sizes-demo__name">
                <Codigo>{String(width)}</Codigo> <span className="kapi-muted">{px}</span>
              </span>
              <span className="kapi-muted">{uso}</span>
              <KapiButton size="sm" variant="ghost" onClick={() => setModal(width)}>
                Abrir modal
              </KapiButton>
            </KapiCluster>
          ))}
        </KapiStack>
      </DemoCard>

      <DemoCard title="Un valor propio, por las dudas">
        <p className="kapi-muted" style={{ marginTop: 0 }}>
          En un control, un número en <Codigo>size</Codigo> es el alto en px (relleno y letra quedan los de{" "}
          <Codigo>md</Codigo>). La variable <Codigo>--kapi-ctl-h</Codigo> en el <Codigo>style</Codigo> de un
          contenedor ajusta todos los controles <Codigo>md</Codigo> de adentro.
        </p>
        <KapiCluster gap="md" align="center">
          <KapiButton size={36}>size=&#123;36&#125;</KapiButton>
          <KapiInput size={36} aria-label="Alto propio" placeholder="size={36}" style={{ width: 180 }} />
          <div style={{ "--kapi-ctl-h": "44px" } as CSSProperties}>
            <KapiCluster gap="sm">
              <KapiButton>--kapi-ctl-h: 44px</KapiButton>
              <KapiInput aria-label="Alto heredado" placeholder="heredado" style={{ width: 160 }} />
            </KapiCluster>
          </div>
        </KapiCluster>
      </DemoCard>

      <KapiModal
        open={modal !== null}
        onClose={() => setModal(null)}
        title={`width="${String(modal)}"`}
        width={modal ?? undefined}
        footer={<KapiButton onClick={() => setModal(null)}>Cerrar</KapiButton>}
      >
        <p style={{ margin: 0 }}>La tarjeta mide el ancho con nombre, sin pasar del ancho de la ventana.</p>
      </KapiModal>
    </DemoPage>
  );
};
