import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import { isKapiTone, normalizeTone, resolveBadgeLook, resolveTone } from "./tone";
import { badgeClasses, KapiBadge } from "./display/KapiBadge";
import { KapiAvatar } from "./display/KapiAvatar";
import { KapiAvatarGroup } from "./display/KapiAvatarGroup";
import { KapiAlert } from "./feedback/KapiAlert";
import { KapiCountdown } from "./feedback/KapiCountdown";
import { KapiToastContainer } from "./feedback/KapiToastContainer";
import { createToastStore, kapiToast } from "./feedback/toastStore";
import { KapiSegmented } from "./inputs/KapiSegmented";
import { KapiConfirm } from "./overlays/KapiConfirm";
import { KapiDialogHost } from "./overlays/KapiDialogHost";
import { createDialogStore } from "./overlays/dialogStore";

/* Un solo vocabulario de color (`tone` + `KapiTone`). Las props y valores viejos siguen andando
   como alias deprecados: cada bloque prueba la forma nueva y que la vieja dibuja lo mismo. */

describe("tone (lógica de alias)", () => {
  it("isKapiTone reconoce los seis tonos y nada más", () => {
    for (const t of ["neutral", "primary", "success", "info", "warning", "danger"]) {
      expect(isKapiTone(t)).toBe(true);
    }
    expect(isKapiTone("error")).toBe(false);
    expect(isKapiTone("solid")).toBe(false);
    expect(isKapiTone(undefined)).toBe(false);
  });

  it("normalizeTone pasa `error` a `danger` y deja el resto", () => {
    expect(normalizeTone("error")).toBe("danger");
    expect(normalizeTone("info")).toBe("info");
  });

  it("resolveTone: gana la canónica, después la deprecada, después el default", () => {
    expect(resolveTone("success", "warning", "info")).toBe("success");
    expect(resolveTone(undefined, "warning", "info")).toBe("warning");
    expect(resolveTone(undefined, undefined, "info")).toBe("info");
    expect(resolveTone(undefined, "error", "info")).toBe("danger");
    expect(resolveTone("error", undefined, "info")).toBe("danger");
  });

  it("resolveBadgeLook: forma nueva, forma vieja y mezcla", () => {
    expect(resolveBadgeLook("danger", "solid")).toEqual({ tone: "danger", appearance: "solid" });
    expect(resolveBadgeLook("solid", "danger")).toEqual({ tone: "danger", appearance: "solid" });
    expect(resolveBadgeLook(undefined, undefined)).toEqual({ tone: "neutral", appearance: "subtle" });
    expect(resolveBadgeLook("warning", undefined)).toEqual({ tone: "warning", appearance: "subtle" });
    // Solo la vieja: color en `variant`.
    expect(resolveBadgeLook(undefined, "info")).toEqual({ tone: "info", appearance: "subtle" });
    // Solo la vieja: forma en `tone`.
    expect(resolveBadgeLook("solid", undefined)).toEqual({ tone: "neutral", appearance: "solid" });
  });
});

describe("KapiBadge: tone = color, variant = forma", () => {
  it('tone="danger" variant="solid" dibuja lo mismo que el viejo variant="danger" tone="solid"', () => {
    renderKapi(
      <>
        <KapiBadge tone="danger" variant="solid">
          nuevo
        </KapiBadge>
        <KapiBadge variant="danger" tone="solid">
          viejo
        </KapiBadge>
      </>
    );
    const next = screen.getByText("nuevo");
    expect(next).toHaveClass("kapi-badge kapi-badge--danger kapi-badge--solid");
    expect(screen.getByText("viejo").className).toBe(next.className);
  });

  it("la API vieja sigue andando: color en variant", () => {
    renderKapi(<KapiBadge variant="success">ok</KapiBadge>);
    expect(screen.getByText("ok").className).toBe("kapi-badge kapi-badge--success");
  });

  it("badgeClasses acepta las dos formas", () => {
    expect(badgeClasses({ tone: "info", variant: "solid" })).toBe(
      badgeClasses({ variant: "info", tone: "solid" })
    );
  });
});

describe("KapiAlert: tone", () => {
  it("tone y el viejo variant dibujan las mismas clases y el mismo rol", () => {
    renderKapi(
      <>
        <KapiAlert tone="danger" title="nuevo" />
        <KapiAlert variant="danger" title="viejo" />
      </>
    );
    const [next, old] = screen.getAllByRole("alert");
    expect(next).toHaveClass("kapi-alert kapi-alert--danger");
    expect(old?.className).toBe(next?.className);
  });

  it("tone warning es status con su clase", () => {
    renderKapi(<KapiAlert tone="warning">x</KapiAlert>);
    expect(screen.getByRole("status")).toHaveClass("kapi-alert--warning");
  });
});

describe("KapiAvatar / KapiAvatarGroup: tone", () => {
  it("tone y el viejo color dan el mismo rol", () => {
    renderKapi(
      <>
        <KapiAvatar name="Ana" tone="warning" />
        <KapiAvatar name="Beto" color="warning" />
      </>
    );
    expect(screen.getByRole("img", { name: "Ana" })).toHaveClass("kapi-avatar--warning");
    expect(screen.getByRole("img", { name: "Beto" })).toHaveClass("kapi-avatar--warning");
  });

  it("tone auto sigue eligiendo por nombre", () => {
    renderKapi(
      <>
        <KapiAvatar name="Ana" tone="auto" />
        <KapiAvatar name="Ana" />
      </>
    );
    const [explicit, implicit] = screen.getAllByRole("img", { name: "Ana" });
    expect(explicit?.className).toBe(implicit?.className);
  });

  it("el grupo acepta tone y el viejo color por ítem", () => {
    renderKapi(
      <KapiAvatarGroup
        items={[
          { name: "Ana", tone: "info" },
          { name: "Beto", color: "danger" }
        ]}
      />
    );
    expect(screen.getByRole("img", { name: "Ana" })).toHaveClass("kapi-avatar--info");
    expect(screen.getByRole("img", { name: "Beto" })).toHaveClass("kapi-avatar--danger");
  });
});

describe("KapiSegmented: activeTone (antes color) y tone", () => {
  it("activeTone tiñe el activo igual que el viejo color", () => {
    const { container } = renderKapi(
      <>
        <KapiSegmented
          aria-label="nuevo"
          value="a"
          onChange={() => {}}
          items={[{ id: "a", label: "A", activeTone: "danger", tone: "warning" }]}
        />
        <KapiSegmented
          aria-label="viejo"
          value="a"
          onChange={() => {}}
          items={[{ id: "a", label: "A", color: "danger", tone: "warning" }]}
        />
      </>
    );
    const radios = screen.getAllByRole("radio");
    for (const r of radios) {
      expect(r).toHaveAttribute("data-color", "danger");
      expect(r).toHaveAttribute("data-tone", "warning");
    }
    const indicators = container.querySelectorAll(".kapi-seg__indicator");
    expect([...indicators].map((i) => i.getAttribute("data-color"))).toEqual(["danger", "danger"]);
  });
});

describe("KapiConfirm: tone", () => {
  it("tone y el viejo variant dan el mismo ícono y botón", () => {
    renderKapi(
      <>
        <KapiConfirm open tone="danger" title="nuevo" onConfirm={() => {}} onClose={() => {}} />
        <KapiConfirm open variant="danger" title="viejo" onConfirm={() => {}} onClose={() => {}} />
      </>
    );
    const next = screen.getByRole("dialog", { name: "nuevo" });
    const old = screen.getByRole("dialog", { name: "viejo" });
    expect(next.querySelector(".kapi-confirm__icon--danger")).not.toBeNull();
    expect(old.querySelector(".kapi-confirm__icon--danger")).not.toBeNull();
    expect(screen.getAllByRole("button", { name: "Eliminar" })).toHaveLength(2);
  });
});

describe("kapiAlertDialog()/kapiConfirm(): tone y danger", () => {
  it("alert con tone danger y el viejo variant error dibujan el ícono de peligro", () => {
    const store = createDialogStore();
    const { container } = renderKapi(<KapiDialogHost store={store} />);
    act(() => {
      void store.alert({ title: "nuevo", tone: "danger" });
    });
    expect(container.ownerDocument.querySelector(".kapi-confirm__icon--danger")).not.toBeNull();
    act(() => store.closeAll());
    act(() => {
      void store.alert({ title: "viejo", variant: "error" });
    });
    expect(container.ownerDocument.querySelector(".kapi-confirm__icon--danger")).not.toBeNull();
    act(() => store.closeAll());
  });

  it("confirm con tone danger rotula Eliminar, igual que el viejo variant", () => {
    const store = createDialogStore();
    renderKapi(<KapiDialogHost store={store} />);
    act(() => {
      void store.confirm({ title: "nuevo", tone: "danger" });
    });
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
    act(() => store.closeAll());
    act(() => {
      void store.confirm({ title: "viejo", variant: "danger" });
    });
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
    act(() => store.closeAll());
  });
});

describe("toasts: danger canónico, error alias", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    act(() => vi.runAllTimers());
    vi.useRealTimers();
  });

  it("el store guarda tone danger para `error` y para `danger`", () => {
    const s = createToastStore();
    s.push("error", "viejo");
    s.push("danger", "nuevo");
    expect(s.getSnapshot().map((t) => [t.message, t.tone])).toEqual([
      ["nuevo", "danger"],
      ["viejo", "danger"]
    ]);
  });

  it("kapiToast.danger y el viejo kapiToast.error dibujan el mismo ícono", () => {
    renderKapi(<KapiToastContainer />);
    act(() => {
      kapiToast.danger("nuevo");
      kapiToast.error("viejo");
    });
    const icon = (text: string) =>
      screen.getByText(text).closest(".kapi-toast")?.querySelector(".kapi-toast__icon")?.className;
    expect(icon("nuevo")).toBe("kapi-toast__icon kapi-toast__icon--danger");
    expect(icon("viejo")).toBe(icon("nuevo"));
  });
});

describe("KapiCountdown: badgeVariant (antes badgeTone)", () => {
  it("badgeVariant solid y el viejo badgeTone solid dan la misma forma", () => {
    renderKapi(
      <>
        <KapiCountdown to={Date.now() + 3 * 864e5} badgeVariant="solid" data-testid="nuevo" />
        <KapiCountdown to={Date.now() + 3 * 864e5} badgeTone="solid" data-testid="viejo" />
      </>
    );
    expect(screen.getByTestId("nuevo")).toHaveClass("kapi-badge--solid");
    expect(screen.getByTestId("viejo")).toHaveClass("kapi-badge--solid");
  });
});
