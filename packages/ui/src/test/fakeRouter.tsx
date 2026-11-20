import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { fireEvent } from "@testing-library/react";
import { expect, vi } from "vitest";

/*
 * Un `<Link>` de router de mentira, con la forma que importa del de react-router: es un COMPONENTE (no un
 * elemento) que dibuja un `<a href={to}>`, deja correr el `onClick` que le pasan y, si nadie frenó el evento,
 * lo frena él mismo y navega SIN recargar. `data-router-link` es la marca de que el elemento del DOM es el del
 * consumidor y no uno que dibujó la librería.
 *
 * Por qué hace falta. jsdom no navega: una carga completa de página no se puede observar. Lo que sí se puede
 * observar es el mecanismo: de quién es el elemento, qué `href` lleva y si el clic quedó con
 * `defaultPrevented` (un `<a href>` nativo sin frenar es justo lo que recarga la página en un navegador).
 */
export const createFakeRouter = () => {
  const navigate = vi.fn<(to: string) => void>();
  const Link = ({ to, onClick, ...props }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a
      {...props}
      href={to}
      data-router-link=""
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        navigate(to);
      }}
    />
  );
  return { Link, navigate };
};

/**
 * Afirma que `el` navega como SPA: es el elemento del consumidor, lleva el `href` de SU router (no uno que la
 * librería haya puesto) y el clic termina frenado y entregado al router. `fireEvent.click` devuelve `false`
 * cuando alguien llamó a `preventDefault`: con un `<a href>` nativo sin frenar devolvería `true`, que en un
 * navegador es una carga completa.
 */
export const expectSpaNavigation = (
  el: HTMLElement,
  { to, navigate }: { to: string; navigate: ReturnType<typeof createFakeRouter>["navigate"] }
) => {
  expect(el).toHaveAttribute("data-router-link");
  expect(el).toHaveAttribute("href", to);
  navigate.mockClear();
  const notPrevented = fireEvent.click(el);
  expect(notPrevented).toBe(false);
  expect(navigate).toHaveBeenCalledExactlyOnceWith(to);
};
