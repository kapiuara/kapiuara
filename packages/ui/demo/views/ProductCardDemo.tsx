import { useState } from "react";
import { BookOpen, CalendarDays, Home, LayoutGrid, MessageSquare, Star, User, Wallet } from "lucide-react";
import {
  KapiBadge,
  KapiBottomNav,
  KapiButton,
  KapiCard,
  KapiCardAction,
  KapiGrid,
  KapiIconButton,
  KapiProductCard,
  KapiProductCardSkeleton,
  type KapiBottomNavItem
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

/** Un logo genérico (marca de ejemplo) como data URI: sin red y determinista para las capturas. */
const LOGO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 48"><rect x="0" y="8" width="32" height="32" rx="9" fill="#5b3fd1"/><text x="44" y="33" font-family="sans-serif" font-size="22" font-weight="700" fill="#2b2140">Agenda</text></svg>'
)}`;

/** Una «foto» de ejemplo (degradé) para `mediaFit="cover"`: llena el área de borde a borde. */
const FOTO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b3fd1"/><stop offset="1" stop-color="#1f9d8a"/></linearGradient></defs><rect width="320" height="180" fill="url(#g)"/><circle cx="250" cy="50" r="28" fill="#ffffff" opacity="0.5"/></svg>'
)}`;

/** Un símbolo (isotipo) de ejemplo para `symbol`: la imagen va dentro del recuadro de color. */
const SIMBOLO = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#ffffff" stroke-width="5"/><circle cx="24" cy="24" r="4" fill="#ffffff"/></svg>'
)}`;

type Product = {
  id: string;
  name: string;
  description: string;
  meta?: string;
  logo?: string;
  icon?: React.ReactNode;
  tone?: "primary" | "info" | "success" | "warning";
  badge?: string;
  unavailable?: boolean;
};

const PRODUCTS: Product[] = [
  {
    id: "agenda",
    name: "Agenda",
    description: "Turnos, salas y recordatorios del equipo.",
    meta: "v3.2",
    logo: LOGO
  },
  {
    id: "biblioteca",
    name: "Biblioteca",
    description: "Préstamos, reservas y catálogo en línea.",
    icon: <BookOpen size={28} />,
    tone: "info",
    badge: "Nueva"
  },
  {
    id: "pagos",
    name: "Pagos",
    description: "Facturas, cuotas y comprobantes descargables.",
    icon: <Wallet size={28} />,
    tone: "success",
    meta: "v1.8"
  },
  {
    id: "mensajes",
    name: "Mensajes",
    description: "Conversaciones con las áreas de atención.",
    tone: "warning",
    unavailable: true
  }
];

const NAV: KapiBottomNavItem<"inicio" | "apps" | "agenda" | "mensajes" | "perfil">[] = [
  { id: "inicio", label: "Inicio", icon: <Home size={20} /> },
  { id: "apps", label: "Apps", icon: <LayoutGrid size={20} /> },
  { id: "agenda", label: "Agenda", icon: <CalendarDays size={20} /> },
  {
    id: "mensajes",
    label: "Mensajes",
    icon: <MessageSquare size={20} />,
    badge: 3,
    badgeLabel: "3 sin leer"
  },
  { id: "perfil", label: "Perfil", icon: <User size={20} /> }
];

const ProductGrid = () => {
  const [favs, setFavs] = useState<ReadonlySet<string>>(() => new Set(["biblioteca"]));
  const [opened, setOpened] = useState<string | null>(null);
  const toggle = (id: string) =>
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return (
    <>
      <KapiGrid min={220} gap={16}>
        {PRODUCTS.map((p) => {
          const fav = favs.has(p.id);
          return (
            <KapiProductCard
              key={p.id}
              name={p.name}
              description={p.description}
              meta={p.meta}
              logo={p.logo}
              icon={p.icon}
              tone={p.tone}
              unavailable={p.unavailable}
              onClick={() => setOpened(p.name)}
              badges={p.badge ? <KapiBadge tone="info">{p.badge}</KapiBadge> : undefined}
              actions={
                <KapiButton
                  variant="ghost"
                  tone={fav ? "warning" : "neutral"}
                  size="sm"
                  iconOnly
                  icon={<Star size={18} fill={fav ? "currentColor" : "none"} aria-hidden="true" />}
                  aria-label={`Favorita: ${p.name}`}
                  aria-pressed={fav}
                  onClick={() => toggle(p.id)}
                />
              }
            />
          );
        })}
      </KapiGrid>
      <p className="kapi-muted" aria-live="polite">
        {opened ? `Abriste ${opened}.` : "Elige una app: toda la tarjeta responde, la estrella también."}
      </p>
    </>
  );
};

const PhoneBottomNav = () => {
  const [active, setActive] = useState<(typeof NAV)[number]["id"]>("apps");
  return (
    <div
      style={{
        maxWidth: 390,
        height: 420,
        overflow: "auto",
        border: "1px solid var(--kapi-line)",
        borderRadius: "var(--kapi-radius-xl)",
        background: "var(--kapi-bg)"
      }}
    >
      <div style={{ padding: "var(--kapi-space-8)" }}>
        <h3 className="kapi-subtitle">{NAV.find((n) => n.id === active)?.label}</h3>
        {Array.from({ length: 8 }, (_, i) => (
          <p key={i} className="kapi-muted">
            Contenido de ejemplo, renglón {i + 1}. El último renglón no queda tapado por la barra.
          </p>
        ))}
      </div>
      <KapiBottomNav
        items={NAV}
        activeId={active}
        onSelect={setActive}
        position="sticky"
        hideFrom={false}
        aria-label="Navegación del ejemplo"
      />
    </div>
  );
};

export const ProductCardDemo = () => (
  <DemoPage
    title="Tarjeta de producto y navegación inferior"
    subtitle="KapiProductCard, KapiCardAction (área de clic estirada) y KapiBottomNav para el celular."
  >
    <DemoCard title="KapiProductCardSkeleton · mientras cargan las apps">
      <KapiGrid min={220}>
        <KapiProductCardSkeleton />
        <KapiProductCardSkeleton />
      </KapiGrid>
    </DemoCard>
    <DemoCard title="Sólo el logo (logoOnly)">
      <KapiGrid min={220} gap="lg">
        <KapiProductCard
          name="Agenda"
          logo={LOGO}
          href="#/estructura/producto"
          logoOnly
          actions={
            <KapiIconButton
              aria-label="Documentación de Agenda"
              icon={<BookOpen size={16} />}
              variant="ghost"
            />
          }
        />
      </KapiGrid>
    </DemoCard>
    <DemoCard title="Grilla de productos">
      <ProductGrid />
    </DemoCard>
    <DemoCard title="Medios: imagen a sangre, símbolo y fondo propio">
      <p className="kapi-muted" style={{ marginTop: 0 }}>
        mediaFit=&quot;cover&quot; llena el área con la imagen; symbol pone una imagen dentro del recuadro en
        lugar del ícono. El fondo del área se cambia con --kapi-productcard-media-bg, sin pisar selectores.
      </p>
      <KapiGrid min={220} gap={16}>
        <KapiProductCard
          name="Galería"
          description="Fotos de eventos y actividades."
          logo={FOTO}
          mediaFit="cover"
          href="#/estructura/producto"
        />
        <KapiProductCard
          name="Radar"
          description="Seguimiento de solicitudes en curso."
          meta="v2.0"
          symbol={SIMBOLO}
          tone="info"
          href="#/estructura/producto"
        />
        <KapiProductCard
          name="Agenda"
          description="El mismo logo sobre un panel de marca."
          logo={LOGO}
          href="#/estructura/producto"
          style={{ ["--kapi-productcard-media-bg" as string]: "var(--kapi-primary-bg)" }}
        />
      </KapiGrid>
    </DemoCard>
    <DemoCard title="Card con acción estirada">
      <KapiCard
        title={<KapiCardAction href="#/estructura/producto">Expediente 412</KapiCardAction>}
        actions={<KapiBadge tone="warning">Pendiente</KapiBadge>}
        footer={
          <KapiButton size="sm" variant="outline">
            Descargar
          </KapiButton>
        }
      >
        Toda la tarjeta abre el expediente; el botón del pie sigue siendo un botón.
      </KapiCard>
    </DemoCard>
    <DemoCard title="Navegación inferior (celular)">
      <PhoneBottomNav />
    </DemoCard>
  </DemoPage>
);
