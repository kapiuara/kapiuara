import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  KAPI_FONT_BY_PX,
  MANTINE_FONT_PX,
  NAMED_SPACING,
  listSourceFiles,
  migrateMantine,
  unifiedDiff
} from "./migrateMantine.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

const M = 'import { Text, Title, Anchor, Box, Table } from "@mantine/core";\n';

/** Cabecera con UN solo import de Mantine, para los traductores que se prueban sueltos. */
const M2 = (nombre) => `import { ${nombre} } from "@mantine/core";\n`;
// El cuerpo va envuelto en un fragmento: hermanos sueltos no son JSX válido.
const run = (body, header = M, opts = {}) =>
  migrateMantine(`${header}const x = <>${body}</>;\n`, { filename: "x.jsx", ...opts });

describe("Text", () => {
  it("traduce el vocabulario uno a uno y cambia el import", () => {
    const r = migrateMantine(
      'import { Text } from "@mantine/core";\nexport const A = () => <Text size="xs" c="dimmed" fw={600} ta="center" lineClamp={2}>hola</Text>;\n',
      { filename: "a.jsx" }
    );
    expect(r.text).toBe(
      'import { KapiText } from "@kapiuara/ui";\nexport const A = () => <KapiText size="xs" muted weight="semibold" align="center" truncate={2}>hola</KapiText>;\n'
    );
    expect(r.converted).toBe(1);
    expect(r.report).toEqual([]);
  });

  it("la escala de Mantine NO es la de Kapi: `sm` de Mantine (14px) es `md` de Kapi", () => {
    expect(run('<Text size="sm" />').text).toContain('<KapiText size="md" />');
    expect(run("<Text fz={13} />").text).toContain('<KapiText size="base" />');
    expect(run('<Text fz="12px" />').text).toContain('<KapiText size="xs" />');
  });

  it('`size="md"` es el default de Mantine: se expresa como heredar (sin size)', () => {
    expect(run('<Text size="md">x</Text>').text).toContain("<KapiText>x</KapiText>");
  });

  it("un tamaño sin token exacto se REPORTA con el vecino más cercano y no se toca el elemento", () => {
    const r = run('<Text size="lg" c="dimmed">x</Text>');
    expect(r.text).toContain('<Text size="lg" c="dimmed">x</Text>');
    expect(r.converted).toBe(0);
    expect(r.report[0]).toMatchObject({ level: "untranslated", prop: "size", line: 2 });
    expect(r.report[0].suggestion).toMatch(/xl.*2xl|2xl.*xl/);
  });

  it("el nombre exacto, no el prefijo: `smaller` y `dimmed-ish` no se traducen", () => {
    expect(run('<Text size="smaller" />').converted).toBe(0);
    expect(run('<Text c="dimmed-ish" />').converted).toBe(0);
  });

  it("pesos: números, strings y palabras; el resto se reporta", () => {
    expect(run('<Text fw="500" />').text).toContain('weight="medium"');
    expect(run('<Text fw="bold" />').text).toContain('weight="bold"');
    expect(run("<Text fw={400} />").text).toContain('weight="regular"');
    expect(run("<Text fw={800} />").converted).toBe(0);
  });

  it("alineación lógica: left/right pasan a start/end", () => {
    expect(run('<Text ta="left" />').text).toContain('align="start"');
    expect(run('<Text ta="right" />').text).toContain('align="end"');
    expect(run('<Text ta="initial" />').converted).toBe(0);
  });

  it("`c` que no es dimmed se reporta, no se adivina un tono", () => {
    const r = run('<Text c="red">x</Text>');
    expect(r.converted).toBe(0);
    expect(r.report[0].suggestion).toMatch(/tone/);
  });

  it('span y component="span" pasan a `as`', () => {
    expect(run("<Text span>x</Text>").text).toContain('<KapiText as="span">x</KapiText>');
    expect(run('<Text component="small">x</Text>').text).toContain('<KapiText as="small">');
    expect(run('<Text component="label">x</Text>').converted).toBe(0);
  });

  it("`truncate` y `lineClamp`", () => {
    expect(run("<Text truncate>x</Text>").text).toContain("<KapiText truncate>");
    expect(run('<Text truncate="end">x</Text>').text).toContain("<KapiText truncate>");
    expect(run('<Text truncate="start">x</Text>').converted).toBe(0);
    expect(run("<Text lineClamp={n}>x</Text>").converted).toBe(0);
  });

  it("`inherit` solo se descarta cuando no compite con size/fw", () => {
    expect(run("<Text inherit>x</Text>").text).toContain("<KapiText>x</KapiText>");
    expect(run('<Text inherit size="sm">x</Text>').converted).toBe(0);
  });

  it("deja pasar lo nativo: className, style, aria-*, data-*, handlers, key, role", () => {
    const r = run(
      '<Text key={k} className="a" style={{ color: "x" }} aria-live="polite" data-x="1" onClick={f} role="status">x</Text>'
    );
    expect(r.converted).toBe(1);
    expect(r.text).toContain('<KapiText key={k} className="a" style={{ color: "x" }} aria-live="polite"');
  });

  /*
   * Las style props viajan a `style`. Antes este test exigía lo contrario —que el elemento quedara
   * entero— y se cambió a propósito: Kapi no las tiene porque el espaciado vive en los tokens, pero
   * BORRARLAS cambia el dibujo y DEJAR el elemento sin migrar frena la migración entera. Un `mb` de
   * Mantine cae exacto en un token de Kapi (16px = `--kapi-space-8`), así que se traduce y se ve.
   */
  it("las props de estilo viajan a `style` con el token que mide lo mismo", () => {
    const r = run('<Text size="sm" c="dimmed" mb="md">x</Text>');
    expect(r.text).toContain("<KapiText");
    expect(r.text).toMatch(/marginBottom:\s*"var\(--kapi-space-8\)"/);
    expect(r.report).toEqual([]);
  });

  it("props desconocidas, spread y referencias a Mantine se reportan", () => {
    expect(run("<Text {...props}>x</Text>").converted).toBe(0);
    expect(run('<Text variant="gradient">x</Text>').converted).toBe(0);
    expect(run('<Text style={{ color: "var(--mantine-color-red-6)" }}>x</Text>').converted).toBe(0);
    expect(run("<Text style={(t) => ({})}>x</Text>").converted).toBe(0);
  });

  it("dos props de Mantine que caen en la misma de Kapi se reportan, no se pisan", () => {
    expect(run('<Text size="sm" fz="xs">x</Text>').converted).toBe(0);
  });
});

describe("component={Link} → render", () => {
  const R = 'import { Anchor } from "@mantine/core";\nimport { Link } from "react-router-dom";\n';

  it("mueve las props de ruteo al elemento de render y deja el resto", () => {
    const r = migrateMantine(
      `${R}<Anchor component={Link} to="/recuperar" size="sm" replace>ir</Anchor>;\n`,
      {
        filename: "a.jsx"
      }
    );
    expect(r.text).toContain(
      '<KapiAnchor render={<Link to="/recuperar" replace />} size="md">ir</KapiAnchor>'
    );
    // `Link` sigue importado: ahora lo usa el render.
    expect(r.text).toContain('import { Link } from "react-router-dom";');
    expect(r.text).toContain('import { KapiAnchor } from "@kapiuara/ui";');
    expect(r.text).not.toContain("@mantine/core");
  });

  it("copia la expresión de `to` tal cual", () => {
    const r = migrateMantine(`${R}<Anchor component={Link} to={\`/x/\${id}\`}>ir</Anchor>;\n`, {
      filename: "a.jsx"
    });
    expect(r.text).toContain("render={<Link to={`/x/${id}`} />}");
  });

  it("un componente que no es un router conocido se reporta", () => {
    const r = migrateMantine(
      'import { Anchor } from "@mantine/core";\nimport { Foo } from "./Foo";\n<Anchor component={Foo} to="/x">ir</Anchor>;\n',
      { filename: "a.jsx" }
    );
    expect(r.converted).toBe(0);
    expect(r.report[0].prop).toBe("component");
  });

  it("Anchor: href, target y rel pasan nativos; `c` no existe", () => {
    expect(run('<Anchor href="/a" target="_blank" rel="noreferrer">x</Anchor>').text).toContain(
      '<KapiAnchor href="/a" target="_blank" rel="noreferrer">'
    );
    expect(run('<Anchor c="red" href="/a">x</Anchor>').converted).toBe(0);
    expect(run('<Anchor underline="always" href="/a">x</Anchor>').text).toContain('underline="always"');
    expect(run('<Anchor underline="not-hover" href="/a">x</Anchor>').converted).toBe(0);
  });
});

describe("Title", () => {
  it("order pasa a level", () => {
    expect(run("<Title order={3}>x</Title>").text).toContain("<KapiTitle level={3}>x</KapiTitle>");
  });

  it("sin order, Mantine usa h1 y KapiTitle usa h2: se escribe level={1} para no cambiar el árbol de encabezados", () => {
    expect(run("<Title>x</Title>").text).toContain("<KapiTitle level={1}>x</KapiTitle>");
  });

  it("`size=\"h3\"` y `order` dinámico se reportan; un 16px de Title no es 'el default'", () => {
    expect(run('<Title size="h3">x</Title>').converted).toBe(0);
    expect(run("<Title order={n}>x</Title>").converted).toBe(0);
    expect(run('<Title size="md">x</Title>').converted).toBe(0);
  });

  it('c="dimmed" no existe en Title (no tiene `muted`)', () => {
    expect(run('<Title c="dimmed">x</Title>').converted).toBe(0);
  });
});

describe("Box", () => {
  it("p / px / py pasan a pad / padX / padY; el espaciado con nombre se resuelve a px", () => {
    const r = run('<Box p="md" px="xs" py={4}>x</Box>');
    expect(r.text).toContain("<KapiBox pad={16} padX={10} padY={4}>x</KapiBox>");
  });

  it("xl (32px) no tiene token --kapi-space, pero el número en px es exacto: pad={32}", () => {
    expect(run('<Box p="xl" />').text).toContain("<KapiBox pad={32} />");
  });

  it("un largo con unidad pasa tal cual; un número en string o un objeto responsive se reportan", () => {
    expect(run('<Box p="1rem" />').text).toContain('pad="1rem"');
    expect(run('<Box p="16" />').converted).toBe(0);
    expect(run('<Box p={{ base: "sm", md: "lg" }} />').converted).toBe(0);
  });

  it("component pasa a `as` solo si el elemento existe en KapiBox", () => {
    expect(run('<Box component="section" />').text).toContain('<KapiBox as="section" />');
    expect(run('<Box component="table" />').converted).toBe(0);
  });

  it("hiddenFrom / visibleFrom se reportan", () => {
    const r = run('<Box hiddenFrom="sm">x</Box>');
    expect(r.converted).toBe(0);
    expect(r.report[0].prop).toBe("hiddenFrom");
  });
});

describe("Table.* → KapiSheet*", () => {
  const T = 'import { Table } from "@mantine/core";\n';
  const full = (rootAttrs, cell = "<Table.Td>a</Table.Td>") =>
    `${T}<Table${rootAttrs}>\n<Table.Thead><Table.Tr><Table.Th ta="right">h</Table.Th></Table.Tr></Table.Thead>\n<Table.Tbody><Table.Tr>${cell}</Table.Tr></Table.Tbody>\n<Table.Tfoot><Table.Tr><Table.Td colSpan={2} rowSpan="2">f</Table.Td></Table.Tr></Table.Tfoot>\n</Table>;\n`;

  it("traduce la familia entera; Mantine no hace cebra por defecto y Kapi sí, así que escribe striped={false}", () => {
    const r = migrateMantine(full(""), { filename: "t.jsx" });
    expect(r.text).toContain("<KapiSheet striped={false}>");
    expect(r.text).toContain(
      '<KapiSheetHead><KapiSheetRow><KapiSheetHeaderCell align="end">h</KapiSheetHeaderCell>'
    );
    expect(r.text).toContain("<KapiSheetBody><KapiSheetRow><KapiSheetCell>a</KapiSheetCell>");
    expect(r.text).toContain(
      '<KapiSheetFoot><KapiSheetRow><KapiSheetCell colSpan={2} rowSpan="2">f</KapiSheetCell>'
    );
    expect(r.text).toContain("</KapiSheet>");
    expect(r.text).toContain(
      'import { KapiSheet, KapiSheetBody, KapiSheetCell, KapiSheetFoot, KapiSheetHead, KapiSheetHeaderCell, KapiSheetRow } from "@kapiuara/ui";'
    );
    expect(r.text).not.toContain("@mantine/core");
    expect(r.converted).toBe(10);
  });

  it("striped y highlightOnHover pasan a lo suyo", () => {
    const r = migrateMantine(full(" striped highlightOnHover"), { filename: "t.jsx" });
    expect(r.text).toContain("<KapiSheet rowHover>");
  });

  it("`verticalSpacing` ya no bloquea: la densidad es una decisión de raíz y se descarta avisando", () => {
    const r = migrateMantine(full(' verticalSpacing="sm"'), { filename: "t.jsx" });

    /* Antes abortaba la familia entera, y con ella sus hijos: 15 apariciones en `portal` dejaban
       sin migrar 191 call sites. Desde que `--kapi-row-y` se mueve con `density`, el espaciado de
       fila SÍ tiene equivalente; lo que cambia es dónde se decide: una vez en la raíz, no por tabla. */
    expect(r.converted).toBeGreaterThan(0);
    expect(r.text).toContain("<KapiSheet");
    expect(r.text).not.toContain("verticalSpacing");

    // Y se descarta AVISANDO: un drop silencioso dejaría la tabla con otra densidad sin que nadie lo sepa.
    const notas = r.report.filter((e) => e.level === "note").map((e) => e.message);
    expect(notas.join(" ")).toMatch(/density/);
  });

  it("`horizontalSpacing` sigue bloqueando: ese eje no tiene token", () => {
    // El sistema no modela la sangría horizontal por densidad, así que acá no hay nada que ofrecer.
    const r = migrateMantine(full(' horizontalSpacing="sm"'), { filename: "t.jsx" });
    expect(r.converted).toBe(0);
  });

  it("ATÓMICO: si la raíz no se puede traducir, ningún hijo se traduce (un KapiSheetRow suelto no tiene estilo)", () => {
    const r = migrateMantine(full(' verticalSpacing="sm" withTableBorder'), { filename: "t.jsx" });
    expect(r.text).toBe(full(' verticalSpacing="sm" withTableBorder'));
    expect(r.converted).toBe(0);
    const props = r.report.filter((e) => e.level === "untranslated" && e.prop).map((e) => e.prop);
    /* `verticalSpacing` ya no está acá: desde que la densidad llega a las filas se descarta avisando.
       El bloqueador es `withTableBorder`, y con uno solo alcanza: eso es la atomicidad. */
    expect(props).toEqual(["withTableBorder"]);
    expect(r.report.at(-1).message).toMatch(/9/); // cuántos elementos quedaron sin tocar
  });

  /* `w` ya no bloquea: viaja a `style`. El atomismo se prueba con una prop que sigue sin traducción. */
  it("ATÓMICO al revés: una celda con una prop sin equivalente deja intacta toda la tabla", () => {
    const src = full("", '<Table.Td variant="gradient">a</Table.Td>');
    const r = migrateMantine(src, { filename: "t.jsx" });
    expect(r.text).toBe(src);
    expect(r.report[0]).toMatchObject({ prop: "variant", component: "Table.Td" });
  });

  it("Table.Caption y un Table.Td sin su Table a la vista se reportan", () => {
    expect(
      migrateMantine(`${T}<Table><Table.Caption>c</Table.Caption><Table.Tbody /></Table>;\n`, {
        filename: "t.jsx"
      }).converted
    ).toBe(0);
    const r = migrateMantine(`${T}const Fila = () => <Table.Tr><Table.Td>x</Table.Td></Table.Tr>;\n`, {
      filename: "t.jsx"
    });
    expect(r.converted).toBe(0);
    expect(r.report[0].message).toMatch(/Table/);
  });

  /*
   * EL CASO QUE ROMPIÓ EL PILOTO DE `portal`, y que ningún test cubría: la raíz Y un miembro
   * huérfano en el MISMO archivo.
   *
   * `TablaResponsive.test.jsx` tiene un helper con `<Table><Table.Tbody>{filas}</Table.Tbody></Table>`
   * y, en expresiones HERMANAS del mismo archivo, las filas: `<Table.Tr><Table.Td>…`. El huérfano se
   * reportaba y hacía `continue` antes de entrar a `groupMembers`, así que la raíz se evaluaba sin
   * saber que existía, se aceptaba y migraba sola.
   *
   * El resultado COMPILA y revienta al renderizar —`KapiSheetBody` con un `Table.Tr` de Mantine
   * adentro: «Table component was not found in the tree»—, y el codemod informaba 0 errores. Rompió
   * 4 tests de `portal` que estaban verdes.
   *
   * Y no se puede saber a qué raíz pertenece un huérfano, porque viaja por props. Así que uno solo
   * envenena TODAS las raíces de su familia en ese archivo, no sólo la que lo contendría.
   */
  it("un miembro huérfano bloquea también la raíz que SÍ está en el archivo", () => {
    const src = `${T}const filas = <Table.Tr><Table.Td>x</Table.Td></Table.Tr>;\nconst t = <Table><Table.Tbody>{filas}</Table.Tbody></Table>;\n`;
    const r = migrateMantine(src, { filename: "t.jsx" });
    expect(r.converted).toBe(0);
    expect(r.text).toBe(src);
    expect(r.report.some((e) => /a la vista/.test(e.message))).toBe(true);
  });

  /*
   * EL SEGUNDO DEFECTO QUE ENCONTRÓ EL PILOTO DE `portal`, y es más profundo que el del huérfano.
   *
   * `Esqueleto.test.jsx` tenía la familia COMPLETA y limpia —`<Table><Table.Tbody><FilasEsqueleto/>`—
   * así que migró entera y con razón, según todo lo que el codemod podía ver. Pero `FilasEsqueleto`
   * vive en otro archivo y emite `Table.Tr` de Mantine. Un codemod por archivo no puede saber qué
   * emite un componente opaco, y el resultado COMPILA y revienta al renderizar.
   *
   * La guarda no puede ser «ninguna tabla con un componente adentro», que bloquearía casi todas: una
   * celda con `<MiChip/>` es contenido y es segura. Lo que no se puede verificar es un componente
   * propio EN EL LUGAR DE UN MIEMBRO: hijo directo de `Tbody`, donde va un `Table.Tr`.
   */
  it("un componente propio en el lugar de un miembro bloquea la familia", () => {
    const src = `${T}const t = <Table><Table.Tbody><FilasEsqueleto columnas={4} /></Table.Tbody></Table>;\n`;
    const r = migrateMantine(src, { filename: "t.jsx" });
    expect(r.converted).toBe(0);
    expect(r.text).toBe(src);
    expect(r.report.some((e) => /no puede ver/.test(e.message))).toBe(true);
  });

  it("una expresión en el lugar de un miembro que no deja ver ningún miembro, también", () => {
    const src = `${T}const t = <Table><Table.Tbody>{filas}</Table.Tbody></Table>;\n`;
    const r = migrateMantine(src, { filename: "t.jsx" });
    expect(r.converted).toBe(0);
    expect(r.text).toBe(src);
  });

  /*
   * LAS DOS DE ABAJO SON EL LÍMITE DE LA GUARDA, y son las que importan: sin ellas, el arreglo se
   * pasa de ancho y deja de migrar las tablas de verdad, que es peor que el defecto.
   */
  it("un `.map` que SÍ deja ver sus filas migra: es el patrón dominante", () => {
    const r = migrateMantine(
      `${T}const t = <Table><Table.Tbody>{rows.map((x) => <Table.Tr key={x}><Table.Td>{x}</Table.Td></Table.Tr>)}</Table.Tbody></Table>;\n`,
      { filename: "t.jsx" }
    );
    expect(r.text).toContain("<KapiSheetBody>");
    expect(r.text).toContain("<KapiSheetRow");
    expect(r.report.filter((e) => e.level === "untranslated")).toEqual([]);
  });

  it("un elemento nativo en el slot no bloquea: KapiSheetBody dibuja un <tbody> y el <tr> sigue siendo válido", () => {
    const r = migrateMantine(
      `${T}const t = <Table><Table.Tbody><tr><td>a</td></tr></Table.Tbody></Table>;\n`,
      { filename: "t.jsx" }
    );
    expect(r.text).toContain("<KapiSheetBody>");
    expect(r.report.filter((e) => e.level === "untranslated")).toEqual([]);
  });

  it("un componente propio DENTRO de una celda es contenido, y no bloquea nada", () => {
    const r = migrateMantine(
      `${T}const t = <Table><Table.Tbody><Table.Tr><Table.Td><MiChip estado="ok" /></Table.Td></Table.Tr></Table.Tbody></Table>;\n`,
      { filename: "t.jsx" }
    );
    expect(r.text).toContain("<KapiSheetCell>");
    expect(r.text).toContain("<MiChip");
    expect(r.report.filter((e) => e.level === "untranslated")).toEqual([]);
  });

  /*
   * LOS DOS AGUJEROS QUE LA REVISIÓN LE ENCONTRÓ A LA PRIMERA GUARDA, verificados corriéndola.
   *
   * La pregunta estaba mal planteada. Preguntaba «¿hay ALGÚN miembro visible en esta expresión?» y,
   * si lo había, dejaba pasar la expresión ENTERA. Así que un componente opaco AL LADO de un
   * miembro visible se colaba —que es el patrón de carga más común— y la familia migraba con él
   * adentro: el mismo «Table component was not found in the tree» que esta guarda venía a cerrar.
   *
   * La pregunta correcta es «¿todo lo que esta expresión puede ENTREGAR al slot es verificable?».
   */
  it("un opaco al lado de un miembro visible no se cuela: el ternario de carga", () => {
    const src = `${T}const t = <Table><Table.Tbody>{cargando ? <FilasEsqueleto /> : filas.map((x) => <Table.Tr key={x}><Table.Td>{x}</Table.Td></Table.Tr>)}</Table.Tbody></Table>;\n`;
    const r = migrateMantine(src, { filename: "t.jsx" });
    expect(r.converted).toBe(0);
    expect(r.text).toBe(src);
  });

  it("un componente que envuelve la fila dentro de un `.map` tampoco", () => {
    const src = `${T}const t = <Table><Table.Tbody>{filas.map((x) => <MiFila key={x}><Table.Td>{x}</Table.Td></MiFila>)}</Table.Tbody></Table>;\n`;
    expect(migrateMantine(src, { filename: "t.jsx" }).converted).toBe(0);
  });

  /*
   * Y LOS DOS QUE BLOQUEABA DE MÁS. Una guarda que caza de más frena migraciones que andaban, y en
   * un codemod eso es tan caro como el defecto.
   */
  it("un elemento nativo dentro de un `.map` migra, igual que como hijo directo", () => {
    const r = migrateMantine(
      `${T}const t = <Table><Table.Tbody>{filas.map((x) => <tr key={x}><td>{x}</td></tr>)}</Table.Tbody></Table>;\n`,
      { filename: "t.jsx" }
    );
    expect(r.text).toContain("<KapiSheetBody>");
    expect(r.report.filter((e) => e.level === "untranslated")).toEqual([]);
  });

  it("el grupo avisa que hay partes sueltas cuando el bloqueo es por un huérfano", () => {
    const src = `${T}const filas = <Table.Tr><Table.Td>x</Table.Td></Table.Tr>;\nconst t = <Table><Table.Tbody>{filas}</Table.Tbody></Table>;\n`;
    const r = migrateMantine(src, { filename: "t.jsx" });
    expect(r.report.some((e) => e.group && /partes de la familia sueltas/.test(e.message))).toBe(true);
  });

  /*
   * `<ui.Fila/>` ES UN COMPONENTE aunque empiece en minúscula.
   *
   * La guarda decidía con `/^[A-Z]/` sobre el TEXTO del tag, y JSX no funciona así: sólo el
   * identificador suelto en minúscula es un elemento nativo. `<ui.Fila/>` es un member expression,
   * o sea un componente, y puede emitir un `Table.Tr` igual que `<FilasEsqueleto/>`. Verificado:
   * migraba.
   */
  it("un tag con punto en minúscula es un componente, no un elemento nativo", () => {
    const directo = `${T}const t = <Table><Table.Tbody><ui.Fila /></Table.Tbody></Table>;\n`;
    expect(migrateMantine(directo, { filename: "t.jsx" }).converted).toBe(0);
    const enMap = `${T}const t = <Table><Table.Tbody>{f.map((x) => <ui.Fila key={x} />)}</Table.Tbody></Table>;\n`;
    expect(migrateMantine(enMap, { filename: "t.jsx" }).converted).toBe(0);
  });

  /*
   * LAS RAMAS DE `entregasDe`, UNA POR UNA. Andaban todas, pero ninguna tenía test, que es
   * exactamente lo que L10 dice que no hay que dejar pasar: lo que no está probado se rompe sin que
   * nadie se entere. Estas son pines de regresión, no arreglos.
   */
  it("cada posición de resultado se mira: `&&`, `||`, `??`, fragmento y array", () => {
    const bloquea = (cuerpo) =>
      migrateMantine(`${T}const t = <Table><Table.Tbody>${cuerpo}</Table.Tbody></Table>;\n`, {
        filename: "t.jsx"
      }).converted === 0;
    expect(bloquea("{hay && <Opaco />}")).toBe(true);
    expect(bloquea("{a || <Opaco />}")).toBe(true);
    expect(bloquea("{a ?? <Opaco />}")).toBe(true);
    expect(bloquea("{[<Opaco key='a' />]}")).toBe(true);
    expect(bloquea("<><Opaco /></>")).toBe(true);
    // Y las mismas formas con un miembro de verdad NO bloquean.
    expect(bloquea("{hay && <Table.Tr><Table.Td>x</Table.Td></Table.Tr>}")).toBe(false);
    expect(bloquea("<><Table.Tr><Table.Td>x</Table.Td></Table.Tr></>")).toBe(false);
  });

  it("`flatMap` y un callback con cuerpo de bloque se leen igual que un `.map` corto", () => {
    const migra = (cuerpo) =>
      migrateMantine(`${T}const t = <Table><Table.Tbody>${cuerpo}</Table.Tbody></Table>;\n`, {
        filename: "t.jsx"
      }).text.includes("<KapiSheetBody>");
    const FILA = "<Table.Tr key={x}><Table.Td>{x}</Table.Td></Table.Tr>";
    expect(migra(`{f.flatMap((x) => ${FILA})}`)).toBe(true);
    expect(migra(`{f.map((x) => { return ${FILA}; })}`)).toBe(true);
    // Un `return` opaco en el cuerpo de bloque sí bloquea.
    expect(migra("{f.map((x) => { return <Opaco key={x} />; })}")).toBe(false);
  });

  /*
   * Un closure DE ADENTRO del callback no entrega a este slot.
   *
   * El comentario del código lo decía y nada lo probaba: sacar esa guarda no ponía ningún test en
   * rojo. Sin ella, el `<Opaco/>` que devuelve un helper interno —que termina dentro de una celda,
   * no en el lugar de una fila— contaría como entrega y bloquearía la familia de gusto.
   */
  it("un closure dentro del callback no cuenta como entrega al slot", () => {
    const src = `${T}const t = <Table><Table.Tbody>{f.map((x) => { const pinta = () => { return <Opaco />; }; return <Table.Tr key={x}><Table.Td>{pinta()}</Table.Td></Table.Tr>; })}</Table.Tbody></Table>;\n`;
    const r = migrateMantine(src, { filename: "t.jsx" });
    expect(r.text).toContain("<KapiSheetBody>");
    expect(r.report.filter((e) => e.level === "untranslated")).toEqual([]);
  });

  it("el slot de un <Table.Tr> también se mira, no sólo el del <Table.Tbody>", () => {
    const src = `${T}const t = <Table><Table.Tbody><Table.Tr><MiCelda /></Table.Tr></Table.Tbody></Table>;\n`;
    expect(migrateMantine(src, { filename: "t.jsx" }).converted).toBe(0);
  });

  it("Table.ScrollContainer queda y se reporta como sin cubrir", () => {
    const r = migrateMantine(
      `${T}<Table.ScrollContainer minWidth={500}><Table><Table.Tbody /></Table></Table.ScrollContainer>;\n`,
      { filename: "t.jsx" }
    );
    expect(r.text).toContain("<Table.ScrollContainer");
    expect(r.text).toContain("<KapiSheet striped={false}>");
    expect(r.report.find((e) => e.component === "Table.ScrollContainer")).toMatchObject({
      level: "unsupported"
    });
  });

  it("className/style de la tabla caen en el contenedor con scroll: se avisa", () => {
    const r = migrateMantine(full(' className="w-100"'), { filename: "t.jsx" });
    expect(r.converted).toBe(10);
    expect(r.report.some((e) => e.level === "note" && /contenedor/.test(e.message))).toBe(true);
  });
});

describe("reactstrap Row / Col → KapiGrid / KapiCol", () => {
  const H = 'import { Row, Col, Card } from "reactstrap";\n';
  const g = (body) => migrateMantine(H + body, { filename: "g.js" });

  /*
   * LA GUARDA DE SLOT NO APLICA A REACTSTRAP, y declararla acá fue un error de simetría.
   *
   * Existe por UN motivo: `Table.Tr` de Mantine lee un contexto de React que pone `<Table>`, así
   * que un miembro de Mantine dentro de una raíz migrada revienta al renderizar. `Col` de
   * reactstrap no lee contexto de nadie —son clases de Bootstrap—, así que ahí no hay crash que
   * evitar, y bloquear le recortaba cobertura a entradas que ya migraban.
   */
  /*
   * El HUÉRFANO sí bloquea a reactstrap, y no se contradice con el test de abajo.
   *
   * El `slot` bloquea por un quizás (un componente *podría* emitir un `Col`) y de ahí se sacó a
   * `Row`. El huérfano es una certeza: ES un `Col`, y uno sin migrar adentro de un `KapiGrid`
   * pierde su span y la fila se dibuja mal. No revienta como Mantine; rompe callado.
   */
  it("un Col huérfano en el archivo sí bloquea al Row: es una certeza, no una sospecha", () => {
    const r = g('const suelta = <Col md="6">x</Col>;\nconst fila = <Row><Col md="6">y</Col></Row>;\n');
    expect(r.converted).toBe(0);
    expect(r.report.some((e) => /a la vista/.test(e.message))).toBe(true);
  });

  it("un componente propio dentro de un Row no bloquea la familia: Col no usa contexto", () => {
    const r = g("<Row><MiColumna /></Row>;\n");
    expect(r.text).toContain("<KapiGrid columns={12}");
    expect(r.report.filter((e) => e.level === "untranslated")).toEqual([]);
  });

  it("una expresión opaca dentro de un Row tampoco", () => {
    const r = g("<Row>{columnas}</Row>;\n");
    expect(r.text).toContain("<KapiGrid columns={12}");
  });

  it("Row → grilla de 12 columnas medida contra la ventana; Col → span por breakpoint con NÚMEROS", () => {
    const r = g('<Row className="mb-2"><Col xs="12" md="6" lg={4}>a</Col><Col sm="6">b</Col></Row>;\n');
    expect(r.text).toContain('<KapiGrid columns={12} viewport className="mb-2">');
    expect(r.text).toContain("<KapiCol span={{ xs: 12, md: 6, lg: 4 }}>a</KapiCol>");
    expect(r.text).toContain("<KapiCol span={{ sm: 6 }}>b</KapiCol>");
    expect(r.text).toContain("</KapiGrid>");
    expect(r.text).toContain('import { Card } from "reactstrap";');
    expect(r.text).toContain('import { KapiCol, KapiGrid } from "@kapiuara/ui";');
  });

  it("un `xs` solo se escribe como span={n}", () => {
    expect(g('<Row><Col xs="6">a</Col></Row>;\n').text).toContain("<KapiCol span={6}>a</KapiCol>");
  });

  it("avisa una vez por archivo que el gutter de Bootstrap no es el gap de Kapi", () => {
    const r = g("<Row><Col md={6}>a</Col></Row>;\n<Row><Col md={6}>b</Col></Row>;\n");
    expect(r.report.filter((e) => e.level === "note")).toHaveLength(1);
  });

  it("Col sin tamaños (columnas iguales), `true`, `auto` y objetos se reportan; la fila entera queda", () => {
    for (const col of [
      "<Col>a</Col>",
      "<Col md>a</Col>",
      '<Col md="auto">a</Col>',
      "<Col md={{ size: 6, offset: 3 }}>a</Col>"
    ]) {
      const src = `${H}<Row>${col}</Row>;\n`;
      const r = migrateMantine(src, { filename: "g.js" });
      expect(r.text).toBe(src);
      expect(r.report.some((e) => e.level === "untranslated")).toBe(true);
    }
  });

  it("un Col fuera de un Row visible no se traduce", () => {
    const r = g('const C = () => <Col md="12">a</Col>;\n');
    expect(r.converted).toBe(0);
    expect(r.report[0].message).toMatch(/Row/);
  });

  it("un valor fuera de 1–12 o no literal se reporta", () => {
    expect(g('<Row><Col md="13">a</Col></Row>;\n').converted).toBe(0);
    expect(g("<Row><Col md={n}>a</Col></Row>;\n").converted).toBe(0);
  });

  it("filas anidadas: cada Col pertenece a su Row más cercano", () => {
    const r = g('<Row><Col md="6"><Row><Col md="6">x</Col></Row></Col></Row>;\n');
    expect(r.converted).toBe(4);
    expect(r.text).toContain(
      "<KapiGrid columns={12} viewport><KapiCol span={{ md: 6 }}><KapiGrid columns={12} viewport>"
    );
  });
});

describe("el substring y el falso amigo (lección de renameBrand: capybara → kapiuarabara)", () => {
  it("un `Text` que no viene de @mantine/core no se toca", () => {
    // Con otro import de Mantine en el archivo, para que el codemod llegue a mirarlo (sin Mantine sale antes).
    const src =
      'import { ThemeIcon } from "@mantine/core";\nimport { Text } from "./ui/Text";\nexport const A = () => <ThemeIcon><Text size="sm" c="dimmed">x</Text></ThemeIcon>;\n';
    const r = migrateMantine(src, { filename: "a.jsx" });
    expect(r.text).toBe(src);
    expect(r.report.map((e) => e.component)).toEqual(["ThemeIcon"]);
  });

  it("`Typography.Text` de otra librería, `Textarea` y `TextInput` no son `Text`", () => {
    const src =
      'import { Typography } from "antd";\nimport { Textarea, TextInput } from "@mantine/core";\nconst x = <><Typography.Text size="sm" /><Textarea fz="sm" /><TextInput c="red" /></>;\n';
    const r = migrateMantine(src, { filename: "a.jsx" });
    expect(r.text).toBe(src);
    expect(r.converted).toBe(0);
  });

  it("un `Box` de MUI no se confunde con el de Mantine", () => {
    const src =
      'import { ThemeIcon } from "@mantine/core";\nimport { Box } from "@mui/material";\n<ThemeIcon><Box p="md" /></ThemeIcon>;\n';
    const r = migrateMantine(src, { filename: "a.jsx" });
    expect(r.text).toBe(src);
    expect(r.report.map((e) => e.component)).toEqual(["ThemeIcon"]);
  });

  it("texto, comentarios y strings que parecen JSX no se tocan", () => {
    const src =
      'import { Text } from "@mantine/core";\n// <Text size="sm" c="dimmed">\nconst s = \'<Text fz="xs" />\';\nconst t = `<Text order={2} />`;\n';
    const r = migrateMantine(src, { filename: "a.jsx" });
    expect(r.text).toBe(src);
  });

  it("un import con alias se respeta (`Text as T`)", () => {
    const r = migrateMantine('import { Text as T } from "@mantine/core";\n<T size="xs">x</T>;\n', {
      filename: "a.jsx"
    });
    expect(r.text).toContain('<KapiText size="xs">x</KapiText>');
    expect(r.text).not.toContain("@mantine/core");
  });

  it("un `Text` redeclarado en un scope interno se reporta en vez de adivinar cuál es", () => {
    const src = 'import { Text } from "@mantine/core";\nexport const f = (Text) => <Text size="xs" />;\n';
    const r = migrateMantine(src, { filename: "a.jsx" });
    expect(r.converted).toBe(0);
    expect(r.report[0].message).toMatch(/declarad|oculta|sombre/i);
  });
});

describe("imports", () => {
  it("conserva lo de Mantine que sigue en uso y lo lista como pendiente", () => {
    const r = migrateMantine(
      'import { Text, ThemeIcon, Paper } from "@mantine/core";\nconst x = <ThemeIcon><Text size="xs">x</Text><Paper /></ThemeIcon>;\n',
      { filename: "a.jsx" }
    );
    expect(r.text).toContain('import { ThemeIcon, Paper } from "@mantine/core";');
    expect(r.text).toContain('import { KapiText } from "@kapiuara/ui";');
    expect(r.remaining).toEqual(["ThemeIcon", "Paper"]);
  });

  it("si un `Text` queda sin traducir en el archivo, el import de Text se queda", () => {
    const r = migrateMantine(
      'import { Text } from "@mantine/core";\nconst x = <><Text size="xs">a</Text><Text size="lg">b</Text></>;\n',
      { filename: "a.jsx" }
    );
    expect(r.text).toContain('import { Text } from "@mantine/core";');
    expect(r.text).toContain('import { KapiText } from "@kapiuara/ui";');
    expect(r.text).toContain('<KapiText size="xs">a</KapiText><Text size="lg">b</Text>');
  });

  it("suma a un import de @kapiuara/ui que ya existe, sin duplicar", () => {
    const r = migrateMantine(
      'import { KapiButton, KapiText } from "@kapiuara/ui";\nimport { Text, Box } from "@mantine/core";\nconst x = <><Text>x</Text><Box p={2} /></>;\n',
      { filename: "a.jsx" }
    );
    expect(r.text).toContain('import { KapiBox, KapiButton, KapiText } from "@kapiuara/ui";');
    expect(r.text.match(/@kapiuara\/ui/g)).toHaveLength(1);
  });

  it("copia el estilo del archivo: comillas simples y sin punto y coma", () => {
    const r = migrateMantine(
      "import React from 'react'\nimport { Text } from '@mantine/core'\n<Text>x</Text>\n",
      {
        filename: "a.jsx"
      }
    );
    expect(r.text).toBe(
      "import React from 'react'\nimport { KapiText } from '@kapiuara/ui'\n<KapiText>x</KapiText>\n"
    );
  });

  it("un import en varias líneas sigue en varias líneas (mismo sangrado y coma final): el diff no se ensucia", () => {
    const r = migrateMantine(
      'import {\n  ThemeIcon,\n  Text,\n  Paper,\n} from "@mantine/core";\nconst x = <ThemeIcon><Text size="xs">x</Text><Paper /></ThemeIcon>;\n',
      { filename: "a.jsx" }
    );
    expect(r.text).toContain('import {\n  ThemeIcon,\n  Paper,\n} from "@mantine/core";');
  });

  it("respeta CRLF", () => {
    const r = migrateMantine('import { Text } from "@mantine/core";\r\n<Text>x</Text>;\r\n', {
      filename: "a.jsx"
    });
    expect(r.text).toBe('import { KapiText } from "@kapiuara/ui";\r\n<KapiText>x</KapiText>;\r\n');
  });

  it("es idempotente: correrlo dos veces da lo mismo", () => {
    const first = run('<Text size="sm" c="dimmed">x</Text><Title order={2}>t</Title>');
    const second = migrateMantine(first.text, { filename: "x.jsx" });
    expect(second.text).toBe(first.text);
    expect(second.converted).toBe(0);
  });
});

describe("reporte y tolerancia", () => {
  it("inventaría lo que no cubre (ThemeIcon, Paper…) con archivo y línea, sin tocarlo", () => {
    const r = run(
      "<ThemeIcon>\n  <Paper />\n</ThemeIcon>;\n",
      'import { ThemeIcon, Paper } from "@mantine/core";\n'
    );
    const un = r.report.filter((e) => e.level === "unsupported");
    expect(un.map((e) => [e.component, e.line])).toEqual([
      ["ThemeIcon", 2],
      ["Paper", 3]
    ]);
    expect(un[0].suggestion).toMatch(/KapiIconTile/);
    expect(r.changed).toBe(false);
  });

  it("un archivo que no parsea se devuelve idéntico con un error", () => {
    const src = 'import { Text } from "@mantine/core";\n<Text size="xs"\n';
    const r = migrateMantine(src, { filename: "a.jsx" });
    expect(r.text).toBe(src);
    expect(r.report[0].level).toBe("error");
  });

  it("un archivo sin Mantine ni reactstrap ni se parsea", () => {
    const src = "esto no es js {{{";
    expect(migrateMantine(src, { filename: "a.jsx" }).text).toBe(src);
  });

  it("TSX: ejemplos con genéricos y tipos", () => {
    const r = migrateMantine(
      'import { Text } from "@mantine/core";\nexport const A = <T,>(p: { x: T }) => <Text size="xs">{String(p.x)}</Text>;\n',
      { filename: "a.tsx" }
    );
    expect(r.text).toContain('<KapiText size="xs">');
  });

  it("la salida se re-parsea: lo que no es JS válido nunca se escribe", () => {
    const r = run('<Text size="sm" c="dimmed">\n  x\n</Text>\n<Box\n  p="md"\n  className="a"\n>y</Box>');
    expect(r.text).toContain('<KapiBox\n  pad={16}\n  className="a"\n>y</KapiBox>');
    expect(r.text).toContain('<KapiText size="md" muted>\n  x\n</KapiText>');
  });

  it("quita una prop sin dejar espacios sobrantes, también en varias líneas", () => {
    const r = run('<Text\n  size="xs"\n  c="dimmed"\n  span\n>x</Text>');
    expect(r.text).toContain('<KapiText\n  size="xs"\n  muted\n  as="span"\n>x</KapiText>');
  });
});

describe("unifiedDiff", () => {
  it("devuelve vacío si no hay cambios y marca +/- con contexto si los hay", () => {
    expect(unifiedDiff("a\nb\n", "a\nb\n", "f")).toBe("");
    const d = unifiedDiff("a\nb\nc\n", "a\nB\nc\n", "f.jsx");
    expect(d).toContain("--- a/f.jsx");
    expect(d).toContain("+++ b/f.jsx");
    expect(d).toContain("-b\n+B");
    expect(d).toContain("@@");
  });
});

describe("listSourceFiles: nunca sale de la ruta dada ni lee directorios como archivos", () => {
  it("lista .js/.jsx/.tsx, saltea node_modules/dist/ocultos, symlinks y directorios con nombre de archivo", () => {
    const root = mkdtempSync(join(tmpdir(), "migrate-"));
    const outside = mkdtempSync(join(tmpdir(), "afuera-"));
    writeFileSync(join(outside, "secreto.jsx"), "x");
    mkdirSync(join(root, "src"));
    mkdirSync(join(root, "node_modules", "p"), { recursive: true });
    mkdirSync(join(root, "dist"));
    mkdirSync(join(root, ".git"));
    mkdirSync(join(root, "src", "carpeta.jsx")); // un directorio con extensión de archivo: EISDIR si se lo trata como archivo
    writeFileSync(join(root, "src", "a.jsx"), "x");
    writeFileSync(join(root, "src", "b.tsx"), "x");
    writeFileSync(join(root, "src", "c.js"), "x");
    writeFileSync(join(root, "src", "d.css"), "x");
    writeFileSync(join(root, "src", "e.ts"), "x");
    writeFileSync(join(root, "node_modules", "p", "z.jsx"), "x");
    writeFileSync(join(root, "dist", "z.jsx"), "x");
    writeFileSync(join(root, ".git", "z.jsx"), "x");
    symlinkSync(outside, join(root, "src", "enlace"));
    symlinkSync(join(outside, "secreto.jsx"), join(root, "src", "enlace.jsx"));
    const rel = listSourceFiles(root).map((f) => f.slice(root.length + 1));
    expect(rel.sort()).toEqual(["src/a.jsx", "src/b.tsx", "src/c.js"]);
  });

  it("acepta un archivo suelto", () => {
    const root = mkdtempSync(join(tmpdir(), "migrate-"));
    writeFileSync(join(root, "a.jsx"), "x");
    expect(listSourceFiles(join(root, "a.jsx"))).toEqual([join(root, "a.jsx")]);
  });
});

describe("las tablas de verdad no se duplican: se atan a sus fuentes", () => {
  it("el espaciado con nombre es el de gapSource.test.ts", () => {
    const source = readFileSync(join(HERE, "..", "src", "components", "layout", "gapSource.test.ts"), "utf8");
    const block = /const NAMED_SPACING = new Map\(\[([\s\S]*?)\]\);/.exec(source)[1];
    const fromGate = [...block.matchAll(/\["(\w+)",\s*(\d+)\]/g)].map((m) => [m[1], Number(m[2])]);
    expect(fromGate.length).toBeGreaterThan(0);
    expect([...NAMED_SPACING.entries()]).toEqual(fromGate);
  });

  it("la escala de tipografía de Kapi es la de los tokens", () => {
    const css = readFileSync(join(HERE, "..", "..", "tokens", "tokens.css"), "utf8");
    const fromTokens = new Map(
      [...css.matchAll(/--kapi-fs-([\w]+):\s*([\d.]+)px;/g)]
        .filter((m) => !["caption", "ctl-lg"].includes(m[1])) // no están en KapiTextSize
        .map((m) => [Number(m[2]), m[1]])
    );
    expect(KAPI_FONT_BY_PX).toEqual(fromTokens);
  });

  it("la escala de Mantine es la del tema por defecto", () => {
    expect([...MANTINE_FONT_PX.entries()]).toEqual([
      ["xs", 12],
      ["sm", 14],
      ["md", 16],
      ["lg", 18],
      ["xl", 20]
    ]);
  });
});

describe("Group y Stack", () => {
  const L = 'import { Group, Stack } from "@mantine/core";\n';

  // El gap sale en PÍXELES, no en un token de Kapi: `md` de Mantine son 16px exactos y el
  // objetivo al migrar un front es que no se mueva nada. Un token de la escala de Kapi sería
  // una suposición sobre cuánto mide.
  it("traduce el vocabulario de alineación, que no es el mismo que el de CSS", () => {
    const r = run('<Group justify="space-between" align="flex-start" gap="md" />', L);
    expect(r.text).toContain('<KapiCluster justify="between" align="start" gap={16} />');
    expect(r.converted).toBe(1);
    expect(r.report).toEqual([]);
  });

  it("`wrap` de Mantine es una cadena y en Kapi es un booleano", () => {
    expect(run('<Group wrap="nowrap" />', L).text).toContain("<KapiCluster wrap={false} />");
    expect(run('<Group wrap="wrap" />', L).text).toContain("<KapiCluster />");
  });

  it("Stack mantiene gap y align y cambia el import", () => {
    const r = run('<Stack gap="lg" align="center" />', L);
    expect(r.text).toContain('<KapiStack gap={20} align="center" />');
    expect(r.text).toContain('import { KapiStack } from "@kapiuara/ui";');
  });

  /* El margen ya no frena la migración: `gap` es prop propia y `mt` baja a `style`. */
  it("el `gap` va como prop y el margen baja a `style`", () => {
    const r = run('<Stack gap="md" mt="lg" />', L);
    expect(r.text).toContain("<KapiStack");
    expect(r.text).toMatch(/marginTop:\s*"var\(--kapi-space-10\)"/);
    expect(r.converted).toBe(1);
  });
});

describe("Alert y Button", () => {
  const L = 'import { Alert, Button } from "@mantine/core";\n';

  it("Alert: `color` pasa a ser `tone` y `warn` se escribe entero", () => {
    const r = run('<Alert color="danger" title="x" />', L);
    expect(r.text).toContain('<KapiAlert tone="danger" title="x" />');
    expect(run('<Alert color="warn" />', L).text).toContain('<KapiAlert tone="warning" />');
  });

  it('Alert: `variant="light"` es el único aspecto que Kapi dibuja, así que sobra', () => {
    expect(run('<Alert color="info" variant="light" />', L).text).toContain('<KapiAlert tone="info" />');
  });

  it("Button: traduce el vocabulario de aspecto, que no se llama igual", () => {
    const r = run('<Button variant="light" color="danger" size="sm" loading />', L);
    expect(r.text).toContain('<KapiButton variant="tonal" tone="danger" size="sm" loading />');
  });

  it("Button: `leftSection` es `icon` y `rightSection` es `endIcon`", () => {
    expect(run("<Button leftSection={<X />} />", L).text).toContain(
      '<KapiButton size="sm" tone="primary" icon={<X />} />'
    );
    expect(run("<Button rightSection={<X />} />", L).text).toContain(
      '<KapiButton size="sm" tone="primary" endIcon={<X />} />'
    );
  });

  it("Button: un tamaño que Kapi no tiene bloquea el elemento en vez de aproximarlo", () => {
    const r = run('<Button size="xs" />', L);
    expect(r.text).toContain("<Button");
    expect(r.converted).toBe(0);
  });
});

describe("el tamaño por defecto del botón", () => {
  const L = 'import { Button } from "@mantine/core";\n';

  // El default de Mantine es `sm` y el de Kapi es `md`: un botón sin `size` cambiaba de 36px
  // a 40px al migrar, y eso corre todo lo que tiene debajo. Hay que escribirlo.
  it('un botón sin `size` sale con `size="sm"`, que es lo que Mantine dibujaba', () => {
    expect(run("<Button />", L).text).toContain('<KapiButton size="sm" tone="primary" />');
  });

  it("si ya trae `size`, se respeta y no se duplica", () => {
    const r = run('<Button size="lg" />', L);
    expect(r.text).toContain('<KapiButton tone="primary" size="lg" />');
    expect(r.text).not.toContain('size="sm"');
  });
});

describe("el aspecto por defecto del botón", () => {
  const L = 'import { Button } from "@mantine/core";\n';

  // Mantine dibuja `filled` con el color primario cuando no le dicen nada; Kapi no. Sin
  // escribirlo, el botón principal de cada formulario salía blanco con borde en vez de sólido.
  it("un botón sin `color` sale con el tono primario, que es lo que Mantine dibujaba", () => {
    expect(run("<Button />", L).text).toContain('<KapiButton size="sm" tone="primary" />');
  });

  it("si ya trae `variant`, se respeta", () => {
    expect(run('<Button variant="subtle" />', L).text).toContain('variant="ghost"');
  });
});

describe("marca de migración", () => {
  const L = 'import { Button, Alert } from "@mantine/core";\n';
  const marca = (body, header = L) =>
    migrateMantine(`${header}const x = <>${body}</>;\n`, { filename: "x.jsx", markClass: "app-mantine" });

  // Un front a medio migrar tiene componentes de las dos librerías conviviendo, y no se
  // parecen píxel a píxel. Sin una marca, cualquier regla CSS que arregle lo migrado pisa
  // también lo que ya era de Kapi.
  it("pone la clase en lo que convierte", () => {
    expect(marca("<Alert />").text).toContain('<KapiAlert className="app-mantine" />');
  });

  it("la suma a la clase que ya había en vez de duplicar el atributo", () => {
    const r = marca('<Alert className="propia" />');
    expect(r.text).toContain('className="propia app-mantine"');
    expect(r.text.match(/className=/g)).toHaveLength(1);
  });

  it("sin la opción no agrega nada", () => {
    expect(run("<Alert />", L).text).not.toContain("className");
  });
});

describe("`default` de Mantine es el botón neutro", () => {
  const L = 'import { Button } from "@mantine/core";\n';

  // `variant="default"` de Mantine ignora `color`: es el botón blanco con borde gris, no uno
  // teñido. Ponerle `tone="primary"` le pintaba el borde del color de marca.
  it("no recibe el tono primario", () => {
    const r = run('<Button variant="default" />', L);
    expect(r.text).toContain('variant="outline"');
    expect(r.text).not.toContain('tone="primary"');
  });

  it("los demás aspectos sí lo reciben", () => {
    expect(run('<Button variant="filled" />', L).text).toContain('tone="primary"');
  });
});

describe("campos de formulario", () => {
  const L = 'import { TextInput, Textarea, Checkbox, Skeleton } from "@mantine/core";\n';

  it("TextInput: `description` es `help` y el tamaño por defecto se escribe", () => {
    const r = run('<TextInput label="Mail" description="Tu correo" required />', L);
    expect(r.text).toContain('<KapiInput size="sm" label="Mail" help="Tu correo" required />');
  });

  it("TextInput: las secciones laterales cambian de nombre", () => {
    expect(run("<TextInput leftSection={<X />} />", L).text).toContain("startIcon={<X />}");
    expect(run("<TextInput rightSection={<X />} />", L).text).toContain("endIcon={<X />}");
  });

  it("TextInput: `withAsterisk` es `required`", () => {
    expect(run("<TextInput withAsterisk />", L).text).toContain("required");
  });

  it("Textarea sale como KapiTextarea", () => {
    expect(run('<Textarea label="Notas" />', L).text).toContain('<KapiTextarea size="sm" label="Notas" />');
  });

  it("Checkbox conserva label y estado", () => {
    expect(run('<Checkbox label="Activo" checked onChange={f} />', L).text).toContain(
      '<KapiCheckbox label="Activo" checked onChange={f} />'
    );
  });

  it("Skeleton: alto, ancho y radio pasan tal cual", () => {
    expect(run("<Skeleton height={20} width={100} />", L).text).toContain(
      "<KapiSkeleton height={20} width={100} />"
    );
  });

  it("Skeleton: `circle` de Mantine es un radio de píldora", () => {
    expect(run("<Skeleton circle height={40} />", L).text).toContain('radius="999px"');
  });
});

describe("la clase propia de un campo", () => {
  const L = 'import { TextInput } from "@mantine/core";\n';

  // Mantine cuelga `className` del envoltorio externo del campo; Kapi lo cuelga del control
  // interno y expone el envoltorio como `fieldClassName`. Traducirlo literal mueve la clase de
  // elemento y rompe cualquier regla de layout escrita contra ella.
  it("viaja a `fieldClassName` cuando hay etiqueta, que es cuando hay envoltorio", () => {
    const r = run('<TextInput className="filtro" label="Buscar" />', L);
    expect(r.text).toContain('fieldClassName="filtro"');
    expect(r.text).not.toContain('className="filtro"');
  });

  // Sin etiqueta no hay envoltorio que estilar y `fieldClassName` se descarta en silencio, así
  // que la clase tiene que quedarse en el control o desaparece del documento.
  it("sin etiqueta se queda en `className`, porque no hay envoltorio", () => {
    const r = run('<TextInput className="filtro" placeholder="Buscar" />', L);
    expect(r.text).toContain('className="filtro"');
    expect(r.text).not.toContain("fieldClassName");
  });

  it("la marca de migración queda en el control, no en el envoltorio", () => {
    const r = run('<TextInput className="filtro" label="Buscar" />', L, { markClass: "marca" });
    expect(r.text).toContain('fieldClassName="filtro"');
    expect(r.text).toContain('className="marca"');
  });

  it("sin clase propia, la marca sigue yendo al control", () => {
    const r = run("<TextInput />", L, { markClass: "marca" });
    expect(r.text).toContain('className="marca"');
    expect(r.text).not.toContain("fieldClassName");
  });
});

describe("el checkbox con descripción", () => {
  const L = 'import { Checkbox } from "@mantine/core";\n';

  /*
   * Antes este test exigía NO migrar, y era correcto entonces: `KapiCheckbox` sólo aceptaba `label`,
   * así que la descripción quedaba como nodo suelto dentro del `<label>`, sin reservar alto y
   * desbordando sobre lo que seguía (medido: la raíz en 20px donde Mantine mide 68).
   * Se cambió a propósito porque el hueco se cerró: `KapiCheckbox` ahora tiene `help`, en su propia
   * pila dentro de la etiqueta y anunciado por `aria-describedby`.
   */
  it("se migra: `description` pasa a `help`", () => {
    const r = run('<Checkbox label="Superadmin" description="Control total." />', L);
    expect(r.text).toContain("<KapiCheckbox");
    expect(r.text).toContain('help="Control total."');
    expect(r.report).toEqual([]);
  });
});

describe("la grilla simple", () => {
  it("`spacing` es el `gap` de Kapi y `cols` sobrevive", () => {
    const r = run('<SimpleGrid cols={3} spacing="md">x</SimpleGrid>', M2("SimpleGrid"));
    expect(r.text).toContain("<KapiGrid cols={3} gap={16}>");
  });

  it("un `cols` por breakpoint no se adivina: se marca", () => {
    const r = run("<SimpleGrid cols={{ base: 1, md: 3 }}>x</SimpleGrid>", M2("SimpleGrid"));
    expect(r.report[0].suggestion).toMatch(/min/);
    expect(r.text).toContain("<SimpleGrid");
  });

  it("`spacing` con un número en string se marca: el navegador lo descarta", () => {
    const r = run('<SimpleGrid spacing="4">x</SimpleGrid>', M2("SimpleGrid"));
    expect(r.report[0].message).toMatch(/número en string/);
  });
});

describe("el panel que se pliega", () => {
  it("`in` pasa a llamarse `open`", () => {
    const r = run("<Collapse in={abierto}>x</Collapse>", M2("Collapse"));
    expect(r.text).toContain("<KapiCollapse open={abierto}>");
  });

  it("la duración no se traduce: en Kapi es intrínseca", () => {
    const r = run("<Collapse in={a} transitionDuration={200}>x</Collapse>", M2("Collapse"));
    expect(r.report[0].suggestion).toMatch(/--kapi-dur/);
  });
});

describe("el tooltip", () => {
  it("`position` pasa a `prefer` y la flecha se descarta", () => {
    const r = run('<Tooltip label="Borrar" position="right" withArrow>x</Tooltip>', M2("Tooltip"));
    expect(r.text).toContain('<KapiTooltip label="Borrar" prefer="right">');
  });

  it("un lado con alineación no se adivina", () => {
    const r = run('<Tooltip label="x" position="top-start">y</Tooltip>', M2("Tooltip"));
    expect(r.report[0].message).toMatch(/lado simple/);
  });
});

describe("la pastilla", () => {
  it("el color de Mantine se traduce al tono de Kapi", () => {
    const r = run('<Badge color="red" variant="filled">Baja</Badge>', M2("Badge"));
    expect(r.text).toContain('<KapiBadge tone="danger" variant="solid">');
  });

  /* `teal` es éxito porque es lo que significa en el tema de Mantine, no porque sea "igual". */
  it("`teal` es éxito, no un color suelto", () => {
    const r = run('<Badge color="teal">Alta</Badge>', M2("Badge"));
    expect(r.text).toContain('<KapiBadge tone="success">');
  });

  it("un color de paleta sin intención clara se marca", () => {
    const r = run('<Badge color="grape">x</Badge>', M2("Badge"));
    expect(r.report[0].message).toMatch(/tono conocido/);
  });
});

describe("el separador y el interruptor", () => {
  it('`variant="dashed"` es el booleano `dashed` de Kapi', () => {
    const r = run('<Divider variant="dashed" label="O bien" />', M2("Divider"));
    expect(r.text).toContain('<KapiDivider dashed label="O bien" />');
  });

  it('`variant="solid"` no escribe nada: ya es el default', () => {
    const r = run('<Divider variant="solid" />', M2("Divider"));
    expect(r.text).toContain("<KapiDivider />");
  });

  it("el texto adentro del riel no tiene equivalente", () => {
    const r = run('<Switch label="Activo" onLabel="SÍ" />', M2("Switch"));
    expect(r.report[0].message).toMatch(/onLabel/);
    expect(r.text).toContain("<Switch");
  });

  it("un interruptor corriente pasa entero", () => {
    const r = run('<Switch label="Activo" checked={v} onChange={f} />', M2("Switch"));
    expect(r.text).toContain('<KapiSwitch label="Activo" checked={v} onChange={f} />');
  });
});

describe("la contraseña y el código en línea", () => {
  it("`PasswordInput` es el campo de Kapi con `type` y el ojo pedido explícito", () => {
    const r = run('<PasswordInput label="Clave" />', M2("PasswordInput"));
    expect(r.text).toContain("<KapiInput");
    expect(r.text).toContain('type="password"');
    expect(r.text).toContain("reveal");
  });

  /* Mantine dibuja el ojo por defecto: omitirlo le sacaría al usuario un botón que ya tenía. */
  it("el ojo se escribe siempre, porque en Mantine venía puesto", () => {
    const r = run('<PasswordInput label="Clave" required />', M2("PasswordInput"));
    expect(r.text).toMatch(/reveal/);
  });

  /* `.kapi-code` es una CLASE, no un componente: la traducción es a HTML pelado. */
  it('`Code` en línea es `<code className="kapi-code">`, sin componente nuevo', () => {
    const r = run("<Code>npm run dev</Code>", M2("Code"));
    expect(r.text).toContain('<code className="kapi-code">npm run dev</code>');
    expect(r.text).not.toContain("@mantine/core");
  });

  it("`Code block` es otro componente y no se adivina", () => {
    const r = run("<Code block>x</Code>", M2("Code"));
    expect(r.report[0].suggestion).toMatch(/KapiCodeBlock/);
    expect(r.text).toContain("<Code block>");
  });
});

describe("el select y el avatar", () => {
  it("`data` no se traduce sola: la forma del arreglo es otra", () => {
    const r = run('<Select label="País" data={PAISES} />', M2("Select"));
    expect(r.report[0].message).toMatch(/options/);
  });

  it("un select sin `data` pasa entero", () => {
    const r = run('<Select label="País" value={v} onChange={f} clearable />', M2("Select"));
    expect(r.text).toContain("<KapiSelect");
    expect(r.text).toContain("clearable");
  });

  /* Kapi saca las iniciales del nombre; dos letras sueltas no dicen de qué nombre salieron. */
  it("el color del avatar se traduce al tono", () => {
    const r = run('<Avatar color="blue" name="Ana Pérez" />', M2("Avatar"));
    expect(r.text).toContain('<KapiAvatar tone="info" name="Ana Pérez" />');
  });

  it("`radius` no tiene equivalente: el avatar de Kapi es circular", () => {
    const r = run('<Avatar radius="sm" name="Ana" />', M2("Avatar"));
    expect(r.report[0].message).toMatch(/radius/);
  });
});

describe("un elemento del host no se importa", () => {
  /*
   * `<code>` lo resuelve JSX solo. Pedirlo al import de la librería rompe el build con
   * «Missing export: code», que es lo que pasó al migrar el portal.
   */
  it("`Code` no agrega `code` al import de @kapiuara/ui", () => {
    const r = run("<Code>x</Code>", M2("Code"));
    expect(r.text).toContain("<code");
    expect(r.text).not.toMatch(/import \{[^}]*\bcode\b/);
  });

  it("si en el mismo archivo hay un componente de verdad, ese sí se importa", () => {
    const r = run("<Center><Code>x</Code></Center>", 'import { Center, Code } from "@mantine/core";\n');
    expect(r.text).toMatch(/import \{ KapiCenter \} from "@kapiuara\/ui"/);
    expect(r.text).not.toMatch(/import \{[^}]*\bcode\b/);
  });
});

describe("la marca se fusiona con la clase del traductor", () => {
  /*
   * `Code` traduce a `<code className="kapi-code">`. Si la marca entra como SEGUNDO atributo
   * `className`, el JSX es inválido y React se queda con el último: `kapi-code` se pierde entera.
   * Pasó migrando el portal y corrió columnas de tabla enteras.
   */
  it("`Code` con marca sale con UNA sola `className`, con las dos clases", () => {
    const r = run("<Code>x</Code>", M2("Code"), { markClass: "app-mantine" });
    expect(r.text).toContain('<code className="kapi-code app-mantine">');
    expect(r.text.match(/className=/g)).toHaveLength(1);
  });

  it("sin marca, la clase del traductor queda sola", () => {
    const r = run("<Code>x</Code>", M2("Code"));
    expect(r.text).toContain('<code className="kapi-code">');
  });
});

describe("las style props de Mantine", () => {
  /*
   * Kapi no tiene `mt`/`p`/`w` y es a propósito: el espaciado vive en los tokens, no en cada
   * elemento. Pero borrarlas cambiaría el dibujo, así que viajan a `style`. Todas juntas en UNO:
   * un `style` por prop sería el atributo repetido, el mismo defecto que tuvo `className`.
   */
  it("junta varias en un solo `style`", () => {
    const r = run('<Text mt="md" mb="sm">x</Text>', M2("Text"));
    expect(r.text).toContain("<KapiText");
    expect(r.text.match(/style=/g)).toHaveLength(1);
    expect(r.text).toMatch(/marginTop:\s*"var\(--kapi-space-8\)"/);
    expect(r.text).toMatch(/marginBottom:\s*"var\(--kapi-space-6\)"/);
  });

  /* La escala de Mantine cae exacta en la de Kapi: 10/12/16/20px = space 5/6/8/10. */
  it("traduce la escala a los tokens que miden lo mismo", () => {
    const r = run('<Text mt="xs">x</Text>', M2("Text"));
    expect(r.text).toMatch(/marginTop:\s*"var\(--kapi-space-5\)"/);
  });

  it("`xl` no tiene token: la escala de Kapi no llega a 32px", () => {
    const r = run('<Text mt="xl">x</Text>', M2("Text"));
    expect(r.report[0].message).toMatch(/xl/);
  });

  it("un número pasa tal cual: React le pone los px", () => {
    const r = run("<Text mt={4}>x</Text>", M2("Text"));
    expect(r.text).toMatch(/marginTop:\s*4/);
  });

  it("`mx` y `my` son dos propiedades cada una", () => {
    const r = run('<Text my="md">x</Text>', M2("Text"));
    expect(r.text).toMatch(/marginTop:\s*"var\(--kapi-space-8\)"/);
    expect(r.text).toMatch(/marginBottom:\s*"var\(--kapi-space-8\)"/);
  });

  /* Una prop de verdad le gana a un `style` suelto: `ta` ya tiene handler en `Text` (`align`). */
  it("una prop propia le gana al `style`; lo que no tiene prop viaja ahí", () => {
    const r = run('<Text ta="center" w="100%">x</Text>', M2("Text"));
    expect(r.text).toContain('align="center"');
    expect(r.text).toMatch(/width:\s*"100%"/);
  });

  /* Con un `style` propio no se adivina el orden de precedencia: se marca. */
  it("con un `style` ya escrito se marca en vez de fusionar a ciegas", () => {
    const r = run('<Text mt="md" style={{ color: "red" }}>x</Text>', M2("Text"));
    expect(r.report[0].message).toMatch(/style/);
  });
});

describe("`description` ya no es un hueco", () => {
  /*
   * Antes se marcaba porque ni `KapiCheckbox` ni `KapiSwitch` dibujaban descripción. Ahora los dos
   * tienen `help`, dentro de la misma etiqueta y anunciado por `aria-describedby`, así que la
   * traducción es directa. Este test estaba escrito al revés y se cambió a propósito.
   */
  it("en la casilla pasa a `help`", () => {
    const r = run('<Checkbox label="Avisos" description="Por mail." />', M2("Checkbox"));
    expect(r.text).toContain("<KapiCheckbox");
    expect(r.text).toContain('help="Por mail."');
  });

  it("en el interruptor pasa a `help`", () => {
    const r = run('<Switch label="Avisos" description="Por mail." />', M2("Switch"));
    expect(r.text).toContain("<KapiSwitch");
    expect(r.text).toContain('help="Por mail."');
  });
});

describe("`fullWidth`", () => {
  /* Kapi no tiene la prop; en Mantine es literalmente `width: 100%`, así que baja a `style`. */
  it("baja a `style` con el ancho completo", () => {
    const r = run("<Button fullWidth>Guardar</Button>", M2("Button"));
    expect(r.text).toContain("<KapiButton");
    expect(r.text).toMatch(/width:\s*"100%"/);
  });

  it("se junta con las demás style props en un solo `style`", () => {
    const r = run('<Button fullWidth mt="md">Guardar</Button>', M2("Button"));
    expect(r.text.match(/style=/g)).toHaveLength(1);
    expect(r.text).toMatch(/marginTop:\s*"var\(--kapi-space-8\)"/);
    expect(r.text).toMatch(/width:\s*"100%"/);
  });
});
