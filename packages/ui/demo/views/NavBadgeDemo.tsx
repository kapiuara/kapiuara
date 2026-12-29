import { Bell, FileText, Inbox, Users } from "lucide-react";
import { KapiNavBadge } from "../../src/components/navigation/KapiNavBadge";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";
import "./nav-badge-demo.css";

/** Un ítem de lista cualquiera, para que el badge se vea donde de verdad vive. */
const Item = ({
  icon,
  children,
  badge
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  badge: React.ReactNode;
}) => (
  <div className="nbd-item">
    <span className="nbd-item__icon" aria-hidden="true">
      {icon}
    </span>
    <span className="nbd-item__label">{children}</span>
    {badge}
  </div>
);

/** El ícono de un rail, para el badge de esquina. */
const Tile = ({ icon, badge, label }: { icon: React.ReactNode; badge: React.ReactNode; label: string }) => (
  <div className="nbd-tile">
    <span className="nbd-tile__box" aria-hidden="true">
      {icon}
      {badge}
    </span>
    <span className="nbd-tile__label">{label}</span>
  </div>
);

export const NavBadgeDemo = () => (
  <DemoPage
    title="Badge de navegación"
    subtitle="KapiNavBadge: el contador que se cuelga de un ítem de menú o del ícono de un rail."
  >
    <DemoCard title="Dónde se cuelga">
      <p className="kapi-muted nbd-note">
        <code className="kapi-code">placement</code> no es un detalle estético: cambia a qué se refiere el
        número. <code className="kapi-code">inline</code> va al final de un ítem de lista, donde hay lugar y
        se lee junto a su texto. <code className="kapi-code">corner</code> se monta sobre la esquina del
        ícono, que es lo único que queda cuando el rail está angosto y no hay texto al lado.
      </p>
      <div className="nbd-row">
        <div className="nbd-list" role="presentation">
          <Item icon={<Inbox size={16} />} badge={<KapiNavBadge value={3} />}>
            Bandeja
          </Item>
          <Item icon={<FileText size={16} />} badge={<KapiNavBadge value={12} tone="warning" />}>
            Trámites
          </Item>
          <Item icon={<Users size={16} />} badge={<KapiNavBadge value={2} tone="danger" />}>
            Personas
          </Item>
        </div>
        <div className="nbd-tiles" role="presentation">
          <Tile
            icon={<Bell size={18} />}
            label="Avisos"
            badge={<KapiNavBadge value={5} placement="corner" />}
          />
          <Tile
            icon={<Inbox size={18} />}
            label="Bandeja"
            badge={<KapiNavBadge value={128} placement="corner" tone="danger" />}
          />
        </div>
      </div>
    </DemoCard>

    <DemoCard title="El tope: a partir de cierto número da lo mismo cuántos son">
      <p className="kapi-muted nbd-note">
        Por encima de <code className="kapi-code">max</code> (99 por defecto) el badge escribe <b>N+</b>. No
        es por falta de lugar: pasado cierto punto el número exacto deja de cambiar ninguna decisión —con 247
        avisos sin leer vas a abrir la bandeja igual que con 1.247— y en cambio un número largo rompe la fila.
        El lector de pantalla sí recibe el número completo.
      </p>
      <div className="nbd-list" role="presentation">
        <Item icon={<Bell size={16} />} badge={<KapiNavBadge value={99} />}>
          Noventa y nueve
        </Item>
        <Item icon={<Bell size={16} />} badge={<KapiNavBadge value={100} />}>
          Cien, con el tope por defecto
        </Item>
        <Item icon={<Bell size={16} />} badge={<KapiNavBadge value={1247} max={999} />}>
          Mil doscientos, con <code className="kapi-code">max=999</code>
        </Item>
      </div>
    </DemoCard>

    <DemoCard title="El cero no se dibuja">
      <p className="kapi-muted nbd-note">
        Sin valor, o con 0, no hay badge: un contador en cero es ruido, y peor, enseña a ignorar la zona donde
        después va a aparecer algo que sí importa. <code className="kapi-code">showZero</code> existe para la
        excepción —un tablero donde el 0 es el dato— y hay que pedirlo a propósito.
      </p>
      <div className="nbd-list" role="presentation">
        <Item icon={<Inbox size={16} />} badge={<KapiNavBadge value={0} />}>
          Cero, por defecto: sin badge
        </Item>
        <Item icon={<Inbox size={16} />} badge={<KapiNavBadge value={0} showZero />}>
          Cero con <code className="kapi-code">showZero</code>
        </Item>
        <Item icon={<Inbox size={16} />} badge={<KapiNavBadge />}>
          Sin valor: sin badge
        </Item>
      </div>
    </DemoCard>

    <DemoCard title="El punto, y por qué necesita texto">
      <p className="kapi-muted nbd-note">
        <code className="kapi-code">value=&quot;dot&quot;</code> avisa que hay algo sin decir cuánto, para
        cuando contar no aporta. Pero un punto <b>solo no dice nada a un lector de pantalla</b>: ahí no hay
        número que leer. Por eso lleva <code className="kapi-code">label</code>, y si no se lo das, el
        componente prefiere no anunciar nada antes que anunciar un «1» que no existe.
      </p>
      <div className="nbd-list" role="presentation">
        <Item
          icon={<Bell size={16} />}
          badge={<KapiNavBadge value="dot" label="Tienes novedades sin leer" />}
        >
          Novedades
        </Item>
        <Item
          icon={<FileText size={16} />}
          badge={<KapiNavBadge value="dot" tone="warning" label="Hay trámites por vencer" />}
        >
          Por vencer
        </Item>
      </div>
    </DemoCard>

    <DemoCard title="El color es el rol, no la decoración">
      <p className="kapi-muted nbd-note">
        <code className="kapi-code">tone</code> usa la misma familia que{" "}
        <code className="kapi-code">KapiBadge</code>: <code className="kapi-code">danger</code> para lo
        vencido, <code className="kapi-code">warning</code> para lo que está por vencer,{" "}
        <code className="kapi-code">primary</code> para la cuenta normal. Si todo es rojo, el rojo deja de
        querer decir algo.
      </p>
      <div className="nbd-list" role="presentation">
        <Item icon={<Inbox size={16} />} badge={<KapiNavBadge value={8} tone="primary" />}>
          Sin leer
        </Item>
        <Item icon={<FileText size={16} />} badge={<KapiNavBadge value={3} tone="warning" />}>
          Vencen esta semana
        </Item>
        <Item icon={<FileText size={16} />} badge={<KapiNavBadge value={1} tone="danger" />}>
          Vencidos
        </Item>
        <Item icon={<Users size={16} />} badge={<KapiNavBadge value={24} tone="success" />}>
          Al día
        </Item>
      </div>
    </DemoCard>
  </DemoPage>
);
