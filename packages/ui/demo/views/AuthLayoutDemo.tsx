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
import { Layers, Moon } from "lucide-react";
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

const Acceso = ({ layout }: { layout: "split" | "centered" }) => (
  <KapiAuthLayout
    layout={layout}
    mainAs="section"
    style={{ minHeight: "100%" }}
    brand={<Marca />}
    bandActions={
      <KapiButton
        variant="ghost"
        size="sm"
        iconOnly
        icon={<Moon size={18} aria-hidden="true" />}
        aria-label="Cambiar tema"
        style={{ color: "inherit" }}
      />
    }
    eyebrow="Acceso único"
    headline={
      <>
        Una cuenta para <em>todas tus aplicaciones</em>
      </>
    }
    lead="Ingresa una vez y entra a todo lo que usas."
    formSurface="card"
    footer={PIE}
  >
    <form aria-labelledby={`demo-auth-${layout}`} onSubmit={(e) => e.preventDefault()}>
      <KapiStack gap={16}>
        <h2 id={`demo-auth-${layout}`} style={{ margin: 0 }}>
          {layout === "centered" ? "Iniciar sesión" : "Ingresar"}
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
);

const APPS = ["Trámites", "Calendario", "Documentos"];

export const AuthLayoutDemo = () => (
  <DemoPage
    title="Acceso, portada y pie"
    subtitle="El chrome que comparten todas las apps de la familia: la pantalla de acceso, la portada con banda de marca, el enlace de saltar al contenido, el pie con la versión y la espera con la marca. La banda sale del primario, así que sigue al tema de marca y al modo oscuro sin tocar nada."
  >
    <DemoCard title="Título y bajada en la tarjeta">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        formTitle y formSubtitle encabezan el formulario dentro del main, sin CSS propio. El título es un h1
        por defecto (la pantalla de acceso es la página); acá el marco vive dentro del catálogo, así que va
        con formTitleAs=&quot;h2&quot;.
      </p>
      <Caja height={520}>
        <KapiAuthLayout
          mainAs="section"
          style={{ minHeight: "100%" }}
          brand={<Marca />}
          eyebrow="Acceso único"
          headline={
            <>
              Una cuenta para <em>todas tus aplicaciones</em>
            </>
          }
          formSurface="card"
          formTitle="Ingresar"
          formTitleAs="h2"
          formSubtitle="Usa el correo con el que te registraste."
          footer={PIE}
        >
          <form aria-label="Ingresar con correo" onSubmit={(e) => e.preventDefault()}>
            <KapiStack gap={16}>
              <KapiField label="Correo">
                <KapiInput type="email" autoComplete="email" />
              </KapiField>
              <KapiButton type="submit">Continuar</KapiButton>
            </KapiStack>
          </form>
        </KapiAuthLayout>
      </Caja>
    </DemoCard>

    <DemoCard title="Pantalla de acceso">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        KapiAuthLayout: la banda es el banner (marca, acciones, volanta, titular con acento y bajada), el
        formulario va sobre una tarjeta (formSurface=&quot;card&quot;) en el único main y el pie abajo. En el
        celular la banda pasa arriba, compacta. Colores, radios y rellenos son variables --kapi-authlayout-*.
      </p>
      <Caja height={520}>
        <Acceso layout="split" />
      </Caja>
    </DemoCard>

    <DemoCard title="Pantalla de acceso centrada">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        layout=&quot;centered&quot;: sin banda de color, sobre el fondo normal de la página, con el contenido
        centrado: la marca y las acciones arriba, el texto a un lado y la tarjeta al otro. Mismos landmarks.
      </p>
      <Caja height={520}>
        <Acceso layout="centered" />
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
    <DemoCard title='2.1 · KapiBrandLoader minHeight="card": la espera dentro de una tarjeta'>
      <KapiCard>
        <KapiBrandLoader surface="plain" minHeight="card" logo={<Layers size={40} strokeWidth={1.75} />} />
      </KapiCard>
    </DemoCard>
  </DemoPage>
);
