import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderKapi } from "../../../src/test/renderKapi";
import { axe } from "../../../src/test/axe";
import { PortalPanel } from "./PortalPanel";
import { bucketCount } from "../mock/portal";

const ctx = { go: () => {}, demoChrome: null };
const mount = () => renderKapi(<PortalPanel ctx={ctx} />);

describe("Portal · panel (demo, DOM)", () => {
  it("dibuja los ítems con su aviso accesible y marca el activo", () => {
    mount();
    // "Mi trabajo" y no "Panel contextual": el landmark se llama como su título, que es lo
    // que se lee en pantalla. Antes caía en una constante y quien usaba lector oía otra cosa.
    const panel = screen.getByRole("complementary", { name: "Mi trabajo" });
    const toca = within(panel).getByRole("button", { name: /Te toca a ti/ });
    expect(toca).toHaveAttribute("aria-current", "page");
    expect(toca).toHaveTextContent(`${bucketCount("toca")} te toca a ti`);
    expect(within(panel).getByRole("button", { name: /Demorados/ })).toHaveTextContent("41 demorados");
    expect(within(panel).getByRole("button", { name: /^Académico/ })).toHaveTextContent("94 académico");
    // "Todos mis trámites" has no notice.
    const todos = within(panel).getByRole("button", { name: "Todos mis trámites" });
    expect(todos).not.toHaveAttribute("aria-current");
  });

  it("elegir un ítem lo marca como activo y desmarca el anterior", async () => {
    const { user } = mount();
    await user.click(screen.getByRole("button", { name: /En curso/ }));
    expect(screen.getByRole("button", { name: /En curso/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: /Te toca a ti/ })).not.toHaveAttribute("aria-current");
  });

  it("plegado (mini) los avisos se siguen viendo", async () => {
    const { user, container } = mount();
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    const slot = container.querySelector(".kapi-ctxslot")!;
    expect(slot).toHaveClass("is-collapsed", "is-mini");
    // The items stay reachable by name, and each notice is still drawn (corner bubble) with its text.
    const demorados = screen.getByRole("button", { name: /Demorados/ });
    expect(demorados).toHaveTextContent("41 demorados");
    const badges = slot.querySelectorAll(".kapi-navbadge--corner");
    expect(badges).toHaveLength(5);
    expect(within(demorados).getByText("41")).toHaveClass("kapi-navbadge--corner");
    expect(
      within(screen.getByRole("button", { name: /Te toca a ti/ })).getByText(String(bucketCount("toca")))
    ).toHaveClass("kapi-navbadge--corner");
    // "Todos mis trámites" has no notice, also when collapsed.
    expect(
      screen.getByRole("button", { name: /Todos mis trámites/ }).querySelector(".kapi-navbadge")
    ).toBeNull();
  });

  it("plegado, el ítem activo sigue marcado y se puede elegir otro", async () => {
    const { user } = mount();
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    expect(screen.getByRole("button", { name: /Te toca a ti/ })).toHaveClass("kapi-ctxitem--on");
    await user.click(screen.getByRole("button", { name: /Administrativo/ }));
    expect(screen.getByRole("button", { name: /Administrativo/ })).toHaveClass("kapi-ctxitem--on");
    expect(screen.getByRole("button", { name: /Te toca a ti/ })).not.toHaveClass("kapi-ctxitem--on");
  });

  it("no tiene violaciones de accesibilidad, desplegado ni plegado", async () => {
    const { container, user } = mount();
    await expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Plegar panel" }));
    await expect(await axe(container)).toHaveNoViolations();
  });
});
