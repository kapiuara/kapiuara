import { describe, expectTypeOf, it } from "vitest";
import { KapiBottomNav } from "./KapiBottomNav";

const items = [
  { id: "inicio", label: "Inicio", icon: null },
  { id: "apps", label: "Apps", icon: null }
] as const;

describe("KapiBottomNav: ids inferidos de los ítems", () => {
  it("`onSelect` recibe la unión de ids y `activeId` no amplía la inferencia", () => {
    <KapiBottomNav
      items={items}
      activeId="apps"
      onSelect={(id) => expectTypeOf(id).toEqualTypeOf<"inicio" | "apps">()}
    />;
    // @ts-expect-error un id que no está en los ítems
    <KapiBottomNav items={items} activeId="perfil" />;
  });
});
