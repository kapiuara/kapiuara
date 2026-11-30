import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Un paquete que se queda atrás en un relicenciamiento se publica igual, y el daño es legal.
 *
 * Qué pasó: el repo pasó a MIT y `@kapiuara/access` se quedó con `"license": "UNLICENSED"` y un
 * LICENSE de «todos los derechos reservados». Así salió al registro en su `0.1.0`, y ahí sigue:
 * quien la haya instalado se llevó términos propietarios de un proyecto que es MIT. La corrección
 * entró a `main` el 20/11 y recién se publica en la `0.1.1`.
 *
 * Por qué no lo cazó nada. Los `check:package` de `ui` y de `access` sí miran el LICENSE, pero lo
 * único que exigen es que NOMBRE a su paquete —el defecto anterior fue un LICENSE copiado que
 * nombraba a otro—. El de `access` nombraba a `access` perfectamente; lo que estaba mal era CUÁL
 * licencia era. Y `@kapiuara/tokens` no tiene `check:package` siquiera, así que su LICENSE no lo
 * miraba nadie.
 *
 * Lo que se fija acá es el invariante que falló: **los paquetes publicables declaran todos la misma
 * licencia que el repo**, y su archivo dice lo mismo que su campo. Un relicenciamiento parcial deja
 * de ser posible en silencio; hay que cambiar la raíz y los tres, o el gate nombra al que falta.
 *
 * Vive en el fuente y no en el tarball a propósito: es leer tres archivos de texto, no necesita
 * build ni empaquetar, y por eso entra en `pnpm check`. Los `check:package` corren sólo en el CI,
 * y el CI puede estar apagado —lo estuvo, días— justo cuando hace falta.
 */

/** Dónde viven los paquetes, visto desde `packages/ui/scripts`. */
const PAQUETES = join(import.meta.dirname, "../..");
const RAIZ = join(PAQUETES, "..");

/**
 * Cómo se reconoce una licencia por su texto.
 *
 * Deliberadamente corto: sólo las que el repo usa o podría usar sin discusión. Una licencia que no
 * esté acá hace fallar el gate en vez de pasar, que es lo que corresponde cuando no se la puede
 * identificar.
 */
const POR_TEXTO = [
  [/^MIT License\b/m, "MIT"],
  [/^\s*Apache License\b/m, "Apache-2.0"],
  [/^\s*GNU GENERAL PUBLIC LICENSE\b/im, "GPL-3.0"],
  [/Todos los derechos reservados|All rights reserved/i, "UNLICENSED"]
];

/** Qué licencia declara un texto de LICENSE, o `null` si no se la puede identificar. */
export const licenciaDelTexto = (texto) => POR_TEXTO.find(([re]) => re.test(texto))?.[1] ?? null;

const leerJson = (ruta) => JSON.parse(readFileSync(ruta, "utf8"));

const publicables = readdirSync(PAQUETES, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => ({ dir: join(PAQUETES, e.name), json: join(PAQUETES, e.name, "package.json") }))
  .filter(({ json }) => {
    try {
      return !leerJson(json).private;
    } catch {
      return false;
    }
  });

const licenciaDelRepo = licenciaDelTexto(readFileSync(join(RAIZ, "LICENSE"), "utf8"));

describe("la licencia que se publica", () => {
  it("el LICENSE de la raíz declara una licencia reconocible", () => {
    // Si esto falla, todo lo de abajo compararía contra `null` y pasaría sin chequear nada.
    expect(licenciaDelRepo).not.toBeNull();
  });

  it("hay paquetes publicables que mirar", () => {
    expect(publicables.length).toBeGreaterThanOrEqual(2);
  });

  for (const { dir, json } of publicables) {
    const pkg = leerJson(json);
    const texto = readFileSync(join(dir, "LICENSE"), "utf8");

    describe(pkg.name, () => {
      it("declara la MISMA licencia que el repo", () => {
        // El defecto real: el repo pasó a MIT y este campo se quedó en UNLICENSED.
        expect(pkg.license).toBe(licenciaDelRepo);
      });

      it("su archivo LICENSE dice lo mismo que su campo `license`", () => {
        expect(licenciaDelTexto(texto)).toBe(pkg.license);
      });

      it("su archivo LICENSE lo nombra a ÉL", () => {
        // npm mete en el tarball sólo el LICENSE del propio paquete: uno copiado de otro entrega
        // un documento legal que habla de un paquete distinto.
        expect(texto).toContain(pkg.name);
      });
    });
  }
});

describe("licenciaDelTexto", () => {
  it("reconoce MIT por su encabezado", () => {
    expect(licenciaDelTexto("MIT License\n\nCopyright (c) 2026")).toBe("MIT");
  });

  it("reconoce una propietaria por su fórmula", () => {
    expect(licenciaDelTexto("Copyright (c) 2026 Alguien\n\nTodos los derechos reservados.")).toBe(
      "UNLICENSED"
    );
  });

  it("devuelve `null` cuando no la puede identificar, en vez de adivinar", () => {
    // Fallar es lo correcto: una licencia que el gate no sabe leer no se puede dar por buena.
    expect(licenciaDelTexto("Hacé lo que quieras con esto, no me hago cargo.")).toBeNull();
  });
});
