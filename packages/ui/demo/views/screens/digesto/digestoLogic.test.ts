import { describe, expect, it } from "vitest";
import {
  ZOOM,
  acercar,
  alejar,
  aniosDisponibles,
  aplicarBorrador,
  borradorDe,
  buscar,
  citaCompleta,
  citaCorta,
  contadorNormas,
  contarFacetas,
  extracto,
  fechaLarga,
  filtrar,
  FILTROS_VACIOS,
  hayFiltrosActivos,
  historialDe,
  moverPagina,
  paginar,
  paginasDeNorma,
  plegar,
  puedeAcercar,
  puedeAlejar,
  relacionesDe,
  resaltar,
  tokensDe,
  verResultados,
  BORRADOR_VACIO,
  EJEMPLOS_FIJOS,
  ULTIMAS_MAX,
  VIGENCIA_DEF,
  busquedaDeParam,
  ejemplosDeBusqueda,
  paramBusqueda,
  ultimasPublicadas,
  type Filtros
} from "./digestoLogic";
import { NORMAS, NORMA_VISOR_ID, getNorma, type Norma } from "./mock";

const con = (parcial: Partial<Filtros>): Filtros => ({ ...FILTROS_VACIOS, ...parcial });
const ids = (normas: readonly Norma[]) => normas.map((n) => n.id);
const norma = (id: string): Norma => {
  const n = getNorma(id);
  if (!n) throw new Error(`falta la norma ${id}`);
  return n;
};

describe("datos de ejemplo", () => {
  it("son entre 8 y 12, con ids únicos y relaciones que apuntan a normas que existen", () => {
    expect(NORMAS.length).toBeGreaterThanOrEqual(8);
    expect(NORMAS.length).toBeLessThanOrEqual(12);
    expect(new Set(ids(NORMAS)).size).toBe(NORMAS.length);
    for (const n of NORMAS) for (const r of n.relaciones) expect(getNorma(r.destino)).toBeDefined();
  });

  it("cubren los tres órganos, los tres tipos y los seis estados", () => {
    expect(new Set(NORMAS.map((n) => n.organo)).size).toBe(3);
    expect(new Set(NORMAS.map((n) => n.tipo)).size).toBe(3);
    expect(new Set(NORMAS.map((n) => n.vigencia)).size).toBe(6);
  });
});

describe("texto", () => {
  it("plegar quita tildes y mayúsculas conservando el largo", () => {
    expect(plegar("Resolución N° ÁÉÍÓÚ")).toBe("resolucion n° aeiou");
    expect(plegar("Años").length).toBe("Años".length);
  });

  it("tokensDe separa por espacios, pliega y descarta repetidas", () => {
    expect(tokensDe("  Beca  BECA  Reglamentó ")).toEqual(["beca", "reglamento"]);
    expect(tokensDe("   ")).toEqual([]);
  });

  it("resaltar marca las coincidencias sin distinguir tildes ni mayúsculas", () => {
    expect(resaltar("Aprueba el Reglamento de becas", "reglamento")).toEqual([
      { texto: "Aprueba el ", coincide: false },
      { texto: "Reglamento", coincide: true },
      { texto: " de becas", coincide: false }
    ]);
    expect(resaltar("Resolución", "resolucion")).toEqual([{ texto: "Resolución", coincide: true }]);
  });

  it("resaltar une los rangos que se pisan en una sola negrita", () => {
    expect(resaltar("becas", "beca becas")).toEqual([{ texto: "becas", coincide: true }]);
  });

  it("resaltar sin búsqueda o sin coincidencia devuelve el texto entero", () => {
    expect(resaltar("Texto", "")).toEqual([{ texto: "Texto", coincide: false }]);
    expect(resaltar("Texto", "zzz")).toEqual([{ texto: "Texto", coincide: false }]);
  });

  it("resaltar reconstruye el texto original sin perder letras", () => {
    const texto = norma("res-285-2026").texto;
    expect(
      resaltar(texto, "compras precios")
        .map((s) => s.texto)
        .join("")
    ).toBe(texto);
  });

  it("extracto devuelve el texto corto tal cual y recorta el largo alrededor de la coincidencia", () => {
    expect(extracto("Texto corto", "texto")).toBe("Texto corto");
    const largo = `${"palabra ".repeat(60)}reglamento ${"final ".repeat(60)}`;
    const e = extracto(largo, "reglamento", 100);
    expect(e).toContain("reglamento");
    expect(e.startsWith("…")).toBe(true);
    expect(e.endsWith("…")).toBe(true);
    expect(e.length).toBeLessThanOrEqual(104);
  });

  it("los contadores respetan el singular", () => {
    expect(contadorNormas(1)).toBe("1 norma encontrada");
    expect(contadorNormas(0)).toBe("0 normas encontradas");
    expect(contadorNormas(7)).toBe("7 normas encontradas");
    expect(verResultados(1)).toBe("Ver 1 resultado");
    expect(verResultados(2)).toBe("Ver 2 resultados");
  });
});

describe("citas y fechas", () => {
  it("fechaLarga escribe el mes y deja intacto lo que no es una fecha", () => {
    expect(fechaLarga("2026-03-15")).toBe("15 de marzo de 2026");
    expect(fechaLarga("2025-05-02")).toBe("2 de mayo de 2025");
    expect(fechaLarga("mañana")).toBe("mañana");
  });

  it("la norma del visor tiene la cita corta y la completa del encargo", () => {
    const n = norma(NORMA_VISOR_ID);
    expect(citaCorta(n)).toBe("Resolución CS N° 285/26");
    expect(citaCompleta(n)).toBe(
      "Resolución N° 285/26, del Consejo Superior, Universidad Católica del Uruguay, 15 de marzo de 2026"
    );
  });
});

describe("filtrado", () => {
  it("sin texto ni filtros devuelve todas, y sin filtros activos", () => {
    expect(filtrar(NORMAS, FILTROS_VACIOS)).toHaveLength(NORMAS.length);
    expect(hayFiltrosActivos(FILTROS_VACIOS)).toBe(false);
  });

  it("filtra por tipo", () => {
    const r = filtrar(NORMAS, con({ tipo: "Ordenanza" }));
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((n) => n.tipo === "Ordenanza")).toBe(true);
  });

  it("filtra por «desde» de forma inclusiva", () => {
    const r = filtrar(NORMAS, con({ desde: 2025 }));
    expect(r.every((n) => n.anio >= 2025)).toBe(true);
    expect(ids(r)).toContain("res-10-2025");
    expect(ids(r)).not.toContain("ord-1-2024");
  });

  it("filtra por vigencia", () => {
    expect(ids(filtrar(NORMAS, con({ vigencia: "derogada" })))).toEqual(["res-99-2019"]);
  });

  it("filtra por órgano", () => {
    const r = filtrar(NORMAS, con({ organo: "Rectorado" }));
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((n) => n.organo === "Rectorado")).toBe(true);
  });

  it("filtra por año exacto", () => {
    const r = filtrar(NORMAS, con({ anio: 2024 }));
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((n) => n.anio === 2024)).toBe(true);
  });

  it("combina facetas con Y: sólo queda lo que cumple todas", () => {
    const r = filtrar(NORMAS, con({ tipo: "Resolución", organo: "Consejo Superior", vigencia: "vigente" }));
    expect(ids(r).sort()).toEqual(["res-10-2025", "res-301-2026"]);
    expect(hayFiltrosActivos(con({ tipo: "Resolución" }))).toBe(true);
    // Combinar «desde» y año exacto contradictorios no deja nada.
    expect(filtrar(NORMAS, con({ desde: 2026, anio: 2024 }))).toEqual([]);
  });

  it("el texto exige todas las palabras, sin importar tildes", () => {
    expect(ids(filtrar(NORMAS, con({ q: "calendario academico" }))).sort()).toEqual([
      "res-11-2025",
      "res-99-2019"
    ]);
    expect(filtrar(NORMAS, con({ q: "calendario residencias" }))).toEqual([]);
  });

  it("encuentra una norma por tipo, número y año: «ord 504/2023»", () => {
    expect(ids(filtrar(NORMAS, con({ q: "ord 504/2023" })))).toEqual(["ord-504-2023"]);
  });

  it("el texto se combina con las facetas", () => {
    const r = filtrar(NORMAS, con({ q: "reglamento", vigencia: "vigente" }));
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((n) => n.vigencia === "vigente")).toBe(true);
  });

  it("sin coincidencias devuelve la lista vacía", () => {
    expect(buscar(NORMAS, con({ q: "xyzzy" }))).toEqual([]);
    expect(buscar(NORMAS, con({ q: "reglamento", anio: 2019 }))).toEqual([]);
  });

  it("no muta la lista de entrada", () => {
    const copia = ids(NORMAS);
    buscar(NORMAS, con({ q: "reglamento" }));
    expect(ids(NORMAS)).toEqual(copia);
  });
});

describe("orden", () => {
  it("sin texto va de la más reciente a la más vieja", () => {
    const fechas = buscar(NORMAS, FILTROS_VACIOS).map((n) => n.publicada);
    expect(fechas).toEqual([...fechas].sort().reverse());
  });

  it("con texto prioriza más coincidencias en título, temas y texto", () => {
    const r = buscar(NORMAS, con({ q: "becas" }));
    // La Ordenanza dice «becas» también en el cuerpo; la Resolución sólo «beca».
    expect(ids(r).slice(0, 2)).toEqual(["ord-1-2024", "res-10-2025"]);
  });

  it("a igual puntaje desempata por fecha y después por id", () => {
    const base = norma("ord-1-2024");
    const vieja: Norma = { ...base, id: "a-vieja", publicada: "2020-01-01" };
    const nueva: Norma = { ...base, id: "b-nueva", publicada: "2025-01-01" };
    const gemela: Norma = { ...base, id: "a-nueva", publicada: "2025-01-01" };
    expect(ids(buscar([vieja, nueva, gemela], con({ q: "becas" })))).toEqual([
      "a-nueva",
      "b-nueva",
      "a-vieja"
    ]);
  });
});

describe("facetas con cantidad", () => {
  it("los totales salen de los datos y cada faceta suma el total", () => {
    const f = contarFacetas(NORMAS, FILTROS_VACIOS);
    expect(f.tipo.todo).toBe(NORMAS.length);
    expect(f.tipo.Ordenanza + f.tipo.Resolución + f.tipo.Disposición).toBe(NORMAS.length);
    expect(f.organo.cualquiera).toBe(NORMAS.length);
    expect(f.organo["Consejo Superior"] + f.organo.Rectorado + f.organo["Secretaría Académica"]).toBe(
      NORMAS.length
    );
    expect(f.vigencia.todas).toBe(NORMAS.length);
    expect(Object.values(f.vigencia).reduce((a, b) => a + b, 0)).toBe(NORMAS.length * 2);
    expect(f.vigencia.derogada).toBe(1);
    expect(f.desde["2026"]).toBe(NORMAS.filter((n) => n.anio >= 2026).length);
    expect(f.desde["2024"]).toBe(NORMAS.filter((n) => n.anio >= 2024).length);
    expect(Object.values(f.anio).reduce((a, b) => a + b, 0)).toBe(NORMAS.length);
  });

  it("cada faceta se cuenta con las otras aplicadas, sin la suya", () => {
    const f = contarFacetas(NORMAS, con({ tipo: "Ordenanza", vigencia: "vigente" }));
    // Los tabs ignoran el tipo elegido: cuentan las vigentes de cada tipo.
    expect(f.tipo.Resolución).toBe(
      NORMAS.filter((n) => n.tipo === "Resolución" && n.vigencia === "vigente").length
    );
    // Vigencia ignora la vigencia elegida: cuenta las ordenanzas de cada estado.
    expect(f.vigencia.modificada).toBe(
      NORMAS.filter((n) => n.tipo === "Ordenanza" && n.vigencia === "modificada").length
    );
    // Y el órgano sí respeta ambas.
    expect(f.organo["Consejo Superior"]).toBe(
      NORMAS.filter(
        (n) => n.tipo === "Ordenanza" && n.vigencia === "vigente" && n.organo === "Consejo Superior"
      ).length
    );
  });

  it("el texto también achica los contadores", () => {
    const f = contarFacetas(NORMAS, con({ q: "reglamento" }));
    expect(f.tipo.todo).toBe(buscar(NORMAS, con({ q: "reglamento" })).length);
    expect(f.tipo.todo).toBeLessThan(NORMAS.length);
  });

  it("una opción con cantidad N deja exactamente N resultados al elegirla", () => {
    const base = con({ q: "reglamento" });
    const f = contarFacetas(NORMAS, base);
    expect(filtrar(NORMAS, { ...base, vigencia: "vigente" })).toHaveLength(f.vigencia.vigente);
    expect(filtrar(NORMAS, { ...base, organo: "Rectorado" })).toHaveLength(f.organo.Rectorado);
    expect(filtrar(NORMAS, { ...base, tipo: "Disposición" })).toHaveLength(f.tipo.Disposición);
  });

  it("aniosDisponibles va del más nuevo al más viejo, sin repetir", () => {
    const anios = aniosDisponibles(NORMAS);
    expect(anios).toEqual([...new Set(anios)].sort((a, b) => b - a));
    expect(anios[0]).toBe(2026);
  });
});

describe("borrador de «Más filtros»", () => {
  it("se aplica junto, sin tocar el texto ni «Fecha»", () => {
    const actual = con({ q: "reglamento", desde: 2025, tipo: "Resolución" });
    const r = aplicarBorrador(actual, {
      tipo: "Ordenanza",
      vigencia: "vigente",
      organo: "Rectorado",
      anio: 2024
    });
    expect(r).toEqual({
      q: "reglamento",
      desde: 2025,
      tipo: "Ordenanza",
      vigencia: "vigente",
      organo: "Rectorado",
      anio: 2024
    });
  });

  it("borradorDe copia los cuatro grupos y el borrador vacío limpia los cuatro", () => {
    const f = con({ tipo: "Resolución", vigencia: "derogada", organo: "Rectorado", anio: 2019 });
    expect(borradorDe(f)).toEqual({
      tipo: "Resolución",
      vigencia: "derogada",
      organo: "Rectorado",
      anio: 2019
    });
    expect(hayFiltrosActivos(aplicarBorrador(f, BORRADOR_VACIO))).toBe(false);
  });
});

describe("paginación", () => {
  const items = Array.from({ length: 45 }, (_, i) => i + 1);

  it("20 por página por defecto y la última queda incompleta", () => {
    const p1 = paginar(items, 1);
    expect(p1.items).toHaveLength(20);
    expect(p1.paginas).toBe(3);
    const p3 = paginar(items, 3);
    expect(p3.items).toEqual([41, 42, 43, 44, 45]);
    expect(p3.total).toBe(45);
  });

  it("acota una página fuera de rango y soporta la lista vacía", () => {
    expect(paginar(items, 99).pagina).toBe(3);
    expect(paginar(items, 0).pagina).toBe(1);
    expect(paginar(items, Number.NaN).pagina).toBe(1);
    const vacia = paginar([], 1);
    expect(vacia).toEqual({ items: [], pagina: 1, paginas: 1, total: 0 });
  });

  it("una lista exacta no deja una página de más", () => {
    expect(
      paginar(
        Array.from({ length: 40 }, (_, i) => i),
        2
      ).paginas
    ).toBe(2);
    expect(paginar(NORMAS, 1).items).toHaveLength(NORMAS.length);
  });
});

describe("relaciones e historial", () => {
  it("la norma del visor lista las salientes y la entrante, con sus etiquetas", () => {
    const n = norma(NORMA_VISOR_ID);
    const r = relacionesDe(n, NORMAS).map((x) => `${x.etiqueta} ${citaCorta(x.norma)}`);
    expect(r).toEqual([
      "Reglamenta a Ordenanza CS N° 212/22",
      "Cita a Ordenanza CS N° 1/24",
      "Modificada por Resolución CS N° 301/26"
    ]);
  });

  it("una norma sin relaciones devuelve una lista vacía", () => {
    expect(relacionesDe(norma("disp-5-2025"), NORMAS)).toEqual([]);
  });

  it("la entrante de una derogación dice «Derogada por»", () => {
    expect(relacionesDe(norma("res-99-2019"), NORMAS).map((x) => x.etiqueta)).toEqual(["Derogada por"]);
  });

  it("el historial va por fecha y termina con el estado actual", () => {
    const h = historialDe(norma(NORMA_VISOR_ID), NORMAS);
    expect(h.map((x) => x.texto)).toEqual([
      "Suscripta",
      "Publicada",
      "Reglamenta a Ordenanza CS N° 212/22",
      "Cita a Ordenanza CS N° 1/24",
      "Modificada por Resolución CS N° 301/26",
      `Estado actual: ${VIGENCIA_DEF.modificada.label}`
    ]);
    expect(h.at(-1)?.fecha).toBeNull();
    const fechas = h.slice(0, -1).map((x) => x.fecha as string);
    expect(fechas).toEqual([...fechas].sort());
  });
});

describe("visor", () => {
  it("el zoom va de 50 a 300 de a 25 y se frena en los extremos", () => {
    expect(ZOOM).toMatchObject({ min: 50, max: 300, paso: 25, inicial: 100 });
    expect(acercar(100)).toBe(125);
    expect(alejar(100)).toBe(75);
    expect(acercar(300)).toBe(300);
    expect(alejar(50)).toBe(50);
    expect(puedeAcercar(300)).toBe(false);
    expect(puedeAcercar(275)).toBe(true);
    expect(puedeAlejar(50)).toBe(false);
    expect(puedeAlejar(75)).toBe(true);
  });

  it("moverPagina no se sale de 1..total", () => {
    expect(moverPagina(1, -1, 3)).toBe(1);
    expect(moverPagina(1, 1, 3)).toBe(2);
    expect(moverPagina(3, 1, 3)).toBe(3);
    expect(moverPagina(1, 1, 0)).toBe(1);
  });

  it("las dos normas con documento propio tienen tres páginas y el resto una hoja genérica", () => {
    expect(paginasDeNorma(norma(NORMA_VISOR_ID))).toHaveLength(3);
    expect(paginasDeNorma(norma("res-10-2025"))).toHaveLength(3);
    const generica = paginasDeNorma(norma("disp-5-2025"));
    expect(generica.length).toBeGreaterThanOrEqual(2);
    expect(generica[0]?.[0]?.texto).toBe("DISPOSICIÓN 5/2025");
  });

  it("la hoja de la Resolución 10/2025 conserva el texto del documento de ejemplo", () => {
    const texto = paginasDeNorma(norma("res-10-2025"))
      .flat()
      .map((b) => b.texto)
      .join("\n");
    expect(texto).toContain("RESOLUCIÓN 10/2025");
    expect(texto).toContain(
      "VISTO la Ordenanza Nº 1/2024, y CONSIDERANDO que es necesario actualizar los montos,"
    );
    expect(texto).toContain(
      "ARTÍCULO 1°.- Modifícase el artículo 3 de la Ordenanza Nº 1/2024, que queda redactado así:"
    );
    expect(texto).toContain("El monto de cada beca lo fija semestralmente el Consejo Superior.");
  });
});

describe("portada", () => {
  it("«Últimas publicadas» va de la más nueva a la más vieja y se recorta", () => {
    const ult = ultimasPublicadas(NORMAS);
    expect(ult).toHaveLength(ULTIMAS_MAX);
    const fechas = ult.map((n) => n.publicada);
    expect(fechas).toEqual([...fechas].sort().reverse());
    // La más reciente de todos los datos encabeza la lista.
    expect(fechas[0]).toBe(
      NORMAS.map((n) => n.publicada)
        .sort()
        .at(-1)
    );
    expect(ultimasPublicadas(NORMAS, 2)).toHaveLength(2);
    expect(ultimasPublicadas(NORMAS, 0)).toEqual([]);
  });

  it("no muta la lista de entrada y desempata por id a igual fecha", () => {
    const antes = ids(NORMAS);
    ultimasPublicadas(NORMAS);
    expect(ids(NORMAS)).toEqual(antes);
    const a = { ...norma("res-285-2026"), id: "b", publicada: "2030-01-01" };
    const b = { ...norma("res-285-2026"), id: "a", publicada: "2030-01-01" };
    expect(ids(ultimasPublicadas([a, b], 2))).toEqual(["a", "b"]);
  });

  it("sin normas no hay últimas, y los ejemplos son sólo los fijos", () => {
    expect(ultimasPublicadas([])).toEqual([]);
    expect(ejemplosDeBusqueda([])).toEqual([...EJEMPLOS_FIJOS]);
  });

  it("el último ejemplo es la cita de la norma más reciente, derivada de los datos", () => {
    const [reciente] = ultimasPublicadas(NORMAS, 1);
    const ejemplos = ejemplosDeBusqueda(NORMAS);
    expect(ejemplos).toEqual(["residencias estudiantiles", "becas", citaCorta(reciente!)]);
    // Y esa cita, buscada, encuentra la norma.
    expect(ids(buscar(NORMAS, con({ q: ejemplos[2]! })))).toContain(reciente!.id);
  });

  it("la búsqueda viaja en la ruta y vuelve igual, con tildes, espacios y barras", () => {
    expect(paramBusqueda({})).toBe("");
    expect(paramBusqueda({ q: "  ", tipo: "todo" })).toBe("");
    for (const b of [
      { q: "becas", tipo: "todo" as const },
      { q: "", tipo: "Resolución" as const },
      { q: "ord 504/2023 & más", tipo: "Ordenanza" as const }
    ]) {
      expect(busquedaDeParam(paramBusqueda(b))).toEqual(b);
    }
  });

  it("sin parámetro el buscador usa la suya; un tipo inventado se ignora", () => {
    expect(busquedaDeParam("")).toBeNull();
    expect(busquedaDeParam("tipo=Inventado&q=becas")).toEqual({ q: "becas", tipo: "todo" });
  });
});
