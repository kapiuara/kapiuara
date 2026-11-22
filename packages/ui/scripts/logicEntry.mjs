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

/*
 * Todas las formas que traen un módulo, no sólo `from`. Un `import "./x"` DE EFECTO no tiene
 * `from`, así que con el patrón anterior era invisible: un módulo con `import "react"` pasaba el
 * gate en verde y la promesa de `/logic` rompía en el consumidor. Lo encontró el review nativo.
 * Cubre `from "x"`, `import "x"` e `import("x")` dinámico.
 */
const DESDE = /(?:\bfrom|\bimport)\s*\(?\s*["']([^"']+)["']/g;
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

/**
 * Los nombres que un módulo declara y exporta.
 *
 * Cubre `const`, `let`, `var`, `function`, `function*`, `class` y el `async function`. Con sólo
 * `const|function|class`, un `export async function` o un `export let` eran invisibles y el nombre
 * se descartaba en silencio. Hoy no hay ninguno en `src/`, así que era latente, pero el modo de
 * falla era el silencioso. Lo encontró el review nativo.
 */
export const exportsDe = (texto) => [
  ...new Set(
    [...texto.matchAll(/^export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/gm)].map(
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
  /*
   * Los bloques se ESCANEAN, no se matchean con `[^}]*`: una llave dentro de un JSDoc del bloque
   * hacía fallar el patrón y se perdían TODOS los nombres de ese bloque, en silencio. Medido: un
   * `/** usa { algo } *\/` dejaba el bloque entero en cero. Lo encontró el review nativo.
   */
  const bloquesDe = (texto) => {
    const out = [];
    const INICIO = /export\s*\{/g;
    for (const m of texto.matchAll(INICIO)) {
      let i = m.index + m[0].length;
      let nivel = 1;
      let enBloque = false;
      let enLinea = false;
      while (i < texto.length && nivel > 0) {
        const dos = texto.slice(i, i + 2);
        if (enBloque) {
          if (dos === "*/") { enBloque = false; i += 2; continue; }
        } else if (enLinea) {
          if (texto[i] === "\n") enLinea = false;
        } else if (dos === "/*") { enBloque = true; i += 2; continue; }
        else if (dos === "//") { enLinea = true; i += 2; continue; }
        else if (texto[i] === "{") nivel += 1;
        else if (texto[i] === "}") nivel -= 1;
        i += 1;
      }
      if (nivel !== 0) continue;
      const lista = texto.slice(m.index + m[0].length, i - 1);
      const cola = /^\s*from\s*["']([^"']+)["']/.exec(texto.slice(i));
      if (cola !== null) out.push([lista, cola[1]]);
    }
    return out;
  };
  const out = new Map();
  for (const [ruta, texto] of Object.entries(barriles)) {
    // Sin los `export type`: un tipo no existe en runtime y no puede salir por `/logic`.
    const limpio = texto.replace(/export\s+type\s*\{[^}]*\}\s*from\s*["'][^"']+["'];?/g, "");
    for (const [lista, id] of bloquesDe(limpio)) {
      const destino = resolver(ruta, id);
      if (!destino) continue;
      /* Se recorre la lista en ORDEN, alternando comentarios e identificadores: un comentario
         aplica al nombre que le sigue. Partir por coma NO sirve, y el error es silencioso: un
         JSDoc trae comas adentro, así que el comentario se parte en pedazos y el `@deprecated`
         termina pegado al nombre equivocado. Pasó: descartó 109 exports buenos y dejó pasar tres
         deprecados. */
      let comentario = "";
      /* Se reconocen las TRES formas: bloque `/* *\/`, línea `//` e identificador. Reconociendo
         sólo el bloque, las palabras de un comentario `//` entran como nombres de export: medido,
         este barril entregaba `describe` y `countdownLogic` como exports. Una palabra que coincida
         con un nombre público lo mapea al módulo equivocado, que es el defecto del que ya salieron
         `formatCount` y compañía. Un `//` tampoco es un JSDoc: no marca deprecado. */
      for (const [, bloque, linea, nombre] of lista.matchAll(
        /(\/\*[\s\S]*?\*\/)|(\/\/[^\n]*)|([A-Za-z_$][\w$]*(?:\s+as\s+[A-Za-z_$][\w$]*)?)/g
      )) {
        if (bloque !== undefined) {
          comentario = bloque;
          continue;
        }
        if (linea !== undefined) continue;
        /* Un `a as b` se indexa por `b`, el nombre PÚBLICO, guardando `a` para poder reexportarlo.
           Indexando por el de adentro, el nombre no está en la lista pública y se descarta en
           silencio. Lo encontró el review nativo mirando
           `breakdown as countdownBreakdown` y `describe as describeCountdown`
           (`components/feedback/index.ts`).

           OJO, porque acá antes decía otra cosa y era falso: esos DOS siguen fuera de `/logic`, y
           está bien que lo estén, porque su JSDoc los marca `@deprecated`. No los excluye este
           índice sino el filtro de deprecados. El comentario anterior afirmaba que faltaban por
           este bug, y un revisor razonó desde esa afirmación y reportó un gate roto que no estaba
           roto. Un comentario que miente cuesta igual que un test que miente. */
        const partes = nombre.trim().split(/\s+as\s+/);
        const limpio = partes[partes.length - 1];
        const interno = partes[0];
        /* Un alias `@deprecated` NO entra. `/logic` es una entrada NUEVA, y meter en ella nombres
           ya marcados para irse en 1.0 es publicar deuda recién estrenada: el consumidor que la
           adopta hoy escribe código a migrar antes de la 1.0, con el nombre canónico ahí al lado.
           Siguen saliendo por `@kapiuara/ui`, donde ya existían. */
        if (!/@deprecated/.test(comentario)) out.set(limpio, { ruta: destino, interno });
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
  const visto = new Map();
  for (const [nombre, { ruta, interno }] of origenDeCadaExport(barriles, resolver)) {
    if (!publicos.has(nombre) || !sinReact.has(ruta)) continue;
    if (!exportsDe(archivos[ruta]).includes(interno)) continue;
    if (deprecadoEnLaFuente(archivos[ruta], interno)) continue;
    /* Dos orígenes para el mismo nombre público se gritan, no se resuelven: el mapa se quedaba con
       el último en silencio, y eso entrega una función distinta de la que da el barrel. Hoy no
       pasa en ningún nombre (medido), así que es una red, no un arreglo. */
    if (visto.has(nombre) && visto.get(nombre) !== ruta) {
      throw new Error(
        `«${nombre}» sale de dos módulos distintos (${visto.get(nombre)} y ${ruta}); elegí uno en el barril`
      );
    }
    visto.set(nombre, ruta);
    const rel = "./" + relative(raiz, ruta).replace(/\\/g, "/").replace(/\.tsx?$/, "");
    const salida = interno === nombre ? nombre : `${interno} as ${nombre}`;
    out.set(rel, [...(out.get(rel) ?? []), salida]);
  }
  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([r, n]) => [r, [...n].sort()]));
};

/** El conjunto que un barril YA ESCRITO declara, en la misma forma, para poder compararlos. */
export const conjuntoDelArchivo = (texto) => {
  const out = new Map();
  for (const [, lista, id] of texto.matchAll(/export\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    /* `a as b` es UNA unidad. Tomando identificadores sueltos, la palabra clave `as` entra como
       nombre y la ida y vuelta nunca coincide: medido, `{ corto as KapiLargo, otro }` volvía como
       ["KapiLargo","as","corto","otro"]. El gate de frescura quedaría roto para siempre el día que
       exista un alias no deprecado, pidiendo regenerar sin que eso lo arregle. Lo encontró el
       review nativo, y era el agujero de MI propio arreglo del alias. */
    const nombres = [
      ...lista.matchAll(/[A-Za-z_$][\w$]*(?:\s+as\s+[A-Za-z_$][\w$]*)?/g)
    ]
      .map(([n]) => n.replace(/\s+/g, " "))
      .sort();
    out.set(id, nombres);
  }
  return new Map([...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
};
