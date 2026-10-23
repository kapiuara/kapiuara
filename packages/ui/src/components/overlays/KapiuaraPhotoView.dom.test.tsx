import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraPhotoView } from "./KapiuaraPhotoView";

const View = () => (
  <KapiuaraPhotoView content="MG" label="Foto de María García">
    <span className="kapiuara-av">MG</span>
  </KapiuaraPhotoView>
);

describe("KapiuaraPhotoView (DOM)", () => {
  it("el thumbnail es un botón nombrado y enfocable", async () => {
    const { user } = renderKapiuara(<View />);
    await user.tab();
    expect(screen.getByRole("button", { name: "Foto de María García" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Foto de María García" })).toHaveAttribute(
      "aria-haspopup",
      "dialog"
    );
  });

  it("Enter abre un diálogo modal nombrado con el foco adentro; Escape cierra y devuelve el foco", async () => {
    const { user } = renderKapiuara(<View />);
    await user.tab();
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name: "Foto de María García" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    await waitFor(() => expect(dialog).toHaveFocus());
    // Tab no se escapa del visor.
    await user.tab();
    expect(dialog).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), { timeout: 1500 });
    expect(screen.getByRole("button", { name: "Foto de María García" })).toHaveFocus();
  });

  it("sin label, el visor usa el nombre por defecto", async () => {
    const { user } = renderKapiuara(
      <KapiuaraPhotoView content="MG">
        <img alt="Avatar de Ana" src="data:," />
      </KapiuaraPhotoView>
    );
    await user.click(screen.getByRole("button", { name: "Avatar de Ana" }));
    expect(await screen.findByRole("dialog", { name: "Foto ampliada" })).toBeInTheDocument();
  });

  it("no tiene violaciones de axe (cerrado y abierto)", async () => {
    const { user, container } = renderKapiuara(<View />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Foto de María García" }));
    await screen.findByRole("dialog");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("el vuelo de cierre parte del radio real del thumbnail (no de una píldora fija)", async () => {
    const { user } = renderKapiuara(
      <KapiuaraPhotoView content="MG" label="Foto">
        <span style={{ borderRadius: "6px" }}>MG</span>
      </KapiuaraPhotoView>
    );
    await user.click(screen.getByRole("button", { name: "Foto" }));
    const dialog = await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(dialog.querySelector<HTMLElement>(".kapiuara-photo-fly")?.style.borderRadius).toBe("6px");
  });

  it("refresca el rect del thumbnail con resize mientras está abierto", async () => {
    const { user } = renderKapiuara(<View />);
    const thumb = screen.getByRole("button", { name: "Foto de María García" });
    const rectAt = (top: number) =>
      ({ top, left: 20, width: 40, height: 40, right: 60, bottom: top + 40, x: 20, y: top }) as DOMRect;
    const spy = vi.spyOn(thumb, "getBoundingClientRect").mockReturnValue(rectAt(10));
    await user.click(thumb);
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog).toHaveClass("is-open"));
    // La página se movió con el visor abierto: el thumbnail ahora está 190px más abajo.
    spy.mockReturnValue(rectAt(200));
    await act(async () => {
      fireEvent(window, new Event("resize"));
      await new Promise((r) => setTimeout(r, 50));
    });
    await user.keyboard("{Escape}");
    expect(dialog.querySelector<HTMLElement>(".kapiuara-photo-fly")?.style.top).toBe("200px");
    spy.mockRestore();
  });
});
