import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyFileItem, CapyFileList } from "./CapyFileItem";

describe("CapyFileItem (DOM)", () => {
  it("fila completa: ícono decorativo, nombre con title, meta, estado y acciones", async () => {
    const { container } = renderSuave(
      <CapyFileList aria-label="Adjuntos">
        <CapyFileItem
          name="constancia-de-alumno-regular.pdf"
          size={1536}
          date={new Date(2026, 2, 12)}
          details={["Constancia", "Ana Pérez"]}
          status={<span>Verificado</span>}
          actions={<button type="button">Descargar</button>}
        />
      </CapyFileList>
    );
    const list = screen.getByRole("list", { name: "Adjuntos" });
    const item = screen.getByRole("listitem");
    expect(list).toContainElement(item);
    expect(item).toHaveClass("capy-file");
    const icon = item.querySelector(".capy-file__icon");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("capy-file__icon--pdf");
    expect(screen.getByText("constancia-de-alumno-regular.pdf")).toHaveAttribute(
      "title",
      "constancia-de-alumno-regular.pdf"
    );
    const meta = item.querySelector(".capy-file__meta")!;
    expect(meta).toHaveTextContent(/Constancia · Ana Pérez · 1,5 KB · 12/);
    expect(meta.querySelector("time")).toHaveAttribute("datetime", new Date(2026, 2, 12).toISOString());
    expect(screen.getByText("Verificado").closest(".capy-file__status")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Descargar" }).closest(".capy-file__actions")).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `onOpen` el nombre es un botón que lo llama; sin él es texto", async () => {
    const onOpen = vi.fn();
    const { user, rerender } = renderSuave(
      <CapyFileList>
        <CapyFileItem name="foto.png" onOpen={onOpen} />
      </CapyFileList>
    );
    await user.click(screen.getByRole("button", { name: "foto.png" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    rerender(
      <CapyFileList>
        <CapyFileItem name="foto.png" />
      </CapyFileList>
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("listitem").querySelector(".capy-file__meta")).toBeNull();
  });

  it("el tipo sale de `mimeType` o del nombre; `icon` lo pisa", () => {
    renderSuave(
      <CapyFileList>
        <CapyFileItem name="scan" mimeType="image/jpeg" />
        <CapyFileItem name="nota.txt" />
        <CapyFileItem name="virus.exe" icon={<svg data-testid="own" />} />
      </CapyFileList>
    );
    const icons = document.querySelectorAll(".capy-file__icon");
    expect(icons[0]).toHaveClass("capy-file__icon--image");
    expect(icons[1]).toHaveClass("capy-file__icon--text");
    expect(icons[2]).toContainElement(screen.getByTestId("own"));
  });

  it("passthrough nativo y ref al <li>; rest antes de las clases propias", () => {
    const ref = createRef<HTMLLIElement>();
    renderSuave(
      <CapyFileList className="extra-list" id="fl">
        <CapyFileItem
          ref={ref}
          name="a.pdf"
          className="extra"
          id="fi"
          data-testid="fi"
          style={{ marginTop: 3 }}
        />
      </CapyFileList>
    );
    const li = screen.getByTestId("fi");
    expect(ref.current).toBe(li);
    expect(li).toHaveClass("capy-file", "extra");
    expect(li).toHaveAttribute("id", "fi");
    expect(li).toHaveStyle({ marginTop: "3px" });
    expect(document.getElementById("fl")).toHaveClass("capy-filelist", "extra-list");
  });
});
