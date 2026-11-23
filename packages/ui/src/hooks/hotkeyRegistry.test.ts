import { afterEach, describe, expect, it, vi } from "vitest";
import {
  groupHotkeys,
  hotkeyKeys,
  hotkeyRegistry,
  resetHotkeyRegistry,
  type KapiHotkeyInfo
} from "./hotkeyRegistry";

afterEach(() => resetHotkeyRegistry());

describe("hotkeyRegistry", () => {
  it("da de alta, avisa, y la baja saca sólo lo suyo", () => {
    const aviso = vi.fn();
    hotkeyRegistry.subscribe(aviso);

    const bajaA = hotkeyRegistry.register({ combo: "mod+k", description: "Buscar" });
    hotkeyRegistry.register({ combo: "?", description: "Ayuda" });
    expect(hotkeyRegistry.getSnapshot()).toHaveLength(2);
    expect(aviso).toHaveBeenCalledTimes(2);

    bajaA();
    expect(hotkeyRegistry.getSnapshot().map((e) => e.combo)).toEqual(["?"]);
  });

  it("la MISMA referencia mientras nada cambia", () => {
    // `useSyncExternalStore` compara por referencia: devolver un array nuevo en cada lectura
    // haría un bucle de renders. Esto es lo que lo impide, y por eso se prueba.
    const a = hotkeyRegistry.getSnapshot();
    expect(hotkeyRegistry.getSnapshot()).toBe(a);
    hotkeyRegistry.register({ combo: "mod+s", description: "Guardar" });
    expect(hotkeyRegistry.getSnapshot()).not.toBe(a);
  });

  it("una baja dos veces no saca de más", () => {
    const baja = hotkeyRegistry.register({ combo: "mod+k", description: "Buscar" });
    hotkeyRegistry.register({ combo: "mod+k", description: "Otra cosa" });
    baja();
    baja();
    expect(hotkeyRegistry.getSnapshot()).toHaveLength(1);
    expect(hotkeyRegistry.getSnapshot()[0]?.description).toBe("Otra cosa");
  });

  it("dos atajos con la misma combinación conviven", () => {
    hotkeyRegistry.register({ combo: "mod+k", description: "Buscar" });
    hotkeyRegistry.register({ combo: "mod+k", description: "Paleta" });
    // Esconder uno sería mentir sobre qué hace la tecla; la ayuda muestra los dos.
    expect(hotkeyRegistry.getSnapshot()).toHaveLength(2);
  });

  it("deja de avisar después de la baja de la suscripción", () => {
    const aviso = vi.fn();
    const baja = hotkeyRegistry.subscribe(aviso);
    baja();
    hotkeyRegistry.register({ combo: "a", description: "A" });
    expect(aviso).not.toHaveBeenCalled();
  });
});

describe("groupHotkeys", () => {
  const lista: KapiHotkeyInfo[] = [
    { combo: "mod+k", description: "Buscar", group: "Navegación" },
    { combo: "?", description: "Ayuda" },
    { combo: "g i", description: "Ir a inicio", group: "Navegación" },
    { combo: "mod+s", description: "Guardar", group: "Edición" }
  ];

  it("agrupa respetando el orden de aparición de los grupos y el de alta adentro", () => {
    expect(groupHotkeys(lista, "General")).toEqual([
      {
        group: "Navegación",
        items: [
          { combo: "mod+k", description: "Buscar", group: "Navegación" },
          { combo: "g i", description: "Ir a inicio", group: "Navegación" }
        ]
      },
      { group: "General", items: [{ combo: "?", description: "Ayuda" }] },
      { group: "Edición", items: [{ combo: "mod+s", description: "Guardar", group: "Edición" }] }
    ]);
  });

  it("una lista vacía da ningún grupo, no un grupo vacío", () => {
    expect(groupHotkeys([], "General")).toEqual([]);
  });
});

describe("hotkeyKeys", () => {
  it("`mod` se escribe distinto según la plataforma, que es el motivo de la función", () => {
    expect(hotkeyKeys("mod+k", true)).toEqual(["⌘", "K"]);
    expect(hotkeyKeys("mod+k", false)).toEqual(["Ctrl", "K"]);
  });

  it("traduce los modificadores y las teclas con nombre", () => {
    expect(hotkeyKeys("ctrl+shift+p", true)).toEqual(["Ctrl", "⇧", "P"]);
    expect(hotkeyKeys("alt+arrowup", false)).toEqual(["Alt", "↑"]);
    expect(hotkeyKeys("escape", false)).toEqual(["Esc"]);
    expect(hotkeyKeys("enter", false)).toEqual(["Enter"]);
  });

  it("una tecla suelta se escribe en mayúscula", () => {
    expect(hotkeyKeys("/", false)).toEqual(["/"]);
    expect(hotkeyKeys("k", false)).toEqual(["K"]);
  });

  it("aguanta espacios y un `+` suelto de más sin inventar teclas", () => {
    expect(hotkeyKeys(" mod + k ", false)).toEqual(["Ctrl", "K"]);
    expect(hotkeyKeys("mod+", false)).toEqual(["Ctrl"]);
  });

  it("dibuja la tecla `+` literal, que es la que `parseHotkey` ata con `mod++`", () => {
    // Antes esto daba ["Ctrl"]: la ayuda nombraba la tecla EQUIVOCADA para un atajo que la
    // librería sí sabe atar. El combo y su dibujo ahora parten el string con la misma función.
    expect(hotkeyKeys("mod++", false)).toEqual(["Ctrl", "+"]);
    expect(hotkeyKeys("mod++", true)).toEqual(["⌘", "+"]);
  });
});
