import { screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraFileItem, KapiuaraFileList } from "./KapiuaraFileItem";

describe("KapiuaraFileItem (DOM)", () => {
  it("fila completa: ícono decorativo, nombre con title, meta, estado y acciones", async () => {
    const { container } = renderKapiuara(
      <KapiuaraFileList aria-label="Adjuntos">
        <KapiuaraFileItem
          name="constancia-de-alumno-regular.pdf"
          size={1536}
          date={new Date(2026, 2, 12)}
          details={["Constancia", "Ana Pérez"]}
          status={<span>Verificado</span>}
          actions={<button type="button">Descargar</button>}
        />
      </KapiuaraFileList>
    );
    const list = screen.getByRole("list", { name: "Adjuntos" });
    const item = screen.getByRole("listitem");
    expect(list).toContainElement(item);
    expect(item).toHaveClass("kapiuara-file");
    const icon = item.querySelector(".kapiuara-file__icon");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("kapiuara-file__icon--pdf");
    expect(screen.getByText("constancia-de-alumno-regular.pdf")).toHaveAttribute(
      "title",
      "constancia-de-alumno-regular.pdf"
    );
    const meta = item.querySelector(".kapiuara-file__meta")!;
    expect(meta).toHaveTextContent(/Constancia · Ana Pérez · 1,5 KB · 12/);
    expect(meta.querySelector("time")).toHaveAttribute("datetime", new Date(2026, 2, 12).toISOString());
    expect(screen.getByText("Verificado").closest(".kapiuara-file__status")).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Descargar" }).closest(".kapiuara-file__actions")
    ).not.toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `onOpen` el nombre es un botón que lo llama; sin él es texto", async () => {
    const onOpen = vi.fn();
    const { user, rerender } = renderKapiuara(
      <KapiuaraFileList>
        <KapiuaraFileItem name="foto.png" onOpen={onOpen} />
      </KapiuaraFileList>
    );
    await user.click(screen.getByRole("button", { name: "foto.png" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    rerender(
      <KapiuaraFileList>
        <KapiuaraFileItem name="foto.png" />
      </KapiuaraFileList>
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("listitem").querySelector(".kapiuara-file__meta")).toBeNull();
  });

  it("el tipo sale de `mimeType` o del nombre; `icon` lo pisa", () => {
    renderKapiuara(
      <KapiuaraFileList>
        <KapiuaraFileItem name="scan" mimeType="image/jpeg" />
        <KapiuaraFileItem name="nota.txt" />
        <KapiuaraFileItem name="virus.exe" icon={<svg data-testid="own" />} />
      </KapiuaraFileList>
    );
    const icons = document.querySelectorAll(".kapiuara-file__icon");
    expect(icons[0]).toHaveClass("kapiuara-file__icon--image");
    expect(icons[1]).toHaveClass("kapiuara-file__icon--text");
    expect(icons[2]).toContainElement(screen.getByTestId("own"));
  });

  it("passthrough nativo y ref al <li>; rest antes de las clases propias", () => {
    const ref = createRef<HTMLLIElement>();
    renderKapiuara(
      <KapiuaraFileList className="extra-list" id="fl">
        <KapiuaraFileItem
          ref={ref}
          name="a.pdf"
          className="extra"
          id="fi"
          data-testid="fi"
          style={{ marginTop: 3 }}
        />
      </KapiuaraFileList>
    );
    const li = screen.getByTestId("fi");
    expect(ref.current).toBe(li);
    expect(li).toHaveClass("kapiuara-file", "extra");
    expect(li).toHaveAttribute("id", "fi");
    expect(li).toHaveStyle({ marginTop: "3px" });
    expect(document.getElementById("fl")).toHaveClass("kapiuara-filelist", "extra-list");
  });
});
