import { describe, expect, it } from "vitest";
import { splitByQuery, type KapiHighlightOptions } from "./highlightLogic";

const plano = (text: string, query: string, options?: KapiHighlightOptions) =>
  splitByQuery(text, query, options)
    .map((s) => (s.match ? `[${s.text}]` : s.text))
    .join("");

describe("splitByQuery", () => {
  it("marca cada aparición y deja el resto entero", () => {
    expect(plano("un trámite y otro trámite", "trámite")).toBe("un [trámite] y otro [trámite]");
  });

  it("ignora mayúsculas por defecto, y las respeta cuando se pide", () => {
    expect(plano("Trámite y trámite", "trámite")).toBe("[Trámite] y [trámite]");
    expect(plano("Trámite y trámite", "trámite", { caseSensitive: true })).toBe("Trámite y [trámite]");
  });

  it("conserva el texto ORIGINAL en el segmento marcado, no el de la comparación", () => {
    // Si devolviera el recorte en minúsculas, el resaltado cambiaría lo que se lee.
    const [primero] = splitByQuery("TRÁMITE", "trámite");
    expect(primero).toEqual({ text: "TRÁMITE", match: true });
  });

  it("trata la consulta como TEXTO, nunca como expresión regular", () => {
    /* Es el motivo de que esto sea una función. En una caja de búsqueda se escribe `(` todo el
       tiempo: armar un `RegExp` con eso o tira `SyntaxError` o matchea otra cosa. */
    expect(plano("función foo(bar) y foo(baz)", "foo(")).toBe("función [foo(]bar) y [foo(]baz)");
    expect(plano("a.b y axb", "a.b")).toBe("[a.b] y axb");
    expect(plano("1+1 y 11", "1+1")).toBe("[1+1] y 11");
    expect(() => splitByQuery("texto", "[")).not.toThrow();
  });

  it("sin consulta devuelve el texto en un solo segmento sin marcar", () => {
    expect(splitByQuery("algo", "")).toEqual([{ text: "algo", match: false }]);
  });

  it("sin texto devuelve nada, para que nadie dibuje un `<mark>` vacío", () => {
    expect(splitByQuery("", "x")).toEqual([]);
    expect(splitByQuery("", "")).toEqual([]);
  });

  it("una consulta que no aparece deja el texto en un solo segmento", () => {
    expect(splitByQuery("abc", "z")).toEqual([{ text: "abc", match: false }]);
  });

  it("apariciones pegadas no se funden en un segmento", () => {
    // Fundirlas perdería el dato de cuántas veces apareció, y el `<mark>` se vería igual.
    expect(splitByQuery("aaa", "a")).toEqual([
      { text: "a", match: true },
      { text: "a", match: true },
      { text: "a", match: true }
    ]);
  });

  it("la consulta puede ser el texto entero", () => {
    expect(splitByQuery("hola", "hola")).toEqual([{ text: "hola", match: true }]);
  });

  it("nunca devuelve un segmento vacío", () => {
    for (const [texto, consulta] of [
      ["abcabc", "abc"],
      ["xaax", "a"],
      ["aa", "aa"]
    ] as const) {
      for (const s of splitByQuery(texto, consulta)) expect(s.text).not.toBe("");
    }
  });

  it("los segmentos reconstruyen el texto original, siempre", () => {
    // La propiedad que importa: resaltar no puede perder ni duplicar un carácter.
    for (const [texto, consulta] of [
      ["un trámite y otro", "trámite"],
      ["TRÁMITE trámite", "trámite"],
      ["aaa", "a"],
      ["sin coincidencias", "zzz"],
      ["", "x"],
      ["foo(bar)", "("]
    ] as const) {
      expect(
        splitByQuery(texto, consulta)
          .map((s) => s.text)
          .join("")
      ).toBe(texto);
    }
  });

  /* Lo que encontraron tres consumidores reales: un buscador en español no puede pedirle al usuario
     que escriba las tildes. «tramite» tiene que marcar «trámite», y «TRAMITE» también. */
  it("ignora las tildes por defecto, y conserva el texto original en la marca", () => {
    expect(plano("un trámite y otro tramite", "tramite")).toBe("un [trámite] y otro [tramite]");
    expect(plano("Ñandú y ñandu", "NANDU")).toBe("[Ñandú] y [ñandu]");
    expect(plano("un trámite", "trámite")).toBe("un [trámite]");
  });

  it("respeta las tildes cuando se pide", () => {
    expect(plano("un trámite y otro tramite", "tramite", { accentSensitive: true })).toBe(
      "un trámite y otro [tramite]"
    );
  });

  it("una tilde ya descompuesta (NFD) en el texto queda dentro de la marca", () => {
    // `e` + U+0301: si la marca cortara antes del acento, el acento quedaría suelto afuera.
    const texto = "cafe\u0301 solo";
    const [primero] = splitByQuery(texto, "cafe");
    expect(primero).toEqual({ text: "cafe\u0301", match: true });
  });

  it("en modo palabras marca cada palabra de la consulta, en cualquier orden", () => {
    expect(plano("Reglamento de trámites académicos", "academicos tramites", { words: true })).toBe(
      "Reglamento de [trámites] [académicos]"
    );
  });

  it("en modo palabras gana la palabra más larga que empieza en el mismo lugar", () => {
    expect(plano("trámites", "tram tramites", { words: true })).toBe("[trámites]");
  });

  it("en modo palabras los espacios de más no marcan nada", () => {
    expect(plano("a b", "  ", { words: true })).toBe("a b");
    expect(plano("uno dos", " uno  ", { words: true })).toBe("[uno] dos");
  });

  it("sin modo palabras la consulta es una frase", () => {
    expect(plano("trámites académicos", "academicos tramites")).toBe("trámites académicos");
  });

  it("los segmentos reconstruyen el texto original con tildes y palabras", () => {
    for (const [texto, consulta] of [
      ["Ñandú İstanbul cafe\u0301", "nandu istanbul cafe"],
      ["aéa", "e"]
    ] as const) {
      expect(
        splitByQuery(texto, consulta, { words: true })
          .map((s) => s.text)
          .join("")
      ).toBe(texto);
    }
  });
});
