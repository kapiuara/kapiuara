import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../test/renderKapi";
import { isKapiTone } from "./tone";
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

/* Un solo vocabulario de color (`tone` + `KapiTone`). Los alias viejos se quitaron en 0.26.0. */

describe("tone (lógica)", () => {
  it("isKapiTone reconoce los seis tonos y nada más", () => {
    for (const t of ["neutral", "primary", "success", "info", "warning", "danger"]) {
      expect(isKapiTone(t)).toBe(true);
    }
    expect(isKapiTone("error")).toBe(false);
    expect(isKapiTone("solid")).toBe(false);
    expect(isKapiTone(undefined)).toBe(false);
  });
});

describe("KapiBadge: tone = color, variant = forma", () => {
  it('tone="danger" variant="solid" dibuja el color y la forma', () => {
    renderKapi(
      <KapiBadge tone="danger" variant="solid">
        nuevo
      </KapiBadge>
    );
    expect(screen.getByText("nuevo")).toHaveClass(
      "kapi-badge kapi-badge--danger kapi-badge--solid kapi-badge--md"
    );
  });

  it("sin forma es subtle y sin color es neutral", () => {
    renderKapi(<KapiBadge tone="success">ok</KapiBadge>);
    expect(screen.getByText("ok").className).toBe("kapi-badge kapi-badge--success kapi-badge--md");
    expect(badgeClasses({})).toBe("kapi-badge kapi-badge--neutral kapi-badge--md");
  });
});

describe("KapiAlert: tone", () => {
  it("tone danger dibuja su clase y el rol alert", () => {
    renderKapi(<KapiAlert tone="danger" title="nuevo" />);
    expect(screen.getByRole("alert")).toHaveClass("kapi-alert kapi-alert--danger");
  });

  it("tone warning es status con su clase", () => {
    renderKapi(<KapiAlert tone="warning">x</KapiAlert>);
    expect(screen.getByRole("status")).toHaveClass("kapi-alert--warning");
  });
});

describe("KapiAvatar / KapiAvatarGroup: tone", () => {
  it("tone da el rol", () => {
    renderKapi(<KapiAvatar name="Ana" tone="warning" />);
    expect(screen.getByRole("img", { name: "Ana" })).toHaveClass("kapi-avatar--warning");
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

  it("el grupo acepta tone por ítem", () => {
    renderKapi(
      <KapiAvatarGroup
        items={[
          { name: "Ana", tone: "info" },
          { name: "Beto", tone: "danger" }
        ]}
      />
    );
    expect(screen.getByRole("img", { name: "Ana" })).toHaveClass("kapi-avatar--info");
    expect(screen.getByRole("img", { name: "Beto" })).toHaveClass("kapi-avatar--danger");
  });
});

describe("KapiSegmented: activeTone y tone", () => {
  it("activeTone tiñe el activo", () => {
    const { container } = renderKapi(
      <KapiSegmented
        aria-label="nuevo"
        value="a"
        onChange={() => {}}
        items={[{ id: "a", label: "A", activeTone: "danger", tone: "warning" }]}
      />
    );
    const radio = screen.getByRole("radio");
    expect(radio).toHaveAttribute("data-color", "danger");
    expect(radio).toHaveAttribute("data-tone", "warning");
    const indicators = container.querySelectorAll(".kapi-seg__indicator");
    expect([...indicators].map((i) => i.getAttribute("data-color"))).toEqual(["danger"]);
  });
});

describe("KapiConfirm: tone", () => {
  it("tone danger da el ícono y el botón", () => {
    renderKapi(<KapiConfirm open tone="danger" title="nuevo" onConfirm={() => {}} onClose={() => {}} />);
    const next = screen.getByRole("dialog", { name: "nuevo" });
    expect(next.querySelector(".kapi-confirm__icon--danger")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
  });
});

describe("kapiAlertDialog()/kapiConfirm(): tone y danger", () => {
  it("alert con tone danger dibuja el ícono de peligro", () => {
    const store = createDialogStore();
    const { container } = renderKapi(<KapiDialogHost store={store} />);
    act(() => {
      void store.alert({ title: "nuevo", tone: "danger" });
    });
    expect(container.ownerDocument.querySelector(".kapi-confirm__icon--danger")).not.toBeNull();
    act(() => store.closeAll());
  });

  it("confirm con tone danger rotula Eliminar", () => {
    const store = createDialogStore();
    renderKapi(<KapiDialogHost store={store} />);
    act(() => {
      void store.confirm({ title: "nuevo", tone: "danger" });
    });
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
    act(() => store.closeAll());
  });
});

describe("toasts: danger", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    act(() => vi.runAllTimers());
    vi.useRealTimers();
  });

  it("el store guarda tone danger", () => {
    const s = createToastStore();
    s.push("danger", "nuevo");
    expect(s.getSnapshot().map((t) => [t.message, t.tone])).toEqual([["nuevo", "danger"]]);
  });

  it("kapiToast.danger dibuja el ícono de peligro", () => {
    renderKapi(<KapiToastContainer />);
    act(() => {
      kapiToast.danger("nuevo");
    });
    const icon = screen
      .getByText("nuevo")
      .closest(".kapi-toast")
      ?.querySelector(".kapi-toast__icon")?.className;
    expect(icon).toBe("kapi-toast__icon kapi-toast__icon--danger");
  });
});

describe("KapiCountdown: badgeVariant", () => {
  it("badgeVariant solid da la forma sólida", () => {
    renderKapi(<KapiCountdown to={Date.now() + 3 * 864e5} badgeVariant="solid" data-testid="nuevo" />);
    expect(screen.getByTestId("nuevo")).toHaveClass("kapi-badge--solid");
  });
});
