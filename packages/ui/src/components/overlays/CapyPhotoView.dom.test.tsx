import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyPhotoView } from "./CapyPhotoView";

const View = () => (
  <CapyPhotoView content="MG" label="Foto de María García">
    <span className="capy-av">MG</span>
  </CapyPhotoView>
);

describe("CapyPhotoView (DOM)", () => {
  it("el thumbnail es un botón nombrado y enfocable", async () => {
    const { user } = renderSuave(<View />);
    await user.tab();
    expect(screen.getByRole("button", { name: "Foto de María García" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Foto de María García" })).toHaveAttribute(
      "aria-haspopup",
      "dialog"
    );
  });

  it("Enter abre un diálogo modal nombrado con el foco adentro; Escape cierra y devuelve el foco", async () => {
    const { user } = renderSuave(<View />);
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
    const { user } = renderSuave(
      <CapyPhotoView content="MG">
        <img alt="Avatar de Ana" src="data:," />
      </CapyPhotoView>
    );
    await user.click(screen.getByRole("button", { name: "Avatar de Ana" }));
    expect(await screen.findByRole("dialog", { name: "Foto ampliada" })).toBeInTheDocument();
  });

  it("no tiene violaciones de axe (cerrado y abierto)", async () => {
    const { user, container } = renderSuave(<View />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Foto de María García" }));
    await screen.findByRole("dialog");
    expect(await axe(container)).toHaveNoViolations();
  });
});
