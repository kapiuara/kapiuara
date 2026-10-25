import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAvatar } from "./KapiAvatar";

describe("KapiAvatar (DOM): nombre accesible", () => {
  it("con `name` se anuncia con el nombre completo, no con las iniciales", async () => {
    const { container } = renderKapi(<KapiAvatar name="Laura Beltrán" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("Laura Beltrán");
    expect(await axe(container)).toHaveNoViolations();
  });

  /* `role="img"` saca el texto del árbol de accesibilidad: las iniciales se ven pero no se leen.
     Sin este fallback quedaba una imagen SIN nombre, que es una violación seria de axe
     (`role-img-alt`) y, para quien usa lector de pantalla, un elemento mudo. */
  it("con `initials` y sin `name`, las iniciales son el nombre accesible", async () => {
    const { container } = renderKapi(<KapiAvatar initials="LB" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("LB");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sin nada que decir no se hace pasar por imagen", async () => {
    const { container } = renderKapi(<KapiAvatar />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con `src` el nombre lo da el alt de la imagen, y el span deja de ser el rol", () => {
    renderKapi(<KapiAvatar src="/foto.png" name="Laura Beltrán" />);
    const img = screen.getByRole("img");
    expect(img.tagName).toBe("IMG");
    expect(img).toHaveAttribute("alt", "Laura Beltrán");
  });
});
