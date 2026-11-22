/*
 * Qué entra en `@kapiuara/ui/logic`: la parte de la API pública que NO necesita React.
 *
 * Por qué existe el subpaquete. Hoy, para usar `isValidCuit` en un script, un backend o un test
 * de otra app, hay que importar el barrel entero y con él React. Eso vuelve inviable lo que esta
 * librería ya puede dar: el dígito verificador del CUIT, el formato de moneda, el diff, el
 * contraste WCAG. Son reglas que no cambian con el tiempo y que hoy cada front reescribe.
 *
 * Por qué se DERIVA y no se escribe a mano. El conjunto es "todo export público cuyo módulo no
 * llega a React por ningún camino de imports", y eso es una propiedad del grafo, no una lista de
 * opiniones. Escrita a mano se desincroniza en el primer `import { useState }` que alguien agregue
 * a un archivo de lógica: el subpaquete seguiría prometiendo que no necesita React y rompería en
 * el consumidor, no acá. Derivarla deja que un test lo verifique en las dos direcciones.
 */
import { readFileSync } from "node:fs";
import { join, dirname, relative } from "node:path";

const DESDE = /from\s*["']([^"']+)["']/g;
const ES_REACT = /^react(-dom)?($|\/)/;

/**
 * Los imports relativos de un módulo, resueltos CONTRA EL MAPA que se recibe y no contra el disco.
 *
 * Esa diferencia es lo que hace testeable a `modulosSinReact`: resolviendo con `existsSync`, la
 * función sólo se puede probar contra el repo real, y entonces sus casos difíciles —un ciclo, una
 * cadena transitiva— no se pueden escribir como fixture.
 */
const vecinosDe = (archivo, texto, conocidos) => {
  const out = [];
  for (const [, id] of texto.matchAll(DESDE)) {
    if (!id.startsWith(".")) continue;
    const base = join(dirname(archivo), id);
    for (const ext of [".ts", ".tsx", "/index.ts"]) {
      if (conocidos.has(base + ext)) {
        out.push(base + ext);
        break;
      }
    }
  }
  return out;
};

/** `true` si el módulo importa react o react-dom directamente. */
export const importaReact = (texto) =>
  [...texto.matchAll(DESDE)].some(([, id]) => ES_REACT.test(id));

/**
 * Los módulos que NO llegan a React por ningún camino, dado un mapa `ruta -> contenido`.
 *
 * Transitivo a propósito: un archivo de lógica que importa un hook que importa React arrastra
 * React igual, y es el caso que se escapa leyendo sólo la primera línea de cada archivo.
 */
export const modulosSinReact = (archivos) => {
  const grafo = new Map();
  const directos = new Set();
  const conocidos = new Set(Object.keys(archivos));
  for (const [ruta, texto] of Object.entries(archivos)) {
    grafo.set(ruta, vecinosDe(ruta, texto, conocidos));
    if (importaReact(texto)) directos.add(ruta);
  }
  const cache = new Map();
  const llega = (ruta, enCamino = new Set()) => {
    if (cache.has(ruta)) return cache.get(ruta);
    if (enCamino.has(ruta)) return false; // ciclo: no aporta React por sí mismo
    if (directos.has(ruta)) return true;
    enCamino.add(ruta);
    const r = (grafo.get(ruta) ?? []).some((v) => llega(v, enCamino));
    enCamino.delete(ruta);
    // Sólo se cachea fuera de un ciclo: adentro el resultado depende del camino.
    if (enCamino.size === 0) cache.set(ruta, r);
    return r;
  };
  return [...grafo.keys()].filter((ruta) => !llega(ruta)).sort();
};

/**
 * `true` si la DECLARACIÓN de ese nombre lleva `@deprecated` en su JSDoc.
 *
 * Hay que mirar los dos lugares, no uno: `formatCount` lo lleva en el barril y `resolveOpen` en su
 * declaración. Mirando sólo el barril, tres deprecados se colaban a una entrada nueva.
 */
export const deprecadoEnLaFuente = (texto, nombre) => {
  const decl = new RegExp(`export\\s+(?:const|function|class)\\s+${nombre}\\b`).exec(texto);
  if (decl === null) return false;
  /* El comentario que cuenta es el que está PEGADO a la declaración. Un cuantificador
     perezoso no sirve: se estira hasta un JSDoc anterior y contagia su `@deprecated` al
     nombre siguiente, y eso lo caza su test. La alternativa de abajo prohíbe un cierre de
     comentario dentro del cuerpo, así que agarra el último y no uno de más arriba.
     (Y este comentario no escribe ese cierre literal: adentro de un bloque lo cerraría acá.) */
  const previo = /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*$/.exec(texto.slice(0, decl.index));
  return previo !== null && /@deprecated/.test(previo[1]);
};

/** Los `export const`/`function`/`class` de un módulo. */
export const exportsDe = (texto) => [
  ...new Set(
    [...texto.matchAll(/^export\s+(?:const|function|class)\s+([A-Za-z_$][\w$]*)/gm)].map(
      ([, n]) => n
    )
  )
];

/**
 * De qué módulo sale cada nombre público, leído de los BARRILES y no de dónde esté definido.
 *
 * La diferencia no es teórica: hay tres nombres definidos en dos módulos distintos
 * (`formatCount`, `formatFileSize`, `isActivationKey`), y en los tres casos el público es uno solo.
 * Eligiendo por "quién define ese nombre" se le entrega al consumidor una función DISTINTA de la
 * que le da `@kapiuara/ui`, con la misma firma y otro comportamiento. Es el tipo de error que no
 * falla en ningún test y aparece en producción.
 */
export const origenDeCadaExport = (barriles, resolver) => {
  const BLOQUE = /export\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
  const out = new Map();
  for (const [ruta, texto] of Object.entries(barriles)) {
    // Sin los `export type`: un tipo no existe en runtime y no puede salir por `/logic`.
    const limpio = texto.replace(/export\s+type\s*\{[^}]*\}\s*from\s*["'][^"']+["'];?/g, "");
    for (const [, lista, id] of limpio.matchAll(BLOQUE)) {
      const destino = resolver(ruta, id);
      if (!destino) continue;
      /* Se recorre la lista en ORDEN, alternando comentarios e identificadores: un comentario
         aplica al nombre que le sigue. Partir por coma NO sirve, y el error es silencioso: un
         JSDoc trae comas adentro, así que el comentario se parte en pedazos y el `@deprecated`
         termina pegado al nombre equivocado. Pasó: descartó 109 exports buenos y dejó pasar tres
         deprecados. */
      let comentario = "";
      for (const [, bloque, nombre] of lista.matchAll(
        /(\/\*[\s\S]*?\*\/)|([A-Za-z_$][\w$]*(?:\s+as\s+[A-Za-z_$][\w$]*)?)/g
      )) {
        if (bloque !== undefined) {
          comentario = bloque;
          continue;
        }
        const limpio = nombre.trim().split(/\s+as\s+/)[0];
        /* Un alias `@deprecated` NO entra. `/logic` es una entrada NUEVA, y meter en ella nombres
           ya marcados para irse en 1.0 es publicar deuda recién estrenada: el consumidor que la
           adopta hoy escribe código a migrar antes de la 1.0, con el nombre canónico ahí al lado.
           Siguen saliendo por `@kapiuara/ui`, donde ya existían. */
        if (!/@deprecated/.test(comentario)) out.set(limpio, destino);
        comentario = "";
      }
    }
  }
  return out;
};

/** El texto del barril, desde el mapa de `conjuntoEsperado`. */
export const textoDelBarril = (conjunto) =>
  [...conjunto].map(([rel, nombres]) => `export { ${nombres.join(", ")} } from "${rel}";`).join("\n") +
  "\n";

/** Lee un árbol de `.ts`/`.tsx` de fuente (sin tests ni declaraciones). */
export const leerFuente = (walk, raiz) =>
  Object.fromEntries(
    walk(raiz)
      .filter((f) => /\.tsx?$/.test(f) && !f.includes(".test.") && !f.endsWith(".d.ts"))
      .map((f) => [f, readFileSync(f, "utf8")])
  );

/**
 * El CONJUNTO que debe exportar `src/logic.ts`: un mapa de ruta relativa a nombres ordenados.
 *
 * Devuelve el conjunto y no el texto a propósito. Prettier reescribe el archivo generado después de
 * generarlo —57 líneas pasan a 104, porque parte las listas largas—, así que un gate que compare
 * bytes falla por el formateo y no por el contenido. Lo que importa es qué sale de dónde.
 *
 * Es una sola función con dos llamadores, el generador y su test, también a propósito: con una
 * copia en cada uno, el test deja de verificar al generador y verifica a su propia copia. Se
 * desincronizan y queda verde con el archivo mal, que es el defecto que el gate intenta evitar.
 */
export const conjuntoEsperado = (archivos, raiz, publicos) => {
  const conocidos = new Set(Object.keys(archivos));
  const resolver = (desde, id) => {
    if (!id.startsWith(".")) return null;
    const base = join(dirname(desde), id);
    for (const ext of [".ts", ".tsx", "/index.ts"]) if (conocidos.has(base + ext)) return base + ext;
    return null;
  };
  const barriles = Object.fromEntries(
    Object.entries(archivos).filter(([r]) => r.endsWith("index.ts"))
  );
  const sinReact = new Set(modulosSinReact(archivos));
  const out = new Map();
  for (const [nombre, ruta] of origenDeCadaExport(barriles, resolver)) {
    if (!publicos.has(nombre) || !sinReact.has(ruta)) continue;
    if (!exportsDe(archivos[ruta]).includes(nombre)) continue;
    if (deprecadoEnLaFuente(archivos[ruta], nombre)) continue;
    const rel = "./" + relative(raiz, ruta).replace(/\\/g, "/").replace(/\.tsx?$/, "");
    out.set(rel, [...(out.get(rel) ?? []), nombre]);
  }
  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([r, n]) => [r, [...n].sort()]));
};

/** El conjunto que un barril YA ESCRITO declara, en la misma forma, para poder compararlos. */
export const conjuntoDelArchivo = (texto) => {
  const out = new Map();
  for (const [, lista, id] of texto.matchAll(/export\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    const nombres = [...lista.matchAll(/[A-Za-z_$][\w$]*/g)].map(([n]) => n).sort();
    out.set(id, nombres);
  }
  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
};
