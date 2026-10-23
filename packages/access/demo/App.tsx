import { useCallback, useState } from "react";
import {
  Can,
  PermissionProvider,
  RequirePermission,
  filterNav,
  useAccess,
  useCan,
  type NavItem
} from "../src";

// Toggles disponibles: permisos y un rol.
const PERMS = ["matricula:write", "matricula:read", "reportes:ver", "reportes:*"] as const;
const ROLES = ["admin"] as const;

const NAV: NavItem[] = [
  { key: "inicio", label: "Inicio" },
  {
    key: "academico",
    label: "Académico",
    children: [
      { key: "matricula", label: "Matrícula", perm: "matricula:read" },
      { key: "inscribir", label: "Inscribir alumno", perm: "matricula:write" }
    ]
  },
  {
    key: "reportes",
    label: "Reportes",
    children: [
      { key: "rep-ver", label: "Ver reportes", perm: "reportes:ver" },
      { key: "rep-admin", label: "Reporte administrador", anyOf: ["reportes:admin", "reportes:export"] }
    ]
  },
  { key: "config", label: "Configuración", perm: "admin:config" }
];

function Badge({ on }: { on: boolean }) {
  return <span className={`badge ${on ? "on" : "off"}`}>{on ? "true" : "false"}</span>;
}

function NavTree({ items }: { items: ReadonlyArray<NavItem> }) {
  return (
    <ul className="nav">
      {items.map((i) => (
        <li key={i.key}>
          {i.label}
          {i.children && i.children.length > 0 && <NavTree items={i.children} />}
        </li>
      ))}
    </ul>
  );
}

function Results() {
  const access = useAccess();
  const verReportes = useCan("reportes:ver");
  const nav = filterNav(NAV, access.can);

  return (
    <div className="results">
      <section>
        <h3>1. &lt;Can do="matricula:write"&gt;</h3>
        <Can do="matricula:write" fallback={<p className="muted">Sin permiso para matricular.</p>}>
          <button className="btn">Matricular</button>
        </Can>
      </section>

      <section>
        <h3>2. useCan("reportes:ver")</h3>
        <Badge on={verReportes} />
        <p className="muted">También se enciende con el comodín reportes:*.</p>
      </section>

      <section>
        <h3>3. &lt;RequirePermission role="admin"&gt;</h3>
        <RequirePermission role="admin" fallback={<p className="denied">No tenés acceso</p>}>
          <div className="page">Panel admin (página protegida)</div>
        </RequirePermission>
      </section>

      <section>
        <h3>4. filterNav(NAV, can)</h3>
        <NavTree items={nav} />
      </section>
    </div>
  );
}

export function App() {
  const [perms, setPerms] = useState<ReadonlySet<string>>(new Set(["matricula:read"]));
  const [roles, setRoles] = useState<ReadonlySet<string>>(new Set());

  const toggle = (set: ReadonlySet<string>, v: string): Set<string> => {
    const next = new Set(set);
    if (!next.delete(v)) next.add(v);
    return next;
  };

  const resolve = useCallback(() => ({ permissions: perms, roles }), [perms, roles]);
  // key serializada: al cambiar un toggle se remonta el provider y se vuelve a resolver.
  const serialized = JSON.stringify([[...perms].sort(), [...roles].sort()]);

  return (
    <div className="layout">
      <aside className="panel">
        <h2>Permisos del usuario</h2>
        {PERMS.map((p) => (
          <label key={p}>
            <input type="checkbox" checked={perms.has(p)} onChange={() => setPerms((s) => toggle(s, p))} />
            <code>{p}</code>
          </label>
        ))}
        <h2>Roles</h2>
        {ROLES.map((r) => (
          <label key={r}>
            <input type="checkbox" checked={roles.has(r)} onChange={() => setRoles((s) => toggle(s, r))} />
            <code>{r}</code>
          </label>
        ))}
      </aside>
      <main>
        <h1>@kapiuara/access</h1>
        <PermissionProvider key={serialized} resolve={resolve}>
          <Results />
        </PermissionProvider>
      </main>
    </div>
  );
}
