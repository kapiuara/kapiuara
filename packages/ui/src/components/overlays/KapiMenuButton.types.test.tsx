import { describe, expect, it } from "vitest";
import { KapiMenuButton } from "./KapiMenuButton";

// Test de tipos: lo verifica `tsc --noEmit` (pnpm typecheck). Los `@ts-expect-error` fallan
// la compilación si el error que esperan deja de existir. Los elementos no se montan.

describe("KapiMenuButton: solo ícono exige aria-label", () => {
  it("con label, aria-label es opcional; sin label, es obligatorio", () => {
    const withLabel = <KapiMenuButton label="Acciones" items={[]} />;
    const iconOnly = <KapiMenuButton icon="⚙" aria-label="Opciones" items={[]} />;
    // @ts-expect-error -- sin `label` ni `aria-label` el botón quedaría sin nombre accesible
    const unnamed = <KapiMenuButton icon="⚙" items={[]} />;
    expect([withLabel, iconOnly, unnamed]).toHaveLength(3);
  });
});
