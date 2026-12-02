// Gate de orden del CSS por componente (lo usa `src/styles/cssOrder.test.ts`).
//
// Con la condición `kapi-css` el bundler del consumidor decide en qué orden quedan las hojas, y
// Vite enlaza el CSS de los chunks compartidos ANTES que el de la entrada, que es donde la app
// importa `@kapiuara/ui/base.css`. O sea que la base puede cargar ÚLTIMA. Si una regla de la base y
// una de un CSS co-locado pegan en el mismo elemento, empatan en especificidad y fijan la misma
// propiedad, gana la que el bundler haya puesto después: en el build de producción del Portal
// `.kapi .kapi-panelcard { padding }` (base) le ganó a `.kapi .kapi-panelcard--flush { padding: 0 }`
// (`KapiCard.css`). En dev no se ve: el servidor inyecta en orden de imports.
//
// Esto es puro (texto in, pares out) para poder probar el parser con fragmentos chicos.

/** Saca comentarios. */
export const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Parte `text` en los caracteres que cumplen `isCut`, sin cortar dentro de paréntesis ni corchetes. */
export const splitTopLevel = (text, isCut) => {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const ch of text) {
    if (ch === "(" || ch === "[") depth++;
    if (ch === ")" || ch === "]") depth--;
    if (depth === 0 && isCut(ch)) {
      parts.push(current);
      current = "";
    } else current += ch;
  }
  parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
};

const splitList = (selectors) => splitTopLevel(selectors, (ch) => ch === ",");

/** At-rules cuyo contenido no son reglas de estilo con selectores de elementos. */
const OPAQUE_AT_RULE = /^@(keyframes|-webkit-keyframes|font-face|property|counter-style|page)\b/;

/**
 * Reglas de estilo de una hoja, con el anidado resuelto. Cada regla trae su selector completo (uno
 * por cada selector de la lista), la especificidad con la semántica de CSS Nesting (el padre cuenta
 * como `:is(lista del padre)`, o sea el máximo de la lista), las propiedades que declara y el
 * contexto condicional (`@media …`, `@supports …`, `@starting-style`) en que vive, `""` si ninguno.
 */
export const parseRules = (css) => {
  const text = stripComments(css);
  const out = [];
  const walk = (start, end, parents, context) => {
    let i = start;
    let declStart = start;
    while (i < end) {
      const ch = text[i];
      if (ch === ";") {
        declStart = i + 1;
        i++;
        continue;
      }
      if (ch === "}") {
        declStart = i + 1;
        i++;
        continue;
      }
      if (ch !== "{") {
        i++;
        continue;
      }
      const prelude = text.slice(declStart, i).trim();
      let depth = 1;
      let j = i + 1;
      while (j < end && depth) {
        if (text[j] === "{") depth++;
        else if (text[j] === "}") depth--;
        j++;
      }
      const bodyStart = i + 1;
      const bodyEnd = j - 1;
      if (prelude.startsWith("@")) {
        if (!OPAQUE_AT_RULE.test(prelude)) {
          const ctx = [context, prelude.replace(/\s+/g, " ")].filter(Boolean).join(" ");
          walk(bodyStart, bodyEnd, parents, ctx);
        }
      } else {
        const own = splitList(prelude).map((sel) => sel.replace(/\s+/g, " "));
        const resolved = parents
          ? own.flatMap((sel) =>
              parents.list.map((parent) =>
                sel.includes("&") ? sel.replaceAll("&", parent) : `${parent} ${sel}`
              )
            )
          : own;
        const parentSpec = parents ? parents.spec : [0, 0, 0];
        const specs = own.map((sel) => {
          const ownSpec = specificity(sel.replaceAll("&", ""));
          return addSpec(ownSpec, parentSpec);
        });
        const props = declaredProps(text.slice(bodyStart, bodyEnd));
        if (props.size) {
          own.forEach((_, k) => {
            const forOwn = parents
              ? resolved.slice(k * parents.list.length, (k + 1) * parents.list.length)
              : [resolved[k]];
            for (const selector of forOwn) out.push({ selector, specificity: specs[k], props, context });
          });
        }
        const nested = { list: resolved, spec: maxSpec(specs.map((s) => s)) };
        walk(bodyStart, bodyEnd, nested, context);
      }
      i = j;
      declStart = j;
    }
  };
  walk(0, text.length, null, "");
  return out;
};

/** Propiedades declaradas en el cuerpo de una regla (nombre → valor y si es `!important`), sin las de sus reglas anidadas. */
const declaredProps = (body) => {
  let flat = "";
  let depth = 0;
  for (const ch of body) {
    if (ch === "{") depth++;
    if (depth === 0) flat += ch;
    if (ch === "}") {
      depth--;
      flat += ";";
    }
  }
  const props = new Map();
  for (const part of flat.split(";")) {
    const m = /^\s*(-?[a-z][a-z0-9-]*)\s*:([\s\S]*)$/i.exec(part);
    if (!m || part.includes("{")) continue;
    const raw = m[2].replace(/\s+/g, " ").trim();
    const important = /!\s*important$/i.test(raw);
    props.set(m[1].toLowerCase(), { value: raw.replace(/\s*!\s*important$/i, ""), important });
  }
  return props;
};

const addSpec = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const cmpSpec = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const maxSpec = (list) => list.reduce((m, s) => (cmpSpec(s, m) > 0 ? s : m), [0, 0, 0]);

/** Contenido de un paréntesis que empieza en `open` (índice del `(`) y el índice de su `)`. */
const parenAt = (text, open) => {
  let depth = 0;
  for (let k = open; k < text.length; k++) {
    if (text[k] === "(") depth++;
    if (text[k] === ")" && --depth === 0) return { inner: text.slice(open + 1, k), close: k };
  }
  return { inner: text.slice(open + 1), close: text.length - 1 };
};

/**
 * Especificidad `[ids, clases/atributos/pseudoclases, tipos/pseudoelementos]` de UN selector
 * (sin coma afuera). `:where()` vale 0; `:is()`, `:not()` y `:has()` valen lo de su argumento más
 * específico; `:nth-child(…)` cuenta como una pseudoclase.
 */
export const specificity = (selector) => {
  let a = 0;
  let b = 0;
  let c = 0;
  const s = selector;
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === "#") {
      a++;
      i++;
      while (i < s.length && /[\w-]/.test(s[i])) i++;
    } else if (ch === ".") {
      b++;
      i++;
      while (i < s.length && /[\w-]/.test(s[i])) i++;
    } else if (ch === "[") {
      b++;
      while (i < s.length && s[i] !== "]") i++;
      i++;
    } else if (ch === ":") {
      const element = s[i + 1] === ":";
      i += element ? 2 : 1;
      let name = "";
      while (i < s.length && /[\w-]/.test(s[i])) name += s[i++];
      let inner = null;
      if (s[i] === "(") {
        const p = parenAt(s, i);
        inner = p.inner;
        i = p.close + 1;
      }
      if (element || /^(before|after|first-line|first-letter)$/.test(name)) c++;
      else if (name === "where") {
        /* vale 0 */
      } else if (name === "is" || name === "not" || name === "has" || name === "matches") {
        const max = maxSpec(splitList(inner ?? "").map(specificity));
        a += max[0];
        b += max[1];
        c += max[2];
      } else b++;
    } else if (/[a-zA-Z]/.test(ch)) {
      c++;
      while (i < s.length && /[\w-]/.test(s[i])) i++;
    } else i++;
  }
  return [a, b, c];
};

/**
 * Sujeto de un selector: el último compuesto, con las clases que lo nombran (sin lo que va entre
 * paréntesis: `:not(.x)` no dice que el elemento sea `.x`) y su pseudoelemento. Un modificador BEM
 * `.x--m` va en el mismo elemento que `.x`, así que su sujeto incluye también `x`.
 */
export const subjectOf = (selector) => {
  const compounds = splitTopLevel(selector, (ch) => /[\s>+~]/.test(ch));
  const last = compounds[compounds.length - 1] ?? "";
  const pseudoElement =
    /::?(before|after|backdrop|placeholder|marker|selection|first-line|first-letter|-webkit-[\w-]+)\b/.exec(
      last
    )?.[1];
  let bare = "";
  let depth = 0;
  for (const ch of last) {
    if (ch === "(") depth++;
    if (depth === 0) bare += ch;
    if (ch === ")") depth--;
  }
  const classes = new Set([...bare.matchAll(/\.([\w-]+)/g)].map((m) => m[1]));
  const withRoots = new Set(classes);
  for (const cls of classes) if (cls.includes("--")) withRoots.add(cls.split("--")[0]);
  return { classes, withRoots, pseudoElement: pseudoElement ?? "" };
};

/** Atributos con valor (`[x="v"]`) de cada compuesto que lleva clase, indexados por esa clase. */
const attrsByClass = (selector) => {
  const out = new Map();
  for (const compound of splitTopLevel(selector, (ch) => /[\s>+~]/.test(ch))) {
    const attrs = [...compound.matchAll(/\[\s*([\w-]+)\s*=\s*"?([^"\]]*)"?\s*\]/g)].map((m) => [m[1], m[2]]);
    if (!attrs.length) continue;
    for (const [, cls] of compound.replace(/\([^)]*\)/g, "").matchAll(/\.([\w-]+)/g)) {
      out.set(cls, [...(out.get(cls) ?? []), ...attrs]);
    }
  }
  return out;
};

/**
 * Dos selectores que piden, en el compuesto de una misma clase, el mismo atributo con valores
 * distintos (`.kapi-seg__btn[data-tone="info"] …` y `.kapi-seg__btn[data-tone="family"] …`) no
 * pegan en el mismo elemento: se supone que esa clase no se anida dentro de sí misma.
 */
const exclusiveAttrs = (a, b) => {
  const ia = attrsByClass(a);
  const ib = attrsByClass(b);
  for (const [cls, attrs] of ia) {
    const other = ib.get(cls);
    if (!other) continue;
    if (attrs.some(([name, value]) => other.some(([n, v]) => n === name && v !== value))) return true;
  }
  return false;
};

/**
 * Pares que dependen del orden de carga: una regla co-locada y una de la base que (1) pegan en el
 * mismo elemento —las clases del sujeto de la base están todas en el sujeto co-locado, contando el
 * modificador BEM, y no piden el mismo atributo con valores distintos en la misma clase; el contexto de arriba no se
 * mira, así que dos reglas con ancestros que nunca se dan juntos también aparecen y van a la lista
 * de excepciones con su motivo—, (2) tienen la misma
 * especificidad, (3) fijan al menos una propiedad en común con valores DISTINTOS y la misma
 * importancia (un `!important` gana sin importar el orden, y dos reglas que fijan el mismo valor no
 * dependen de cuál cargue después) y (4) pueden aplicar a la vez: el mismo contexto condicional, o
 * uno de los dos sin condición (una regla en `@media` empata con la base cuando la media se cumple).
 *
 * `base` y `colocated` son `{ file, css }[]`.
 */
export const findOrderTies = (base, colocated) => {
  const baseRules = base.flatMap(({ file, css }) =>
    parseRules(css).map((rule) => ({ ...rule, file, subject: subjectOf(rule.selector) }))
  );
  const ties = [];
  const seen = new Set();
  for (const { file, css } of colocated) {
    for (const rule of parseRules(css)) {
      const subject = subjectOf(rule.selector);
      for (const b of baseRules) {
        if (!b.subject.classes.size) continue;
        if (b.subject.pseudoElement !== subject.pseudoElement) continue;
        if (![...b.subject.classes].every((cls) => subject.withRoots.has(cls))) continue;
        if (exclusiveAttrs(b.selector, rule.selector)) continue;
        if (cmpSpec(b.specificity, rule.specificity) !== 0) continue;
        if (b.context && rule.context && b.context !== rule.context) continue;
        const shared = [...rule.props]
          .filter(([name, decl]) => {
            const other = b.props.get(name);
            return other && other.important === decl.important && other.value !== decl.value;
          })
          .map(([name]) => name)
          .sort();
        if (!shared.length) continue;
        const key = `${file} | ${rule.selector} | ${b.selector}`;
        if (seen.has(key)) continue;
        seen.add(key);
        ties.push({
          file,
          selector: rule.selector,
          baseFile: b.file,
          baseSelector: b.selector,
          props: shared
        });
      }
    }
  }
  return ties;
};

/** Clave estable de un par, la misma que usa la lista de excepciones. */
export const tieKey = (tie) => `${tie.file} ${tie.selector} ~ ${tie.baseSelector}`;
