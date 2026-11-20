import { describe, expect, it } from "vitest";
import { breadcrumbKinds } from "./breadcrumbLogic";
import { navLinkProps } from "./navLinkLogic";

const fn = () => {};

describe("breadcrumbKinds", () => {
  it("lista vacía", () => {
    expect(breadcrumbKinds([])).toEqual([]);
  });
  it("un solo ítem es el actual, aunque tenga onClick", () => {
    expect(breadcrumbKinds([{ onClick: fn }])).toEqual(["current"]);
  });
  it("clickeables son link, el resto text, el último current", () => {
    expect(breadcrumbKinds([{ onClick: fn }, {}, { onClick: fn }])).toEqual(["link", "text", "current"]);
  });
  it("un `href` o un `render` también hacen de la miga un link: una miga ES un enlace", () => {
    expect(breadcrumbKinds([{ href: "/a" }, { render: "x" }, {}, {}])).toEqual([
      "link",
      "link",
      "text",
      "current"
    ]);
  });
});

describe("navLinkProps", () => {
  it("sin `render`: un <a> nativo con href, rel seguro y target sólo con newTab", () => {
    const { propias, fijas } = navLinkProps({ render: undefined, href: "/x", active: true });
    expect(propias).toEqual({ href: "/x", rel: "noopener noreferrer", target: undefined });
    expect(fijas["aria-current"]).toBe("page");
    expect(navLinkProps({ render: undefined, href: "/x", newTab: true }).propias.target).toBe("_blank");
  });

  it("sin `render` y apagado: pierde el href (no se puede activar)", () => {
    expect(navLinkProps({ render: undefined, href: "/x", disabled: true }).propias.href).toBeUndefined();
  });

  it("con `render` la librería NO pone href: el destino es el del router", () => {
    const { propias } = navLinkProps({ render: {}, href: "/recarga-completa" });
    expect("href" in propias).toBe(false);
  });

  it("con `render` apagado frena el clic; con `render` y newTab fija target y rel", () => {
    const apagado = navLinkProps({ render: {}, href: undefined, disabled: true });
    expect(apagado.fijas["aria-disabled"]).toBe(true);
    expect(typeof apagado.fijas.onClick).toBe("function");
    const fuera = navLinkProps({ render: {}, href: undefined, newTab: true });
    expect(fuera.fijas).toMatchObject({ target: "_blank", rel: "noopener noreferrer" });
    expect(navLinkProps({ render: {}, href: undefined }).fijas.onClick).toBeUndefined();
  });
});
