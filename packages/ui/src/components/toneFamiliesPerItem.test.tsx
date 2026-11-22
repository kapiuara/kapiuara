/* Familias de tono en los componentes cuyo tono es POR ÍTEM. Son los que no podían tenerlas: su
 * color no sale de una prop del componente sino de cada elemento de una lista, y `useToneLook` es
 * un hook, así que no se puede llamar dentro de un `map`. Lo que se prueba acá es que el resolver
 * (`useToneLookResolver`) los cubre con las MISMAS reglas: la familia registrada pinta, la que no
 * está registrada cae al default del componente y avisa, y los tonos propios no se tocan. */
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import { defineToneFamilies } from "../hooks/toneFamilyLogic";
import { KapiAvatar } from "./display/KapiAvatar";
import { KapiAvatarGroup } from "./display/KapiAvatarGroup";
import { KapiRoot } from "./layout/KapiRoot";
import { KapiSegmented } from "./inputs/KapiSegmented";
import { KapiTimeline } from "./display/KapiTimeline";

// `ucuBlue` y `ember` se declaran en `tone.types.test.tsx` (la ampliación de `KapiCustomTones`).
const families = defineToneFamilies({
  ucuBlue: { light: { color: "#1f4e9c" }, dark: { color: "#8fb4f5" } },
  ember: { color: "#a8431c" }
});

const slots = (el: HTMLElement) => ({
  color: el.style.getPropertyValue("--kapi-tone"),
  bg: el.style.getPropertyValue("--kapi-tone-bg"),
  fg: el.style.getPropertyValue("--kapi-tone-fg"),
  border: el.style.getPropertyValue("--kapi-tone-border")
});

let warn: MockInstance<typeof console.warn>;
beforeEach(() => {
  localStorage.clear();
  warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => warn.mockRestore());

describe("KapiTimeline: un tono por ítem", () => {
  it("cada punto toma su familia, y los tonos propios siguen yendo por su clase", async () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiTimeline
          items={[
            { text: "Ingresó", tone: "ucuBlue" },
            { text: "En curso", tone: "ember" },
            { text: "Archivado", tone: "muted" },
            { text: "Sin tono" }
          ]}
        />
      </KapiRoot>
    );
    const dots = [...container.querySelectorAll<HTMLElement>(".kapi-tl-dot")];
    expect(dots).toHaveLength(4);
    expect(dots[0]?.className).toContain("kapi-timeline__dot--family");
    expect(slots(dots[0] as HTMLElement)).toEqual({
      color: "var(--kapi-family-ucuBlue)",
      bg: "var(--kapi-family-ucuBlue-bg)",
      fg: "var(--kapi-family-ucuBlue-fg)",
      border: "var(--kapi-family-ucuBlue-border)"
    });
    // Dos familias distintas en la misma lista: cada punto lleva las SUYAS, no las del primero.
    expect(slots(dots[1] as HTMLElement).color).toBe("var(--kapi-family-ember)");
    expect(dots[2]?.className).toContain("kapi-timeline__dot--muted");
    expect(dots[2]?.getAttribute("style")).toBeNull();
    expect(dots[3]?.className).toContain("kapi-timeline__dot--primary");
    expect(warn).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("`muted` NO se confunde con una familia sin registrar", () => {
    // Es el tono propio de la línea de tiempo y no está en los nombres reservados: sin el filtro
    // del componente, el resolver lo tomaría por una familia y lo tiraría al default avisando.
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiTimeline items={[{ text: "Viejo", tone: "muted" }]} />
      </KapiRoot>
    );
    expect(container.querySelector(".kapi-tl-dot")?.className).toContain("__dot--muted");
    expect(warn).not.toHaveBeenCalled();
  });

  it("un ítem con una familia sin registrar cae al primario y avisa una sola vez", () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiTimeline
          items={[
            { text: "A", tone: "ucuBlu" as never },
            { text: "B", tone: "ucuBlu" as never }
          ]}
        />
      </KapiRoot>
    );
    const dots = [...container.querySelectorAll<HTMLElement>(".kapi-tl-dot")];
    expect(dots[0]?.className).toContain("kapi-timeline__dot--primary");
    expect(dots[0]?.getAttribute("style")).toBeNull();
    // Dos ítems con el mismo typo: UN aviso, no uno por punto.
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("KapiTimeline");
    expect(String(warn.mock.calls[0]?.[0])).toContain('tone="ucuBlu"');
  });
});

describe("KapiAvatar y KapiAvatarGroup: un tono por persona", () => {
  it("el avatar toma la familia, y `auto` sigue sacando el color del nombre", async () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiAvatar name="Ana Pérez" tone="ucuBlue" />
        <KapiAvatar name="Ana Pérez" />
      </KapiRoot>
    );
    const [conFamilia, auto] = [...container.querySelectorAll<HTMLElement>(".kapi-avatar")];
    expect(conFamilia?.className).toContain("kapi-avatar--family");
    expect(slots(conFamilia as HTMLElement).bg).toBe("var(--kapi-family-ucuBlue-bg)");
    // `auto` es un nombre reservado: nunca se lee como familia, así que no hay aviso.
    expect(auto?.className).not.toContain("family");
    expect(auto?.getAttribute("style")).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el grupo pasa la familia de cada persona, y el `+N` queda neutral", () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiAvatarGroup
          max={2}
          items={[
            { name: "Ana Pérez", tone: "ucuBlue" },
            { name: "Beto Díaz", tone: "ember" },
            { name: "Caro Ruiz" },
            { name: "Dani Mota" }
          ]}
        />
      </KapiRoot>
    );
    const avatares = [...container.querySelectorAll<HTMLElement>(".kapi-avatar")];
    expect(slots(avatares[0] as HTMLElement).color).toBe("var(--kapi-family-ucuBlue)");
    expect(slots(avatares[1] as HTMLElement).color).toBe("var(--kapi-family-ember)");
    // El «+N» no es una persona: no tiene familia, va neutral.
    const mas = container.querySelector<HTMLElement>(".kapi-avatargroup__more") as HTMLElement;
    expect(mas.className).toContain("kapi-avatar--neutral");
    expect(mas.style.getPropertyValue("--kapi-tone")).toBe("");
    expect(warn).not.toHaveBeenCalled();
  });

  it("una familia SIN registrar cae al color por nombre, no a un avatar transparente", () => {
    // Es la promesa del fallback, y no estaba probada: el resolver devuelve `undefined` y el
    // avatar tiene que volver a `auto`, que es su default. Con la misma persona, el color tiene
    // que ser el MISMO que sin tono, porque los dos salen del nombre.
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiAvatar name="Ana Pérez" tone={"ucuBlu" as never} />
        <KapiAvatar name="Ana Pérez" />
      </KapiRoot>
    );
    const [conTypo, sinTono] = [...container.querySelectorAll<HTMLElement>(".kapi-avatar")];
    expect(conTypo?.className).not.toContain("kapi-avatar--family");
    expect(conTypo?.className).toBe(sinTono?.className);
    expect(conTypo?.getAttribute("style")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("KapiAvatar");
  });

  it("el tamaño en px del avatar convive con los slots de la familia", () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiAvatar name="Ana" tone="ucuBlue" size={64} />
      </KapiRoot>
    );
    const avatar = container.querySelector<HTMLElement>(".kapi-avatar") as HTMLElement;
    expect(avatar.style.width).toBe("64px");
    expect(slots(avatar).color).toBe("var(--kapi-family-ucuBlue)");
  });
});

describe("KapiSegmented: un tono por opción", () => {
  it("`tone` tiñe siempre y `activeTone` gana cuando la opción está elegida", async () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiSegmented
          aria-label="Estado"
          value="b"
          onChange={() => undefined}
          items={[
            { id: "a", label: "Demorados", tone: "ucuBlue", count: 41 },
            { id: "b", label: "Activos", activeTone: "ember" },
            { id: "c", label: "Todos" }
          ]}
        />
      </KapiRoot>
    );
    const [a, b, c] = [...container.querySelectorAll<HTMLElement>(".kapi-seg__btn")];
    // Sin elegir: el `tone` permanente, por `data-tone`, con sus slots.
    expect(a?.getAttribute("data-tone")).toBe("family");
    expect(a?.getAttribute("data-color")).toBeNull();
    expect(slots(a as HTMLElement).color).toBe("var(--kapi-family-ucuBlue)");
    // Elegida: el `activeTone`, por `data-color`.
    expect(b?.getAttribute("data-color")).toBe("family");
    expect(slots(b as HTMLElement).color).toBe("var(--kapi-family-ember)");
    expect(c?.getAttribute("data-tone")).toBeNull();
    expect(c?.getAttribute("style")).toBeNull();
    // El indicador es hermano de los botones: necesita los slots del activo en su propio `style`.
    const indicador = container.querySelector<HTMLElement>(".kapi-seg__indicator") as HTMLElement;
    expect(indicador.getAttribute("data-color")).toBe("family");
    expect(slots(indicador).bg).toBe("var(--kapi-family-ember-bg)");
    expect(warn).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con las dos familias en el mismo ítem, manda la que se ve", () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiSegmented
          aria-label="Estado"
          value="a"
          onChange={() => undefined}
          items={[{ id: "a", label: "Uno", tone: "ucuBlue", activeTone: "ember" }]}
        />
      </KapiRoot>
    );
    // Las dos escribirían los MISMOS slots locales; elegida, gana `activeTone`.
    const btn = container.querySelector<HTMLElement>(".kapi-seg__btn") as HTMLElement;
    expect(slots(btn).color).toBe("var(--kapi-family-ember)");
  });

  it("los tonos de la librería siguen yendo por su nombre en `data-*`", () => {
    const { container } = renderKapi(
      <KapiRoot toneFamilies={families}>
        <KapiSegmented
          aria-label="Estado"
          value="a"
          onChange={() => undefined}
          items={[{ id: "a", label: "Uno", tone: "danger", activeTone: "warning" }]}
        />
      </KapiRoot>
    );
    const btn = container.querySelector<HTMLElement>(".kapi-seg__btn") as HTMLElement;
    expect(btn.getAttribute("data-tone")).toBe("danger");
    expect(btn.getAttribute("data-color")).toBe("warning");
    expect(btn.getAttribute("style")).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
});
