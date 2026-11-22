import { describe, expect, it } from "vitest";
import { alcanceDe, porQueNoEsPura } from "./distGraph.mjs";

/** Un `dist` de mentira: mapa de ruta a contenido, con resolución plana. */
const falso = (archivos) => ({
  leer: (r) => archivos[r] ?? null,
  resolver: (_desde, id) => id
});

describe("alcanceDe", () => {
  it("sigue los imports relativos y junta los externos", () => {
    const { leer, resolver } = falso({
      "entrada": 'from "./a";\nfrom "lodash";',
      "./a": 'from "./b";',
      "./b": 'from "react";'
    });
    const r = alcanceDe("entrada", leer, resolver);
    expect([...r.modulos].sort()).toEqual(["./a", "./b", "entrada"]);
    expect([...r.externos].sort()).toEqual(["lodash", "react"]);
  });

  it("un ciclo no lo cuelga", () => {
    /* Las DOS rutas arrancan con punto. La versión anterior de este test ponía la vuelta como
       `from "entrada"`, sin punto, así que se clasificaba como paquete EXTERNO y no como arista:
       no había ciclo y el test pasaba igual con la guarda de `visto` sacada. Lo encontró el review
       nativo; sin él seguía ahí, verde, diciendo que cubría justo lo que no cubría. */
    const { leer, resolver } = falso({
      "./entrada": 'from "./a";',
      "./a": 'from "./entrada";'
    });
    const r = alcanceDe("./entrada", leer, resolver);
    expect([...r.modulos].sort()).toEqual(["./a", "./entrada"]);
    // Y la vuelta NO es un paquete externo: es una arista del grafo.
    expect([...r.externos]).toEqual([]);
  });

  it("un módulo que no existe se saltea en vez de explotar", () => {
    // Pasa de verdad: un `.css` emitido aparte, o un import que el bundler reescribió.
    const { leer, resolver } = falso({ "entrada": 'from "./falta";' });
    expect(alcanceDe("entrada", leer, resolver).modulos.size).toBe(1);
  });
});

describe("alcanceDe, formas de import que no son `from`", () => {
  it("sigue un `import \"./x\"` DE EFECTO, que no tiene `from`", () => {
    /* Era un agujero del gate: con el patrón sólo-`from`, un módulo con `import "react"` de efecto
       pasaba en VERDE y la promesa de `/logic` rompía en el consumidor. Lo encontró el review. */
    const { leer, resolver } = falso({ "e": 'import "./x";', "./x": 'import "react";' });
    expect(porQueNoEsPura(alcanceDe("e", leer, resolver))).toBe("importa react");
  });

  it("ve un `import()` dinámico", () => {
    const { leer, resolver } = falso({ "e": 'const m = await import("react");' });
    expect(porQueNoEsPura(alcanceDe("e", leer, resolver))).toBe("importa react");
  });
});

describe("porQueNoEsPura", () => {
  it("sin externos, es pura", () => {
    expect(porQueNoEsPura({ externos: new Set() })).toBeNull();
  });

  it("nombra React antes que cualquier otro, porque es la promesa del subpaquete", () => {
    expect(porQueNoEsPura({ externos: new Set(["lodash", "react"]) })).toBe("importa react");
    expect(porQueNoEsPura({ externos: new Set(["react-dom/client"]) })).toBe(
      "importa react-dom/client"
    );
  });

  it("un paquete externo cualquiera también la rompe: `/logic` no tiene dependencias", () => {
    expect(porQueNoEsPura({ externos: new Set(["lodash"]) })).toBe(
      "importa paquetes externos: lodash"
    );
  });

  it("NO confunde un paquete que empieza como react", () => {
    expect(porQueNoEsPura({ externos: new Set(["react-hook-form"]) })).toBe(
      "importa paquetes externos: react-hook-form"
    );
  });
});
