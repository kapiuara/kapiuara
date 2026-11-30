import { describe, expect, it } from "vitest";
import { migrateKapi, VARIANT_BOTON } from "./migrateKapi.mjs";

const K = 'import { KapiButton } from "@kapiuara/ui";\n';
const migra = (codigo, extra = K) => migrateKapi(extra + codigo).text.slice(extra.length);

describe("migrateKapi · el `variant` combinado del botón", () => {
  it("separa el color de la forma", () => {
    expect(migra('<KapiButton variant="outline-danger">Borrar</KapiButton>')).toBe(
      '<KapiButton tone="danger" variant="outline">Borrar</KapiButton>'
    );
  });

  it("`primary` era sólo color, así que queda sólo `tone`", () => {
    expect(migra('<KapiButton variant="primary">Guardar</KapiButton>')).toBe(
      '<KapiButton tone="primary">Guardar</KapiButton>'
    );
  });

  it("`tonal` solo es ambiguo: lo reporta en vez de adivinar un color", () => {
    // Antes quería decir el tonal PRIMARIO y ahora quiere decir el tonal NEUTRO. El mismo texto
    // con dos sentidos según de qué versión venga el archivo: elegir uno sería cambiarle el color
    // al botón sin que nadie lo pida.
    const codigo = '<KapiButton variant="tonal">x</KapiButton>';
    const r = migrateKapi(K + codigo);
    expect(r.changed).toBe(false);
    expect(r.pendientes[0]?.motivo).toContain("ambiguo");
    expect(r.pendientes[0]?.consejo).toContain('tone="primary"');
  });

  it("`default` se borra: hoy es el botón que sale sin pedir nada", () => {
    expect(migra('<KapiButton variant="default" onClick={f}>x</KapiButton>')).toBe(
      "<KapiButton  onClick={f}>x</KapiButton>"
    );
  });

  it("una forma que YA es de las nuevas no se toca", () => {
    const codigo = '<KapiButton variant="ghost">x</KapiButton>';
    expect(migra(codigo)).toBe(codigo);
  });

  it("avisa cuando el valor no es un texto literal, en vez de adivinar", () => {
    const r = migrateKapi(K + "<KapiButton variant={v}>x</KapiButton>");
    expect(r.changed).toBe(false);
    expect(r.pendientes[0]?.motivo).toContain("no es un texto literal");
    expect(r.pendientes[0]?.linea).toBe(2);
  });

  it("cubre las 24 combinaciones de forma y color, no cuatro ejemplos", () => {
    for (const forma of ["solid", "outline", "tonal", "ghost"]) {
      for (const tono of ["neutral", "primary", "success", "info", "warning", "danger"]) {
        expect(VARIANT_BOTON.get(`${forma}-${tono}`)).toEqual({ tone: tono, variant: forma });
      }
    }
  });
});

describe("migrateKapi · KapiBadge intercambió tono y forma", () => {
  const B = 'import { KapiBadge } from "@kapiuara/ui";\n';
  it("el color pasa de `variant` a `tone`", () => {
    expect(migra('<KapiBadge variant="danger">3</KapiBadge>', B)).toBe(
      '<KapiBadge tone="danger">3</KapiBadge>'
    );
  });
  it("y la forma pasa de `tone` a `variant`", () => {
    expect(migra('<KapiBadge tone="solid">3</KapiBadge>', B)).toBe(
      '<KapiBadge variant="solid">3</KapiBadge>'
    );
  });
  it("los dos a la vez, que es el caso que más confunde a mano", () => {
    expect(migra('<KapiBadge variant="info" tone="subtle">3</KapiBadge>', B)).toBe(
      '<KapiBadge tone="info" variant="subtle">3</KapiBadge>'
    );
  });
});

describe("migrateKapi · renombres de prop", () => {
  it("`variant` de color pasa a `tone` en KapiAlert", () => {
    expect(migra('<KapiAlert variant="danger">x</KapiAlert>')).toBe('<KapiAlert tone="danger">x</KapiAlert>');
  });
  it("`color` pasa a `tone` en KapiAvatar", () => {
    expect(migra('<KapiAvatar color="info" name="Ana" />')).toBe('<KapiAvatar tone="info" name="Ana" />');
  });
  it("`badgeTone` de KapiCountdown pasa a `badgeVariant`", () => {
    expect(migra("<KapiCountdown badgeTone={x} />")).toBe("<KapiCountdown badgeVariant={x} />");
  });
});

describe("migrateKapi · el rojo se llama danger", () => {
  it("cambia el valor, no sólo el nombre de la prop", () => {
    expect(migra('<KapiAlert tone="error">x</KapiAlert>')).toBe('<KapiAlert tone="danger">x</KapiAlert>');
  });
  it("también cuando la prop ADEMÁS se renombra, que es el caso que se escapa", () => {
    // `variant="error"` tiene las dos cosas mal a la vez: el nombre de la prop y el valor.
    // Arreglar sólo el nombre deja `tone="error"`, que tampoco existe.
    expect(migra('<KapiAlert variant="error">x</KapiAlert>')).toBe('<KapiAlert tone="danger">x</KapiAlert>');
  });

  it("y los otros dos alias viejos", () => {
    expect(migra('<KapiBadge tone="warn" />')).toBe('<KapiBadge tone="warning" />');
    expect(migra('<KapiBadge tone="ok" />')).toBe('<KapiBadge tone="success" />');
  });
});

describe("migrateKapi · ítems de menú y tipos", () => {
  it('`danger: true` pasa a `tone: "danger"`', () => {
    expect(migra('const items = [{ label: "Borrar", danger: true }];')).toBe(
      'const items = [{ label: "Borrar", tone: "danger" }];'
    );
  });

  it("renombra los tipos, también en el import", () => {
    const codigo = 'import type { KapiBadgeVariant } from "@kapiuara/ui";\nlet v: KapiBadgeVariant;';
    expect(migrateKapi(codigo).text).toBe('import type { KapiTone } from "@kapiuara/ui";\nlet v: KapiTone;');
  });

  it("no toca un identificador igual que sea propiedad de otro objeto", () => {
    const codigo = 'import { KapiBadge } from "@kapiuara/ui";\nconst x = tipos.KapiBadgeVariant;';
    expect(migrateKapi(codigo).text).toBe(codigo);
  });
});

describe("migrateKapi · no toca lo que no es suyo", () => {
  it("un archivo sin @kapiuara/ui sale intacto y sin parsear", () => {
    const codigo = '<KapiButton variant="primary">x</KapiButton>';
    const r = migrateKapi(codigo);
    expect(r.changed).toBe(false);
    expect(r.text).toBe(codigo);
  });

  it("informa cada cambio con su línea, para poder revisarlo", () => {
    const r = migrateKapi(K + '<KapiButton variant="primary">x</KapiButton>');
    expect(r.cambios).toHaveLength(1);
    expect(r.cambios[0]?.linea).toBe(2);
    expect(r.cambios[0]?.descripcion).toContain('tone="primary"');
  });
});
