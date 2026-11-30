import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderKapi } from "../test/renderKapi";
import { KapiAvatar } from "./display/KapiAvatar";
import { KapiBadge } from "./display/KapiBadge";
import { KapiButton } from "./inputs/KapiButton";
import { KapiInput } from "./inputs/KapiInput";
import { KapiRating } from "./inputs/KapiRating";
import { KapiTag } from "./display/KapiTag";

/*
 * El tamaño por DEFECTO emitía su clase en unos componentes y en otros no: `KapiSelect` escribía
 * `kapisel--md` y `KapiBadge`, `KapiTag`, `KapiButton` y compañía se la callaban, con tests que
 * fijaban las dos conductas a la vez. Para quien consume la librería eso no es un detalle: una
 * regla `.kapi-btn--md` no matchea NUNCA y no hay nada que lo avise, así que hay que llegar por
 * `:not(.kapi-btn--sm):not(.kapi-btn--lg)` y descubrirlo sondeando el DOM. Pasó, y costó caro.
 *
 * El contrato ahora es uno solo: si un componente tiene tamaños, el tamaño se lee en la clase,
 * sea cual sea.
 */
const caso = (nombre: string, clase: string, render: () => void) => ({ nombre, clase, render });

const CASOS = [
  caso("KapiButton", "kapi-btn--md", () => renderKapi(<KapiButton>Guardar</KapiButton>)),
  caso("KapiInput", "kapi-input--md", () => renderKapi(<KapiInput aria-label="n" />)),
  caso("KapiBadge", "kapi-badge--md", () => renderKapi(<KapiBadge>3</KapiBadge>)),
  caso("KapiTag", "kapi-tag--md", () => renderKapi(<KapiTag>Etiqueta</KapiTag>)),
  caso("KapiAvatar", "kapi-avatar--md", () => renderKapi(<KapiAvatar name="Ana Díaz" />)),
  caso("KapiRating", "kapi-rating--md", () => renderKapi(<KapiRating value={3} readOnly />))
];

describe("el tamaño por defecto también se lee en la clase", () => {
  for (const { nombre, clase } of CASOS) {
    it(`${nombre} emite \`${clase}\``, () => {
      CASOS.find((c) => c.nombre === nombre)!.render();
      expect(document.querySelector(`.${clase}`)).not.toBeNull();
    });
  }

  it("y el tamaño pedido a mano sigue saliendo igual", () => {
    renderKapi(<KapiButton size="sm">Guardar</KapiButton>);
    expect(screen.getByRole("button").className).toContain("kapi-btn--sm");
    expect(screen.getByRole("button").className).not.toContain("kapi-btn--md");
  });
});
