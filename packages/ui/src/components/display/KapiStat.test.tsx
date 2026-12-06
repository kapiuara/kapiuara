import { screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { Users } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiStat } from "./KapiStat";

/** Un `<Link>` de router de mentira: un componente que dibuja `<a>`, que es lo que importa acá. */
const FakeLink = ({ to, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => (
  <a href={to} {...rest} />
);

describe("KapiStat (DOM)", () => {
  it("sin href ni render es un <div> (como antes), no un enlace", () => {
    const { container } = renderKapi(<KapiStat label="Inscriptos" value="1.204" />);
    expect(screen.queryByRole("link")).toBeNull();
    const root = container.querySelector(".kapi-statcard");
    expect(root?.tagName).toBe("DIV");
    expect(root).toHaveClass("kapi-card");
  });

  it("href: la tarjeta entera es un enlace nativo con las clases de la tarjeta", () => {
    renderKapi(<KapiStat label="Inscriptos" value="1.204" note="este año" href="/inscriptos" />);
    const link = screen.getByRole("link", { name: /Inscriptos/ });
    expect(link).toHaveAttribute("href", "/inscriptos");
    expect(link).toHaveClass("kapi-card", "kapi-statcard");
    expect(link).toHaveTextContent("1.204");
  });

  it("render: dibuja el <Link> del router con las clases, el contenido y los handlers", async () => {
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { user } = renderKapi(
      <KapiStat
        label="Docentes"
        value={42}
        icon={<Users />}
        tone="success"
        className="mia"
        render={<FakeLink to="/docentes" />}
        onClick={onClick}
      />
    );
    const link = screen.getByRole("link", { name: /Docentes/ });
    expect(link).toHaveAttribute("href", "/docentes");
    expect(link).toHaveClass("kapi-statcard", "kapi-statcard--icon", "kapi-statcard--success", "mia");
    expect(link.querySelector(".kapi-statcard__body")).not.toBeNull();
    await user.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("render gana sobre href", () => {
    renderKapi(<KapiStat label="A" value={1} href="/nativo" render={<FakeLink to="/router" />} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/router");
  });

  it("como enlace es alcanzable con Tab y no tiene violaciones de axe", async () => {
    const { container, user } = renderKapi(<KapiStat label="Inscriptos" value="1.204" href="/x" />);
    await user.tab();
    expect(screen.getByRole("link")).toHaveFocus();
    expect(await axe(container)).toHaveNoViolations();
  });
});
