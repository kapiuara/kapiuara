import { X } from "lucide-react";
import { KapiuaraButton } from "../../src/components/inputs/KapiuaraButton";
import { useRecent } from "../../src/hooks/useRecent";
import { DemoPage } from "./DemoPage";

const ENTITIES = [
  { id: "tr-101", label: "Trámite 101 · Equivalencias" },
  { id: "tr-102", label: "Trámite 102 · Pase de carrera" },
  { id: "pe-201", label: "Persona 201 · Ana Pérez" },
  { id: "pe-202", label: "Persona 202 · Bruno Díaz" }
];

/** Permiso de juguete: los ids que empiezan con "x-" están prohibidos. */
const can = (id: string) => !id.startsWith("x-");

export const RecentDemo = () => {
  const { recents, push, remove, clear } = useRecent("kapiuara-demo:recents", { max: 6 });
  const visible = recents.filter((r) => can(r.id));
  const hidden = recents.length - visible.length;

  const open = (id: string, label: string) => {
    // La app SIEMPRE re-chequea permisos al abrir.
    if (!can(id)) return;
    push({ id, label });
  };

  return (
    <DemoPage
      title="Recientes"
      subtitle="Comodidad de UX persistida en localStorage. No es un mecanismo de autorización."
    >
      <div className="kapiuara-card" style={{ padding: 16, display: "grid", gap: 12 }}>
        <strong>Entidades</strong>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {ENTITIES.map((e) => (
            <KapiuaraButton key={e.id} onClick={() => open(e.id, e.label)}>
              Abrir {e.label}
            </KapiuaraButton>
          ))}
          <KapiuaraButton
            variant="tonal-warning"
            onClick={() => push({ id: `x-${Date.now()}`, label: "Entidad prohibida (manipulada)" })}
          >
            Simular id manipulado
          </KapiuaraButton>
        </div>
      </div>

      <div className="kapiuara-card" style={{ padding: 16, display: "grid", gap: 12, maxWidth: 520 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Recientes</strong>
          <KapiuaraButton size="sm" variant="ghost" onClick={clear} disabled={recents.length === 0}>
            Limpiar
          </KapiuaraButton>
        </div>
        {visible.length === 0 ? (
          <span>Todavía no abriste nada.</span>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
            {visible.map((r) => (
              <li key={r.id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <KapiuaraButton
                  variant="ghost"
                  style={{ flex: 1, justifyContent: "flex-start" }}
                  onClick={() => open(r.id, r.label)}
                >
                  {r.label}
                </KapiuaraButton>
                <KapiuaraButton
                  size="sm"
                  variant="ghost"
                  iconOnly
                  aria-label={`Quitar ${r.label}`}
                  icon={<X size={14} />}
                  onClick={() => remove(r.id)}
                />
              </li>
            ))}
          </ul>
        )}
        <span style={{ fontSize: 13 }}>
          Guardados: {recents.length} · visibles: {visible.length}
          {hidden > 0 && ` · ${hidden} oculto(s) por falta de permiso (guardado pero filtrado)`}
        </span>
      </div>

      <div className="kapiuara-card" style={{ padding: 16, maxWidth: 520 }}>
        <strong>Importante</strong>
        <p style={{ margin: "8px 0 0" }}>
          El id guardado es sólo un puntero. La app SIEMPRE re-chequea permisos al abrir (servidor o
          @kapiuara/access). Manosear el localStorage no da acceso, igual que tipear la URL a mano.
        </p>
      </div>
    </DemoPage>
  );
};

export default RecentDemo;
