// Props reference extractor: reads the TypeScript source of @kapiuara/ui and returns, for every exported
// `Kapi*` component, its own props (type text, required, default, JSDoc, @deprecated) plus a one-line
// summary of the native attributes it passes through. Consumed by the demo through a Vite virtual
// module (see vite.demo.config.ts), so nothing generated is committed.
import { relative } from "node:path";
import ts from "typescript";

const COMPONENT_NAME = /^Kapi[A-Z]/;

/** Options for in-memory fixtures and the fallback when no tsconfig is given. */
const DEFAULT_OPTIONS = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  lib: ["lib.es2023.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  types: [],
  strict: true,
  skipLibCheck: true,
  noEmit: true
};

/**
 * Builds a Program whose root files are `sources` ({ absolutePath: text }), served from memory on top
 * of the real file system (so `react` types still resolve from node_modules). Used by the tests.
 */
export const createProgramFromSources = (sources, options = DEFAULT_OPTIONS) => {
  const host = ts.createCompilerHost(options, true);
  const has = (file) => Object.prototype.hasOwnProperty.call(sources, file);
  const { getSourceFile, fileExists, readFile, directoryExists } = host;
  const dirs = Object.keys(sources).map((file) => file.replace(/[\\/][^\\/]*$/, ""));
  host.directoryExists = (dir) =>
    dirs.some((d) => d === dir || d.startsWith(dir + "/")) || (directoryExists?.call(host, dir) ?? true);
  host.getSourceFile = (file, languageVersion, ...rest) =>
    has(file)
      ? ts.createSourceFile(file, sources[file], languageVersion, true)
      : getSourceFile.call(host, file, languageVersion, ...rest);
  host.fileExists = (file) => has(file) || fileExists.call(host, file);
  host.readFile = (file) => (has(file) ? sources[file] : readFile.call(host, file));
  return ts.createProgram(Object.keys(sources), options, host);
};

/** Builds a Program for `entry` with the compiler options of `tsconfigPath`. */
export const createProgramFromConfig = (entry, tsconfigPath) => {
  const { config, error } = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
  if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));
  const dir = tsconfigPath.replace(/[\\/][^\\/]*$/, "");
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, dir);
  return ts.createProgram([entry], { ...options, noEmit: true });
};

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

/** `(x)` → `x` only when one pair of parentheses wraps the whole text (`(a) | (b)` stays). */
const unwrapParens = (text) => {
  if (!text.startsWith("(") || !text.endsWith(")")) return text;
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")") depth--;
    if (depth === 0 && i < text.length - 1) return text;
  }
  return text.slice(1, -1).trim();
};

/** Drops `| undefined` (explicit under `exactOptionalPropertyTypes`) and the parentheses it needed. */
const stripUndefined = (text) => {
  const stripped = text.replace(/\s*\|\s*undefined$/, "").replace(/^undefined\s*\|\s*/, "");
  return stripped === text ? text : unwrapParens(stripped);
};

/**
 * Text of a type node as written, minus the `| undefined` of the optional members of the inline type
 * literals inside it (`{ key: string; hidden?: boolean | undefined }` reads `hidden?: boolean`): the
 * `?` already says it, same as for the prop itself.
 */
const typeNodeText = (typeNode) => {
  const sourceFile = typeNode.getSourceFile();
  const offset = typeNode.getStart(sourceFile);
  const cuts = [];
  const visit = (node) => {
    if (ts.isPropertySignature(node) && node.questionToken && node.type && ts.isUnionTypeNode(node.type)) {
      const members = node.type.types;
      const last = members[members.length - 1];
      if (members.length > 1 && last.kind === ts.SyntaxKind.UndefinedKeyword) {
        cuts.push([members[members.length - 2].getEnd(), last.getEnd()]);
        // `((id: string) => void) | undefined` → the parentheses were only there for the union.
        const only = members.length === 2 ? members[0] : null;
        if (only && ts.isParenthesizedTypeNode(only)) {
          cuts.push([only.getStart(sourceFile), only.type.getStart(sourceFile)]);
          cuts.push([only.type.getEnd(), only.getEnd()]);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(typeNode, visit);
  let text = typeNode.getText(sourceFile);
  for (const [from, to] of cuts.sort((a, b) => b[0] - a[0]))
    text = text.slice(0, from - offset) + text.slice(to - offset);
  return text;
};

const isNativeFile = (program, sourceFile) =>
  program.isSourceFileDefaultLibrary(sourceFile) ||
  program.isSourceFileFromExternalLibrary(sourceFile) ||
  /[\\/]node_modules[\\/]/.test(sourceFile.fileName);

const tagText = (tag) => oneLine(ts.displayPartsToString(tag.text ?? []));

/** Unwraps `X as Y`, `(X)`, `X satisfies Y` and identifiers down to the implementing function. */
const findImplementation = (checker, node, depth = 0) => {
  if (!node || depth > 6) return null;
  if (ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node))
    return node;
  if (ts.isVariableDeclaration(node)) return findImplementation(checker, node.initializer, depth + 1);
  if (ts.isAsExpression(node) || ts.isParenthesizedExpression(node) || ts.isSatisfiesExpression(node))
    return findImplementation(checker, node.expression, depth + 1);
  if (ts.isIdentifier(node)) {
    const symbol = checker.getSymbolAtLocation(node);
    return findImplementation(checker, symbol?.valueDeclaration, depth + 1);
  }
  return null;
};

/** `{ a = 1, b: alias = "x" }` → Map { a → "1", b → '"x"' }. */
const bindingDefaults = (pattern, into) => {
  for (const element of pattern.elements) {
    if (element.dotDotDotToken || !element.initializer) continue;
    const key = element.propertyName ?? element.name;
    if (ts.isIdentifier(key) || ts.isStringLiteral(key))
      into.set(key.text, oneLine(element.initializer.getText()));
  }
};

/** Defaults from destructuring the first parameter, or from `const { … } = props` at the top of the body. */
const destructuringDefaults = (fn) => {
  const defaults = new Map();
  const param = fn?.parameters[0];
  if (!param) return defaults;
  if (ts.isObjectBindingPattern(param.name)) {
    bindingDefaults(param.name, defaults);
  } else if (ts.isIdentifier(param.name) && fn.body && ts.isBlock(fn.body)) {
    for (const statement of fn.body.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      for (const decl of statement.declarationList.declarations) {
        if (
          ts.isObjectBindingPattern(decl.name) &&
          decl.initializer &&
          ts.isIdentifier(decl.initializer) &&
          decl.initializer.text === param.name.text
        )
          bindingDefaults(decl.name, defaults);
      }
    }
  }
  return defaults;
};

/** Object members of a props type: a union contributes each member; `undefined`/`null` are dropped. */
const propsMembers = (type) =>
  (type.isUnion() ? type.types : [type]).filter(
    (t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null | ts.TypeFlags.Void))
  );

const propTypeText = (checker, prop, decl) => {
  if (decl && decl.type && (ts.isPropertySignature(decl) || ts.isPropertyDeclaration(decl)))
    return stripUndefined(oneLine(typeNodeText(decl.type)));
  const type = checker.getTypeOfSymbolAtLocation(prop, decl ?? prop.valueDeclaration);
  return stripUndefined(checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation));
};

/**
 * The string-literal members of a prop's RESOLVED type, or `null` when it isn't a union of them.
 * `type` above is the text as written, so an alias like `KapiButtonVariant` hides its values; esto
 * los recupera para que el playground pueda ofrecer la lista real en vez de una caja de texto.
 * Cualquier miembro que no sea literal de texto descarta la prop entera: una elección parcial
 * mentiría sobre lo que el tipo acepta.
 */
const propLiterals = (checker, prop, decl) => {
  const type = checker.getTypeOfSymbolAtLocation(prop, decl ?? prop.valueDeclaration);
  const parts = type.isUnion() ? type.types : [type];
  const values = [];
  for (const part of parts) {
    if (part.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)) continue;
    if (!part.isStringLiteral()) return null;
    if (!values.includes(part.value)) values.push(part.value);
  }
  return values.length > 0 ? values : null;
};

/** Joins the type texts of a prop seen in several union members; function types get parentheses. */
const joinTypes = (types) =>
  types.length === 1 ? types[0] : types.map((t) => (t.includes("=>") ? `(${t})` : t)).join(" | ");

/** Element-specific interfaces first (`ButtonHTMLAttributes`), then the generic ones. */
const GENERIC_SOURCES = ["HTMLAttributes", "AriaAttributes", "DOMAttributes"];
const rankSources = (sources) => {
  const rank = (name) => {
    const generic = GENERIC_SOURCES.indexOf(name);
    return generic === -1 ? -1 : generic;
  };
  return [...sources].sort((a, b) => rank(a) - rank(b));
};

/** Documents one component's props from all its call signatures. */
const componentProps = (program, checker, signatures, impl) => {
  const own = new Map();
  const nativeNames = new Set();
  const nativeSources = [];
  const members = [];

  for (const signature of signatures) {
    const param = signature.parameters[0];
    if (!param) continue;
    const paramDecl = param.valueDeclaration ?? param.declarations?.[0];
    members.push(...propsMembers(checker.getTypeOfSymbolAtLocation(param, paramDecl)));
  }

  for (const member of members) {
    for (const prop of checker.getPropertiesOfType(member)) {
      const decls = prop.declarations ?? [];
      const ownDecls = decls.filter((d) => !isNativeFile(program, d.getSourceFile()));
      if (ownDecls.length === 0) {
        nativeNames.add(prop.name);
        for (const d of decls) {
          const owner = d.parent;
          const name =
            owner && (ts.isInterfaceDeclaration(owner) || ts.isTypeAliasDeclaration(owner))
              ? owner.name.text
              : null;
          if (name && !nativeSources.includes(name)) nativeSources.push(name);
        }
        continue;
      }
      const decl = ownDecls[0];
      const typeText = propTypeText(checker, prop, decl);
      const literals = propLiterals(checker, prop, decl);
      const tags = prop.getJsDocTags(checker);
      const defaultTag = tags.find((t) => t.name === "default" || t.name === "defaultValue");
      const deprecatedTag = tags.find((t) => t.name === "deprecated");
      const description = oneLine(ts.displayPartsToString(prop.getDocumentationComment(checker)));
      const required = !(prop.flags & ts.SymbolFlags.Optional);
      const entry = own.get(prop.name);
      if (!entry) {
        own.set(prop.name, {
          name: prop.name,
          types: [typeText],
          literals,
          seen: 1,
          required,
          defaultTag: defaultTag ? tagText(defaultTag) : null,
          description,
          deprecated: deprecatedTag ? tagText(deprecatedTag) || "Deprecated." : null
        });
      } else {
        if (!entry.types.includes(typeText)) entry.types.push(typeText);
        if ((entry.literals ?? []).join("|") !== (literals ?? []).join("|")) entry.literals = null;
        entry.seen += 1;
        entry.required &&= required;
        entry.defaultTag ??= defaultTag ? tagText(defaultTag) : null;
        entry.description ||= description;
        entry.deprecated ??= deprecatedTag ? tagText(deprecatedTag) || "Deprecated." : null;
      }
    }
  }

  // A prop missing from some member of a union is optional overall.
  for (const entry of own.values()) if (entry.seen < members.length) entry.required = false;

  const defaults = destructuringDefaults(impl);
  const props = [...own.values()].map((entry) => ({
    name: entry.name,
    type: joinTypes(entry.types),
    literals: entry.literals,
    required: entry.required,
    default: entry.defaultTag || defaults.get(entry.name) || null,
    description: entry.description,
    deprecated: entry.deprecated
  }));
  const native =
    nativeNames.size > 0 ? { count: nativeNames.size, sources: rankSources(nativeSources) } : null;
  return { props, native };
};

/**
 * Documents every exported `Kapi*` component reachable from `entryFile`.
 * Returns `{ components: [{ name, description, deprecated, file, props, native }] }` sorted by name;
 * `file` is relative to `root`.
 */
export const extractPropsDoc = (program, entryFile, { root = "" } = {}) => {
  const checker = program.getTypeChecker();
  const entry = program.getSourceFile(entryFile);
  if (!entry) throw new Error(`Entry not found in program: ${entryFile}`);
  const moduleSymbol = checker.getSymbolAtLocation(entry);
  const exported = moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : [];
  const components = [];

  for (const exp of exported) {
    if (!COMPONENT_NAME.test(exp.name)) continue;
    const symbol = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    if (!(symbol.flags & ts.SymbolFlags.Value)) continue;
    const decl = symbol.valueDeclaration ?? symbol.declarations?.[0];
    if (!decl) continue;
    const type = checker.getTypeOfSymbolAtLocation(symbol, decl);
    const signatures = type.getCallSignatures();
    if (signatures.length === 0) continue;
    // A React context is callable (it is its own Provider) but it is not a component to document.
    if (type.getProperty("Provider") && type.getProperty("Consumer")) continue;

    const { props, native } = componentProps(program, checker, signatures, findImplementation(checker, decl));
    const deprecatedTag = symbol.getJsDocTags(checker).find((t) => t.name === "deprecated");
    components.push({
      name: exp.name,
      description: oneLine(ts.displayPartsToString(symbol.getDocumentationComment(checker))),
      deprecated: deprecatedTag ? tagText(deprecatedTag) || "Deprecated." : null,
      file: relative(root, decl.getSourceFile().fileName).replace(/\\/g, "/"),
      props,
      native
    });
  }

  components.sort((a, b) => a.name.localeCompare(b.name));
  return { components };
};

const isTypeDeclaration = (node) => ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node);

const includesUndefined = (type) =>
  !!(type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.Undefined)) ||
  (type.isUnion() && type.types.some((t) => t.flags & ts.TypeFlags.Undefined));

/** `name?: T` in a type literal or interface, or an optional mapped type (`{ [K in U]?: T }`). */
const isOptionalMember = (node) =>
  !!node.type &&
  ((ts.isPropertySignature(node) && !!node.questionToken) ||
    (ts.isMappedTypeNode(node) &&
      !!node.questionToken &&
      node.questionToken.kind !== ts.SyntaxKind.MinusToken));

/** Name of the type alias / interface that encloses `node`, or the function it parameterises. */
const ownerName = (node) => {
  for (let current = node.parent; current; current = current.parent) {
    if (isTypeDeclaration(current)) return current.name.text;
    if (ts.isFunctionDeclaration(current) && current.name) return current.name.text;
    if (ts.isVariableDeclaration(current) && ts.isIdentifier(current.name)) return current.name.text;
  }
  return "(anonymous)";
};

/**
 * Every optional member (`name?: T`, and optional mapped types) of the PUBLIC type surface reachable
 * from `entryFile`, with whether its type admits `undefined` (required to forward a prop under
 * `exactOptionalPropertyTypes`).
 *
 * "Public" is decided by reachability, not by naming:
 * 1. every type alias / interface the entry exports;
 * 2. the parameter and return types of every exported value (components, hooks, helpers; for an
 *    exported object such as a store, those of its methods);
 * 3. transitively, every type alias / interface those reference, as long as it is declared in the
 *    package (anything from `node_modules` or the default lib is skipped).
 * Members of inline type literals inside those declarations count too. Function bodies are never
 * visited, so a type that is only used inside an implementation is not public.
 *
 * Returns `[{ owner, name, file, line, type, includesUndefined }]`; `file` is relative to `root`.
 */
export const findPublicOptionalMembers = (program, entryFile, { root = "" } = {}) => {
  const checker = program.getTypeChecker();
  const entry = program.getSourceFile(entryFile);
  if (!entry) throw new Error(`Entry not found in program: ${entryFile}`);
  const moduleSymbol = checker.getSymbolAtLocation(entry);
  const exported = moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : [];
  const visited = new Set();
  const members = [];

  const resolve = (symbol) =>
    symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  const ownDeclarations = (symbol) =>
    (symbol?.declarations ?? []).filter((d) => !isNativeFile(program, d.getSourceFile()));

  const visitSymbol = (symbol, depth = 0) => {
    for (const decl of ownDeclarations(symbol)) {
      if (isTypeDeclaration(decl)) visit(decl);
      else if (depth < 3) visitValue(symbol, decl, depth);
    }
  };

  /** A value contributes the signatures a consumer calls: its own, or those of its methods. */
  const visitValue = (symbol, decl, depth) => {
    if (visited.has(decl)) return;
    visited.add(decl);
    if (ts.isVariableDeclaration(decl) && decl.type) visit(decl.type);
    const type = checker.getTypeOfSymbolAtLocation(symbol, decl);
    for (const signature of [...type.getCallSignatures(), ...type.getConstructSignatures()]) {
      const fn = signature.getDeclaration();
      if (!fn || isNativeFile(program, fn.getSourceFile())) continue;
      for (const typeParam of fn.typeParameters ?? []) visit(typeParam);
      for (const param of fn.parameters ?? []) if (param.type) visit(param.type);
      if (fn.type) visit(fn.type);
    }
    if (type.getCallSignatures().length > 0) return;
    for (const property of type.getProperties()) visitSymbol(property, depth + 1);
  };

  const visit = (node) => {
    if (visited.has(node)) return;
    visited.add(node);
    if (isOptionalMember(node)) {
      const sourceFile = node.getSourceFile();
      members.push({
        owner: ownerName(node),
        name: ts.isMappedTypeNode(node) ? `[${oneLine(node.typeParameter.getText())}]` : node.name.getText(),
        file: relative(root, sourceFile.fileName).replace(/\\/g, "/"),
        line: sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1,
        type: oneLine(node.type.getText()),
        includesUndefined: includesUndefined(checker.getTypeFromTypeNode(node.type))
      });
    }
    const reference = ts.isTypeReferenceNode(node)
      ? node.typeName
      : ts.isExpressionWithTypeArguments(node)
        ? node.expression
        : ts.isTypeQueryNode(node)
          ? node.exprName
          : null;
    if (reference) visitSymbol(resolve(checker.getSymbolAtLocation(reference)));
    ts.forEachChild(node, visit);
  };

  for (const exp of exported) visitSymbol(resolve(exp));
  members.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  return members;
};
