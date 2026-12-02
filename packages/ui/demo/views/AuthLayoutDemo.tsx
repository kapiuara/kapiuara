import {
  KapiAppFooter,
  KapiAppFrame,
  KapiAuthLayout,
  KapiBrandLoader,
  KapiButton,
  KapiCard,
  KapiCardBody,
  KapiField,
  KapiGrid,
  KapiInput,
  KapiPageHeader,
  KapiSkipLink,
  KapiStack
} from "@kapiuara/ui";
import { Layers } from "lucide-react";
import { DemoPage } from "./DemoPage";
import { DemoCard } from "./DemoCard";

/**
 * Las piezas van en cajas de alto fijo para verse enteras en el catálogo. `contain` hace de la
 * caja el bloque contenedor de lo fijo, así el «Saltar al contenido» aparece dentro de la tarjeta.
 * En una app real el marco ocupa la ventana.
 */
const Caja = ({ children, height }: { children: React.ReactNode; height: number }) => (
  <div
    style={{
      height,
      border: "1px solid var(--kapi-line)",
      borderRadius: "var(--kapi-radius)",
      overflow: "auto",
      contain: "layout paint"
    }}
  >
    {children}
  </div>
);

const Marca = () => (
  <>
    <Layers size={28} strokeWidth={2} aria-hidden="true" />
    <span>Mi producto</span>
  </>
);

const PIE = (
  <>
    <span>© 2026 Mi organización</span>
    <span>Conexión segura</span>
  </>
);

const APPS = ["Trámites", "Calendario", "Documentos"];

export const AuthLayoutDemo = () => (
  <DemoPage
    title="Acceso, portada y pie"
    subtitle="El chrome que comparten todas las apps de la familia: la pantalla de acceso, la portada con banda de marca, el enlace de saltar al contenido, el pie con la versión y la espera con la marca. La banda sale del primario, así que sigue al tema de marca y al modo oscuro sin tocar nada."
  >
    <DemoCard title="Pantalla de acceso">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        KapiAuthLayout: marca y texto en la banda, el formulario centrado en su columna y el pie abajo. En el
        celular la banda pasa arriba, compacta.
      </p>
      <Caja height={520}>
        <KapiAuthLayout
          mainAs="section"
          style={{ minHeight: "100%" }}
          brand={<Marca />}
          aside={<p style={{ margin: 0 }}>Un solo acceso para todas tus aplicaciones.</p>}
          footer={PIE}
        >
          <form aria-labelledby="demo-auth-titulo" onSubmit={(e) => e.preventDefault()}>
            <KapiStack gap={16}>
              <h2 id="demo-auth-titulo" style={{ margin: 0 }}>
                Ingresar
              </h2>
              <KapiField label="Correo">
                <KapiInput type="email" autoComplete="email" />
              </KapiField>
              <KapiField label="Contraseña">
                <KapiInput type="password" autoComplete="current-password" />
              </KapiField>
              <KapiButton type="submit">Continuar</KapiButton>
            </KapiStack>
          </form>
        </KapiAuthLayout>
      </Caja>
    </DemoCard>

    <DemoCard title="Portada con banda, saltar al contenido y pie">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        KapiPageHeader variant=&quot;hero&quot; con maxWidth y overlap: las tarjetas suben sobre el borde de
        la banda. Tabula dentro de la caja para ver KapiSkipLink; el pie es KapiAppFooter.
      </p>
      <Caja height={460}>
        <KapiAppFrame
          before={<KapiSkipLink target="demo-portada-contenido" />}
          header={
            <div style={{ display: "flex", alignItems: "center", height: "100%", paddingInline: 12 }}>
              <strong>Mi producto</strong>
            </div>
          }
          headerHeight={52}
          contentAs="section"
          contentId="demo-portada-contenido"
          contentLabel="Portada"
          style={{ height: "100%" }}
        >
          <KapiPageHeader
            variant="hero"
            maxWidth={720}
            overlap
            title="Hola de nuevo"
            subtitle="Tus aplicaciones, en un solo lugar."
          />
          <div style={{ maxWidth: 720, marginInline: "auto" }}>
            <KapiGrid min={180} gap={12}>
              {APPS.map((app) => (
                <KapiCard key={app}>
                  <KapiCardBody>
                    <strong>{app}</strong>
                  </KapiCardBody>
                </KapiCard>
              ))}
            </KapiGrid>
          </div>
          <KapiAppFooter
            copyright="© 2026 Mi organización"
            links={
              <>
                <a href="#ayuda">Ayuda</a>
                <a href="#privacidad">Privacidad</a>
              </>
            }
            version="v1.4.0 · a1b2c3d"
          />
        </KapiAppFrame>
      </Caja>
    </DemoCard>

    <DemoCard title="Espera con la marca">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        KapiBrandLoader: el logo respira sobre la banda mientras no se sabe qué dibujar (arranque, sesión).
        Con surface=&quot;plain&quot; va sin banda, dentro de una tarjeta.
      </p>
      <KapiGrid min={220} gap={12}>
        <KapiBrandLoader minHeight={200} logo={<Layers size={56} strokeWidth={1.75} />} />
        <KapiCard>
          <KapiBrandLoader surface="plain" minHeight={200} logo={<Layers size={56} strokeWidth={1.75} />} />
        </KapiCard>
      </KapiGrid>
    </DemoCard>
  </DemoPage>
);
