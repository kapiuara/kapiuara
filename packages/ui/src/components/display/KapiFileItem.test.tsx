import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFileItem, KapiFileList } from "./KapiFileItem";

describe("KapiFileItem (DOM)", () => {
  it("fila completa: ícono decorativo, nombre con title, meta, estado y acciones", async () => {
    const { container } = renderKapi(
      <KapiFileList aria-label="Adjuntos">
        <KapiFileItem
          name="constancia-de-alumno-regular.pdf"
          size={1536}
          date={new Date(2026, 2, 12)}
          details={["Constancia", "Ana Pérez"]}
          status={<span>Verificado</span>}
          actions={<button type="button">Descargar</button>}
        />
      </KapiFileList>
    );
    const list = screen.getByRole("list", { name: "Adjuntos" });
    const item = screen.getByRole("listitem");
    expect(list).toContainElement(item);
    expect(item).toHaveClass("kapi-file");
    const icon = item.querySelector(".kapi-file__icon");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("kapi-file__icon--pdf");
    expect(screen.getByText("constancia-de-alumno-regular.pdf")).toHaveAttribute(
      "title",
      "constancia-de-alumno-regular.pdf"
    );
    const meta = item.querySelector(".kapi-file__meta")!;
    expect(meta).toHaveTextContent(/Constancia · Ana Pérez · 1,5 KB · 12/);
    expect(meta.querySelector("time")).toHaveAttribute("datetime", new Date(2026, 2, 12).toISOString());
    expect(screen.getByText("Verificado").closest(".kapi-file__status")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Descargar" }).closest(".kapi-file__actions")).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `onOpen` el nombre es un botón que lo llama; sin él es texto", async () => {
    const onOpen = vi.fn();
    const { user, rerender } = renderKapi(
      <KapiFileList>
        <KapiFileItem name="foto.png" onOpen={onOpen} />
      </KapiFileList>
    );
    await user.click(screen.getByRole("button", { name: "foto.png" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    rerender(
      <KapiFileList>
        <KapiFileItem name="foto.png" />
      </KapiFileList>
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("listitem").querySelector(".kapi-file__meta")).toBeNull();
  });

  it("el tipo sale de `mimeType` o del nombre; `icon` lo pisa", () => {
    renderKapi(
      <KapiFileList>
        <KapiFileItem name="scan" mimeType="image/jpeg" />
        <KapiFileItem name="nota.txt" />
        <KapiFileItem name="virus.exe" icon={<svg data-testid="own" />} />
      </KapiFileList>
    );
    const icons = document.querySelectorAll(".kapi-file__icon");
    expect(icons[0]).toHaveClass("kapi-file__icon--image");
    expect(icons[1]).toHaveClass("kapi-file__icon--text");
    expect(icons[2]).toContainElement(screen.getByTestId("own"));
  });

  it("passthrough nativo y ref al <li>; rest antes de las clases propias", () => {
    const ref = createRef<HTMLLIElement>();
    renderKapi(
      <KapiFileList className="extra-list" id="fl">
        <KapiFileItem
          ref={ref}
          name="a.pdf"
          className="extra"
          id="fi"
          data-testid="fi"
          style={{ marginTop: 3 }}
        />
      </KapiFileList>
    );
    const li = screen.getByTestId("fi");
    expect(ref.current).toBe(li);
    expect(li).toHaveClass("kapi-file", "extra");
    expect(li).toHaveAttribute("id", "fi");
    expect(li).toHaveStyle({ marginTop: "3px" });
    expect(document.getElementById("fl")).toHaveClass("kapi-filelist", "extra-list");
  });
});
